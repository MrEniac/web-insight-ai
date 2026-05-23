export interface AdCandidate {
  element: HTMLElement;
  selector: string;
  reason: string;
  confidence: number;
  rect: { top: number; left: number; width: number; height: number };
  html: string;
}

export interface AdResult {
  selector: string;
  reason: string;
  confidence: number;
  hidden: boolean;
  snippet: string;
}

const AD_CSS_SELECTORS: [string, string, number][] = [
  ['[id*="google_ads"]', 'Google Ads container ID', 95],
  ['[id*="googlead"]', 'Google Ads ID variant', 92],
  ['[id*="ad-slot"]', 'Ad slot ID', 93],
  ['[id*="ad_slot"]', 'Ad slot ID variant', 93],
  ['[id*="AdSlot"]', 'AdSlot ID', 93],
  ['ins.adsbygoogle', 'Google AdSense ins element', 95],
  ['div.adsbygoogle', 'Google AdSense div', 90],
  ['.adsbygoogle', 'AdSense class', 88],
  ['[id*="div-gpt-ad"]', 'Google Publisher Tag', 95],
  ['div[id^="div-gpt-ad"]', 'Google Publisher Tag div', 95],
  ['[id*="gpt-ad"]', 'GPT ad unit', 93],
  ['[id*="google_ads_iframe"]', 'Google Ads iframe', 95],
  ['iframe[src*="googlesyndication"]', 'Google AdSense iframe', 94],
  ['iframe[src*="doubleclick.net"]', 'DoubleClick iframe', 93],
  ['iframe[src*="googlesyndication"]', 'Google AdSense iframe src', 94],
  ['iframe[src*="adnxs.com"]', 'AppNexus iframe', 90],
  ['iframe[src*="amazon-adsystem"]', 'Amazon Ads iframe', 91],
  ['iframe[src*="taboola.com"]', 'Taboola iframe', 88],
  ['iframe[src*="outbrain.com"]', 'Outbrain iframe', 88],
  ['iframe[src*="criteo.com"]', 'Criteo iframe', 89],
  ['iframe[src*="smartadserver.com"]', 'SmartAdServer iframe', 88],
  ['iframe[src*="sharethrough.com"]', 'Sharethrough iframe', 86],
  ['.ad-banner', 'ad-banner class', 90],
  ['.ad-container', 'ad-container class', 88],
  ['.ad-wrapper', 'ad-wrapper class', 88],
  ['.ad-slot', 'ad-slot class', 90],
  ['.ad-unit', 'ad-unit class', 90],
  ['.ad-placement', 'ad-placement class', 89],
  ['.ad-leaderboard', 'ad-leaderboard class', 91],
  ['.ad-rectangle', 'ad-rectangle class', 89],
  ['.ad-sidebar', 'ad-sidebar class', 87],
  ['.ad-footer', 'ad-footer class', 85],
  ['.ad-header', 'ad-header class', 86],
  ['.ad-top', 'ad-top class', 86],
  ['.ad-bottom', 'ad-bottom class', 85],
  ['.ad-middle', 'ad-middle class', 84],
  ['.ad-right', 'ad-right class', 84],
  ['.ad-left', 'ad-left class', 84],
  ['.sponsored', 'sponsored class', 82],
  ['.sponsored-content', 'sponsored-content class', 85],
  ['.sponsored-ad', 'sponsored-ad class', 87],
  ['.paid-placement', 'paid-placement class', 86],
  ['.promotion', 'promotion class', 78],
  ['.promo-box', 'promo-box class', 80],
  ['.commercial', 'commercial class', 75],
  ['.native-ad', 'native-ad class', 88],
  ['.recommend-ad', 'recommend-ad class', 86],
  ['.feed-ad', 'Feed ad class', 85],
  ['.in-feed-ad', 'In-feed ad class', 87],
  ['.post-ad', 'Post ad class', 83],
  ['.article-ad', 'Article ad class', 84],
  ['.content-ad', 'Content ad class', 83],
  ['.sidebar-ad', 'Sidebar ad class', 85],
  ['.sticky-ad', 'Sticky ad class', 84],
  ['.popup-ad', 'Popup ad class', 88],
  ['.interstitial-ad', 'Interstitial ad class', 92],
  ['.video-ad', 'Video ad class', 89],
  ['.pre-roll-ad', 'Pre-roll ad class', 90],
  ['#ad-banner', 'ad-banner ID', 91],
  ['#ad-container', 'ad-container ID', 89],
  ['#ad-wrapper', 'ad-wrapper ID', 89],
  ['#ad-slot', 'ad-slot ID', 91],
  ['#ad-leaderboard', 'ad-leaderboard ID', 92],
  ['#ad-sidebar', 'ad-sidebar ID', 88],
  ['#ad-top', 'ad-top ID', 89],
  ['#ad-bottom', 'ad-bottom ID', 88],
  ['div[class*="ad-banner"]', 'ad-banner in class', 85],
  ['div[class*="AdSlot"]', 'AdSlot in class', 88],
  ['div[class*="ad-slot"]', 'ad-slot in class', 87],
  ['div[class*="advert"]', 'advert in class', 80],
  ['div[class*="advertisement"]', 'advertisement in class', 85],
  ['div[class*="sponsor"]', 'sponsor in class', 78],
  ['div[id*="taboola"]', 'Taboola container', 88],
  ['div[id*="outbrain"]', 'Outbrain container', 88],
  ['.OUTBRAIN', 'Outbrain widget', 87],
  ['.taboola-container', 'Taboola container class', 86],
  ['.mc4wp-form', 'Mailchimp form (sometimes ad)', 40],
  ['[data-ad]', 'data-ad attribute', 88],
  ['[data-ad-slot]', 'data-ad-slot attribute', 90],
  ['[data-ad-client]', 'data-ad-client attribute', 90],
  ['[data-adunit]', 'data-adunit attribute', 87],
  ['[data-ad-position]', 'data-ad-position attribute', 85],
  ['[data-adblock]', 'data-adblock attribute', 86],
  ['[data-google-query-id]', 'Google query ID attribute', 88],
  ['[data-aa-ad]', 'AdSense automatch', 89],
  ['amp-ad', 'AMP ad component', 95],
  ['amp-embed', 'AMP embed component', 85],
  ['amp-sticky-ad', 'AMP sticky ad', 94],
  ['[id*="carbonads"]', 'Carbon Ads container', 87],
  ['.carbon-ads', 'Carbon Ads class', 86],
  ['#carbonads', 'Carbon Ads ID', 88],
  ['.adthrive', 'AdThrive container', 87],
  ['.adsbygoogle-noanimate', 'AdSense no-animate', 90],
  ['.ezoic-ad', 'Ezoic ad', 89],
  ['.ezoic-adpicker', 'Ezoic ad picker', 88],
  ['[id*="ezoic"]', 'Ezoic container', 86],
  ['.mediavine-ad', 'Mediavine ad', 88],
  ['.stream-item-ad', 'Stream ad', 86],
  ['.adace-ad', 'AdAce ad', 85],
  ['.wp_adblock-meal', 'WordPress ad block meal', 82],
  ['.td-a-rec', 'td ad recommendation', 80],
  ['.code-block-7', 'Common ad block position', 70],
  ['.theiaStickySidebar .widget_ad', 'Sticky sidebar ad', 86],
  ['.widget_ad', 'Widget ad', 82],
  ['.textwidget .ad', 'Text widget ad', 80],
];

