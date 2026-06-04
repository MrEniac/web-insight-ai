export default defineContentScript({
  matches: ['https://*.google.com/*', 'https://*.google.co.jp/*', 'https://*.google.co.uk/*', 'https://*.bing.com/*', 'https://*.baidu.com/*'],
  async main(ctx) {
    console.log('[Web Insight AI] Content script loaded for search engines:', window.location.href);

    const settings = await chrome.storage.local.get('featureSearch');
    if (settings.featureSearch === false) {
      console.log('[Web Insight AI] Search enhancement disabled by user');
      return;
    }

    const [{ SearchEngineAdapter }, { AIService }] = await Promise.all([
      import('@/services/search-adapter'),
      import('@/services/ai-service'),
    ]);
    const ai = new AIService();
    try {
      await ai.loadConfig();
      console.log('[Web Insight AI] AI config loaded, mode:', (ai as any).config?.mode);
    } catch (err) {
      console.warn('[Web Insight AI] Failed to load AI config (extension context may be invalidated):', (err instanceof Error ? err.message : String(err)).substring(0, 100));
      return;
    }

    let running = false;
    let processedCount = 0;

    function isContextValid(): boolean {
      try {
        if (typeof chrome === 'undefined' || !chrome.runtime?.id) return false;
        if ((ctx as any)?.isValid === false) return false;
        return true;
      } catch {
        return false;
      }
    }

    const enhanceSearchResults = async () => {
      if (running) {
        console.log('[Web Insight AI] Search enhancement already running, skipping');
        return;
      }
      if (!isContextValid()) {
        console.log('[Web Insight AI] Extension context invalidated, stopping');
        return;
      }
      running = true;

      try {
        const adapter = SearchEngineAdapter.detect();
        console.log('[Web Insight AI] Search adapter detected:', adapter ? adapter.constructor.name : null);

        if (!adapter) {
          console.warn('[Web Insight AI] No search adapter for:', window.location.hostname);
          running = false;
          return;
        }

        const results = adapter.extractResults();
        console.log(`[Web Insight AI] Extracted ${results.length} search results`);

        if (results.length === 0) {
          running = false;
          return;
        }

        const unprocessed = results.filter((r) => !r.element.querySelector('.web-insight-ai-tags') && !r.element.querySelector('.web-insight-ai-tag-loading'));
        console.log(`[Web Insight AI] Unprocessed results: ${unprocessed.length}, previously processed: ${processedCount}`);

        if (unprocessed.length === 0) {
          running = false;
          return;
        }

        const stored = await chrome.storage.local.get('searchClicks');
        const rawClicks: Record<string, any> = stored.searchClicks || {};

        for (const result of unprocessed) {
          const loadingEl = document.createElement('span');
          loadingEl.className = 'web-insight-ai-tag-loading';
          loadingEl.textContent = ' ↻';
          loadingEl.style.cssText = 'font-size:12px;color:#8b949e;margin-left:4px;';
          const h3 = result.element.querySelector('h3');
          if (h3 && !result.element.querySelector('.web-insight-ai-tag-loading')) {
            h3.appendChild(loadingEl);
          }
        }

        const batch = unprocessed.slice(0, 20);
        const query = extractSearchQuery();
        const batchUrls = batch.map((r) => r.url);

        let tagsMap: string[][] = [];
        let aiScores: (number | null)[] = [];

        const cached = await getSearchCache(query, batchUrls);
        if (cached) {
          console.log('[Web Insight AI] Using cached search results');
          tagsMap = cached.tags;
          aiScores = cached.aiScores;
          while (tagsMap.length < batch.length) tagsMap.push([]);
          while (aiScores.length < batch.length) aiScores.push(null);
        } else {
          let aiOk = false;
          if (batch.length > 0) {
            const batchPrompt = buildSearchBatchPrompt(batch, query);
            console.log('[Web Insight AI] Sending batch prompt, length:', batchPrompt.length);

            let fullResponse = '';

            try {
              if (!isContextValid()) {
                console.log('[Web Insight AI] Context invalidated, skipping AI call');
                running = false;
                return;
              }
              await ai.chatStream(
                [{ role: 'user', content: batchPrompt }],
                (chunk) => { fullResponse += chunk; },
              );
              aiOk = true;
            } catch (err) {
              console.warn('[Web Insight AI] AI call failed, using local scoring only:', err);
            }

            if (aiOk) {
              console.log('[Web Insight AI] AI response length:', fullResponse.length);
              tagsMap = parseBatchResponse(fullResponse, batch.length);
              aiScores = parseRelevanceScores(fullResponse, batch.length);
              console.log('[Web Insight AI] Parsed tags:', tagsMap.map((t) => t?.join(',') || 'empty'));
            }
          }

          while (tagsMap.length < batch.length) tagsMap.push([]);
          while (aiScores.length < batch.length) aiScores.push(null);

          if (aiOk) {
            await setSearchCache(query, batchUrls, tagsMap, aiScores);
          }
        }

        batch.forEach((result, i) => {
          const loading = result.element.querySelector('.web-insight-ai-tag-loading');
          if (loading) loading.remove();
          try {
            const keywordScore = computeKeywordOverlap(query, result.title, result.description);
            const titleMatch = computeTitleMatch(query, result.title);
            const urlSignal = computeUrlSignal(result.url);
            const clickCount = getDomainClicks(rawClicks, result.url);
            const finalScore = calculateFinalScore(keywordScore, urlSignal, aiScores[i], clickCount, titleMatch);
            console.log(`[Web Insight AI] Result ${i}: ai=${aiScores[i]} kw=${keywordScore} title=${titleMatch} url=${urlSignal} final=${finalScore}`);
            if (tagsMap[i] && tagsMap[i].length > 0) {
              adapter.injectTag(result.element, tagsMap[i], finalScore);
            } else {
              adapter.injectTag(result.element, [getLocalTag(finalScore)], finalScore);
            }
            processedCount++;
          } catch (e) {
            console.warn(`[Web Insight AI] Failed to inject tags for result ${i}:`, e);
          }
        });

        console.log(`[Web Insight AI] Tags injected for ${processedCount} results`);

        setupClickTracking(batch.map((r) => r.url));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('Extension context invalidated') || msg.includes('illegal access') || msg.includes('abort') || msg.includes('Could not establish connection')) {
          console.log('[Web Insight AI] Extension context invalidated, stopping search enhancement');
        } else {
          console.error('[Web Insight AI] Search enhancement error:', err);
        }
      } finally {
        running = false;
      }
    };

    let debounceTimer: ReturnType<typeof setTimeout>;
    const debouncedEnhance = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(enhanceSearchResults, 1000);
    };

    const observer = new MutationObserver(() => {
      debouncedEnhance();
    });

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        console.log('[Web Insight AI] DOMContentLoaded, starting search enhancement');
        debouncedEnhance();
        observer.observe(document.body, { childList: true, subtree: true });
      });
    } else {
      console.log('[Web Insight AI] Document ready, starting search enhancement');
      debouncedEnhance();
      observer.observe(document.body, { childList: true, subtree: true });
    }
  },
});

