# 更新日志

## [2026-06-10] 新功能：GitHub 分析卡片 Markdown 渲染

### 新增
- **render.ts**：GitHub 分析卡片结果支持 Markdown 富文本渲染（标题、列表、代码块、表格、引用、加粗等）
- **render.ts**：引入 `marked` 库替代纯文本 `escapeHtml`/`textContent` 输出，流式更新时实时解析 Markdown
- **render.ts**：注入作用域限定的 `.web-insight-ai-md` CSS 样式，与 GitHub 页面样式隔离

### 修复（本次会话累积）
- **application.yml**：DeepSeek 默认模型改为 `deepseek-v4-flash`
- **WebClientConfig.java**：移除 WebClient 代理配置，直连 DeepSeek API
- **OpenAiCompatibleProvider.java**：`resolveWithApiKey()` 空字符串 URL 回退默认值
- **OpenAiCompatibleProvider.java / OllamaProvider.java**：流式输出统一 `{"content":"text"}` JSON 格式
- **ai-service.ts**：聊天请求路由从 `/api/ai/analyze` 改为 `/api/ai/chat`，修复 messages 字段丢失
- **ai-service.ts**：修复 3 处流式读取 buffer 末尾数据丢失，兼容 `data:` 前缀有无空格
- **main.css**：恢复 Tailwind preflight 重置的列表样式

## [2026-06-05] 修复：云端 API 连接与流式显示问题

### 修复
- **application.yml**：修正 DeepSeek API URL 为 `https://api.deepseek.com/v1`，默认模型改为 `deepseek-v4-flash`
- **WebClientConfig.java**：移除 WebClient 的代理配置，避免 Netty 经 Clash 代理连接被重置
- **OpenAiCompatibleProvider.java**：`resolveWithApiKey()` 修复空字符串 URL 未回退默认值的 bug，导致请求发送到 `localhost:80`
- **OpenAiCompatibleProvider.java**：流式输出统一返回 `{"content":"text"}` JSON 格式，匹配前端 SSE 解析器
- **OllamaProvider.java**：同步修复流式输出格式，与 OpenAI 兼容 provider 保持一致
- **ai-service.ts**：`chat()` / `chatStream()` 路由修正，从 `/api/ai/analyze` 改为 `/api/ai/chat` 端点，避免 messages 字段丢失
- **ai-service.ts**：新增 `callBackendChat()` / `callBackendChatStream()` 方法，正确调用后端聊天 API
- **ai-service.ts**：修复 3 处流式读取 buffer 丢数据问题，流结束后处理剩余 buffer 内容
- **ai-service.ts**：统一 SSE `data:` 前缀解析，兼容有无空格两种格式
- **main.css**：恢复 Tailwind preflight 重置的列表样式（`list-style: disc/decimal`），修复 markdown 渲染

## [2026-05-23] 安全修复：移除代码中的硬编码密码和密钥

## [2026-05-23] 新功能：右键标记广告

### 新增
- **background.ts**：新增右键菜单「Mark as Ad / 标记为广告」，支持 page/link/image/video 上下文
- **background.ts**：点击后注入元素选择器，鼠标悬停高亮红色边框，点击确认标记，Esc 取消
- **ad-detector.ts**：新增 `markAdElement()` 函数，标记元素为用户确认广告（confidence: 100），自动隐藏 + 红色标签
- **ad-detector.ts**：`markAdElement()` 自动将标记持久化到 `chrome.storage.local.userMarkedAds`（按域名+路径存储）
- **ad.content.ts**：新增 `AD_MARK` / `AD_UNMARK` 消息处理，支持手动标记和取消标记
- **ad.content.ts**：页面加载时自动 `applyUserMarkedAds()`，恢复用户之前标记的广告隐藏
- **i18n.ts**：新增 4 条翻译（markAsAd / markAsAdHint / adMarked / adUnmarked）

## [2026-05-23] 安全修复：移除代码中的硬编码密码和密钥

### 安全修复（Critical）
- **application.yml**：移除硬编码 AES 加密密钥 `***REDACTED***`，改为 `${AI_ENCRYPTION_KEY:}` 环境变量
- **application.yml**：代理配置改为 `${PROXY_ENABLED:false}` 等环境变量，默认关闭代理
- **ApiKeyEncryptionService.java**：移除 `@Value` 注解中的硬编码默认加密密钥，改为启动时必须配置
- **ProxyConfig.java / WebClientConfig.java**：代理默认值从 `true` 改为 `false`
- **.gitignore**：新增 `application-local.yml` 和 `application-local.properties` 保护本地配置