const AD_DOMAIN_PATTERNS = [
  'googlesyndication.com',
  'doubleclick.net',
  'googleadservices.com',
  'googleadsserving.cn',
  'googletagservices.com',
  'adnxs.com',
  'amazon-adsystem.com',
  'taboola.com',
  'outbrain.com',
  'criteo.com',
  'mgid.com',
  'revcontent.com',
  'zedo.com',
  'adroll.com',
  'popads.net',
  'propellerads.com',
  'exoclick.com',
  'juicyads.com',
  'adsterra.com',
  'hilltopads.com',
  'smartadserver.com',
  'sharethrough.com',
  'indexww.com',
  'casalemedia.com',
  'rubiconproject.com',
  'openx.net',
  'pubmatic.com',
  'quantserve.com',
  'scorecardresearch.com',
  'moatads.com',
  'chartbeat.net',
  'bidswitch.net',
  'adform.net',
  'serving-sys.com',
  'simpli.fi',
  'agkn.com',
  'adsrvr.org',
  'rlcdn.com',
  'demdex.net',
  'pippio.com',
];

const AD_TEXT_PATTERNS: RegExp[] = [
  /赞助/,
  /广告/,
  /推广/,
  /推广链接/,
  /商业推广/,
  /付费推广/,
  /AD\b/i,
  /ADS\b/i,
  /Advertisement/i,
  /Sponsored/i,
  /Promoted/i,
  /Promoted by/i,
  /Ad\s*Choices/i,
  /Ad\s*Choice/i,
  /广告反馈/i,
  /Why this ad/i,
  /Report this ad/i,
  /Remove ads/i,
  /Upgrade to remove/i,
  /Disable ads/i,
  /Ad closed/i,
  /Close ad/i,
  /关闭广告/,
  /关闭推广/,
  /不再显示/i,
  /ADVERT/i,
];