function buildSearchBatchPrompt(results: Array<{ title: string; url: string; description: string }>, query: string): string {
  const items = results
    .map((r, i) => `结果${i + 1}：\n标题：${r.title}\nURL：${r.url}\n描述：${r.description || '无'}`)
    .join('\n\n');

  return `用户搜索了「${query}」，请为以下 ${results.length} 条搜索结果各生成2-3个中文标签和0-100的相关度评分。

${items}

要求：标签简短（2-4字），评分基于与搜索意图的匹配程度。严格按以下格式逐行输出，不要输出其他内容：
1. 标签1, 标签2, 标签3 | 85
2. 标签1, 标签2, 标签3 | 60`;
}

function parseBatchResponse(response: string, count: number): string[][] {
  const tagsMap: string[][] = [];
  const lines = response.split('\n');
  let seqIndex = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    let tags: string[] | null = null;
    let targetIndex: number | null = null;

    const numberedMatch = trimmed.match(/^(\d+)[.、)：)\s]+(.+)$/);
    if (numberedMatch) {
      targetIndex = parseInt(numberedMatch[1], 10) - 1;
      const cleanContent = numberedMatch[2].replace(/\s*[|｜]\s*\d+([\/]\d+)?\s*$/, '').replace(/\s*[（(]\s*\d+([\/]\d+)?\s*[）)]\s*$/, '');
      tags = cleanContent
        .split(/[,;，；、]/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0 && t.length < 20);
    }

    if (!numberedMatch && seqIndex < count) {
      const cleanContent = trimmed.replace(/\s*[|｜]\s*\d+([\/]\d+)?\s*$/, '').replace(/\s*[（(]\s*\d+([\/]\d+)?\s*[）)]\s*$/, '');
      const commaSplit = cleanContent.split(/[,;，；、]/);
      if (commaSplit.length >= 2) {
        targetIndex = seqIndex;
        tags = commaSplit.map((t) => t.trim()).filter((t) => t.length > 0 && t.length < 20);
      }
    }

    if (targetIndex !== null && targetIndex >= 0 && targetIndex < count && tags && tags.length > 0) {
      if (!tagsMap[targetIndex]) {
        tagsMap[targetIndex] = tags;
        if (!numberedMatch) seqIndex++;
      }
    }
  }

  for (let i = 0; i < count; i++) {
    if (!tagsMap[i]) tagsMap[i] = [];
  }

  return tagsMap;
}