### 本地运行指南
运行后端前请设置以下环境变量：
```bash
export DB_URL=jdbc:mysql://localhost:3306/web_insight_ai?useSSL=false&serverTimezone=Asia/Shanghai&allowPublicKeyRetrieval=true
export DB_USERNAME=root
export DB_PASSWORD=your_password_here
export AI_ENCRYPTION_KEY=your_encryption_key_here
export PROXY_ENABLED=true   # 如需代理
export PROXY_HOST=127.0.0.1
export PROXY_PORT=7890
```
或创建 `application-local.yml`（已在 .gitignore 中）覆盖配置。

## [2026-05-23] 增强 Ad Detector 广告检测算法

### 重大升级
- **ad-detector.ts**：全面重写广告检测引擎，从 ~80 行扩展到 ~450+ 行，检测能力大幅提升
  - **CSS 选择器**：从 80+ 条扩展到 100+ 条，新增 AMP 广告组件、Carbon Ads、Ezoic、Mediavine、AdThrive、AdAce 等选择器
  - **广告域名**：从 20+ 个扩展到 40+ 个，新增 AdForm、Simpli.fi、AGKN、AdSrvr、RLCDN、Demdex 等追踪域名
  - **广告文本模式**：新增中文广告文本识别（赞助/广告/推广/商业推广/付费推广/关闭广告/不再显示等）
  - **广告尺寸匹配**：新增 16 种标准 IAB 广告尺寸检测（Leaderboard、Billboard、Skyscraper 等精确到 ±5px 容差）
  - **启发式评分系统**：新增多维度评分，45 分阈值才标记为广告：
    - 尺寸匹配 (+30-50)、定位/position 信号 (+18)、高 z-index (+15)、半透明 (+5)
    - Overlay/弹窗检测 (+25-30)、关闭按钮检测 (+12)、iframe 广告域名 (+15-20)
    - 图片广告域名 (+20)、链接到广告域名 (+18)、文本模式匹配 (+15)
    - 低文本/HTML 比率 (+8)、嵌套广告元素 (+12)、关键词属性检测 (+2-5 每个)
    - 自动播放视频 (+20)、跟踪像素 (+8)
  - **Cookie/Consent 横幅检测**：新增 16 条 Cookie 同意横幅选择器（OneTrust、CookieBot、CookieYes 等）
  - **去重优化**：Phase 4 去重步骤避免子元素重复标记；高置信度父元素的后代自动跳过
  - **置信度系统**：CSS 选择器匹配 75-95 分，启发式检测最高 75 分，叠加 heuristic 加成

## [2026-05-23] 修复 GitHub 分析只在仓库页面注入

### 修复
- **github.content.ts**：新增 `isRepoPage()` URL 检测函数，只在 `owner/repo` 格式的仓库页面触发分析，跳过 GitHub 首页、探索、通知、组织等非仓库页面

## [2026-05-23] 全功能开关 + i18n 语言切换

### 新增
- **i18n.ts**：国际化翻译文件，支持 English / 中文，含所有 UI 标签翻译
- **Settings/App.tsx**：Popup 新增语言切换按钮（English / 中文），即时保存
- **Settings/App.tsx**：新增「功能开关」区域，4 个功能独立开关：
  - **GitHub Analysis** — 自动注入 GitHub 仓库分析卡片
  - **Search Enhancement** — 搜索引擎搜索增强标签和评分
  - **Page Summary** — 右键/快捷键 AI 网页摘要
  - **Ad Detector** — 网页广告检测与隐藏
- 功能开关存储在 `chrome.storage.local`，默认全部开启

### 修改
- **github.content.ts**：启动时检查 `featureGitHub` 开关，关闭则跳过
- **search.content.ts**：启动时检查 `featureSearch` 开关，关闭则跳过
- **summary.content.ts**：启动时检查 `featureSummary` 开关，关闭则跳过
- **ad.content.ts**：启动时检查 `featureAdDetector` 开关，关闭则跳过
- **background.ts**：右键菜单和快捷键操作前检查对应功能开关

## [2026-05-23] Popup 语言切换 English/中文 + README 国际化

### 新增
- **i18n.ts**：国际化翻译文件，支持 English 和 中文 两种语言
- **Settings/App.tsx**：Popup 顶部新增 Language 切换按钮（English / 中文），所有 UI 标签统一走 i18n
- **README.md**：重写为英文版，顶部添加 `[中文文档](README.zh-CN.md)` 链接
- **README.zh-CN.md**：从原 README.md 复制，顶部添加 `[English Documentation](README.md)` 链接