const AD_SIZE_PATTERNS: [number, number, number, string][] = [
  [728, 90, 40, 'Leaderboard (728x90)'],
  [728, 15, 30, 'Leaderboard thin (728x15)'],
  [970, 90, 42, 'Large Leaderboard (970x90)'],
  [970, 250, 50, 'Billboard (970x250)'],
  [320, 50, 35, 'Mobile banner (320x50)'],
  [320, 100, 34, 'Large mobile banner (320x100)'],
  [300, 250, 38, 'Medium Rectangle (300x250)'],
  [336, 280, 40, 'Large Rectangle (336x280)'],
  [300, 600, 48, 'Half Page (300x600)'],
  [160, 600, 45, 'Skyscraper (160x600)'],
  [120, 600, 42, 'Skyscraper (120x600)'],
  [250, 250, 35, 'Square (250x250)'],
  [200, 200, 33, 'Small Square (200x200)'],
  [468, 60, 38, 'Banner (468x60)'],
  [234, 60, 32, 'Half Banner (234x60)'],
  [180, 150, 30, 'Small Rectangle (180x150)'],
];

function buildSelector(el: HTMLElement): string {
  if (el.id) return `#${CSS.escape(el.id)}`;
  let path = el.tagName.toLowerCase();
  if (el.className && typeof el.className === 'string') {
    const cls = el.className.trim().split(/\s+/).filter(c => c && !c.startsWith('__')).slice(0, 2);
    if (cls.length) path += '.' + cls.map(c => CSS.escape(c)).join('.');
  }
  const parent = el.parentElement;
  if (parent) {
    const siblings = Array.from(parent.children).filter(c => c.tagName === el.tagName);
    if (siblings.length > 1) {
      const idx = siblings.indexOf(el) + 1;
      path = `${buildSelector(parent)} > ${path}:nth-of-type(${idx})`;
    } else {
      path = `${buildSelector(parent)} > ${path}`;
    }
  }
  return path;
}

function matchesDomainPattern(url: string): [boolean, string, number] {
  try {
    const hostname = new URL(url).hostname;
    for (const domain of AD_DOMAIN_PATTERNS) {
      if (hostname === domain || hostname.endsWith('.' + domain)) {
        return [true, `Ad domain: ${domain}`, 82];
      }
    }
  } catch {}
  return [false, '', 0];
}

function matchesTextPattern(el: HTMLElement): [boolean, string, number] {
  const text = (el.textContent || '').trim().slice(0, 500);
  for (const pattern of AD_TEXT_PATTERNS) {
    if (pattern.test(text)) {
      return [true, `Ad text pattern: ${pattern.source}`, 72];
    }
  }
  return [false, '', 0];
}