function calculateFinalScore(
  keywordOverlap: number,
  urlSignal: number,
  aiScore: number | null,
  clickCount: number,
  titleMatch: number,
): number {
  const normalizedAi = aiScore != null ? clamp(aiScore, 0, 100) : null;

  let signalBase: number;

  if (normalizedAi != null) {
    const trustFactor = keywordOverlap > 60 ? 0.55 : keywordOverlap > 30 ? 0.50 : 0.45;
    signalBase = normalizedAi * trustFactor
      + keywordOverlap * 0.20
      + titleMatch * 0.10
      + urlSignal * 0.15;

    if (normalizedAi < 40 && keywordOverlap > 70) {
      signalBase += (keywordOverlap - 40) * 0.15;
    }
    if (normalizedAi > 80 && keywordOverlap < 20) {
      signalBase -= 10;
    }
  } else {
    signalBase = keywordOverlap * 0.45
      + titleMatch * 0.20
      + urlSignal * 0.35;
  }

  const clickBonus = computeClickBonus(clickCount);
  signalBase += clickBonus;

  return clamp(Math.round(signalBase), 0, 100);
}

function computeClickBonus(clickCount: number): number {
  if (clickCount <= 0) return 0;
  return Math.min(3 + Math.log2(clickCount + 1) * 3, 12);
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function parseRelevanceScores(response: string, count: number): (number | null)[] {
  const scores: (number | null)[] = new Array(count).fill(null);
  const lines = response.split('\n');
  let seqIndex = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const numMatch = trimmed.match(/^(\d+)[.、)：)\s]+/);
    let idx: number | null = null;
    if (numMatch) idx = parseInt(numMatch[1], 10) - 1;
    else if (seqIndex < count) idx = seqIndex++;

    if (idx === null || idx < 0 || idx >= count) continue;

    let score: number | null = null;

    const barScore = trimmed.match(/[|｜]\s*(\d{1,3})\s*(?:[\/％%]\s*\d{1,3})?\s*$/);
    if (barScore) {
      const val = parseInt(barScore[1], 10);
      if (val >= 0 && val <= 100) score = val;
    }

    if (score == null) {
      const parenScore = trimmed.match(/[（(]\s*(\d{1,3})\s*(?:[\/％%]\s*\d{1,3})?\s*[）)]/);
      if (parenScore) {
        const val = parseInt(parenScore[1], 10);
        if (val >= 0 && val <= 100) score = val;
      }
    }

    if (score == null) {
      const endScore = trimmed.match(/[：:]\s*(\d{1,3})\s*(?:[\/％%]\s*\d{1,3})?\s*$/);
      if (endScore) {
        const val = parseInt(endScore[1], 10);
        if (val >= 0 && val <= 100) score = val;
      }
    }

    if (score != null) scores[idx] = score;
  }
  return scores;
}