### 修改
- 语言选择即时保存到 chrome.storage，下次打开保持选择
- Ad Detector 设置标签随语言切换显示中英文

## [2026-05-23] SidePanel 移除 Ad Detector 标签页

### 修改
- **SidePanel/App.tsx**：移除 Ad Detector 标签页，SidePanel 只保留 Chat 聊天界面
- **SidePanel/App.tsx**：移除 AdResult 接口、scanAds/toggleAdVisibility/restoreAllAds/hideAllAds 等广告相关函数和状态
- 广告检测功能仍通过 Popup 🛡️ Ads 按钮和右键菜单 Detect Ads 触发

## [2026-05-23] 广告检测设置移至 Popup + SidePanel JSX 修复

### 修改
- **Settings/App.tsx**：新增 🛡️ Ad Detector 设置区域 — AI Assist 和 Auto Hide 开关移至 Popup 设置页
- **Settings/App.tsx**：广告设置随 Save Settings 一起存储到 chrome.storage
- **SidePanel/App.tsx**：移除 Ad 标签页中的 AI Assist/Auto Hide 复选框，改为显示当前状态提示（"Auto-hide: ON — change in ⚙️ Settings"）
- **SidePanel/App.tsx**：scanAds 从 chrome.storage 读取 adUseAI 设置而非组件 state
- **SidePanel/App.tsx**：修复 JSX 结构错误（按钮行的 div 未关闭）

## [2026-05-23] 修复 illegal access 错误 — 内容脚本上下文失效处理

### 修复
- **search.content.ts**：新增 `isContextValid()` 函数，在使用 Chrome API 前检查 `chrome.runtime?.id`，防止扩展上下文失效后抛出 illegal access
- **search.content.ts**：`enhanceSearchResults` 入口增加上下文有效性检查，`catch` 块增加 `illegal access` 和 `Could not establish connection` 识别
- **search.content.ts**：`ai.loadConfig()` 调用包裹 try/catch，上下文失效时优雅退出而非崩溃
- **ai-service.ts**：`loadConfig()` 增加 `chrome.runtime?.id` 前置检查和 `.catch()` 降级处理，上下文失效时使用默认配置而非抛出异常
- **summary.content.ts**：消息监听器增加上下文有效性前置检查
- **ad.content.ts**：消息监听器增加上下文有效性前置检查

## [2026-05-23] 新增 AI 广告识别功能 (v1.1.0)

### 新增
- **ad-detector.ts**：广告识别规则引擎 — 80+ CSS 选择器规则、域名黑名单(20+ 广告域名)、DOM 启发式检测(尺寸/定位/z-index/iframe/链接)、文本模式匹配(中英文广告标识)
- **ad-detector.ts**：广告操作函数 — `applyHiding` 隐藏广告、`applyLabels` 标注广告、`restoreAds` 恢复全部、`restoreBySelectors` 按选择器恢复
- **ad.content.ts**：广告检测内容脚本 — 支持规则扫描+可选 AI 辅助验证、隐藏/标注/恢复操作
- **SidePanel App.tsx**：新增 Ad Detector 标签页 — 扫描按钮、广告列表(置信度/原因/选择器)、逐个 Show/Hide、Hide All/Show All、AI Assist 开关、Auto Hide 开关
- **Settings/App.tsx**：Popup 增加 🛡️ Ads 按钮，点击打开 SidePanel 并触发广告扫描
- **background.ts**：新增 Detect Ads 右键菜单项、AD_SCAN/AD_HIDE/AD_LABEL/AD_RESTORE_ALL/AD_RESTORE_SELECTORS 消息转发

### 新增文件
- `extension/src/services/ad-detector.ts`
- `extension/src/entrypoints/ad.content.ts`

## [2026-05-23] Popup 增加 AI Chat 快捷按钮

### 新增
- **Settings/App.tsx**：Popup 页面顶部增加"AI Chat"按钮，点击直接打开 SidePanel 聊天界面

## [1.0.0] - 2026-05-23

### 里程碑
- 首个正式发布版本 (v1.0.0)，包含搜索引擎增强、GitHub 分析、AI 摘要、AI 聊天四大核心功能

## [2026-05-23] 修复页面内容读取无反应 + Send 错误反馈

