export default defineBackground(() => {
  console.log('[Web Insight AI] Background service worker started');

  chrome.sidePanel.setPanelBehavior?.({ openPanelOnActionClick: false }).catch(() => {});

  chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
      id: 'ai-summary',
      title: 'AI Summary',
      contexts: ['page', 'selection'],
    });

    chrome.contextMenus.create({
      id: 'ai-chat',
      title: 'Open AI Chat',
      contexts: ['page'],
    });

    chrome.contextMenus.create({
      id: 'detect-ads',
      title: 'Detect Ads',
      contexts: ['page'],
    });

    chrome.contextMenus.create({
      id: 'mark-as-ad',
      title: 'Mark as Ad',
      contexts: ['page', 'link', 'image', 'video'],
    });

    chrome.storage.local.set({
      modelMode: 'local',
      ollamaUrl: 'http://localhost:11434',
      backendUrl: 'http://localhost:8080',
      selectedModel: 'qwen3.5:2b',
    });
  });

  chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    const settings = await chrome.storage.local.get(['featureSummary', 'featureAdDetector']);

    if (info.menuItemId === 'ai-summary' && tab?.id) {
      if (settings.featureSummary === false) return;
      chrome.tabs.sendMessage(tab.id, { type: 'AI_SUMMARY_REQUEST' });
    }

    if (info.menuItemId === 'ai-chat' && tab?.id) {
      chrome.sidePanel.open({ tabId: tab.id }).catch(() => {});
    }

    if (info.menuItemId === 'detect-ads' && tab?.id) {
      if (settings.featureAdDetector === false) return;
      chrome.sidePanel.open({ tabId: tab.id }).then(() => {
        setTimeout(() => {
          chrome.tabs.sendMessage(tab.id, { type: 'AD_SCAN', useAI: false }).catch(() => {});
        }, 500);
      }).catch(() => {});
    }

    if (info.menuItemId === 'mark-as-ad' && tab?.id) {
      if (settings.featureAdDetector === false) return;
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          if ((window as any).__webInsightPicker) return;

          const overlay = document.createElement('div');
          overlay.style.cssText = `
            position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483646;
            background:rgba(0,0,0,0.3);cursor:crosshair;
            display:flex;align-items:flex-start;justify-content:center;
            padding-top:60px;pointer-events:auto;
          `;

          const tip = document.createElement('div');
          tip.style.cssText = `
            background:rgba(30,41,59,0.95);color:#fff;padding:12px 24px;
            border-radius:8px;font-size:14px;font-weight:500;
            font-family:-apple-system,BlinkMacSystemFont,sans-serif;
            box-shadow:0 4px 12px rgba(0,0,0,0.3);pointer-events:none;
          `;
          tip.textContent = '👆 Click the element you want to mark as ad · Press Esc to cancel';
          overlay.appendChild(tip);
          document.documentElement.appendChild(overlay);

          let hoveredEl: HTMLElement | null = null;
          const origOutlines = new WeakMap<HTMLElement, string>();

          function buildSelector(el: HTMLElement): string {
            if (el.id) return '#' + CSS.escape(el.id);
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
                path = buildSelector(parent as HTMLElement) + ' > ' + path + ':nth-of-type(' + idx + ')';
              } else {
                path = buildSelector(parent as HTMLElement) + ' > ' + path;
              }
            }
            return path;
          }

          function mouseMoveHandler(e: MouseEvent) {
            const target = e.target as HTMLElement;
            if (target === overlay || overlay.contains(target)) return;
            if (hoveredEl && hoveredEl !== target) {
              const orig = origOutlines.get(hoveredEl) ?? '';
              hoveredEl.style.outline = orig;
            }
            hoveredEl = target;
            if (!origOutlines.has(target)) {
              origOutlines.set(target, target.style.outline);
            }
            target.style.outline = '3px solid #ef4444';
            target.style.outlineOffset = '-2px';
          }

          function clickHandler(e: MouseEvent) {
            e.preventDefault();
            e.stopPropagation();
            const target = e.target as HTMLElement;
            if (target === overlay) return;

            const selector = buildSelector(target);
            const tag = target.tagName.toLowerCase();
            const reason = 'User marked: <' + tag + '>' + (target.id ? '#' + target.id : '') + (target.className && typeof target.className === 'string' ? '.' + target.className.trim().split(/\s+/).slice(0, 2).join('.') : '');

            if (hoveredEl) {
              const orig = origOutlines.get(hoveredEl) ?? '';
              hoveredEl.style.outline = orig;
            }

            overlay.remove();
            document.removeEventListener('mousemove', mouseMoveHandler, true);
            document.removeEventListener('keydown', escHandler, true);
            (window as any).__webInsightPicker = false;

            chrome.runtime.sendMessage({ type: 'AD_MARK', selector, reason });
          }

          function escHandler(e: KeyboardEvent) {
            if (e.key === 'Escape') {
              if (hoveredEl) {
                const orig = origOutlines.get(hoveredEl) ?? '';
                hoveredEl.style.outline = orig;
              }
              overlay.remove();
              document.removeEventListener('mousemove', mouseMoveHandler, true);
              document.removeEventListener('keydown', escHandler, true);
              (window as any).__webInsightPicker = false;
            }
          }

          (window as any).__webInsightPicker = true;
          document.addEventListener('mousemove', mouseMoveHandler, true);
          overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
              escHandler(new KeyboardEvent('keydown', { key: 'Escape' }));
            }
          });
          document.addEventListener('click', clickHandler, true);
          document.addEventListener('keydown', escHandler, true);
        },
      }).catch(() => {});
    }
  });

  chrome.commands.onCommand.addListener(async (command, tab) => {
    const settings = await chrome.storage.local.get('featureSummary');
    if (command === 'ai-summary' && tab?.id) {
      if (settings.featureSummary === false) return;
      chrome.tabs.sendMessage(tab.id, { type: 'AI_SUMMARY_REQUEST' });
    }
  });

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'GET_PAGE_CONTENT') {
      chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
        if (!tab?.id) {
          sendResponse({ error: 'No active tab' });
          return;
        }
        chrome.tabs.sendMessage(tab.id, { type: 'GET_PAGE_CONTENT' }).then((response) => {
          sendResponse(response);
        }).catch(() => {
          sendResponse({ error: 'Content script not available on this page' });
        });
      });
      return true;
    }

    const adMessages = ['AD_SCAN', 'AD_HIDE', 'AD_LABEL', 'AD_RESTORE_ALL', 'AD_RESTORE_SELECTORS', 'AD_MARK', 'AD_UNMARK'];
    if (adMessages.includes(message.type)) {
      chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
        if (!tab?.id) {
          sendResponse({ error: 'No active tab' });
          return;
        }
        chrome.tabs.sendMessage(tab.id, message).then((response) => {
          sendResponse(response);
        }).catch(() => {
          sendResponse({ error: 'Content script not available on this page' });
        });
      });
      return true;
    }
  });
});