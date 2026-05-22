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

    chrome.storage.local.set({
      modelMode: 'local',
      ollamaUrl: 'http://localhost:11434',
      backendUrl: 'http://localhost:8080',
      selectedModel: 'qwen3.5:2b',
    });
  });

  chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'ai-summary' && tab?.id) {
      chrome.tabs.sendMessage(tab.id, { type: 'AI_SUMMARY_REQUEST' });
    }

    if (info.menuItemId === 'ai-chat' && tab?.id) {
      chrome.sidePanel.open({ tabId: tab.id }).catch(() => {});
    }
  });

  chrome.commands.onCommand.addListener((command, tab) => {
    if (command === 'ai-summary' && tab?.id) {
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
  });
});