### 修复
- **App.tsx**：`loadPageContext` 增加双路降级——先尝试内容脚本 `GET_PAGE_CONTENT`，失败后用 `chrome.scripting.executeScript` 直接提取页面文本（解决页面未刷新时内容脚本未注入的问题）
- **App.tsx**：新增 `contextError` 状态，Read page 失败时显示红色错误提示（如"Cannot access this page. Try refreshing."）
- **App.tsx**：`sendMessage` 的 catch 改为完整错误提取，避免 `(err as Error).message` 在非 Error 对象时崩溃
- **wxt.config.ts**：新增 `scripting` 权限，支持 `chrome.scripting.executeScript` API

## [2026-05-23] AI 聊天回复 Markdown 渲染

### 新增
- **App.tsx**：AI 聊天回复使用 `react-markdown` + `remark-gfm` 渲染 Markdown 格式（标题、代码块、列表、表格、引用、链接等）
- **main.css**：新增 `.markdown-body` 样式，深色主题适配（代码块、表格、引用、链接等）

## [2026-05-23] 修复 AI 聊天 Send 按钮无反应

### 修复
- **App.tsx**：`sendMessage` 函数守卫条件 `if (input.trim() || loading)` 缺少取反符，改为 `if (!input.trim() || loading)`，修复点击 Send 无反应的问题

## [2026-05-23] 搜索评分算法重构 + 页面上下文读取 + 搜索缓存 + URL信号优化

### 修改

#### 插件端 (extension/)
- **search.content.ts**：重构 `calculateFinalScore`，AI 权重从固定 70% 改为动态 45-55%（基于关键词重叠度调节信任因子）
- **search.content.ts**：增加交叉验证逻辑——AI 低分+关键词高分→提升，AI 高分+关键词低分→惩罚
- **search.content.ts**：新增 `computeTitleMatch` 独立信号（权重 10%）
- **search.content.ts**：`computeClickBonus` 改为 log 衰减，上限 12 分
- **search.content.ts**：`tokenize` 新增 CJK n-gram 滑窗（2-4 字），更好支持中文分词
- **search.content.ts**：`computeUrlSignal` 从白名单加分改为多维信号评估——权威域名(+3~+15)、TLD 信号、路径信号（docs/tutorial 加分、login/download 减分）、参数信号、负面信号（可疑 TLD -6、内容农场关键词 -5、超长 URL -3、HTTP -2、跟踪参数 -1）
- **search.content.ts**：新增搜索结果缓存 `getSearchCache`/`setSearchCache`，30 分钟 TTL，200 条上限 LRU 淘汰，解决刷新后评分不一致问题
- **search.content.ts**：搜索防抖从 3s 优化为 1s，增加 `running` 锁防止并发
- **App.tsx**：SidePanel 新增"读取页面"按钮，用户可一键注入当前页面内容到 AI 聊天
- **App.tsx**：页面内容作为 system prompt 注入，不混入用户消息
- **background.ts**：新增 `GET_PAGE_CONTENT` 消息转发
- **summary.content.ts**：新增 `GET_PAGE_CONTENT` handler，读取页面文本内容返回给 SidePanel
- **summary.content.ts**：新增 `summarizing` 防重复锁，避免摘要重复请求

## [2026-05-12] 项目初始化

### 新增
- 创建项目开发计划文档 (DEVELOPMENT_PLAN.md)
- 制定 Phased 开发路线 (Phase 1 - Phase 5)
- 确定技术栈：WXT + React + Spring Boot 3 + MySQL + Redis
- 确定模型接入架构：Ollama 直连 + 云 API 网关 + 自定义 API
- 确定云 API 支持：OpenAI / DeepSeek / 通义千问 / 硅基流动
- 确定发布方式：本地加载（开发阶段）

## [2026-05-12] Phase 1 开发 - 插件端核心功能 + 后端骨架

### 新增

#### 插件端 (extension/)
- 修复 sidepanel.content.ts 异步语法问题，补充 async main 函数
- 修复 popup/index.tsx 使用 WXT 标准 definePopup API
- 修复 summary.content.ts 改为 defineContentScript 格式
- ai-service.ts 增加 SSE 流式支持 (analyzeGitHubStream, summarizeStream, chatStream)
- ai-service.ts 增加 Ollama 流式 NDJSON 解析能力
- ai-service.ts 增加后端 SSE 流式代理 (callBackendStream)
- GitHubCard 组件重构：支持流式输出 (renderGitHubCardStream)、加载状态 (renderGitHubCardLoading)、错误展示 (renderGitHubCardError)
- GitHubCard 增加闪烁光标动画和流式文字输出效果
- 新增 SummaryPanel 组件 (render.ts)：浮动面板展示文章摘要，支持流式输出
- summary.content.ts 集成 SummaryPanel 流式 UI
- github.content.ts 改用流式 API (analyzeGitHubStream) 渲染卡片

