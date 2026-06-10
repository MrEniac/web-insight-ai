import { marked } from 'marked';

export interface AnalysisResult {
  repoName: string;
  projectType: string;
  techStack: string[];
  difficulty: string;
  beginnerFriendly: boolean;
  mainPurpose: string;
  activityLevel: string;
  summary: string;
}

const CARD_ID = 'web-insight-ai-github-card';
const LOADING_ID = 'web-insight-ai-loading';

export function renderGitHubCardLoading(): void {
  removeExistingCard();

  const container = document.createElement('div');
  container.id = LOADING_ID;
  container.style.cssText = `
    margin: 16px 0;
    padding: 16px;
    background: linear-gradient(135deg, #0d1117, #161b22);
    border: 1px solid #30363d;
    border-radius: 8px;
    color: #e6edf3;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
    font-size: 14px;
  `;

  container.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
      <span style="font-size:18px;">🤖</span>
      <span style="font-size:16px;font-weight:600;color:#58a6ff;">Web Insight AI</span>
      <span style="font-size:12px;color:#8b949e;margin-left:auto;">Analyzing...</span>
    </div>
    <div style="display:flex;align-items:center;gap:8px;color:#8b949e;">
      <div class="web-insight-ai-spinner" style="
        width:16px;height:16px;border:2px solid #30363d;border-top:2px solid #58a6ff;
        border-radius:50%;animation:webInsightAISpin 1s linear infinite;
      "></div>
      <span>Analyzing repository...</span>
    </div>
  `;

  injectSpinnerStyle();
  insertCardIntoPage(container);
}

export function renderGitHubCard(result: string): void {
  removeExistingCard();
  removeLoading();
  injectSpinnerStyle();

  const container = document.createElement('div');
  container.id = CARD_ID;
  container.style.cssText = `
    margin: 16px 0;
    padding: 16px;
    background: linear-gradient(135deg, #0d1117, #161b22);
    border: 1px solid #30363d;
    border-radius: 8px;
    color: #e6edf3;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
    font-size: 14px;
    line-height: 1.6;
    max-width: 100%;
    overflow: hidden;
  `;

  container.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
      <span style="font-size:18px;">🤖</span>
      <span style="font-size:16px;font-weight:600;color:#58a6ff;">Web Insight AI</span>
      <span style="font-size:12px;color:#8b949e;margin-left:auto;">Powered by Ollama</span>
    </div>
    <div class="web-insight-ai-result web-insight-ai-md" style="line-height:1.7;color:#c9d1d9;"></div>
  `;

  const resultEl = container.querySelector('.web-insight-ai-result');
  if (resultEl) resultEl.innerHTML = marked.parse(result) as string;

  insertCardIntoPage(container);
}

export function renderGitHubCardStream(): { container: HTMLElement; onChunk: (text: string) => void; onComplete: () => void } {
  removeExistingCard();
  removeLoading();
  injectSpinnerStyle();

  const container = document.createElement('div');
  container.id = CARD_ID;
  container.style.cssText = `
    margin: 16px 0;
    padding: 16px;
    background: linear-gradient(135deg, #0d1117, #161b22);
    border: 1px solid #30363d;
    border-radius: 8px;
    color: #e6edf3;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
    font-size: 14px;
    line-height: 1.6;
    max-width: 100%;
    overflow: hidden;
  `;

  container.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
      <span style="font-size:18px;">🤖</span>
      <span style="font-size:16px;font-weight:600;color:#58a6ff;">Web Insight AI</span>
      <span style="font-size:12px;color:#8b949e;margin-left:auto;" class="web-insight-ai-status">Streaming...</span>
    </div>
    <div class="web-insight-ai-thinking" style="display:flex;align-items:center;gap:8px;color:#8b949e;margin-bottom:8px;">
      <div class="web-insight-ai-spinner" style="
        width:14px;height:14px;border:2px solid #30363d;border-top:2px solid #58a6ff;
        border-radius:50%;animation:webInsightAISpin 1s linear infinite;
      "></div>
      <span>AI is thinking...</span>
    </div>
    <div class="web-insight-ai-result web-insight-ai-md" style="line-height:1.7;color:#c9d1d9;"></div>
    <span class="web-insight-ai-cursor" style="display:inline-block;width:8px;height:14px;background:#58a6ff;margin-left:2px;animation:webInsightAIBlink 1s step-end infinite;vertical-align:middle;"></span>
  `;

  insertCardIntoPage(container);

  let fullText = '';
  let hasFirstChunk = false;

  const onChunk = (text: string) => {
    if (!hasFirstChunk) {
      hasFirstChunk = true;
      const thinkingEl = container.querySelector('.web-insight-ai-thinking');
      if (thinkingEl) thinkingEl.remove();
    }
    fullText += text;
    const resultEl = container.querySelector('.web-insight-ai-result');
    if (resultEl) {
      resultEl.innerHTML = marked.parse(fullText) as string;
    }
  };

  const onComplete = () => {
    const cursor = container.querySelector('.web-insight-ai-cursor');
    const status = container.querySelector('.web-insight-ai-status');
    if (cursor) cursor.remove();
    if (status) status.textContent = 'Powered by Ollama';
  };

  return { container, onChunk, onComplete };
}

export function renderGitHubCardError(error: string): void {
  removeExistingCard();
  removeLoading();

  const container = document.createElement('div');
  container.id = CARD_ID;
  container.style.cssText = `
    margin: 16px 0;
    padding: 16px;
    background: linear-gradient(135deg, #0d1117, #161b22);
    border: 1px solid #f85149;
    border-radius: 8px;
    color: #e6edf3;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
    font-size: 14px;
    line-height: 1.6;
  `;

  container.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
      <span style="font-size:18px;">⚠️</span>
      <span style="font-size:16px;font-weight:600;color:#f85149;">Web Insight AI</span>
    </div>
    <div style="color:#f85149;">${escapeHtml(error)}</div>
    <div style="margin-top:8px;color:#8b949e;font-size:12px;">Make sure Ollama is running at http://localhost:11434</div>
  `;

  insertCardIntoPage(container);
}

function insertCardIntoPage(element: HTMLElement): void {
  const readmeBox = document.querySelector('#readme')
    || document.querySelector('[data-testid="readme"]')
    || document.querySelector('.markdown-body');

  if (readmeBox?.parentElement) {
    readmeBox.parentElement.insertBefore(element, readmeBox);
  } else {
    const main = document.querySelector('main') || document.querySelector('.repository-content');
    main?.prepend(element);
  }
}

function removeExistingCard(): void {
  document.getElementById(CARD_ID)?.remove();
}

function removeLoading(): void {
  document.getElementById(LOADING_ID)?.remove();
}

function injectSpinnerStyle(): void {
  if (document.getElementById('web-insight-ai-styles')) return;

  const style = document.createElement('style');
  style.id = 'web-insight-ai-styles';
  style.textContent = `
    @keyframes webInsightAISpin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    @keyframes webInsightAIBlink {
      50% { opacity: 0; }
    }

    /* Markdown styles scoped to the AI card */
    .web-insight-ai-md { font-size: 14px; word-wrap: break-word; }
    .web-insight-ai-md p { margin: 0 0 8px 0; }
    .web-insight-ai-md p:last-child { margin-bottom: 0; }
    .web-insight-ai-md h1, .web-insight-ai-md h2, .web-insight-ai-md h3,
    .web-insight-ai-md h4, .web-insight-ai-md h5, .web-insight-ai-md h6 {
      margin: 12px 0 6px 0; font-weight: 600; line-height: 1.3;
    }
    .web-insight-ai-md h1 { font-size: 1.4em; }
    .web-insight-ai-md h2 { font-size: 1.25em; }
    .web-insight-ai-md h3 { font-size: 1.1em; }
    .web-insight-ai-md code {
      background: #1a1e24; padding: 1px 5px; border-radius: 4px;
      font-size: 0.9em; font-family: 'Consolas', 'Monaco', 'Courier New', monospace; color: #e6edf3;
    }
    .web-insight-ai-md pre {
      background: #1a1e24; border: 1px solid #30363d; border-radius: 8px;
      padding: 12px; margin: 8px 0; overflow-x: auto;
    }
    .web-insight-ai-md pre code {
      background: none; padding: 0; font-size: 0.85em; line-height: 1.5;
    }
    .web-insight-ai-md ul, .web-insight-ai-md ol {
      margin: 4px 0; padding-left: 20px;
    }
    .web-insight-ai-md ul { list-style: disc; }
    .web-insight-ai-md ol { list-style: decimal; }
    .web-insight-ai-md li { margin: 2px 0; }
    .web-insight-ai-md blockquote {
      border-left: 3px solid #1f6feb; margin: 8px 0; padding: 4px 12px;
      color: #8b949e; background: rgba(31, 111, 235, 0.06); border-radius: 0 4px 4px 0;
    }
    .web-insight-ai-md table { border-collapse: collapse; margin: 8px 0; width: 100%; }
    .web-insight-ai-md th, .web-insight-ai-md td {
      border: 1px solid #30363d; padding: 6px 10px; text-align: left;
    }
    .web-insight-ai-md th { background: #1a1e24; font-weight: 600; }
    .web-insight-ai-md a { color: #58a6ff; text-decoration: none; }
    .web-insight-ai-md a:hover { text-decoration: underline; }
    .web-insight-ai-md hr { border: none; border-top: 1px solid #30363d; margin: 12px 0; }
    .web-insight-ai-md strong { font-weight: 600; }
    .web-insight-ai-md img { max-width: 100%; border-radius: 6px; }
  `;
  document.head.appendChild(style);
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}