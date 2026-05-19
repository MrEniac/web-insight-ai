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
    let running = false;
    let currentRepo: string | null = null;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    const init = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        doAnalyze();
      }, 200);
    };

    const doAnalyze = () => {
      if (running) return;

      const extractor = new GitHubExtractor();
      const data = extractor.extract();
      if (!data) {
        console.warn('[Web Insight AI] Could not extract GitHub data');
        return;
      }

      const repoKey = `${data.repoName}`;
      if (currentRepo === repoKey && document.getElementById('web-insight-ai-github-card')) {
        console.log('[Web Insight AI] Same repo already analyzed, skipping:', repoKey);
        return;
      }

      running = true;
      currentRepo = repoKey;
      console.log('[Web Insight AI] GitHub data extracted:', data);
      renderGitHubCardLoading();

      const { onChunk, onComplete } = renderGitHubCardStream();

      ai.analyzeGitHubStream(data, onChunk)
        .then(() => {
          onComplete();
        })
        .catch((err: Error) => {
          renderGitHubCardError(err.message);
        })
        .finally(() => {
          running = false;
        });
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }

    document.addEventListener('turbo:load', () => {
      currentRepo = null;
      init();
    });

    document.addEventListener('turbolinks:load', () => {
      currentRepo = null;
      init();
    });
  },
});