#### 后端 (backend/)
- Spring Boot 3.2.5 项目骨架 (pom.xml + application.yml)
- AiModelProvider 接口：统一 AI 模型调用抽象
- OllamaProvider：Ollama 本地模型直连，支持 generate/chat 和流式
- OpenAiCompatibleProvider：兼容 OpenAI 格式的云模型（OpenAI/DeepSeek/Qwen/SiliconFlow）
- AiModelService：模型路由服务，自动选择对应 Provider
- PromptService：GitHub/摘要/搜索标签 Prompt 工程
- CacheService：基于 Caffeine 的本地缓存，SHA-256 key 生成
- AiGatewayController：AI 统一网关（/api/ai/analyze, /stream, /github, /chat）
- CacheController：缓存管理（清空/统计）
- SettingsController：健康检查 + Ollama 状态检测
- WebConfig：CORS 全局配置
- RestTemplateConfig：超时配置
- Model 层：AiRequest, AiResponse, GitHubAnalysisRequest, ModelConfig

### 修改
- .gitignore 增加 Maven wrapper 相关忽略规则

## [2026-05-12] 后端编译修复 + 环境配置

### 修复
- OllamaProvider/OpenAiCompatibleProvider 流式方法重构：从 RestTemplate 改为 WebClient (Spring WebFlux)
- 修复 SimpleClientHttpRequestFactory 内部类访问修饰符编译错误

### 新增
- WebClientConfig：WebClient Builder 配置 (用于 SSE 流式请求)
- Maven settings.xml：代理配置 (127.0.0.1:7890) + 阿里云镜像

### 构建
- 后端 Maven 编译成功 (BUILD SUCCESS)
- JDK 21 (JetBrains Runtime) + Maven 3.9.11 验证通过

## [2026-05-12] 环境部署 + 后端启动验证

### 配置
- application.yml MySQL 密码更新为实际密码
- 创建 MySQL 数据库 web_insight_ai (utf8mb4)

### 验证
- Redis 8.6.3 运行正常 (localhost:6379, PONG)
- MySQL 8.0 运行正常
- Spring Boot 启动成功 (localhost:8080, 2.5s)
- HikariPool 连接池初始化成功

## [2026-05-13] 插件构建验证 + Ollama 集成测试

### 修复
- wxt.config.ts: 修复 module-react 导入方式（字符串引用替代函数调用）
- wxt.config.ts: 添加 srcDir: 'src' 配置
- wxt.config.ts: 添加 http://localhost:8080/* 到 host_permissions
- popup 入口: 重命名 index.tsx 为 app.tsx 避免入口名冲突
- sidepanel 入口: 从 content script 改为独立 sidepanel 页面（chrome.sidePanel API）
- sidepanel.content.ts: 简化为消息监听器（不含 JSX）
- ai-service.ts: 默认模型改为 qwen3.5:2b（匹配用户安装的模型）
- application.yml: 默认模型改为 qwen3.5:2b

### 验证
- Ollama API 调用成功（qwen3.5:2b 模型响应正常）
- 插件生产构建成功（wxt build，339KB 总大小）
- 所有入口点正确构建：popup, sidepanel, github, search, summary, background

## [2026-05-13] Ollama 集成修复

### 修复
- 设置用户级环境变量 `OLLAMA_ORIGINS=*`，修复浏览器插件 CORS 403 错误
- 设置用户级环境变量 `OLLAMA_MODELS=D:\ollma\model`，修复模型找不到问题
- 移除所有 Ollama 请求中的 `think: false` 参数（当前 Ollama 版本不支持，导致 500 错误）
- 使用 `/no_think` 提示词后缀替代 `think: false` 参数，禁用 Qwen3.5 思考模式
- 修复 ai-service.ts 中 chat/stream 方法变量声明位置错误（const 在对象字面量内部）

### 验证
- Ollama generate API 无 `think` 参数测试通过（qwen3.5:0.8b 响应正常）
- 插件重新构建成功（339KB）

## [2026-05-13] Phase 2 - API 网关 + 云模型支持

### 新增

#### 后端 (backend/)
- ProviderConfigEntity JPA 实体 + ProviderConfigRepository：云端模型配置持久化（MySQL）
- ApiKeyEncryptionService：AES-256-GCM 加密存储 API Key
- ProviderConfigService：云端配置管理（CRUD + 密钥加解密）
- ProviderConfigController：`/api/settings/providers` REST API（列表/查询/创建/更新/删除）
- RateLimitFilter：IP + 路径级别限流（60 req/min on `/api/ai/*`）
- AiRequest 新增 `apiKey`、`apiUrl` 字段，支持请求级密钥传递
- AiModelService 重构：支持从请求或 DB 动态获取 API Key/URL/Model