function isLikelyAdContainer(el: HTMLElement): boolean {
  const tag = el.tagName.toLowerCase();
  if (['script', 'style', 'link', 'meta', 'noscript', 'svg', 'path', 'br', 'hr'].includes(tag)) return false;
  if (tag === 'img' || tag === 'video' || tag === 'audio' || tag === 'canvas') return false;
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button') return false;
  if (tag === 'a' && !el.querySelector('img, video, iframe, div, section, aside')) return false;
  if (el.getAttribute('contenteditable') === 'true') return false;
  const role = el.getAttribute('role');
  if (role === 'main' || role === 'article' || role === 'navigation' || role === 'search') return false;
  if (role === 'contentinfo' || role === 'form') return false;
  const ariaLabels = (el.getAttribute('aria-label') || '').toLowerCase();
  if (['navigation', 'main content', 'article', 'breadcrumb'].some(l => ariaLabels.includes(l))) return false;
  return true;
}

function elementContainsAdKeyword(el: HTMLElement): [number, string] {
  let score = 0;
  const reasons: string[] = [];

  const classes = (el.className && typeof el.className === 'string') ? el.className.toLowerCase() : '';
  const id = (el.id || '').toLowerCase();
  const dataAttrs = Array.from(el.attributes).filter(a => a.name.startsWith('data-')).map(a => `${a.name}=${a.value}`).join(' ').toLowerCase();

  const combined = `${classes} ${id} ${dataAttrs}`;

  const adKeywords = [
    ['ad-', 3], ['ad_', 3], ['adsense', 5], ['adslot', 5], ['advert', 4],
    ['sponsor', 3], ['promo', 2], ['commercial', 2], ['taboola', 5], ['outbrain', 5],
    ['google_ad', 5], ['doubleclick', 5], ['dfp-ad', 5], ['gpt-ad', 5],
    ['carbon-ad', 4], ['ezoic', 4], ['mediavine', 4], ['adthrive', 4],
  ];
  for (const [kw, pts] of adKeywords) {
    if (combined.includes(kw)) {
      score += pts;
      reasons.push(`keyword:${kw}`);
    }
  }

  if (/ad[-_]?container/i.test(combined)) { score += 5; reasons.push('ad-container pattern'); }
  if (/ad[-_]?wrapper/i.test(combined)) { score += 5; reasons.push('ad-wrapper pattern'); }
  if (/ad[-_]?banner/i.test(combined)) { score += 5; reasons.push('ad-banner pattern'); }

  return [score, reasons.join(',')];
}

function textToHtmlRatio(el: HTMLElement): number {
  const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
  const html = el.innerHTML.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  if (html.length === 0) return 1;
  return text.length / html.length;
}

function hasCloseButton(el: HTMLElement): boolean {
  const closeSelectors = [
    'button[aria-label*="Close" i]', 'button[aria-label*="close" i]',
    'button[aria-label*="×"]', 'button[aria-label*="dismiss" i]',
    '[class*="close" i]', '[class*="dismiss" i]',
    '[class*="ad-close" i]', '[class*="ad-dismiss" i]',
    'a[aria-label*="Close" i]', 'span[aria-label*="Close" i]',
  ];
  for (const sel of closeSelectors) {
    try {
      if (el.querySelector(sel)) return true;
    } catch {}
  }
  const children = el.querySelectorAll('button, a, span, div');
  for (const child of children) {
    if (child.children.length > 3) continue;
    const text = (child.textContent || '').trim();
    if (text === '×' || text === '✕' || text === '✖' || text === '×') return true;
    if (/^(close|dismiss|hide|skip|not interested|关闭|不再显示|不感兴趣)$/i.test(text)) return true;
    if (child.getAttribute('aria-label') && /^(close|dismiss|hide|skip)/i.test(child.getAttribute('aria-label') || '')) return true;
  }
  return false;
}

