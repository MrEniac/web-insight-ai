export interface AiConfig {
  mode: 'local' | 'cloud' | 'custom';
  ollamaUrl: string;
  backendUrl: string;
  cloudApiKey: string;
  cloudProvider: string;
  customApiUrl: string;
  customApiKey: string;
  selectedModel: string;
}

export interface AnalyzeRequest {
  type: 'github' | 'summary' | 'search' | 'chat';
  data: Record<string, unknown>;
  stream?: boolean;
  provider?: string;
  model?: string;
  apiKey?: string;
  apiUrl?: string;
  messages?: ChatMessage[];
  prompt?: string;
}

export interface AnalyzeResponse {
  success: boolean;
  result?: string;
  error?: string;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

const DEFAULT_CONFIG: AiConfig = {
  mode: 'local',
  ollamaUrl: 'http://localhost:11434',
  backendUrl: 'http://localhost:8080',
  cloudApiKey: '',
  cloudProvider: 'openai',
  customApiUrl: '',
  customApiKey: '',
  selectedModel: 'qwen3.5:2b',
};

export class AIService {
  private config: AiConfig = DEFAULT_CONFIG;
  private configLoaded = false;
  private configLoading: Promise<AiConfig> | null = null;
  private pendingRequests: Map<string, Promise<string>> = new Map();

  async loadConfig(force = false): Promise<AiConfig> {
    if (this.configLoaded && !force) return this.config;
    if (this.configLoading && !force) return this.configLoading;

    try {
      if (!chrome.runtime?.id) {
        this.configLoaded = true;
        return this.config;
      }
    } catch {
      this.configLoaded = true;
      return this.config;
    }

    this.configLoading = chrome.storage.local.get([
      'modelMode', 'ollamaUrl', 'backendUrl',
      'cloudApiKey', 'cloudProvider',
      'customApiUrl', 'customApiKey', 'selectedModel',
    ]).then((stored) => {
      this.config = {
        mode: stored.modelMode || DEFAULT_CONFIG.mode,
        ollamaUrl: stored.ollamaUrl || DEFAULT_CONFIG.ollamaUrl,
        backendUrl: stored.backendUrl || DEFAULT_CONFIG.backendUrl,
        cloudApiKey: stored.cloudApiKey || '',
        cloudProvider: stored.cloudProvider || 'openai',
        customApiUrl: stored.customApiUrl || '',
        customApiKey: stored.customApiKey || '',
        selectedModel: stored.selectedModel || '',
      };
      this.configLoaded = true;
      this.configLoading = null;
      return this.config;
    }).catch(() => {
      this.configLoaded = true;
      this.configLoading = null;
      return this.config;
    });

    return this.configLoading;
  }

  private requestKey(type: string, data: string): string {
    return `${type}:${data.slice(0, 200)}`;
  }

  async analyzeGitHub(data: Record<string, unknown>): Promise<string> {
    await this.loadConfig();
    const prompt = this.buildGitHubPrompt(data);
    const key = this.requestKey('github', prompt);

    const pending = this.pendingRequests.get(key);
    if (pending) return pending;

    const promise = (async () => {
      try {
        if (this.config.mode === 'local') {
          return this.callOllamaChat([{ role: 'user', content: prompt }]);
        }
        return this.callBackend({ type: 'github', data: { prompt, ...data } });
      } finally {
        this.pendingRequests.delete(key);
      }
    })();

    this.pendingRequests.set(key, promise);
    return promise;
  }

  async analyzeGitHubStream(
    data: Record<string, unknown>,
    onChunk: (text: string) => void,
  ): Promise<void> {
    await this.loadConfig();
    const prompt = this.buildGitHubPrompt(data);

    if (this.config.mode === 'local') {
      await this.callOllamaChatStream([
        { role: 'user', content: prompt },
      ], onChunk);
    } else {
      await this.callBackendStream({ type: 'github', data: { prompt, ...data } }, onChunk);
    }
  }

  async summarize(content: { title: string; text: string }): Promise<string> {
    await this.loadConfig();
    const prompt = `请对以下文章内容进行总结，提取核心要点：\n\n标题：${content.title}\n\n内容：${content.text}`;
    const key = this.requestKey('summary', prompt);

    const pending = this.pendingRequests.get(key);
    if (pending) return pending;

    const promise = (async () => {
      try {
        if (this.config.mode === 'local') {
          return this.callOllamaChat([{ role: 'user', content: prompt }]);
        }
        return this.callBackend({ type: 'summary', data: { prompt, ...content } });
      } finally {
        this.pendingRequests.delete(key);
      }
    })();

    this.pendingRequests.set(key, promise);
    return promise;
  }

  async summarizeStream(
    content: { title: string; text: string },
    onChunk: (text: string) => void,
  ): Promise<void> {
    await this.loadConfig();
    const prompt = `请对以下文章内容进行总结，提取核心要点：\n\n标题：${content.title}\n\n内容：${content.text}`;

    if (this.config.mode === 'local') {
      await this.callOllamaChatStream([
        { role: 'user', content: prompt },
      ], onChunk);
    } else {
      await this.callBackendStream({ type: 'summary', data: { prompt, ...content } }, onChunk);
    }
  }

  async chat(messages: ChatMessage[]): Promise<string> {
    await this.loadConfig();

    if (this.config.mode === 'local') {
      return this.callOllamaChat(messages);
    }
    return this.callBackendChat(messages);
  }