#### 插件端 (extension/)
- Settings 页面增强：云端模式增加 Model Name 字段、自定义模式增加 Model Name 字段
- Settings 保存时同步将 API Key 写入后端加密存储（通过 `/api/settings/providers`）
- ai-service.ts 新增 `getAuthProvider()` 方法，云端/自定义模式自动携带 provider/apiKey/apiUrl
- AnalyzeRequest 接口新增 `provider`、`model`、`apiKey`、`apiUrl`、`messages`、`prompt` 字段

### 修复
- 后端 OllamaProvider 移除所有 `think: false` 参数（与前端保持一致，改用 `/no_think` 提示词）
- 后端 OllamaProvider chat/chatStream 方法追加 `/no_think` 用户消息

### 验证
- 后端 Maven clean compile 通过（24 个源文件）
- 插件 wxt build 通过（344KB）
- Lombok 注解处理正常
- MySQL provider_configs 表将随 JPA ddl-auto=update 自动创建

## [2026-05-13] 插件 UI 修复 + Qwen3.5 思考模式彻底禁用

### 新增
- background.ts：右键菜单新增「Open AI Chat」选项，通过 `chrome.sidePanel.open()` 打开侧边栏
- SidePanel 增加 ⚙️ 设置按钮，点击在新标签页打开 Popup 设置页
- SidePanel 对话改为流式输出（`chatStream`），增加打字光标效果
- SidePanel 内置设置面板，可查看当前模型模式、模型名称、后端地址
- 后端 `provider_configs` 表由 JPA 自动创建成功（MySQL 验证通过）

### 修复
- Popup 白屏问题：移除 `openPanelOnActionClick: true`，点击图标恢复弹出 Popup 设置页
- Popup 渲染问题：`definePopup` 改为标准 `createRoot` DOM 渲染
- 侧边栏设置按钮无效：`openOptionsPage()` 改为 `chrome.tabs.create()` 打开设置页
- Qwen3.5 思考模式导致 AI 输出卡死：全面从 generate API 迁移到 chat API
  - 后端 OllamaProvider 的 generate/generateStream 也改用 chat API 实现
  - 流式输出增加 `role === 'thinking'` 过滤，不输出思考内容
- `/no_think` 放在用户消息开头（而非独立消息）可将思考时间从 32s 降至 4s
  - 独立消息 `/no_think` 或 `/set nothink` 均导致超时或更长思考
  - 前端 `withNoThink()` 方法自动为首个 user 消息添加 `/no_think\n` 前缀
  - 后端 OllamaProvider 同样为首个 user 消息添加 `/no_think\n` 前缀
- GitHubCard/SummaryPanel 添加 "AI is thinking..." 旋转加载提示，首个内容块到达后自动移除

### 构建
- 前端 wxt build 通过（345KB）
- 后端 Maven clean compile 通过

## [2026-05-14] Qwen3.5 思考模式最终解决方案

### 修复
- **确认 `think: false` API 参数是关闭思考模式的正确方法**（Ollama 0.23.3 支持）
  - API 调用时在请求体中添加 `"think": false` 即可彻底禁用思考
  - 测试结果：qwen3.5:2b 7 秒输出，`thinking` 字段为 null
- 前端 `callOllamaChat/callOllamaChatStream` 的 fetch body 中添加 `think: false`
- 后端 `OllamaProvider` 全部 4 个方法的请求体添加 `body.put("think", false)`
- 移除 `/no_think\n` 前缀逻辑和 `withNoThink()` 方法（对 2b 反而导致超时）
- 移除之前误提交的 Qwen Studio.html 及附属文件

### 总结
| 方法 | qwen3.5:2b 效果 |
|------|----------------|
| `generate` API | 54s 超时/空响应 |
| `chat` API 无参数 | 8.5s，有 thinking |
| `chat` API + `/no_think` 前缀 | 120s 超时 |
| `chat` API + `think: false` | **7s，无 thinking** ✅ |

### 验证
- Ollama API 测试 `think: false` 参数有效（7s, `Has thinking: False`）
- 前端 wxt build 通过（345KB）
- 后端 Maven clean compile 通过
- Spring Boot 启动成功（localhost:8080）

## [2026-05-14] 搜索匹配度算法优化

