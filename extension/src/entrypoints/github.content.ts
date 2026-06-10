export default defineContentScript({
  matches: ['https://github.com/*'],
  async main() {
    console.log('[Web Insight AI] Content script loaded for GitHub');

    const settings = await chrome.storage.local.get('featureGitHub');
    if (settings.featureGitHub === false) {
      console.log('[Web Insight AI] GitHub analysis disabled by user');
      return;
    }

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

    function isRepoPage(): boolean {
      const path = window.location.pathname;
      const parts = path.split('/').filter(Boolean);
      if (parts.length < 2) return false;
      const segment2 = parts[1];
      const subPages = ['issues', 'pulls', 'discussions', 'actions', 'wiki', 'settings', 'security', 'pulse', 'graphs', 'contributors', 'releases', 'tags', 'branches', 'stargazers', 'watchers', 'forks', 'commit', 'tree', 'blob', 'find', 'search', 'notifications', 'marketplace', 'organizations', 'explore', 'trending', 'topics', 'events', 'sponsors', 'new', 'login', 'signup', ' pricing', 'features', 'enterprise', 'team', 'customer-stories', 'opensource'];
      if (subPages.includes(parts[0].toLowerCase())) return false;
      if (parts.length >= 3 && subPages.includes(parts[2]?.toLowerCase())) return true;
      if (parts.length === 2) return /^[a-zA-Z0-9._-]+$/.test(parts[0]) && /^[a-zA-Z0-9._-]+$/.test(parts[1]);
      return true;
    }

    const init = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        doAnalyze();
      }, 200);
    };

    const doAnalyze = () => {
      if (running) return;

      if (!isRepoPage()) {
        console.log('[Web Insight AI] Not a repository page, skipping GitHub analysis');
        return;
      }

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