# 更新日志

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