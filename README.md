# page-agent-demo

一个即插即用的**浏览器 SDK + 本地 Node 服务**，可将自然语言操控按钮嵌入任意 Web 产品。
基于 [alibaba/page-agent](https://github.com/alibaba/page-agent) 构建，
通过本地反向代理与 [DeepSeek](https://platform.deepseek.com/) 通信，
API Key 绝不会暴露到浏览器端。

<p align="center">
  <img src="./demo-default.png" alt="Demo 预览" width="760">
</p>

## 架构

```
 ┌───────────────────────────────────────────────────────────────┐
 │ 浏览器（你的产品 / demo 页面）                                  │
 │                                                               │
 │   ┌──────────────────────────┐                                │
 │   │ 你的产品 UI               │           ┌───────────┐ ← 悬浮 │
 │   │                          │           │  ✦ AI 助手│   按钮 │
 │   └──────────────────────────┘           └───────────┘        │
 │                              ┌─────────────────────┐          │
 │                              │  聊天对话框          │          │
 │                              │  (Shadow DOM)       │          │
 │                              └─────────────────────┘          │
 │                                                               │
 │  SDK (UMD, ~190 KB)                                           │
 │  ├── Shadow-DOM 悬浮按钮 + 对话框                               │
 │  ├── @page-agent/core  ← DOM↔文本↔工具调用 循环                 │
 │  └── LLM 客户端 (baseURL = <代理>/v1)                          │
 └─────────────────────┬─────────────────────────────────────────┘
                       │ POST /v1/chat/completions  (OpenAI 格式)
                       ▼
          ┌────────────────────────────────┐
          │ 本地 Node 服务 (端口 3000)      │
          │  • 从 .env 读取 DEEPSEEK_API_KEY│
          │  • 注入 Authorization 请求头    │
          │  • CORS: Allow-Origin: *       │
          │  • 托管 /sdk/、/demo/          │
          └──────────────┬─────────────────┘
                         │
                         ▼
            https://api.deepseek.com/v1/chat/completions
```

**关键特性：** DeepSeek API Key 仅存在于 Node 进程中。浏览器与 `localhost:3000`
通信，代理在转发前注入真实的 `Authorization: Bearer …` 请求头。

## 前置条件

- Node.js **18.17+**（使用内置全局 `fetch`）
- 一个 DeepSeek API Key（[在此获取](https://platform.deepseek.com/api_keys)）

## 快速开始

```bash
cp .env.example .env        # 填入你的 DEEPSEEK_API_KEY
npm install
npm run dev                 # 构建 SDK + 启动服务
```

打开 [http://localhost:3000/demo/](http://localhost:3000/demo/) — 一个假的
订单管理 SaaS 页面会加载出来，右下角有一个 `✦` 悬浮按钮。点击后试试：

- `筛选出已完成的订单`
- `新建一个订单，客户叫赵六，金额 888`
- `把订单 #002 标记为已完成`
- `统计页面里当前总金额是多少`

## 服务暴露的端点（默认端口 3000）

| URL | 用途 |
| --- | --- |
| `GET  /demo/` | 已预加载 SDK 的订单管理假 SaaS |
| `GET  /sdk/agent-sdk.umd.js` | 构建好的 SDK 包 (UMD, ~190 KB) |
| `POST /v1/chat/completions` | DeepSeek 反向代理（兼容 OpenAI 格式） |
| `GET  /` | 列出上述端点的首页 |

## 将 SDK 嵌入你自己的产品

### 方式一 · DevTools 粘贴（零代码侵入）

在浏览器中打开你的产品，打开 DevTools Console，粘贴：

```js
const s = document.createElement('script')
s.src = 'http://localhost:3000/sdk/agent-sdk.umd.js'
s.onload = () => MyAgentSDK.init()
document.head.appendChild(s)
```

### 方式二 · 在 HTML 中添加 `<script>` 标签

```html
<script src="http://localhost:3000/sdk/agent-sdk.umd.js"></script>
<script>MyAgentSDK.init()</script>
```

### 方式三 · 直接跑 demo

`http://localhost:3000/demo/` 已经内建了 SDK。

## SDK API

```ts
MyAgentSDK.init(options?) → SDKInstance

interface InitOptions {
  proxyUrl?: string                              // 默认：从 <script> src 自动检测
  model?: string                                 // 默认：'deepseek-chat'
  language?: 'zh-CN' | 'en-US'                   // 默认：'zh-CN'
  position?: 'bottom-right' | 'bottom-left'      // 默认：'bottom-right'
  zIndex?: number                                // 默认：999999
  maxSteps?: number                              // 默认：40
  autoOpen?: boolean                             // 默认：false
}

interface SDKInstance {
  open(): void
  close(): void
  toggle(): void
  execute(task: string): Promise<void>
  destroy(): void
}
```

`MyAgentSDK.init()` 是**幂等**的 — 再次调用会销毁之前的实例。
当前实例也可以通过 `window.__MY_AGENT_SDK_INSTANCE__` 访问。

## 环境变量

| 变量 | 必填 | 默认值 | 用途 |
| --- | --- | --- | --- |
| `DEEPSEEK_API_KEY` | ✅ 是 | — | 仅服务端读取，绝不暴露到浏览器 |
| `PORT` | 否 | `3000` | 服务监听端口 |

## 工作原理

SDK 封装了 [`@page-agent/core`](https://www.npmjs.com/package/@page-agent/core)。
每次任务执行流程：

1. **观察** — 扫描当前 DOM，将其转换为带索引的文本描述（无需截图）。
2. **思考** — 将任务 + 页面文本发送给 LLM。
3. **行动** — 接收工具调用（如 `click_element_by_index(index=12)`）
   并派发合成的 DOM 事件。
4. **循环** — 直到 LLM 发出 `done`。

因为是基于 DOM 的，page-agent 适用于任何网页 — **只要可交互元素具有人类可读
的文本或 `aria-label` 属性**。假的 SaaS demo 遵循了此规则
（`新建订单`、`aria-label="状态筛选"` 等）。

SDK UI 挂载在 open Shadow DOM 内，宿主页面的 CSS 无法影响悬浮按钮或对话框。

## 常见问题

| 现象 | 可能原因 | 解决方案 |
| --- | --- | --- |
| 对话框显示"无法连接助手服务" | 服务未在 3000 端口启动 | 在另一终端执行 `npm run dev` |
| 对话框显示"API Key 无效" | `DEEPSEEK_API_KEY` 错误或已过期 | 更新 `.env` 并重启服务 |
| 对话框显示"API Key 未配置" | `.env` 文件缺少 Key | `cp .env.example .env` 并填入 |
| DevTools 粘贴后 SDK 加载失败 | 代理 URL 自动检测错误 | 显式传入：`MyAgentSDK.init({ proxyUrl: 'http://localhost:3000' })` |
| 浏览器控制台出现 CORS 错误 | 自定义代理端口 / 非 localhost | 代理默认返回 `Access-Control-Allow-Origin: *`；检查是否命中了正确的 origin |

## 项目结构

```
sdk/                   TypeScript SDK → sdk/dist/agent-sdk.umd.js (Vite)
  src/
    index.ts           入口；将 MyAgentSDK 挂载到 window
    agent.ts           串联 PageAgentCore + PageController
    llm/client.ts      代理 URL 解析
    ui/
      root.ts          Shadow DOM 挂载
      fab.ts           浮动操作按钮
      dialog.ts        聊天对话框 + 错误映射
      activity-stream.ts  实时活动卡片
    styles.ts          作用域 CSS 字符串

server/
  server.js            单文件 Node 服务
                       （代理 + /sdk 静态文件 + /demo 静态文件）

demo/
  index.html           订单管理假 SaaS
  app.js               模拟数据库、筛选、增删改查、统计
  styles.css

openspec/              规格文档、设计文档和任务列表
```

## 许可证

本仓库中的代码用于本地开发。
`@page-agent/core` 由阿里巴巴以 MIT 协议开源。
