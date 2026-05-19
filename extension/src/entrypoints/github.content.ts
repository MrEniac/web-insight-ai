export default defineContentScript({
  matches: ['https://github.com/*'],
  async main() {
    console.log('[Web Insight AI] Content script loaded for GitHub');

    const [{ GitHubExtractor }, { renderGitHubCardLoading, renderGitHubCardStream, renderGitHubCardError }, { AIService }] =
      await Promise.all([
        import('@/services/github-extractor'),
        import('@/components/GitHubCard/render'),
        import('@/services/ai-service'),
      ]);

    const ai = new AIService();

    const init = () => {
      if (window.__webInsightAIInjected) return;
      window.__webInsightAIInjected = true;

      const extractor = new GitHubExtractor();
      const data = extractor.extract();
      if (!data) {
        console.warn('[Web Insight AI] Could not extract GitHub data');
        return;
      }

      console.log('[Web Insight AI] GitHub data extracted:', data);
      renderGitHubCardLoading();

      const { onChunk, onComplete } = renderGitHubCardStream();

      ai.analyzeGitHubStream(data, onChunk)
        .then(() => {
          onComplete();
        })
        .catch((err: Error) => {
          renderGitHubCardError(err.message);
        });
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }

    document.addEventListener('turbo:load', () => {
      window.__webInsightAIInjected = false;
      init();
    });

    document.addEventListener('turbolinks:load', () => {
      window.__webInsightAIInjected = false;
      init();
    });
  },
});