function isOverlayOrPopup(el: HTMLElement): [number, string] {
  let score = 0;
  const reasons: string[] = [];
  const style = window.getComputedStyle(el);
  const rect = el.getBoundingClientRect();

  if ((style.position === 'fixed' || style.position === 'absolute') && hasCloseButton(el)) {
    score += 30;
    reasons.push('overlay with close button');
  }

  if (style.position === 'fixed' && rect.width > window.innerWidth * 0.8 && rect.height > window.innerHeight * 0.8) {
    if (parseFloat(style.backgroundColor || '0') > 0 || parseFloat(style.opacity) < 1) {
      score += 25;
      reasons.push('full-screen overlay');
    }
  }

  if (style.position === 'fixed' && rect.height <= 100 && (rect.top <= 10 || rect.bottom >= window.innerHeight - 10)) {
    if (parseFloat(style.backgroundColor || '0') > 0 || hasCloseButton(el)) {
      score += 20;
      reasons.push('fixed bar with close');
    }
  }

  if (style.position === 'fixed' && rect.top <= 0 && rect.width >= window.innerWidth) {
    score += 10;
    reasons.push('top fixed bar');
  }

  return [score, reasons.join(', ')];
}

function heuristicCheck(el: HTMLElement): [number, string] {
  if (!isLikelyAdContainer(el)) return [0, ''];

  let score = 0;
  const reasons: string[] = [];
  const style = window.getComputedStyle(el);
  const rect = el.getBoundingClientRect();

  // --- Size patterns ---
  const w = Math.round(rect.width);
  const h = Math.round(rect.height);
  for (const [sw, sh, pts, name] of AD_SIZE_PATTERNS) {
    if (w >= sw - 5 && w <= sw + 5 && h >= sh - 5 && h <= sh + 5) {
      score += pts;
      reasons.push(name);
      break;
    }
  }

  // --- Position / layout signals ---
  const pFloat = style.position;
  if (pFloat === 'fixed' || pFloat === 'sticky') {
    if (rect.top <= 60 || rect.bottom >= window.innerHeight - 60) {
      score += 18;
      reasons.push('fixed/sticky at edge');
    }
  }

  if (style.zIndex && parseInt(style.zIndex) > 1000) {
    score += 15;
    reasons.push('high z-index');
  }

  if (parseFloat(style.opacity) < 1 && parseFloat(style.opacity) > 0) {
    score += 5;
    reasons.push('semi-transparent');
  }

  // --- Overlay/popup detection ---
  const [overlayScore, overlayReason] = isOverlayOrPopup(el);
  if (overlayScore > 0) {
    score += overlayScore;
    if (overlayReason) reasons.push(overlayReason);
  }

  // --- Close button detection ---
  if (hasCloseButton(el)) {
    score += 12;
    reasons.push('has close button');
  }

  // --- Iframe detection ---
  const iframes = el.querySelectorAll('iframe');
  if (iframes.length > 0) {
    score += 15;
    reasons.push(`contains ${iframes.length} iframe(s)`);
    for (const iframe of iframes) {
      const src = iframe.getAttribute('src') || iframe.getAttribute('data-src') || '';
      const [matched, domainReason] = matchesDomainPattern(src);
      if (matched) {
        score += 20;
        reasons.push(domainReason);
        break;
      }
    }
  }

  // --- Image ad domain detection ---
  const imgs = el.querySelectorAll('img');
  if (imgs.length > 0) {
    for (const img of imgs) {
      const src = img.getAttribute('src') || img.getAttribute('data-src') || '';
      const [matched, domainReason] = matchesDomainPattern(src);
      if (matched) {
        score += 20;
        reasons.push(domainReason);
        break;
      }
    }
  }

  // --- Link to ad domains ---
  const links = el.querySelectorAll('a');
  if (links.length >= 1 && el.childElementCount <= 8) {
    let adLinkCount = 0;
    for (const link of links) {
      const href = link.getAttribute('href') || '';
      const [matched] = matchesDomainPattern(href);
      if (matched) adLinkCount++;
    }
    if (adLinkCount > 0) {
      score += 18 + adLinkCount * 3;
      reasons.push(`links to ${adLinkCount} ad domain(s)`);
    }
  }

  // --- Text pattern detection ---
  const text = (el.textContent || '').trim();
  if (text.length > 0 && text.length < 300) {
    const [matched, textReason] = matchesTextPattern(el);
    if (matched) {
      score += 15;
      reasons.push(textReason);
    }
  }

  // --- Text-to-HTML ratio (low ratio suggests ad container) ---
  const ratio = textToHtmlRatio(el);
  if (ratio < 0.3 && el.childElementCount >= 2) {
    score += 8;
    reasons.push('low text-to-HTML ratio');
  }

  // --- Nested ad markers ---
  if (el.querySelectorAll('[class*="ad-"], [class*="ad_"], [data-ad], [class*="sponsor"]').length > 0) {
    score += 12;
    reasons.push('nested ad elements');
  }

  // --- Keyword detection in attributes ---
  const [kwScore, kwReason] = elementContainsAdKeyword(el);
  if (kwScore > 0) {
    score += kwScore;
    if (kwReason) reasons.push(kwReason);
  }

  // --- Video/internal ad detection ---
  const videos = el.querySelectorAll('video');
  if (videos.length > 0) {
    const autoplay = Array.from(videos).some(v => v.autoplay || v.getAttribute('autoplay') !== null);
    if (autoplay) {
      score += 20;
      reasons.push('autoplay video');
    }
  }

  // --- Tracking pixel or beacon ---
  const trackingImgs = el.querySelectorAll('img[width="1"], img[height="1"], img[width="0"], img[height="0"]');
  if (trackingImgs.length > 0) {
    score += 8;
    reasons.push('tracking pixel');
  }

  return [score, reasons.join(', ')];
}