### 新增
- URL 权威信号扩展到 8 级分类 60+ 站点（政府/新闻/大企业/学术/开源组织）
- AI 精简评分格式 `| XX`（仅增加 ~5 token/结果）
- 点击行为自动记录到 `chrome.storage.local`，二次搜索同一链接自动加分
- Console 输出完整评分明细（AI/kw/url/clicks 各维度分数）

### 修改
- 匹配度公式最终定版：**AI 评分 × 70% + 关键词重叠 × 10% + URL 权威 × 15% + 点击行为 × 5%**
- AI prompt 精简为 `标签1, 标签2 | 分数` 格式，减少推理时间
- 搜索防抖从 1.5s 延长到 3s，防止重复触发
- 加载图标去重检查，避免多个 "analyzing..." 同时出现

### 修复
- 解析器支持混合格式（编号行 + 无编号行 + `| XX` 后缀）
- `tagsMap` 未定义导致分析卡住的 bug
- 标签中出现双匹配度（`标签3 | 85` 被当作标签文字）

## [2026-05-14] 社区规范完善

### 新增
- README.md：项目介绍、功能特性、架构图、安装指南、使用手册、API 端点文档
- LICENSE：MIT 开源协议
- CONTRIBUTING.md：贡献指南（环境搭建、提交规范、代码风格）
- .editorconfig：统一编辑器配置（缩进、换行、编码）
- package.json `typecheck` 脚本：`tsc --noEmit`

### 修改
- .gitignore 扩展：增加 IDE 专属文件、日志目录等忽略规则

---

## [2026-05-14] 今日重大修改汇总

### Phase 3：网页 AI 摘要（`6e1f942`）
- `Ctrl+Shift+S` 快捷键触发 AI 摘要（wxt.config.ts + background.ts）
- 后端 `ContentExtractorService`：Jsoup 网页内容提取（去导航/广告/脚本）
- 后端 `/api/ai/summary` + `/api/ai/summary/stream` 端点（支持 URL 自动抓取）
- SummaryPanel 增加 "AI is thinking..." 旋转加载提示

### Phase 4：搜索结果 AI 增强（`52770b2` → `e24e34e`）
- 搜索标签批量 AI 分析：提取结果 → 批量 prompt → 流式调用 → 解析 → 注入
- **匹配度多维度评分系统**（最终版）：
  - AI 综合评分 70% + 关键词重叠 10% + URL 权威信号 15% + 点击行为 5%
  - URL 权威信号 8 级分类 60+ 站点（政府/新闻/大企业/学术/开源组织）
  - 点击行为自动记录到 `chrome.storage.local`，二次搜索自动加分
  - 颜色编码：🟢80+ 🟠50-80 🔴<50
- Google DOM 选择器多层兜底（`#search .g` → `#rso .g` → `h3`）
- 匹配 `*.google.com/*` 全覆盖所有地区 TLD
- 后端 `/api/ai/search/tags` + `/api/ai/search/tags/stream` 端点

### 搜索解析器迭代修复
- 支持编号行 + 无编号行混合格式解析
- 自动剥离 `| 85` 后缀避免双匹配度
- `tagsMap` 未定义 bug 修复
- 标签注入防御：`element.isConnected` 检查 + `findAppendTarget` 回退
- 防抖 3s + 加载图标去重

### 社区规范完善（`bd2bcae` / `79aa50a`）
- README.md：功能特性 / 架构图 / 安装指南 / API 端点文档
- LICENSE：MIT 开源协议
- CONTRIBUTING.md：贡献指南 / 提交规范 / 代码风格
- .editorconfig：统一编辑器配置

### Qwen3.5 思考模式最终方案（`c077d67`）
- **`think: false` API 参数彻底禁用思考**（验证：qwen3.5:2b 7s 输出，无 thinking）
- 前端 `callOllamaChat/Stream` + 后端 `OllamaProvider` 全部添加 `think: false`
- `/no_think` 前缀对 2b 反致超时（120s），已移除
- `/set nothink` 仅 CLI 交互模式有效，API 无效

## [2026-05-20] API 调用性能全面优化

### 前端 (extension/)

#### AIService 缓存与去重
- `loadConfig()` 添加内存缓存 + 请求去重，避免每次 API 调用重复读取 `chrome.storage`
- 新增 `pendingRequests` Map，相同请求并发时自动复用 Promise（防止重复 AI 调用）
- 新增 `requestKey()` 方法生成请求去重键

#### 动态 import → 顶层并行预加载
- `github.content.ts`：3 层嵌套 `import().then()` 改为 `Promise.all` 顶层并行预加载，消除串行延迟
- `summary.content.ts`：3 个动态 import 改为 `Promise.all` 并行预加载
- `search.content.ts`：模块预加载到 `main()` 顶部，运行时零 import 开销

