import { useState, useEffect } from 'react';
import type { AiConfig } from '@/services/ai-service';
import { AIService } from '@/services/ai-service';
import { t, type TranslationKey } from '@/services/i18n';

type ModelMode = 'local' | 'cloud' | 'custom';
type Lang = 'en' | 'zh';

interface ProviderConfigDto {
  providerName: string;
  apiUrl: string;
  modelName: string;
  encryptedApiKey: string;
  enabled: boolean;
}

export default function App() {
  const [lang, setLang] = useState<Lang>('en');
  const [config, setConfig] = useState<AiConfig>({
    mode: 'local',
    ollamaUrl: 'http://localhost:11434',
    backendUrl: 'http://localhost:8080',
    cloudApiKey: '',
    cloudProvider: 'openai',
    customApiUrl: '',
    customApiKey: '',
    selectedModel: '',
  });
  const [ollamaStatus, setOllamaStatus] = useState<{ available: boolean; models: string[] }>({ available: false, models: [] });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [cloudModel, setCloudModel] = useState('');
  const [adUseAI, setAdUseAI] = useState(false);
  const [adAutoHide, setAdAutoHide] = useState(true);
  const [featureGitHub, setFeatureGitHub] = useState(true);
  const [featureSearch, setFeatureSearch] = useState(true);
  const [featureSummary, setFeatureSummary] = useState(true);
  const [featureAdDetector, setFeatureAdDetector] = useState(true);
  const [customModel, setCustomModel] = useState('');

  useEffect(() => {
    chrome.storage.local.get(['lang', 'adUseAI', 'adAutoHide', 'featureGitHub', 'featureSearch', 'featureSummary', 'featureAdDetector']).then((s) => {
      if (s.lang === 'zh' || s.lang === 'en') setLang(s.lang);
      if (s.adUseAI !== undefined) setAdUseAI(s.adUseAI);
      if (s.adAutoHide !== undefined) setAdAutoHide(s.adAutoHide);
      if (s.featureGitHub !== undefined) setFeatureGitHub(s.featureGitHub);
      if (s.featureSearch !== undefined) setFeatureSearch(s.featureSearch);
      if (s.featureSummary !== undefined) setFeatureSummary(s.featureSummary);
      if (s.featureAdDetector !== undefined) setFeatureAdDetector(s.featureAdDetector);
    });
    loadConfig();
  }, []);

  async function loadConfig() {
    const ai = new AIService();
    const cfg = await ai.loadConfig();
    setConfig(cfg);
    checkOllama(cfg.ollamaUrl);
  }

  async function checkOllama(url?: string) {
    const ai = new AIService();
    ai['config'] = { ...config, ollamaUrl: url || config.ollamaUrl };
    const status = await ai.checkOllamaStatus();
    setOllamaStatus(status);
  }

  async function saveConfig() {
    setSaving(true);
    setMessage(null);
    try {
      await chrome.storage.local.set({
        modelMode: config.mode,
        ollamaUrl: config.ollamaUrl,
        backendUrl: config.backendUrl,
        cloudApiKey: config.cloudApiKey,
        cloudProvider: config.cloudProvider,
        customApiUrl: config.customApiUrl,
        customApiKey: config.customApiKey,
        selectedModel: config.selectedModel,
        adUseAI,
        adAutoHide,
        lang,
        featureGitHub,
        featureSearch,
        featureSummary,
        featureAdDetector,
      });

      if (config.mode === 'cloud' && config.cloudApiKey) {
        await saveProviderToBackend({ providerName: config.cloudProvider, apiUrl: '', modelName: cloudModel, encryptedApiKey: config.cloudApiKey, enabled: true });
      }

      if (config.mode === 'custom' && config.customApiKey) {
        await saveProviderToBackend({ providerName: 'custom', apiUrl: config.customApiUrl, modelName: customModel, encryptedApiKey: config.customApiKey, enabled: true });
      }

      setMessage({ type: 'success', text: t('saved', lang) });
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message || t('saveFailed', lang) });
    }
    setSaving(false);
  }

  async function saveProviderToBackend(dto: ProviderConfigDto) {
    const existing = await fetch(`${config.backendUrl}/api/settings/providers/${dto.providerName}`).catch(() => null);
    const isUpdate = existing && existing.ok;
    const url = `${config.backendUrl}/api/settings/providers${isUpdate ? `/${dto.providerName}` : ''}`;
    const method = isUpdate ? 'PUT' : 'POST';
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dto) });
  }

  const cloudProviders = [
    { value: 'openai', label: 'OpenAI', defaultModel: 'gpt-4o-mini' },
    { value: 'deepseek', label: 'DeepSeek', defaultModel: 'deepseek-chat' },
    { value: 'qwen', label: lang === 'zh' ? '通义千问' : 'Qwen (Tongyi)', defaultModel: 'qwen-plus' },
    { value: 'siliconflow', label: lang === 'zh' ? '硅基流动' : 'SiliconFlow', defaultModel: 'Qwen/Qwen2.5-7B-Instruct' },
  ];

  function changeLanguage(newLang: Lang) {
    setLang(newLang);
    chrome.storage.local.set({ lang: newLang });
  }

  return (
    <div style={{ width: '360px', padding: '16px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <h1 style={{ fontSize: '18px', fontWeight: 600, color: '#1f2937', margin: 0 }}>
          Web Insight AI
        </h1>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button onClick={async () => { try { const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }); if (tab?.id) await chrome.sidePanel.open({ tabId: tab.id }); } catch {} }}
            style={{ padding: '6px 14px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            {t('aiChat', lang)}
          </button>
          <button onClick={async () => { try { const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }); if (tab?.id) { await chrome.sidePanel.open({ tabId: tab.id }); setTimeout(() => { chrome.tabs.sendMessage(tab.id, { type: 'AD_SCAN', useAI: false }).catch(() => {}); }, 800); } } catch {} }}
            style={{ padding: '6px 14px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            {t('ads', lang)}
          </button>
        </div>
      </div>

      {message && (
        <div style={{ padding: '8px 12px', marginBottom: '12px', borderRadius: '6px', fontSize: '12px',
          background: message.type === 'success' ? '#ecfdf5' : '#fef2f2',
          color: message.type === 'success' ? '#059669' : '#dc2626',
          border: `1px solid ${message.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
        }}>
          {message.text}
        </div>
      )}

      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '6px', color: '#374151' }}>
          {t('language', lang)}
        </label>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={() => changeLanguage('en')} style={{ padding: '6px 12px', borderRadius: '6px', border: lang === 'en' ? '1px solid #3b82f6' : '1px solid #d1d5db', background: lang === 'en' ? '#eff6ff' : '#fff', color: lang === 'en' ? '#1d4ed8' : '#374151', fontSize: '13px', cursor: 'pointer' }}>
            {t('english', lang)}
          </button>
          <button onClick={() => changeLanguage('zh')} style={{ padding: '6px 12px', borderRadius: '6px', border: lang === 'zh' ? '1px solid #3b82f6' : '1px solid #d1d5db', background: lang === 'zh' ? '#eff6ff' : '#fff', color: lang === 'zh' ? '#1d4ed8' : '#374151', fontSize: '13px', cursor: 'pointer' }}>
            {t('chinese', lang)}
          </button>
        </div>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '6px', color: '#374151' }}>
          {t('modelMode', lang)}
        </label>
        <div style={{ display: 'flex', gap: '8px' }}>
          {(['local', 'cloud', 'custom'] as ModelMode[]).map((mode) => (
            <button key={mode} onClick={() => setConfig({ ...config, mode })}
              style={{ padding: '6px 12px', borderRadius: '6px', border: config.mode === mode ? '1px solid #3b82f6' : '1px solid #d1d5db', background: config.mode === mode ? '#eff6ff' : '#fff', color: config.mode === mode ? '#1d4ed8' : '#374151', fontSize: '13px', cursor: 'pointer' }}>
              {t(mode as TranslationKey, lang)}
            </button>
          ))}
        </div>
      </div>

      {config.mode === 'local' && (
        <div style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span style={{ fontSize: '13px', fontWeight: 500, color: '#374151' }}>{t('ollamaStatus', lang)}</span>
            <span style={{ fontSize: '12px', color: ollamaStatus.available ? '#059669' : '#dc2626' }}>
              {ollamaStatus.available ? t('connected', lang) : t('disconnected', lang)}
            </span>
            <button onClick={() => checkOllama()} style={{ fontSize: '11px', color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>
              {t('refresh', lang)}
            </button>
          </div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: '#374151' }}>
            {t('ollamaUrl', lang)}
          </label>
          <input type="text" value={config.ollamaUrl} onChange={(e) => setConfig({ ...config, ollamaUrl: e.target.value })} onBlur={() => checkOllama(config.ollamaUrl)}
            style={{ width: '100%', padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', boxSizing: 'border-box' }} />
          {ollamaStatus.available && ollamaStatus.models.length > 0 && (
            <div style={{ marginTop: '8px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: '#374151' }}>{t('selectModel', lang)}</label>
              <select value={config.selectedModel} onChange={(e) => setConfig({ ...config, selectedModel: e.target.value })}
                style={{ width: '100%', padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', boxSizing: 'border-box' }}>
                <option value="">{t('auto', lang)}</option>
                {ollamaStatus.models.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          )}
        </div>
      )}

      {config.mode === 'cloud' && (
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: '#374151' }}>{t('cloudProvider', lang)}</label>
          <select value={config.cloudProvider} onChange={(e) => { setConfig({ ...config, cloudProvider: e.target.value }); const p = cloudProviders.find(p => p.value === e.target.value); setCloudModel(p?.defaultModel || ''); }}
            style={{ width: '100%', padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', marginBottom: '8px', boxSizing: 'border-box' }}>
            {cloudProviders.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: '#374151' }}>{t('apiKey', lang)}</label>
          <input type="password" value={config.cloudApiKey} onChange={(e) => setConfig({ ...config, cloudApiKey: e.target.value })} placeholder="sk-..."
            style={{ width: '100%', padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', boxSizing: 'border-box' }} />
          <p style={{ fontSize: '11px', color: '#6b7280', marginTop: '4px' }}>{t('apiKeyHint', lang)}</p>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', marginTop: '8px', color: '#374151' }}>{t('modelName', lang)}</label>
          <input type="text" value={cloudModel} onChange={(e) => setCloudModel(e.target.value)} placeholder={cloudProviders.find(p => p.value === config.cloudProvider)?.defaultModel || 'Model name'}
            style={{ width: '100%', padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', boxSizing: 'border-box' }} />
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', marginTop: '8px', color: '#374151' }}>{t('backendUrl', lang)}</label>
          <input type="text" value={config.backendUrl} onChange={(e) => setConfig({ ...config, backendUrl: e.target.value })}
            style={{ width: '100%', padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', boxSizing: 'border-box' }} />
        </div>
      )}

      {config.mode === 'custom' && (
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: '#374151' }}>{t('apiUrl', lang)}</label>
          <input type="text" value={config.customApiUrl} onChange={(e) => setConfig({ ...config, customApiUrl: e.target.value })} placeholder="https://api.example.com/v1"
            style={{ width: '100%', padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', marginBottom: '8px', boxSizing: 'border-box' }} />
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: '#374151' }}>{t('apiKey', lang)}</label>
          <input type="password" value={config.customApiKey} onChange={(e) => setConfig({ ...config, customApiKey: e.target.value })}
            style={{ width: '100%', padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', boxSizing: 'border-box' }} />
          <p style={{ fontSize: '11px', color: '#6b7280', marginTop: '4px' }}>{t('apiKeyHint', lang)}</p>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', marginTop: '8px', color: '#374151' }}>{t('modelName', lang)}</label>
          <input type="text" value={customModel} onChange={(e) => setCustomModel(e.target.value)} placeholder="e.g., gpt-4o-mini"
            style={{ width: '100%', padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', boxSizing: 'border-box' }} />
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', marginTop: '8px', color: '#374151' }}>{t('backendUrl', lang)}</label>
          <input type="text" value={config.backendUrl} onChange={(e) => setConfig({ ...config, backendUrl: e.target.value })}
            style={{ width: '100%', padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', boxSizing: 'border-box' }} />
        </div>
      )}

      <div style={{ marginBottom: '16px', padding: '12px', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
        <div style={{ fontSize: '14px', fontWeight: 600, color: '#1f2937', marginBottom: '10px' }}>
          {t('features', lang)}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#374151', cursor: 'pointer' }}>
            <input type="checkbox" checked={featureGitHub} onChange={(e) => setFeatureGitHub(e.target.checked)} style={{ accentColor: '#3b82f6', width: '16px', height: '16px' }} />
            <div>
              <div style={{ fontWeight: 500 }}>{t('featureGitHub', lang)}</div>
              <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '1px' }}>{t('featureGitHubHint', lang)}</div>
            </div>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#374151', cursor: 'pointer' }}>
            <input type="checkbox" checked={featureSearch} onChange={(e) => setFeatureSearch(e.target.checked)} style={{ accentColor: '#3b82f6', width: '16px', height: '16px' }} />
            <div>
              <div style={{ fontWeight: 500 }}>{t('featureSearch', lang)}</div>
              <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '1px' }}>{t('featureSearchHint', lang)}</div>
            </div>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#374151', cursor: 'pointer' }}>
            <input type="checkbox" checked={featureSummary} onChange={(e) => setFeatureSummary(e.target.checked)} style={{ accentColor: '#3b82f6', width: '16px', height: '16px' }} />
            <div>
              <div style={{ fontWeight: 500 }}>{t('featureSummary', lang)}</div>
              <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '1px' }}>{t('featureSummaryHint', lang)}</div>
            </div>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#374151', cursor: 'pointer' }}>
            <input type="checkbox" checked={featureAdDetector} onChange={(e) => setFeatureAdDetector(e.target.checked)} style={{ accentColor: '#3b82f6', width: '16px', height: '16px' }} />
            <div>
              <div style={{ fontWeight: 500 }}>{t('featureAdDetector', lang)}</div>
              <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '1px' }}>{t('featureAdDetectorHint', lang)}</div>
            </div>
          </label>
        </div>
      </div>

      <div style={{ marginBottom: '16px', padding: '12px', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
        <div style={{ fontSize: '14px', fontWeight: 600, color: '#1f2937', marginBottom: '10px' }}>
          {t('adDetector', lang)}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#374151', cursor: 'pointer' }}>
            <input type="checkbox" checked={adUseAI} onChange={(e) => setAdUseAI(e.target.checked)} style={{ accentColor: '#3b82f6', width: '16px', height: '16px' }} />
            <div>
              <div style={{ fontWeight: 500 }}>{t('aiAssist', lang)}</div>
              <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '1px' }}>{t('aiAssistHint', lang)}</div>
            </div>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#374151', cursor: 'pointer' }}>
            <input type="checkbox" checked={adAutoHide} onChange={(e) => setAdAutoHide(e.target.checked)} style={{ accentColor: '#3b82f6', width: '16px', height: '16px' }} />
            <div>
              <div style={{ fontWeight: 500 }}>{t('autoHide', lang)}</div>
              <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '1px' }}>{t('autoHideHint', lang)}</div>
            </div>
          </label>
        </div>
      </div>

      <button onClick={saveConfig} disabled={saving} style={{ width: '100%', padding: '10px', background: saving ? '#93c5fd' : '#3b82f6', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '14px', fontWeight: 500, cursor: saving ? 'not-allowed' : 'pointer' }}>
        {saving ? t('saving', lang) : t('saveSettings', lang)}
      </button>
    </div>
  );
}