function computeKeywordOverlap(query: string, title: string, description: string): number {
  if (!query) return 50;

  const queryTerms = tokenize(query.toLowerCase());
  if (queryTerms.length === 0) return 50;

  const titleLower = title.toLowerCase();
  const descLower = description.toLowerCase();
  const titleTerms = new Set(tokenize(titleLower));
  const descTerms = new Set(tokenize(descLower));

  let titleHits = 0;
  let descHits = 0;
  let substringHits = 0;

  for (const term of queryTerms) {
    const inTitle = titleTerms.has(term) || titleLower.includes(term);
    const inDesc = descTerms.has(term) || descLower.includes(term);

    if (inTitle) titleHits++;
    else if (inDesc) descHits++;
    else if (titleLower.includes(term.substring(0, Math.max(2, term.length - 1))) ||
             descLower.includes(term.substring(0, Math.max(2, term.length - 1)))) substringHits++;
  }

  const exactRatio = (titleHits * 2 + descHits) / (queryTerms.length * 2);
  const fuzzyRatio = substringHits / (queryTerms.length * 2);
  const score = exactRatio * 80 + fuzzyRatio * 20;

  return clamp(Math.round(score), 0, 100);
}

function computeTitleMatch(query: string, title: string): number {
  if (!query || !title) return 0;

  const queryTerms = tokenize(query.toLowerCase());
  if (queryTerms.length === 0) return 0;

  const titleLower = title.toLowerCase();
  let hits = 0;
  for (const term of queryTerms) {
    if (titleLower.includes(term)) hits++;
  }
  return clamp(Math.round((hits / queryTerms.length) * 100), 0, 100);
}

function tokenize(text: string): string[] {
  const terms: string[] = [];

  const cjkChars: string[] = [];
  const otherParts: string[] = [];
  let currentCjk = '';

  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if ((code >= 0x4e00 && code <= 0x9fff) ||
        (code >= 0x3400 && code <= 0x4dbf) ||
        (code >= 0xf900 && code <= 0xfaff)) {
      currentCjk += ch;
    } else {
      if (currentCjk) { cjkChars.push(currentCjk); currentCjk = ''; }
      otherParts.push(ch);
    }
  }
  if (currentCjk) cjkChars.push(currentCjk);

  for (const segment of cjkChars) {
    if (segment.length >= 2) {
      terms.push(segment);
    }
    for (let len = 2; len <= Math.min(segment.length, 4); len++) {
      for (let start = 0; start <= segment.length - len; start++) {
        terms.push(segment.substring(start, start + len));
      }
    }
  }

  const alphaPart = otherParts.join('');
  const words = alphaPart.replace(/[^\w\s]/g, '').split(/\s+/).filter((w) => w.length > 0);
  for (const word of words) {
    if (word.length >= 2) terms.push(word);
    if (word.length === 1 && /^[a-zA-Z]$/.test(word)) terms.push(word.toLowerCase());
  }

  return terms;
}