function isDescendantOf(element: HTMLElement, ancestors: Set<HTMLElement>): boolean {
  let current = element.parentElement;
  while (current) {
    if (ancestors.has(current)) return true;
    current = current.parentElement;
  }
  return false;
}

export function scanAds(): AdResult[] {
  const results: AdResult[] = [];
  const seen = new Set<HTMLElement>();
  const flaggedParents = new Set<HTMLElement>();

  // --- Phase 1: CSS selector matching ---
  for (const [selector, reason, confidence] of AD_CSS_SELECTORS) {
    const elements = document.querySelectorAll<HTMLElement>(selector);
    for (const el of elements) {
      if (seen.has(el) || !el.isConnected) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      seen.add(el);
      flaggedParents.add(el);

      let finalConfidence = confidence;
      let finalReason = reason;
      const [hScore, hReason] = heuristicCheck(el);
      if (hScore > 0) {
        finalConfidence = Math.min(100, finalConfidence + Math.round(hScore * 0.3));
        if (hReason) finalReason += ` + ${hReason}`;
      }

      results.push({
        selector: buildSelector(el),
        reason: finalReason,
        confidence: finalConfidence,
        hidden: false,
        snippet: el.outerHTML.slice(0, 300),
      });
    }
  }

  // --- Phase 2: Iframe ad domains ---
  const iframes = document.querySelectorAll<HTMLIFrameElement>('iframe');
  for (const iframe of iframes) {
    if (seen.has(iframe) || !iframe.isConnected) continue;
    const src = iframe.getAttribute('src') || iframe.getAttribute('data-src') || '';
    const [matched, domainReason, domainConf] = matchesDomainPattern(src);
    if (matched) {
      seen.add(iframe);
      results.push({
        selector: buildSelector(iframe),
        reason: domainReason,
        confidence: domainConf,
        hidden: false,
        snippet: `<iframe src="${src.slice(0, 100)}..." style="${iframe.getAttribute('style')?.slice(0, 80) || ''}">`,
      });
    }
  }

  // --- Phase 3: Heuristic detection ---
  const allCandidates = document.querySelectorAll<HTMLElement>('div, aside, section, article, li, nav');
  for (const el of allCandidates) {
    if (seen.has(el) || !el.isConnected) continue;
    if (isDescendantOf(el, flaggedParents)) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;

    const [hScore, hReason] = heuristicCheck(el);
    if (hScore >= 45) {
      seen.add(el);
      flaggedParents.add(el);
      results.push({
        selector: buildSelector(el),
        reason: `Heuristic: ${hReason}`,
        confidence: Math.min(75, hScore),
        hidden: false,
        snippet: el.outerHTML.slice(0, 300),
      });
    }
  }

  // --- Phase 4: Cookie / consent banners ---
  const consentSelectors: [string, string, number][] = [
    ['#cookie-banner', 'Cookie banner', 70],
    ['#cookie-notice', 'Cookie notice', 70],
    ['.cookie-banner', 'Cookie banner class', 68],
    ['.cookie-notice', 'Cookie notice class', 68],
    ['.cookie-consent', 'Cookie consent', 70],
    ['.consent-banner', 'Consent banner', 68],
    ['.gdpr-banner', 'GDPR banner', 72],
    ['#onetrust-banner-sdk', 'OneTrust banner', 88],
    ['.onetrust-banner', 'OneTrust banner class', 86],
    ['#onetrust-consent-sdk', 'OneTrust consent', 88],
    ['.cky-banner', 'CookieYes banner', 85],
    ['.cky-consent', 'CookieYes consent', 84],
    ['#cookiebot-banner', 'CookieBot banner', 86],
    ['.cc-window', 'CookieConsent window', 82],
    ['.cc-banner', 'CookieConsent banner', 82],
  ];
  for (const [selector, reason, confidence] of consentSelectors) {
    const elements = document.querySelectorAll<HTMLElement>(selector);
    for (const el of elements) {
      if (seen.has(el) || !el.isConnected) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      seen.add(el);
      results.push({
        selector: buildSelector(el),
        reason,
        confidence,
        hidden: false,
        snippet: el.outerHTML.slice(0, 300),
      });
    }
  }

  // --- Deduplicate: remove results where element is a descendant of a higher-confidence result ---
  const deduped: AdResult[] = [];
  const selectorToEl = new Map<string, HTMLElement>();
  for (const r of results) {
    try {
      const el = document.querySelector<HTMLElement>(r.selector);
      if (el) selectorToEl.set(r.selector, el);
    } catch {}
  }

  for (const r of results) {
    const el = selectorToEl.get(r.selector);
    if (!el) { deduped.push(r); continue; }
    let isDescendant = false;
    for (const [otherSel, otherEl] of selectorToEl) {
      if (otherSel === r.selector) continue;
      if (otherEl.contains(el) && !el.contains(otherEl)) {
        isDescendant = true;
        break;
      }
    }
    if (!isDescendant) deduped.push(r);
  }

  deduped.sort((a, b) => b.confidence - a.confidence);
  return deduped;
}

