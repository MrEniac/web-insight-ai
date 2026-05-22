import { useState, useEffect, useRef, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  streaming?: boolean;
  contextBadge?: boolean;
}

interface PageContext {
  title: string;
  url: string;
  text: string;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [pageContext, setPageContext] = useState<PageContext | null>(null);
  const [loadingContext, setLoadingContext] = useState(false);
  const [contextError, setContextError] = useState('');
  const [config, setConfig] = useState<{
    mode: string;
    ollamaUrl: string;
    backendUrl: string;
    selectedModel: string;
    cloudProvider: string;
  }>({ mode: 'local', ollamaUrl: 'http://localhost:11434', backendUrl: 'http://localhost:8080', selectedModel: 'qwen3.5:2b', cloudProvider: 'openai' });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    chrome.storage.local.get(['modelMode', 'ollamaUrl', 'backendUrl', 'selectedModel', 'cloudProvider']).then((stored) => {
      setConfig({
        mode: stored.modelMode || 'local',
        ollamaUrl: stored.ollamaUrl || 'http://localhost:11434',
        backendUrl: stored.backendUrl || 'http://localhost:8080',
        selectedModel: stored.selectedModel || 'qwen3.5:2b',
        cloudProvider: stored.cloudProvider || 'openai',
      });
    });
  }, []);

  async function loadPageContext() {
    setLoadingContext(true);
    setContextError('');
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) {
        setContextError('No active tab found');
        return;
      }

      try {
        const response = await chrome.tabs.sendMessage(tab.id, { type: 'GET_PAGE_CONTENT' });
        if (response?.title && response?.text) {
          setPageContext({ title: response.title, url: response.url || '', text: response.text });
          return;
        }
      } catch {}

      try {
        const results = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => {
            const title = document.title || '';
            const url = window.location.href;
            const body = document.body;
            if (!body) return { title, url, text: '' };
            const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, {
              acceptNode(node) {
                const parent = node.parentElement;
                if (!parent) return NodeFilter.FILTER_REJECT;
                const tag = parent.tagName.toLowerCase();
                if (['script', 'style', 'noscript', 'meta', 'link'].includes(tag)) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
              },
            });
            const parts: string[] = [];
            while (walker.nextNode()) {
              const t = walker.currentNode.textContent?.trim();
              if (t) parts.push(t);
            }
            return { title, url, text: parts.join('\n').slice(0, 10000) };
          },
        });
        const result = results?.[0]?.result as { title: string; url: string; text: string } | undefined;
        if (result?.text) {
          setPageContext({ title: result.title, url: result.url, text: result.text });
          return;
        }
        setContextError('Cannot extract page content');
      } catch {
        setContextError('Cannot access this page. Try refreshing.');
      }
    } finally {
      setLoadingContext(false);
    }
  }

  function clearPageContext() {
    setPageContext(null);
  }

  async function sendMessage() {
    if (!input.trim() || loading) return;

    const userMessage: Message = { role: 'user', content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    const assistantMessage: Message = { role: 'assistant', content: '', streaming: true };
    setMessages((prev) => [...prev, assistantMessage]);

    try {
      const { AIService } = await import('@/services/ai-service');
      const ai = new AIService();

      const chatMessages: { role: 'user' | 'assistant' | 'system'; content: string }[] = [];

      if (pageContext) {
        const contextText = pageContext.text.length > 8000
          ? pageContext.text.slice(0, 8000) + '\n...(内容已截断)'
          : pageContext.text;
        chatMessages.push({
          role: 'system',
          content: `以下是用户当前浏览的网页内容，请在回答时参考这些信息。如果用户的问题与页面内容无关，可以忽略。\n\n标题：${pageContext.title}\nURL：${pageContext.url}\n\n页面内容：\n${contextText}`,
        });
      }

      chatMessages.push(...messages.map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })));
      chatMessages.push({ role: 'user', content: userMessage.content });

      let fullContent = '';
      await ai.chatStream(chatMessages, (chunk) => {
        fullContent += chunk;
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: 'assistant', content: fullContent, streaming: true };
          return updated;
        });
      });
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = { role: 'assistant', content: fullContent, streaming: false };
        return updated;
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = { role: 'assistant', content: `Error: ${errMsg}`, streaming: false };
        return updated;
      });
    } finally {
      setLoading(false);
    }
  }

  function openSettings() {
    chrome.tabs.create({ url: chrome.runtime.getURL('popup.html') });
  }

  if (showSettings) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #30363d', background: '#0d1117', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ color: '#e6edf3', fontWeight: 600 }}>Settings</span>
          <button
            onClick={() => setShowSettings(false)}
            style={{ background: 'none', border: 'none', color: '#8b949e', cursor: 'pointer', fontSize: '18px' }}
          >
            ✕
          </button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px', background: '#161b22', color: '#e6edf3' }}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: '#8b949e' }}>Mode</label>
            <div style={{ fontSize: '14px' }}>{config.mode === 'local' ? 'Local (Ollama)' : config.mode === 'cloud' ? 'Cloud API' : 'Custom API'}</div>
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: '#8b949e' }}>Model</label>
            <div style={{ fontSize: '14px' }}>{config.selectedModel || 'default'}</div>
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: '#8b949e' }}>Backend</label>
            <div style={{ fontSize: '14px' }}>{config.backendUrl}</div>
          </div>
          <p style={{ fontSize: '12px', color: '#8b949e', marginTop: '16px' }}>
            Click the extension icon to open full settings.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid #30363d', background: '#0d1117', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ color: '#e6edf3', fontWeight: 600 }}>Web Insight AI</span>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={openSettings}
            style={{ background: 'none', border: 'none', color: '#8b949e', cursor: 'pointer', fontSize: '16px', padding: '4px' }}
            title="Open Settings"
          >
            ⚙️
          </button>
        </div>
      </div>

      {pageContext && (
        <div style={{ padding: '8px 16px', background: '#0d1117', borderBottom: '1px solid #30363d', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ background: '#1f6feb', color: '#fff', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 600, whiteSpace: 'nowrap' }}>
            📄 {pageContext.title.length > 30 ? pageContext.title.slice(0, 30) + '...' : pageContext.title}
          </span>
          <span style={{ color: '#8b949e', fontSize: '11px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
            {pageContext.text.length > 60 ? pageContext.text.slice(0, 60) + '...' : pageContext.text}
          </span>
          <button
            onClick={clearPageContext}
            style={{ background: 'none', border: 'none', color: '#8b949e', cursor: 'pointer', fontSize: '14px', padding: '0 2px', lineHeight: 1 }}
            title="Remove page context"
          >
            ✕
          </button>
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px', background: '#161b22' }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', color: '#8b949e', marginTop: '40px' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>🤖</div>
            <div style={{ fontSize: '14px' }}>Ask me anything about the current page</div>
            <div style={{ fontSize: '12px', marginTop: '8px', color: '#6e7681' }}>Click 📄 to load page context first</div>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} style={{ marginBottom: '12px', display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={{
              maxWidth: '80%',
              padding: '10px 14px',
              borderRadius: '12px',
              background: msg.role === 'user' ? '#1f6feb' : '#21262d',
              color: '#e6edf3',
              fontSize: '14px',
              lineHeight: '1.5',
              border: msg.role === 'user' ? 'none' : '1px solid #30363d',
            }}>
              {msg.role === 'assistant'
                ? <div className="markdown-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>{msg.streaming ? '▍' : ''}</div>
                : <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
              }
            </div>
          </div>
        ))}
        {loading && messages[messages.length - 1]?.content === '' && (
          <div style={{ color: '#8b949e', fontSize: '13px' }}>AI is thinking...</div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div style={{ padding: '12px', borderTop: '1px solid #30363d', background: '#0d1117' }}>
        <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
          <button
            onClick={loadPageContext}
            disabled={loadingContext || loading}
            style={{
              display: 'flex', alignItems: 'center', gap: '4px',
              padding: '4px 10px',
              background: pageContext ? '#1f6feb22' : '#21262d',
              border: pageContext ? '1px solid #1f6feb' : '1px solid #30363d',
              borderRadius: '6px',
              color: pageContext ? '#58a6ff' : '#8b949e',
              fontSize: '12px',
              cursor: loadingContext ? 'wait' : 'pointer',
              opacity: loadingContext ? 0.6 : 1,
              transition: 'all 0.15s',
            }}
            title={pageContext ? 'Page context loaded — click to reload' : 'Load current page content'}
          >
            📄 {loadingContext ? 'Loading...' : pageContext ? '✓ Page loaded' : 'Read page'}
          </button>
          {pageContext && (
            <button
              onClick={clearPageContext}
              style={{
                padding: '4px 8px',
                background: '#21262d',
                border: '1px solid #30363d',
                borderRadius: '6px',
                color: '#8b949e',
                fontSize: '11px',
                cursor: 'pointer',
              }}
            >
              Clear
            </button>
          )}
          {contextError && (
            <span style={{ color: '#f85149', fontSize: '11px', lineHeight: '1.3' }}>{contextError}</span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            placeholder={pageContext ? 'Ask about this page...' : 'Type a message...'}
            style={{
              flex: 1,
              padding: '8px 12px',
              background: '#21262d',
              border: '1px solid #30363d',
              borderRadius: '6px',
              color: '#e6edf3',
              fontSize: '14px',
              outline: 'none',
            }}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            style={{
              padding: '8px 16px',
              background: loading || !input.trim() ? '#21262d' : '#1f6feb',
              color: loading || !input.trim() ? '#6e7681' : '#fff',
              border: 'none',
              borderRadius: '6px',
              fontSize: '14px',
              cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
            }}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}