#### 搜索增强响应提速
- 防抖从 3000ms 降至 1000ms，搜索结果出现后更快触发分析
- `AIService` 实例复用（不再每次 `enhanceSearchResults` 都创建新实例）

### 后端 (backend/)

#### 流式 SSE 最大瓶颈修复
- **移除所有 5 处 `delayElements(Duration.ofMillis(50))`** — 每个 token 额外延迟 50ms，500 token 响应多等 25 秒
- 影响端点：`/analyze/stream`、`/analyze/github/stream`、`/chat/stream`、`/summary/stream`、`/search/tags/stream`

#### HTTP 客户端超时优化
- `RestTemplateConfig`：连接超时 10s→5s，读超时 120s→90s
- `WebClientConfig`：新增连接超时(5s)、读超时(90s)、写超时(30s) 配置
- `WebClientConfig`：始终创建带连接池的 `ReactorClientHttpConnector`（代理关闭时也保持性能）
- `OpenAiCompatibleProvider`：流式请求添加 `Accept: text/event-stream` 头，改善 SSE 兼容性

#### 代理配置优化
- `ProxyConfig`：`nonProxyHosts` 扩展覆盖所有 172.16-31.x 私网段、`.local`、`.internal`
- Ollama 本地请求不再绕行代理

#### 超时配置
- `application.yml`：Ollama 超时 120s→90s

## [2026-05-20] 搜索结果打分算法重构

### 评分引擎 `calculateFinalScore`

| 维度 | 旧算法 | 新算法 |
|------|--------|--------|
| AI 权重 | 固定 70% | 动态信任因子 45%-55%（关键词匹配度越高越信任AI） |
| 关键词权重 | 10% | 20% |
| 标题匹配 | 无 | 10%（新增独立信号） |
| URL 信号 | 15% | 15% |
| 点击加成 | 固定 `n×5` 上限10 | 对数加成 `3+log2(n+1)×3` 上限12 |
| AI 缺失兜底 | 固定 50 分 | 纯信号公式：kw 45% + title 20% + url 35% |
| 交叉验证 | 无 | AI 低分+关键词高分→自动提分；AI 高分+关键词极低→自动扣分 |

### 关键词匹配 `tokenize` 重写
- 全新分词器：中文 n-gram 拆分（2-4字滑窗），搜索"前端开发"可匹配标题中"前端"和"开发"
- 英文单字母词保留（C, R, Go 等技术词不再丢失）
- 标题命中权重 ×2（`titleHits * 2 + descHits`）
- 模糊匹配层：精确比 ×80 + 子串匹配 ×20

### URL 信号 `computeUrlSignal` 重构
- `else-if` 互斥瀑布 → 累加式评分（可叠加域名+子域名+路径信号）
- 新增路径信号：`/docs` `/api` `/tutorial` +8、`/wiki` `/faq` +6、`/blog` +3、`/download` `/pricing` -4
- 新增文档子域名加分：`docs.` `developer.` `learn.` +10
- 新增 MDN/Android/Apple 开发者文档域名专属 +25
- 新增 URL 深度评分（根路径 -3，1层 +1）
- 新增 TLD 评分（.org +5, .dev +4, .io +3, .app +2）

### 解析鲁棒性 `parseRelevanceScores`
- 支持 6 种分数格式：`| 85`、`| 85/100`、`（85）`、`(85%)`、`：85`、`：85/100`
- `parseBatchResponse` 同步增强：支持全角括号、编号后全角符号等变体

### Prompt 优化 `buildSearchBatchPrompt`
- 精简指令文本，减少 token 数
- 明确要求"标签简短 2-4 字"和"不要输出其他内容"，降低格式偏差率

### 点击跟踪 `setupClickTracking` 重构
- 从全 URL 跟踪改为域名级聚合，避免 `chrome.storage` 无限膨胀
- 存储 200 条上限，按最近点击时间排序淘汰最旧记录
- 新增 `lastClick` 时间戳字段（为将来时间衰减做准备）

### 评分 UI `createScoreBadge`
- 从 3 级颜色改为 4 级：≥80 高匹配(绿)、≥65 较相关(蓝)、≥45 一般(橙)、<45 低相关(红)
- 标签文字从数值改为语义：高匹配/较相关/一般/低相关
- 标签样式加边框和更中性配色（#f0f4f8 背景 + #37474f 文字 + #cfd8dc 边框）