export function applyHiding(selectors: string[]): number {
  let count = 0;
  for (const sel of selectors) {
    try {
      const els = document.querySelectorAll<HTMLElement>(sel);
      for (const el of els) {
        if (el.dataset.webInsightAdHidden === '1') continue;
        el.dataset.webInsightAdHidden = '1';
        el.dataset.webInsightOriginalDisplay = el.style.display || '';
        el.style.setProperty('display', 'none', 'important');
        if (!el.dataset.webInsightLabel) {
          el.dataset.webInsightLabel = '1';
        }
        count++;
      }
    } catch {}
  }
  return count;
}

export function applyLabels(selectors: string[]): number {
  let count = 0;
  let labelId = 0;

  for (const sel of selectors) {
    try {
      const els = document.querySelectorAll<HTMLElement>(sel);
      for (const el of els) {
        if (el.dataset.webInsightLabel) continue;
        el.dataset.webInsightLabel = `${++labelId}`;

        const label = document.createElement('span');
        label.className = 'web-insight-ai-ad-label';
        label.dataset.adIndex = `${labelId}`;
        label.textContent = `Ad #${labelId}`;
        label.style.cssText = `
          position:absolute; top:0; left:0; z-index:2147483647;
          background:rgba(239,68,68,0.85); color:#fff;
          font-size:11px; font-weight:600; padding:2px 8px;
          border-radius:0 0 6px 0; pointer-events:none;
          font-family:-apple-system,BlinkMacSystemFont,sans-serif;
          line-height:1.4;
        `;

        const origPos = window.getComputedStyle(el).position;
        if (origPos === 'static') el.style.position = 'relative';

        el.style.outline = '2px dashed rgba(239,68,68,0.6)';
        el.style.outlineOffset = '-2px';
        el.insertBefore(label, el.firstChild);
        count++;
      }
    } catch {}
  }
  return count;
}

