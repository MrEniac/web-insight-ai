export interface SearchResult {
  title: string;
  url: string;
  description: string;
  element: HTMLElement;
}

interface SearchAdapter {
  extractResults(): SearchResult[];
  injectTag(element: HTMLElement, tags: string[], score?: number | null): void;
}

class GoogleAdapter implements SearchAdapter {
  extractResults(): SearchResult[] {
    const results: SearchResult[] = [];
    const selectors = [
      '#search .g',
      '#rso .g',
      '#rso > div',
      '#search div[data-hveid]',
      'div[data-hveid][data-ved]',
    ];

    let items: NodeListOf<Element> | null = null;
    for (const sel of selectors) {
      items = document.querySelectorAll(sel);
      if (items.length > 0) break;
    }

    if (!items || items.length === 0) {
      items = document.querySelectorAll('h3');
      items.forEach((h3) => {
        const link = h3.closest('a') || h3.querySelector('a');
        if (!link) return;
        const parent = h3.closest('div[data-hveid]') || h3.closest('.g') || h3.parentElement?.parentElement || h3.parentElement;
        if (!parent) return;
        results.push({
          title: h3.textContent?.trim() || '',
          url: (link as HTMLAnchorElement).href || '',
          description: '',
          element: parent as HTMLElement,
        });
      });
      if (results.length > 0) return results;
    }

    items?.forEach((item) => {
      const titleEl = item.querySelector('h3');
      const linkEl = titleEl?.closest('a') || item.querySelector('a[href^="http"]');
      const descEl = item.querySelector('[data-sncf], .VwiC3b, span.aCOpRe, div[data-sncf], .lEBKkf, [role="heading"] + div');

      if (titleEl && linkEl) {
        const href = (linkEl as HTMLAnchorElement).href || '';
        results.push({
          title: titleEl.textContent?.trim() || '',
          url: href,
          description: descEl?.textContent?.trim() || '',
          element: item as HTMLElement,
        });
      }
    });

    return results;
  }

  injectTag(element: HTMLElement, tags: string[], score?: number | null): void {
    injectTagsToElement(element, tags, score);
  }
}

function createScoreBadge(score: number): HTMLElement {
  const span = document.createElement('span');
  let bg: string, fg: string, label: string;
  if (score >= 80) {
    bg = '#e8f5e9'; fg = '#1b5e20'; label = '高匹配';
  } else if (score >= 65) {
    bg = '#e3f2fd'; fg = '#0d47a1'; label = '较相关';
  } else if (score >= 45) {
    bg = '#fff3e0'; fg = '#e65100'; label = '一般';
  } else {
    bg = '#fce4ec'; fg = '#b71c1c'; label = '低相关';
  }
  span.textContent = `${label} ${score}%`;
  span.style.cssText = `background:${bg};color:${fg};padding:2px 8px;border-radius:12px;font-size:12px;font-weight:600;white-space:nowrap;`;
  return span;
}

export class SearchEngineAdapter {
  static detect(): SearchAdapter | null {
    const host = window.location.hostname;
    if (host.includes('google.')) return new GoogleAdapter();
    if (host.includes('bing.com')) return new BingAdapter();
    if (host.includes('baidu.com')) return new BaiduAdapter();
    return null;
  }
}

class BingAdapter implements SearchAdapter {
  extractResults(): SearchResult[] {
    const results: SearchResult[] = [];
    const items = document.querySelectorAll('#b_results .b_algo');
    items.forEach((item) => {
      const titleEl = item.querySelector('h2 a');
      const descEl = item.querySelector('.b_caption p');
      if (titleEl) {
        results.push({
          title: titleEl.textContent?.trim() || '',
          url: (titleEl as HTMLAnchorElement).href || '',
          description: descEl?.textContent?.trim() || '',
          element: item as HTMLElement,
        });
      }
    });
    return results;
  }

  injectTag(element: HTMLElement, tags: string[], score?: number | null): void {
    injectTagsToElement(element, tags, score);
  }
}

class BaiduAdapter implements SearchAdapter {
  extractResults(): SearchResult[] {
    const results: SearchResult[] = [];
    const items = document.querySelectorAll('#content_left .result, #content_left .c-container');
    items.forEach((item) => {
      const titleEl = item.querySelector('h3 a');
      const descEl = item.querySelector('.c-abstract, .content-right_8Zs40');
      if (titleEl) {
        results.push({
          title: titleEl.textContent?.trim() || '',
          url: (titleEl as HTMLAnchorElement).href || '',
          description: descEl?.textContent?.trim() || '',
          element: item as HTMLElement,
        });
      }
    });
    return results;
  }

  injectTag(element: HTMLElement, tags: string[], score?: number | null): void {
    injectTagsToElement(element, tags, score);
  }
}

function injectTagsToElement(element: HTMLElement, tags: string[], score?: number | null): void {
  const existing = element.querySelector('.web-insight-ai-tags');
  if (existing) existing.remove();

  if (!element || !element.isConnected) {
    console.warn('[Web Insight AI] Cannot inject tags: element not in DOM');
    return;
  }

  const tagContainer = document.createElement('div');
  tagContainer.className = 'web-insight-ai-tags';
  tagContainer.style.cssText = 'display:flex;gap:4px;margin-top:6px;flex-wrap:wrap;align-items:center;z-index:1;position:relative;';

  if (score !== null && score !== undefined) {
    const badge = createScoreBadge(score);
    tagContainer.appendChild(badge);
  }

  tags.forEach((tag) => {
    const span = document.createElement('span');
    span.textContent = tag;
    span.style.cssText = 'background:#f0f4f8;color:#37474f;padding:2px 8px;border-radius:12px;font-size:12px;white-space:nowrap;border:1px solid #cfd8dc;';
    tagContainer.appendChild(span);
  });

  const container = findAppendTarget(element);
  if (container) {
    container.appendChild(tagContainer);
  }
}

function findAppendTarget(element: HTMLElement): HTMLElement | null {
  if (element.isConnected) return element;
  const h3 = document.querySelector('h3');
  if (h3) {
    const parent = h3.closest('.g') || h3.closest('[data-hveid]') || h3.parentElement?.parentElement;
    if (parent instanceof HTMLElement) return parent;
  }
  return null;
}