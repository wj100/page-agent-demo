## 1. Repository Scaffolding

- [x] 1.1 Create top-level `package.json` with npm workspaces declaring `sdk` and `server`; add root scripts: `dev` (runs server + SDK watch concurrently), `build` (builds SDK), `start` (runs server only)
- [x] 1.2 Create `.gitignore` covering `node_modules/`, `.env`, `sdk/dist/`, `.DS_Store`, `.superpowers/`
- [x] 1.3 Create `.env.example` with `DEEPSEEK_API_KEY=sk-your-key-here` and a leading comment
- [x] 1.4 Create initial `README.md` with: one-paragraph overview, prerequisites (Node 18+), three-step quickstart (`cp .env.example .env` + fill key, `npm install`, `npm run dev`), the DevTools paste snippet, the three URLs the server exposes

## 2. Node Server (`server/`)

- [x] 2.1 Create `server/package.json` with `"type": "module"`, dependency `dotenv`, start script `node server.js`
- [x] 2.2 Implement `server/server.js` skeleton using `node:http`: load `.env` via `dotenv`, bind to `process.env.PORT || 3000`, route dispatcher matching on method + path prefix
- [x] 2.3 Implement CORS middleware: set `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET, POST, OPTIONS`, `Access-Control-Allow-Headers: Content-Type, Authorization` on every response; handle `OPTIONS` preflights with HTTP 204
- [x] 2.4 Implement `POST /v1/chat/completions` handler: read request body, replace/inject `Authorization: Bearer <DEEPSEEK_API_KEY>`, forward to `https://api.deepseek.com/v1/chat/completions` via global `fetch`, stream response body back with status and headers preserved (content-type, transfer-encoding for SSE)
- [x] 2.5 Add startup guard: if `DEEPSEEK_API_KEY` is missing or empty, log a loud warning; respond to `/v1/chat/completions` with HTTP 500 JSON error `{"error": "DEEPSEEK_API_KEY not configured"}` instead of forwarding
- [x] 2.6 Implement `GET /sdk/*` static handler: resolve relative path under `sdk/dist/`, block path traversal, serve with `Content-Type: application/javascript; charset=utf-8` for `.js` and `application/json` for `.map`; 404 if missing (with JSON body hinting to run `npm run build`)
- [x] 2.7 Implement `GET /demo/*` static handler: resolve under `demo/`, default `/demo/` to `index.html`, serve by extension with proper content types; handle `GET /demo` (no slash) with 302 to `/demo/`
- [x] 2.8 Implement `GET /` landing page returning a small HTML with clickable links to `/demo/`, `/sdk/agent-sdk.umd.js`, and `POST /v1/chat/completions`
- [x] 2.9 Add startup banner: on `server.listen` callback, `console.log` three lines: SDK URL, Demo URL, Proxy URL
- [ ] 2.10 Add manual smoke test: with a real key, run `curl -X POST http://localhost:3000/v1/chat/completions -H "Content-Type: application/json" -d '{"model":"deepseek-chat","messages":[{"role":"user","content":"hi"}]}'` and verify a non-error JSON response

## 3. SDK Package Scaffolding (`sdk/`)

- [x] 3.1 Create `sdk/package.json`: name `@page-agent-demo/sdk`, `"type": "module"`, devDeps on `vite`, `typescript`, `@types/node`; dep on `@page-agent/core` (pin exact version)
- [x] 3.2 Create `sdk/tsconfig.json`: target ES2020, module ESNext, `strict: true`, `moduleResolution: "bundler"`, `lib: ["ES2020", "DOM"]`, `declaration: true`, `outDir: dist`
- [x] 3.3 Create `sdk/vite.config.ts`: library mode, entry `src/index.ts`, formats `['umd']`, name `MyAgentSDK`, fileName `agent-sdk.umd`, output to `dist/`, no external deps (bundle everything)
- [x] 3.4 `npm install` and verify `npm run build` (root script) produces `sdk/dist/agent-sdk.umd.js`

## 4. SDK Core Logic (`sdk/src/`)

- [x] 4.1 Create `sdk/src/llm/client.ts`: function `resolveProxyUrl(explicit?: string): string` with fallback chain (explicit → `document.currentScript.src` origin → `window.__MY_AGENT_SDK_URL__` → `http://localhost:3000`); returns base URL with no trailing slash
- [x] 4.2 Create `sdk/src/agent.ts`: exports `createAgent(config: { proxyUrl, model, language, maxSteps })` that instantiates `PageAgentCore` from `@page-agent/core` with `baseURL = proxyUrl + '/v1/chat/completions'` (or the exact path the library expects), `apiKey: 'proxy'` dummy value, experimental tools disabled (`customTools: { execute_javascript: null }`)
- [x] 4.3 Verify event wiring: `agent.addEventListener('activity', ...)`, `'statuschange'`, `'historychange'` — return the raw agent so the UI layer can subscribe

## 5. SDK UI (`sdk/src/ui/`)