export function restoreAds(): number {
  let count = 0;

  document.querySelectorAll<HTMLElement>('[data-web-insight-ad-hidden]').forEach((el) => {
    const orig = el.dataset.webInsightOriginalDisplay ?? '';
    el.style.removeProperty('display');
    if (orig) el.style.setProperty('display', orig);
    else el.style.removeProperty('display');
    delete el.dataset.webInsightAdHidden;
    delete el.dataset.webInsightOriginalDisplay;
    count++;
  });

  document.querySelectorAll<HTMLElement>('.web-insight-ai-ad-label').forEach((el) => {
    el.remove();
  });

  document.querySelectorAll('[data-web-insight-label]').forEach((el) => {
    const htmlEl = el as HTMLElement;
    htmlEl.style.outline = '';
    htmlEl.style.outlineOffset = '';
    delete htmlEl.dataset.webInsightLabel;
  });

  return count;
}

export function markAdElement(selector: string, reason: string): AdResult | null {
  try {
    let el = document.querySelector<HTMLElement>(selector);
    if (!el || !el.isConnected) {
      const simple = selector.split(' > ').pop() || selector;
      el = document.querySelector<HTMLElement>(simple);
    }
    if (!el || !el.isConnected) return null;
    if (el.dataset.webInsightLabel === 'user-marked') return null;

    const originalDisplay = el.style.display;
    const originalPosition = el.style.position;

    el.dataset.webInsightLabel = 'user-marked';
    el.dataset.webInsightAdHidden = '1';
    el.dataset.webInsightOriginalDisplay = originalDisplay;

    const origPos = window.getComputedStyle(el).position;
    if (origPos === 'static') {
      el.style.setProperty('position', 'relative', 'important');
    }

    const label = document.createElement('span');
    label.className = 'web-insight-ai-ad-label';
    label.dataset.adIndex = 'U';
    label.textContent = 'Ad (User)';
    label.style.cssText = `
      position:absolute; top:0; left:0; z-index:2147483647;
      background:rgba(220,38,38,0.9); color:#fff;
      font-size:11px; font-weight:600; padding:2px 8px;
      border-radius:0 0 6px 0; pointer-events:none;
      font-family:-apple-system,BlinkMacSystemFont,sans-serif;
      line-height:1.4;
    `;
    el.insertBefore(label, el.firstChild);

    el.style.setProperty('outline', '2px dashed rgba(220,38,38,0.8)', 'important');
    el.style.setProperty('outline-offset', '-2px', 'important');
    el.style.setProperty('display', 'none', 'important');

    const host = window.location.hostname + window.location.pathname;
    chrome.storage.local.get('userMarkedAds', (data) => {
      const ads: Array<{ selector: string; reason: string; host: string }> = data.userMarkedAds || [];
      if (!ads.some(a => a.selector === selector && a.host === host)) {
        ads.push({ selector, reason, host });
        chrome.storage.local.set({ userMarkedAds: ads });
      }
    });

    return {
      selector,
      reason: `User marked: ${reason}`,
      confidence: 100,
      hidden: true,
      snippet: `<${el.tagName.toLowerCase()} style="display:none!important">${selector}</${el.tagName.toLowerCase()}>`,
    };
  } catch {
    return null;
  }
}

export function restoreBySelectors(selectors: string[]): number {
  let count = 0;
  for (const sel of selectors) {
    try {
      const els = document.querySelectorAll<HTMLElement>(sel);
      for (const el of els) {
        if (el.dataset.webInsightAdHidden === '1') {
          el.style.display = el.dataset.webInsightOriginalDisplay || '';
          delete el.dataset.webInsightAdHidden;
          delete el.dataset.webInsightOriginalDisplay;
          count++;
        }
        el.style.outline = '';
        el.style.outlineOffset = '';
        delete el.dataset.webInsightLabel;
      }
    } catch {}
  }
  document.querySelectorAll<HTMLElement>(`.web-insight-ai-ad-label`).forEach((label) => {
    const parent = label.parentElement;
    if (parent && selectors.some(s => { try { return parent.matches?.(s); } catch { return false; } })) {
      label.remove();
    }
  });
  return count;
}