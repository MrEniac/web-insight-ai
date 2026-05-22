# Web Insight AI

> AI-Powered Developer Browsing Enhancement Layer

[中文文档](README.zh-CN.md) | [![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) | [![Java](https://img.shields.io/badge/Java-17%2B-orange)](https://openjdk.org/) | [![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.2.5-green)](https://spring.io/) | [![WXT](https://img.shields.io/badge/WXT-0.19.x-8A2BE2)](https://wxt.dev/) | [![React](https://img.shields.io/badge/React-19-blue)](https://react.dev/)

Web Insight AI is a Chrome extension that helps developers quickly assess content value while browsing GitHub, search engines, and technical articles. Supports local Ollama models and multiple cloud AI APIs.

<p align="center">
  <strong>🤖 AI Analysis · 📄 Page Summary · 🔍 Search Enhancement · 💬 Sidebar Chat · 🛡️ Ad Detection</strong>
</p>

---

## ✨ Features

| Module | Feature | Status |
|--------|---------|--------|
| GitHub Analysis | Auto-generate AI analysis card on repo pages (type, tech stack, difficulty, activity) | ✅ |
| Page Summary | Right-click or `Ctrl+Shift+S` to generate AI summary for any page | ✅ |
| Search Enhancement | Auto-inject AI tags and relevance scores on Google/Bing/Baidu results | ✅ |
| AI Chat | Sidebar streaming chat with page context injection | ✅ |
| Ad Detection | Rule-based + optional AI verification; auto-hide high-confidence ads | ✅ |
| Multi-Model | Ollama local / OpenAI / DeepSeek / Qwen / SiliconFlow / Custom API | ✅ |
| API Key Encryption | AES-256-GCM encrypted cloud API key storage in backend MySQL | ✅ |
| Cache Acceleration | Caffeine local cache + SHA-256 dedup to reduce redundant AI calls | ✅ |
| i18n | English / Chinese UI language switching | ✅ |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────┐
│            Chrome Extension (WXT+React) │
│  ┌───────┐ ┌──────┐ ┌──────────────┐   │
│  │Popup  │ │Side  │ │Content Scripts│   │
│  │Settings│ │Panel │ │GitHub/Search │   │
│  └───────┘ └──────┘ └──────────────┘   │
├─────────────────────────────────────────┤
│              Local Mode → Ollama        │
│              Cloud Mode → Backend       │
├─────────────────────────────────────────┤
│         Spring Boot 3.2.5 Backend       │
│  ┌───────────────────────────────────┐  │
│  │ AI Gateway → Provider Router      │  │
│  │  ├─ OllamaProvider               │  │
│  │  ├─ OpenAiCompatibleProvider      │  │
│  │  └─ CustomApiProvider             │  │
│  ├───────────────────────────────────┤  │
│  │ Cache Service (Caffeine)          │  │
│  │ API Key Encryption (AES-256-GCM)  │  │
│  │ Rate Limiter                      │  │
│  │ Content Extractor (Jsoup)         │  │
│  └───────────────────────────────────┘  │
│         MySQL 8.0  +  Redis             │
└─────────────────────────────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Extension Framework | [WXT](https://wxt.dev) + React 19 + TailwindCSS 4 |
| Communication Model | Chrome MV3 (Content Script / Side Panel / Service Worker) |
| Backend Framework | Spring Boot 3.2.5 + Java 17 |
| Database | MySQL 8.0 (primary) + Redis (cache) |
| Local AI | [Ollama](https://ollama.com) + qwen3.5:2b |
| Cloud AI APIs | OpenAI / DeepSeek / Qwen (DashScope) / SiliconFlow |
| Content Extraction | Readability.js (frontend) + Jsoup (backend) |
| Encryption | AES-256-GCM |
| Caching | Caffeine + SHA-256 key |
| Build | WXT (Vite) + Maven |

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ / npm 9+
- **Java** 17+ (JDK 21 recommended)
- **Maven** 3.6+
- **MySQL** 8.0+
- **Redis** (optional, Caffeine local cache is used by default)
- **[Ollama](https://ollama.com)** installed with a pulled model (for local mode)

### 1. Pull a Model

```bash
ollama pull qwen3.5:2b
```

### 2. Configure Database

```sql
CREATE DATABASE IF NOT EXISTS web_insight_ai
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;
```

Edit database password in `backend/src/main/resources/application.yml`.

### 3. Start Backend

```bash
cd backend
mvn spring-boot:run
```

Backend runs at `http://localhost:8080`. JPA auto-creates tables.

### 4. Build Extension

```bash
cd extension
npm install
npm run build
```

### 5. Load Extension

1. Open `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select `extension/.output/chrome-mv3/`

---

## 📖 Usage

### Model Settings

Click the extension icon → popup settings, choose:

- **Local (Ollama)**: Direct local Ollama connection, lowest latency
- **Cloud API**: Select cloud provider and enter API Key (encrypted in backend)
- **Custom API**: Enter any OpenAI-compatible API endpoint

### Language

Switch between **English** and **中文** in the popup settings header.

### GitHub Analysis

Open any GitHub repository page — an AI analysis card is automatically injected.

### Page Summary

Three ways to trigger:
- Right-click page → **AI Summary**
- Keyboard shortcut `Ctrl+Shift+S`
- Right-click selected text → AI Summary

### Search Enhancement

On Google / Bing / Baidu search, AI tags and relevance scores appear next to results:

- 🟢 80%+ High match
- 🟠 50-80% Medium match
- 🔴 <50% Low match

Scoring = AI comprehensive × dynamic weight + Keyword overlap × 20% + Title match × 10% + URL signal × 15% + Click bonus

### AI Chat

Right-click page → **Open AI Chat** to open sidebar. Click 📄 to inject page context.

### Ad Detection

- Right-click page → **Detect Ads** or click 🛡️ Ads button in popup
- Rule-based engine with 80+ CSS selectors + domain blacklist + DOM heuristics
- Optional **AI Assist** to verify suspected ads
- **Auto Hide** automatically hides high-confidence (≥70%) ads
- Individual show/hide toggle per detected ad

---

## 🔑 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/analyze` | AI analysis (non-streaming) |
| POST | `/api/ai/analyze/stream` | AI analysis (SSE streaming) |
| POST | `/api/ai/chat` | AI chat |
| POST | `/api/ai/chat/stream` | AI chat (streaming) |
| POST | `/api/ai/summary` | Page summary |
| POST | `/api/ai/summary/stream` | Page summary (streaming) |
| POST | `/api/ai/search/tags` | Search tag batch analysis |
| POST | `/api/ai/analyze/github` | GitHub repository analysis |
| GET | `/api/settings/health` | Health check |
| GET | `/api/settings/ollama-status` | Ollama status |
| CRUD | `/api/settings/providers` | Cloud model configuration |
| GET/DELETE | `/api/cache/` | Cache management |

---

## 📁 Project Structure

```
Web-Insight-AI/
├── extension/                          # Browser extension
│   ├── src/
│   │   ├── entrypoints/                # WXT entry points
│   │   │   ├── background.ts           # Service Worker
│   │   │   ├── popup/                  # Settings popup
│   │   │   ├── sidepanel/              # AI sidebar
│   │   │   ├── github.content.ts       # GitHub analysis
│   │   │   ├── search.content.ts       # Search enhancement
│   │   │   ├── summary.content.ts      # Page summary
│   │   │   └── ad.content.ts           # Ad detection
│   │   ├── components/
│   │   │   ├── GitHubCard/             # Analysis card
│   │   │   ├── SummaryPanel/           # Summary panel
│   │   │   ├── Settings/               # Settings UI (i18n)
│   │   │   └── SidePanel/              # Chat UI
│   │   ├── services/
│   │   │   ├── ai-service.ts           # AI request core
│   │   │   ├── ad-detector.ts          # Ad detection engine
│   │   │   ├── i18n.ts                 # Internationalization
│   │   │   ├── search-adapter.ts       # Search engine adapter
│   │   │   ├── github-extractor.ts     # GitHub DOM extraction
│   │   │   └── readability.ts          # Page content extraction
│   │   └── assets/
│   ├── wxt.config.ts
│   └── package.json
├── backend/                            # Spring Boot backend
│   └── src/main/
│       ├── java/com/webinsight/
│       │   ├── controller/             # REST API
│       │   ├── service/                # Business logic
│       │   ├── provider/               # AI model adapters
│       │   ├── model/                  # Data models
│       │   ├── repository/             # JPA repositories
│       │   └── config/                 # Configuration
│       └── resources/
│           └── application.yml
├── CHANGELOG.md                        # Changelog
├── README.md                           # English README (this file)
├── README.zh-CN.md                     # 中文文档
└── LICENSE
```

---

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## 📄 License

[MIT License](LICENSE)

## ⚠️ Notes

- Ollama must be running with `OLLAMA_ORIGINS=*` environment variable for browser CORS
- Cloud API Keys are AES-256-GCM encrypted before storage in MySQL — never exposed to the frontend
- Qwen3.5 model uses `think: false` to disable thinking mode for faster responses