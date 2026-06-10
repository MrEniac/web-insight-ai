export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  async main() {
    console.log('[Web Insight AI] Ad detector content script loaded');

    const settings = await chrome.storage.local.get('featureAdDetector');
    if (settings.featureAdDetector === false) {
      console.log('[Web Insight AI] Ad detector disabled by user');
      return;
    }

    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      try {
        if (!chrome.runtime?.id) {
          sendResponse({ error: 'Extension context invalidated' });
          return false;
        }
      } catch {
        sendResponse({ error: 'Extension context invalidated' });
        return false;
      }

      if (message.type === 'AD_SCAN') {
        handleAdScan(message.useAI, sendResponse);
        return true;
      }

      if (message.type === 'AD_HIDE') {
        handleAdHide(message.selectors, sendResponse);
        return true;
      }

      if (message.type === 'AD_LABEL') {
        handleAdLabel(message.selectors, sendResponse);
        return true;
      }

      if (message.type === 'AD_RESTORE_ALL') {
        handleAdRestoreAll(sendResponse);
        return true;
      }

      if (message.type === 'AD_RESTORE_SELECTORS') {
        handleAdRestoreSelectors(message.selectors, sendResponse);
        return true;
      }

      if (message.type === 'AD_MARK') {
        handleAdMark(message.selector, message.reason, sendResponse);
        return true;
      }

      if (message.type === 'AD_UNMARK') {
        handleAdUnmark(message.selector, sendResponse);
        return true;
      }
    });

    async function handleAdScan(useAI: boolean, sendResponse: (response: any) => void) {
      try {
        const { scanAds } = await import('@/services/ad-detector');
        let results = scanAds();

        if (useAI && results.length > 0) {
          try {
            const { AIService } = await import('@/services/ai-service');
            const ai = new AIService();
            await ai.loadConfig();

            const topCandidates = results.slice(0, 20).map((r, i) => ({
              index: i,
              selector: r.selector,
              reason: r.reason,
              confidence: r.confidence,
              snippet: r.snippet.slice(0, 200),
            }));

            const prompt = `Analyze these suspected ad elements on a webpage. For each one, determine if it is actually an advertisement. Respond with a JSON array where each entry has "index" (number) and "isAd" (true/false) and "adjustedConfidence" (0-100). Be strict - only mark something as an ad if you're confident.

Suspected elements:
${JSON.stringify(topCandidates, null, 2)}

Respond with ONLY the JSON array, no other text:
[{"index": 0, "isAd": true, "adjustedConfidence": 95}, ...]`;

            let fullResponse = '';
            await ai.chatStream(
              [{ role: 'user', content: prompt }],
              (chunk) => { fullResponse += chunk; },
            );

            try {
              const jsonMatch = fullResponse.match(/\[[\s\S]*\]/);
              if (jsonMatch) {
                const aiResults = JSON.parse(jsonMatch[0]) as Array<{ index: number; isAd: boolean; adjustedConfidence?: number }>;
                const aiMap = new Map(aiResults.map(r => [r.index, r]));

                results = results.map((r, i) => {
                  if (i < topCandidates.length) {
                    const aiResult = aiMap.get(i);
                    if (aiResult) {
                      if (!aiResult.isAd) {
                        return { ...r, confidence: Math.min(r.confidence, 25) };
                      }
                      if (aiResult.adjustedConfidence) {
                        const aiWeight = 0.5;
                        return { ...r, confidence: Math.round(r.confidence * (1 - aiWeight) + aiResult.adjustedConfidence * aiWeight) };
                      }
                    }
                  }
                  return r;
                });
              }
            } catch (parseErr) {
              console.warn('[Web Insight AI] AI ad analysis parse error:', parseErr);
            }
          } catch (aiErr) {
            console.warn('[Web Insight AI] AI ad analysis failed, using rule-based results:', aiErr);
          }
        }

        sendResponse({ success: true, ads: results });
      } catch (err) {
        sendResponse({ success: false, error: String(err) });
      }
    }

    async function handleAdHide(selectors: string[], sendResponse: (response: any) => void) {
      try {
        const { applyHiding } = await import('@/services/ad-detector');
        const count = applyHiding(selectors);
        sendResponse({ success: true, hiddenCount: count });
      } catch (err) {
        sendResponse({ success: false, error: String(err) });
      }
    }

    async function handleAdLabel(selectors: string[], sendResponse: (response: any) => void) {
      try {
        const { applyLabels } = await import('@/services/ad-detector');
        const count = applyLabels(selectors);
        sendResponse({ success: true, labeledCount: count });
      } catch (err) {
        sendResponse({ success: false, error: String(err) });
      }
    }

    async function handleAdRestoreAll(sendResponse: (response: any) => void) {
      try {
        const { restoreAds } = await import('@/services/ad-detector');
        const count = restoreAds();
        sendResponse({ success: true, restoredCount: count });
      } catch (err) {
        sendResponse({ success: false, error: String(err) });
      }
    }

    async function handleAdRestoreSelectors(selectors: string[], sendResponse: (response: any) => void) {
      try {
        const { restoreBySelectors } = await import('@/services/ad-detector');
        const count = restoreBySelectors(selectors);
        sendResponse({ success: true, restoredCount: count });
      } catch (err) {
        sendResponse({ success: false, error: String(err) });
      }
    }

    async function handleAdMark(selector: string, reason: string, sendResponse: (response: any) => void) {
      try {
        const { markAdElement } = await import('@/services/ad-detector');
        const result = markAdElement(selector, reason);
        if (result) {
          sendResponse({ success: true, ad: result });
        } else {
          sendResponse({ success: false, error: 'Element not found or already marked' });
        }
      } catch (err) {
        sendResponse({ success: false, error: String(err) });
      }
    }

    async function handleAdUnmark(selector: string, sendResponse: (response: any) => void) {
      try {
        const { restoreBySelectors } = await import('@/services/ad-detector');
        const count = restoreBySelectors([selector]);
        const host = window.location.hostname + window.location.pathname;
        chrome.storage.local.get('userMarkedAds', (data) => {
          const ads: Array<{ selector: string; reason: string; host: string }> = data.userMarkedAds || [];
          const filtered = ads.filter(a => !(a.selector === selector && a.host === host));
          chrome.storage.local.set({ userMarkedAds: filtered });
        });
        sendResponse({ success: true, restoredCount: count });
      } catch (err) {
        sendResponse({ success: false, error: String(err) });
      }
    }

    async function applyUserMarkedAds() {
      try {
        const s = await chrome.storage.local.get(['featureAdDetector', 'userMarkedAds']);
        if (s.featureAdDetector === false) return;
        const host = window.location.hostname + window.location.pathname;
        const ads: Array<{ selector: string; reason: string; host: string }> = s.userMarkedAds || [];
        const siteAds = ads.filter(a => a.host === host);
        if (siteAds.length > 0) {
          const { markAdElement } = await import('@/services/ad-detector');
          for (const ad of siteAds) {
            markAdElement(ad.selector, ad.reason);
          }
        }
      } catch (e) {
        console.warn('[Web Insight AI] Failed to apply user-marked ads:', e);
      }
    }

    applyUserMarkedAds();
  },
});