- [x] 5.1 Create `sdk/src/styles.ts`: export a single CSS string (template literal) with scoped selectors for `.fab`, `.dialog`, `.activity`, `.message`, error states; use CSS variables for theme colors
- [x] 5.2 Create `sdk/src/ui/root.ts`: export `mountShadowRoot(zIndex): { host: HTMLDivElement, shadow: ShadowRoot }` that creates `<div id="my-agent-sdk-root">`, attaches an open shadow root, injects the CSS string as a `<style>` inside, sets `z-index` on host
- [x] 5.3 Create `sdk/src/ui/fab.ts`: export `createFab({ position, onClick, shadow }): HTMLButtonElement` — circular button with gradient background, `✦` glyph, hover animation, positioned fixed via CSS class
- [x] 5.4 Create `sdk/src/ui/activity-stream.ts`: export a component that takes an `agent` instance and renders live activity cards (thinking / executing / completed / error) as the agent emits events; auto-scroll on new entries
- [x] 5.5 Create `sdk/src/ui/dialog.ts`: export `createDialog({ agent, shadow, language, onClose }): { el, open, close, toggle }` — dialog with header (title + close), scrollable activity area (uses activity-stream), input textarea + send button, stop button when running
- [x] 5.6 Wire dialog input to `agent.execute(text)`, stop button to `agent.stop()`; disable send while running; display user-submitted text as the first "message" in the stream
- [x] 5.7 Implement error-message mapping: connection refused → "无法连接助手服务，请检查代理是否启动"; 401 → "API Key 无效，请检查代理配置"; maxSteps exceeded → "任务过于复杂，已停止"

## 6. SDK Entry Point

- [x] 6.1 Create `sdk/src/index.ts`: export `init(options?: InitOptions): SDKInstance`. Implement idempotency: if a prior instance exists on `window.__MY_AGENT_SDK_INSTANCE__`, call its `destroy()` first
- [x] 6.2 Inside `init()`: resolve proxyUrl, mount shadow root, create agent, create FAB, create dialog; attach FAB click → `dialog.toggle()`; store instance reference on window
- [x] 6.3 Implement `SDKInstance.destroy()`: remove shadow host from document, dispose agent, clear window reference
- [x] 6.4 Attach UMD global: add `if (typeof window !== 'undefined') window.MyAgentSDK = { init }` at module end so the UMD wrapper exports work for plain `<script>` users
- [x] 6.5 Add retry-with-backoff wrapper around agent's LLM calls (3 retries, exponential): intercept via agent hooks if available, otherwise rely on `PageAgentCore`'s own `maxRetries: 3` config

## 7. Demo Fake SaaS (`demo/`)

- [x] 7.1 Create `demo/index.html`: semantic layout with `<header>` (title + faux user), `<aside>` (sidebar: 订单 / 统计 / 客户 / 设置), `<main>` (filter bar + order list), `<script src="/sdk/agent-sdk.umd.js">` + `<script>MyAgentSDK.init()</script>` at end of body
- [x] 7.2 Create `demo/styles.css`: clean, neutral SaaS look — system font stack, CSS grid for the main layout, hover states on rows, subtle card shadows; light theme only
- [x] 7.3 Create `demo/app.js`: initialize `window.__mockDB` with 20 seeded orders (varied status: 已完成 / 待处理 / 已取消, customers, amounts, dates); render list into `<tbody>` on load
- [x] 7.4 Implement filter bar: status `<select>` with `aria-label="状态筛选"`; change event re-renders the list from `__mockDB` with the predicate applied
- [x] 7.5 Implement `新建订单` button: opens a modal with form fields (客户, 金额, 状态); submit adds to `__mockDB` and re-renders
- [x] 7.6 Implement row action menu: each row has a kebab button (`aria-label="更多操作"`) that opens a menu with "标记为已完成", "取消订单", "删除"; each writes to `__mockDB` and re-renders
- [x] 7.7 Implement `统计` section: sidebar click swaps main content to a stats panel showing total orders, total revenue, count by status; all values computed from `__mockDB`
- [x] 7.8 Verify all interactive elements have text labels or `aria-label` so page-agent can locate them

## 8. End-to-End Verification

- [x] 8.1 Start server, verify banner shows three URLs
- [x] 8.2 Open `/demo/`, verify FAB appears within 2s
- [ ] 8.3 Click FAB, dialog opens; type `筛选出已完成的订单`, press send; verify agent operates the filter and list updates
- [ ] 8.4 Type `新建一个订单，客户叫赵六，金额 888`; verify new row appears
- [ ] 8.5 Type `把订单 #002 标记为已完成`; verify row status changes
- [ ] 8.6 Type `统计页面里当前总金额是多少`; verify agent navigates to stats and reports the number
- [ ] 8.7 Stop the server (simulate unreachable proxy); send any task; verify the "无法连接助手服务" error surfaces
- [x] 8.8 Paste the DevTools snippet into a fresh unrelated page (e.g., about:blank with a fetched page or any simple HTML); verify SDK loads and initializes (will fail LLM call due to CORS on the other page's origin being fine since proxy allows `*`)
- [x] 8.9 Inspect built bundle with `grep -E 'sk-[A-Za-z0-9]{20,}' sdk/dist/agent-sdk.umd.js`; verify no API key leaks
- [x] 8.10 Inspect host page DOM; verify all SDK UI is inside the shadow root and no SDK `<style>` elements exist in the host light DOM

## 9. Documentation

- [x] 9.1 Expand `README.md`: architecture diagram (ascii), complete integration guide with three code snippets (DevTools paste, script tag, demo page), environment variable reference, troubleshooting section (proxy not running, key invalid, CORS)
- [x] 9.2 Add a short "How it works" section in README linking out to alibaba/page-agent, explaining the DOM→text→tool-call loop at a high level
- [ ] 9.3 Verify README quickstart works from a fresh clone: `cp .env.example .env` → edit key → `npm install` → `npm run dev` → open `http://localhost:3000/demo/`