function computeUrlSignal(url: string): number {
  let score = 45;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname;
    const path = parsed.pathname.toLowerCase();
    const params = parsed.searchParams;

    const authoritySignals: [RegExp, number][] = [
      [/\.gov($|\.[a-z]{2}$)|\.edu($|\.[a-z]{2}$)|\.mil($|\.[a-z]{2}$)/, 12],
      [/(developer\.mozilla\.org|developer\.android\.com|developer\.apple\.com|docs\.microsoft\.com|learn\.microsoft\.com)/, 15],
      [/(github\.com|stackoverflow\.com|npmjs\.com|pypi\.org|crates\.io|rubygems\.org|hub\.docker\.com)/, 12],
      [/(wikipedia\.org|wikimedia\.org)/, 12],
      [/(mozilla\.org|webkit\.org|chromium\.org|apache\.org|gnu\.org|kernel\.org|opensource\.org|ietf\.org|w3\.org)/, 10],
      [/(arxiv\.org|researchgate\.net|scholar\.google|nature\.com|science\.org|ieee\.org|acm\.org|springer\.com|pubmed)/, 10],
      [/(reuters\.com|bbc\.(com|co\.uk)|nytimes\.com|wsj\.com|bloomberg\.com|apnews\.com|theguardian\.com|economist\.com|ft\.com)/, 8],
      [/(stackoverflow\.com|serverfault\.com|superuser\.com|askubuntu\.com)/, 8],
      [/(apple\.com|google\.com|microsoft\.com|amazon\.com|meta\.com|ibm\.com|oracle\.com|intel\.com|nvidia\.com|amd\.com|cisco\.com|adobe\.com|salesforce\.com)/, 6],
      [/(medium\.com|dev\.to|hashnode\.dev|reddit\.com|news\.ycombinator\.com|\.substack\.com|freecodecamp\.org)/, 5],
      [/(zhihu\.com|csdn\.net|juejin\.cn|segmentfault\.com|oschina\.net|v2ex\.com|runoob\.com|cnblogs\.com)/, 3],
    ];
    for (const [pattern, boost] of authoritySignals) {
      if (pattern.test(host)) score += boost;
    }

    if (/^docs\.|developer\.|documentation\.|learn\.|wiki\./.test(host)) score += 6;
    if (/^www\./.test(host)) score += 2;
    const mainDomain = host.replace(/^www\./, '').split('.').slice(-2).join('.');
    if (mainDomain.length <= 6) score += 3;
    else if (mainDomain.length >= 20) score -= 3;
    if ((host.match(/-/g) || []).length >= 4) score -= 4;

    const tld = host.split('.').pop() || '';
    const tldScores: Record<string, number> = { gov: 10, edu: 8, org: 4, dev: 3, io: 2, app: 1, cn: -1 };
    if (tldScores[tld]) score += tldScores[tld];

    if (parsed.protocol === 'https:') score += 3;
    if (parsed.protocol === 'http:') score -= 2;

    const depth = path.split('/').filter(Boolean).length;
    if (depth === 0) score -= 2;
    else if (depth >= 1 && depth <= 3) score += 2;
    else if (depth >= 6) score -= 2;

    const pathSignals: [RegExp, number][] = [
      [/\/(docs?|documentation|api|reference|tutorial|guide|manual|handbook)\b/i, 6],
      [/\/(wiki|readme|faq|getting-started|quickstart|examples?)\b/i, 4],
      [/\/(blog|article|post|news|press)\b/i, 1],
      [/\/(issues?|pull|discussions?|forum)\b/i, -1],
      [/\/(download|store|shop|buy|pricing|cart|checkout)\b/i, -3],
      [/\/(login|signup|register|auth|signin)\b/i, -3],
    ];
    for (const [pattern, delta] of pathSignals) {
      if (pattern.test(path)) score += delta;
    }

    const paramCount = Array.from(params.keys()).length;
    if (paramCount === 0) score += 1;
    else if (paramCount >= 4) score -= 2;
    const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'fbclid', 'gclid', 'ref', 'source'];
    for (const tp of trackingParams) {
      if (params.has(tp)) score -= 1;
    }

    if (url.length > 200) score -= 3;
    if ((path.match(/\/\d{5,}/g) || []).length >= 2) score -= 2;
    if (/\.xyz$|\.top$|\.click$|\.buzz$|\.loan$|\.win$|\.tk$|\.ml$|\.ga$|\.cf$/i.test(host)) score -= 6;
    if (/\b(tracker|proxy|mirror|download|free|crack|serial|keygen|torrent|warez)\b/i.test(path)) score -= 5;

  } catch {}
  return clamp(Math.round(score), 0, 100);
}