  async chatStream(
    messages: ChatMessage[],
    onChunk: (text: string) => void,
  ): Promise<void> {
    await this.loadConfig();

    if (this.config.mode === 'local') {
      await this.callOllamaChatStream(messages, onChunk);
    } else {
      await this.callBackendChatStream(messages, onChunk);
    }
  }

private buildGitHubPrompt(data: Record<string, unknown>): string {
    return `你是一个GitHub项目分析助手。请根据以下信息分析：
 1. 项目类型
 2. 技术栈
 3. 学习难度（Beginner/Intermediate/Advanced）
 4. 是否适合新手
 5. 项目主要用途
 6. 项目活跃度评估

 项目名称：${data.repoName || ''}
 Star数：${data.stars || 0}
 语言：${data.language || ''}
 Fork数：${data.forks || 0}
 Issue数：${data.issues || 0}

 README内容：
 ${(data.readme as string)?.slice(0, 8000) || '无README'}`;
  }

  private async callOllamaChat(messages: ChatMessage[]): Promise<string> {
    const model = this.config.selectedModel || 'qwen3.5:2b';
    const response = await fetch(`${this.config.ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, think: false, stream: false }),
    });

    if (!response.ok) {
      throw new Error(`Ollama chat request failed: ${response.status}`);
    }

    const data = await response.json();
    return data.message?.content || '';
  }

  private async callOllamaChatStream(
    messages: ChatMessage[],
    onChunk: (text: string) => void,
  ): Promise<void> {
    const model = this.config.selectedModel || 'qwen3.5:2b';
    const response = await fetch(`${this.config.ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, think: false, stream: true }),
    });

    if (!response.ok) {
      throw new Error(`Ollama chat stream request failed: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');

    const decoder = new TextDecoder();
    let buffer = '';

    const processLine = (line: string) => {
      if (!line.trim()) return;
      try {
        const json = JSON.parse(line);
        if (json.done) return;
        if (json.message?.content && json.message?.role !== 'thinking') {
          onChunk(json.message.content);
        }
      } catch {
        // skip malformed lines
      }
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) processLine(line);
    }

    if (buffer.trim()) processLine(buffer.trim());
  }

  private getAuthProvider(): { provider: string; model: string; apiKey: string; apiUrl: string } {
    if (this.config.mode === 'cloud') {
      return {
        provider: this.config.cloudProvider,
        model: '',
        apiKey: this.config.cloudApiKey,
        apiUrl: '',
      };
    }
    if (this.config.mode === 'custom') {
      return {
        provider: 'custom',
        model: '',
        apiKey: this.config.customApiKey,
        apiUrl: this.config.customApiUrl,
      };
    }
return { provider: 'ollama', model: this.config.selectedModel, apiKey: '', apiUrl: '' };
  }

  private async callBackend(request: AnalyzeRequest): Promise<string> {
    const auth = this.getAuthProvider();
    const enriched = { ...request, provider: auth.provider, model: auth.model, apiKey: auth.apiKey, apiUrl: auth.apiUrl };
    const response = await fetch(`${this.config.backendUrl}/api/ai/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(enriched),
    });

    if (!response.ok) {
      throw new Error(`Backend request failed: ${response.status}`);
    }

    const data = await response.json();
    return data.result;
  }

  private async callBackendStream(
    request: AnalyzeRequest,
    onChunk: (text: string) => void,
  ): Promise<void> {
    const auth = this.getAuthProvider();
    const enriched = { ...request, stream: true, provider: auth.provider, model: auth.model, apiKey: auth.apiKey, apiUrl: auth.apiUrl };
    const response = await fetch(`${this.config.backendUrl}/api/ai/analyze/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(enriched),
    });

    if (!response.ok) {
      throw new Error(`Backend stream request failed: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');

    const decoder = new TextDecoder();
    let buffer = '';

    const processLine = (line: string) => {
      if (!line.startsWith('data:')) return;
      const data = line.startsWith('data: ') ? line.slice(6) : line.slice(5);
      if (data === '[DONE]') return;
      try {
        const json = JSON.parse(data);
        if (json.content) onChunk(json.content);
      } catch {
        if (data.trim()) onChunk(data);
      }
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) processLine(line);
    }

    if (buffer.trim()) processLine(buffer.trim());
  }

  private async callBackendChat(messages: ChatMessage[]): Promise<string> {
    const auth = this.getAuthProvider();
    const response = await fetch(`${this.config.backendUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, provider: auth.provider, model: auth.model, apiKey: auth.apiKey, apiUrl: auth.apiUrl }),
    });

    if (!response.ok) {
      throw new Error(`Backend chat request failed: ${response.status}`);
    }

    const data = await response.json();
    return data.result;
  }

  private async callBackendChatStream(
    messages: ChatMessage[],
    onChunk: (text: string) => void,
  ): Promise<void> {
    const auth = this.getAuthProvider();
    const response = await fetch(`${this.config.backendUrl}/api/ai/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, provider: auth.provider, model: auth.model, apiKey: auth.apiKey, apiUrl: auth.apiUrl }),
    });

    if (!response.ok) {
      throw new Error(`Backend stream request failed: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');

    const decoder = new TextDecoder();
    let buffer = '';

    const processLine = (line: string) => {
      if (!line.startsWith('data:')) return;
      const data = line.startsWith('data: ') ? line.slice(6) : line.slice(5);
      if (data === '[DONE]') return;
      try {
        const json = JSON.parse(data);
        if (json.content) onChunk(json.content);
      } catch {
        if (data.trim()) onChunk(data);
      }
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) processLine(line);
    }

    if (buffer.trim()) processLine(buffer.trim());
  }

  async checkOllamaStatus(): Promise<{ available: boolean; models: string[] }> {
    try {
      const response = await fetch(`${this.config.ollamaUrl}/api/tags`);
      if (!response.ok) return { available: false, models: [] };
      const data = await response.json();
      return {
        available: true,
        models: data.models?.map((m: { name: string }) => m.name) || [],
      };
    } catch {
      return { available: false, models: [] };
    }
  }
}