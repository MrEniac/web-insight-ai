import '@/assets/main.css';

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  async main() {
    console.log('[Web Insight AI] Summary content script loaded');

    const settings = await chrome.storage.local.get('featureSummary');
    if (settings.featureSummary === false) {
      console.log('[Web Insight AI] Summary feature disabled by user');
      return;
    }

    const [{ ReadabilityService }, { AIService }, { showSummaryStreamPanel, showSummaryPanel }] = await Promise.all([
      import('@/services/readability'),
      import('@/services/ai-service'),
      import('@/components/SummaryPanel/render'),
    ]);

    let summarizing = false;

    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      try {
        if (!chrome.runtime?.id) {
          sendResponse({ error: 'Extension context invalidated' });
          return;
        }
      } catch {
        sendResponse({ error: 'Extension context invalidated' });
        return;
      }

      if (message.type === 'AI_SUMMARY_REQUEST') {
        triggerSummary();
      }

      if (message.type === 'GET_PAGE_CONTENT') {
        const content = ReadabilityService.extract(document);
        if (content) {
          sendResponse({ title: content.title, url: content.url, text: content.text });
        } else {
          sendResponse({ title: document.title || '', url: window.location.href, text: document.body?.innerText?.slice(0, 8000) || '' });
        }
        return true;
      }
    });

    async function triggerSummary() {
      if (summarizing) return;
      summarizing = true;

      const content = ReadabilityService.extract(document);
      if (!content) {
        console.warn('[Web Insight AI] Could not extract page content');
        summarizing = false;
        return;
      }

      const { onChunk, onComplete } = showSummaryStreamPanel(content.title);
      const ai = new AIService();

      try {
        await ai.summarizeStream(content, onChunk);
        onComplete();
      } catch {
        try {
          const result = await ai.summarize(content);
          showSummaryPanel({ title: content.title, summary: result });
        } catch (err) {
          console.error('[Web Insight AI] Summary error:', err);
        }
      } finally {
        summarizing = false;
      }
    }
  },
});