function extractSearchQuery(): string {
  try {
    const url = new URL(window.location.href);
    const googleQ = url.searchParams.get('q');
    if (googleQ) return googleQ;
    const bingQ = url.searchParams.get('q');
    if (bingQ) return bingQ;
    const baiduWd = url.searchParams.get('wd') || url.searchParams.get('word');
    if (baiduWd) return baiduWd;
  } catch {}
  return '';
}

async function getSearchCache(query: string, urls: string[]): Promise<{ tags: string[][]; aiScores: (number | null)[] } | null> {
  try {
    const key = 'searchCache_' + simpleHash(query + '|' + urls.join('|'));
    const stored = await chrome.storage.local.get(key);
    const entry = stored[key] as { tags: string[][]; aiScores: (number | null)[]; timestamp: number } | undefined;
    if (!entry || !entry.tags || !entry.aiScores) return null;
    if (Date.now() - entry.timestamp > 30 * 60 * 1000) return null;
    return entry;
  } catch {
    return null;
  }
}

async function setSearchCache(query: string, urls: string[], tags: string[][], aiScores: (number | null)[]): Promise<void> {
  try {
    const key = 'searchCache_' + simpleHash(query + '|' + urls.join('|'));
    await chrome.storage.local.set({ [key]: { tags, aiScores, timestamp: Date.now() } });
    pruneSearchCache();
  } catch {}
}

async function pruneSearchCache(): Promise<void> {
  try {
    const all = await chrome.storage.local.get(null);
    const cacheKeys = Object.keys(all).filter((k) => k.startsWith('searchCache_'));
    if (cacheKeys.length <= 50) return;
    const sorted = cacheKeys
      .map((k) => ({ key: k, ts: (all[k] as any)?.timestamp || 0 }))
      .sort((a, b) => a.ts - b.ts);
    const toRemove = sorted.slice(0, sorted.length - 30).map((e) => e.key);
    await chrome.storage.local.remove(toRemove);
  } catch {}
}

function simpleHash(str: string): string {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}

function setupClickTracking(urls: string[]): void {
  if ((window as any).__webInsightClickTracked) return;
  (window as any).__webInsightClickTracked = true;

  document.addEventListener('click', async (e) => {
    const link = (e.target as HTMLElement).closest('a[href]') as HTMLAnchorElement | null;
    if (!link) return;
    const href = link.href;
    if (!href || href.startsWith('javascript:')) return;

    try {
      const domain = new URL(href).hostname;
      const stored = await chrome.storage.local.get('searchClicks');
      const clicks: Record<string, { count: number; lastClick: number }> = stored.searchClicks || {};
      const existing = clicks[domain] || { count: 0, lastClick: Date.now() };
      existing.count += 1;
      existing.lastClick = Date.now();
      clicks[domain] = existing;

      const keys = Object.entries(clicks)
        .sort(([, a], [, b]) => b.lastClick - a.lastClick)
        .slice(0, 200);
      const trimmed: Record<string, any> = {};
      for (const [k, v] of keys) trimmed[k] = v;

      await chrome.storage.local.set({ searchClicks: trimmed });
    } catch {}
  });
}

function getDomainClicks(clicks: Record<string, any>, url: string): number {
  try {
    const domain = new URL(url).hostname;
    const entry = clicks[domain];
    if (!entry) return 0;
    if (typeof entry === 'number') return entry;
    return (entry as { count: number }).count;
  } catch {
    return 0;
  }
}

function getLocalTag(score: number): string {
  if (score >= 80) return '高匹配';
  if (score >= 65) return '较相关';
  if (score >= 45) return '一般';
  return '低相关';
}