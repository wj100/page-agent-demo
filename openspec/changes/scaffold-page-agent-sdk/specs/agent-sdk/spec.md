## ADDED Requirements

### Requirement: Single-Call Initialization
The SDK SHALL expose a single global `MyAgentSDK.init(options?)` function. All options MUST be optional, and calling `init()` with no arguments MUST produce a fully working FAB + dialog on the page.

#### Scenario: No-argument init
- **WHEN** a host page loads the UMD bundle and calls `MyAgentSDK.init()` with no arguments
- **THEN** a floating action button appears in the bottom-right corner of the viewport and clicking it opens a chat dialog

#### Scenario: Idempotent re-init
- **WHEN** `MyAgentSDK.init()` is called more than once on the same page
- **THEN** any previously injected FAB and dialog are destroyed before the new instance mounts, so exactly one FAB exists on the page

### Requirement: UMD Bundle Distribution
The SDK SHALL be delivered as a single UMD file loadable via a plain `<script>` tag or via DevTools-pasted `document.createElement('script')` snippet, with no build step required in the host product and no runtime dependency on an external bundler or module loader.

#### Scenario: Plain script tag
- **WHEN** a host page adds `<script src="http://localhost:3000/sdk/agent-sdk.umd.js"></script>` followed by `<script>MyAgentSDK.init()</script>`
- **THEN** the SDK boots without errors and `window.MyAgentSDK` is defined

#### Scenario: DevTools paste
- **WHEN** a user pastes a `document.createElement('script')` + `appendChild` snippet into the browser DevTools console of any web page served over http(s)
- **THEN** the SDK downloads, `onload` fires, `MyAgentSDK.init()` runs, and the FAB becomes visible

### Requirement: Shadow DOM Isolation
All SDK-rendered UI (FAB and dialog) MUST be rendered inside a Shadow DOM root so that host-page CSS cannot affect SDK UI and SDK CSS cannot affect the host page.

#### Scenario: Host page has aggressive global CSS
- **WHEN** the host page has global rules such as `button { all: unset }` or `* { box-sizing: content-box }`
- **THEN** the SDK FAB and dialog still render with their intended styles, verifiable by inspecting the shadow root

#### Scenario: SDK styles leak prevention
- **WHEN** the SDK is initialized on a page
- **THEN** no `<style>` elements with SDK-specific rules appear in the host page's light DOM (only inside the shadow root)

### Requirement: DeepSeek via OpenAI-Compatible Proxy
The SDK SHALL communicate with the LLM using OpenAI-compatible `POST /v1/chat/completions` requests to a configurable proxy base URL. The SDK MUST NOT embed or read a DeepSeek API key.

#### Scenario: Default proxy URL auto-derivation
- **WHEN** `MyAgentSDK.init()` is called without a `proxyUrl` option
- **THEN** the SDK derives the proxy base URL from `document.currentScript.src`'s origin (e.g., `http://localhost:3000`)

#### Scenario: Explicit proxyUrl override
- **WHEN** `MyAgentSDK.init({ proxyUrl: 'https://example.com/api' })` is called
- **THEN** all LLM requests go to `https://example.com/api/v1/chat/completions`

#### Scenario: No API key in bundle
- **WHEN** the built UMD bundle is inspected by string search
- **THEN** no DeepSeek API key pattern (`sk-[A-Za-z0-9]{20,}`) is present

### Requirement: FAB + Dialog UI
The SDK SHALL render a circular floating action button (FAB) in the bottom-right corner of the viewport. Clicking the FAB MUST open a chat dialog that contains an activity stream, a text input, and a send action. The dialog MUST show live agent activity (thinking, executing, completed, error) streamed from `@page-agent/core` events.

#### Scenario: User sends a task
- **WHEN** the user types a natural-language task into the dialog input and presses Enter or clicks the send button
- **THEN** the dialog displays the user message, begins showing activity cards in sequence (e.g., "正在思考...", "点击『新建订单』"), and marks the task as completed or errored when the agent finishes

#### Scenario: User stops a running task
- **WHEN** a task is executing and the user clicks the stop control
- **THEN** the agent aborts at the next safe point and the dialog shows "已停止"

### Requirement: Instance Control API
The returned SDK instance SHALL expose `open()`, `close()`, `toggle()`, `execute(task: string)`, and `destroy()` methods so host products can control the SDK programmatically.

#### Scenario: Programmatic execute
- **WHEN** a host calls `sdk.execute('筛选已完成的订单')` without the dialog being open
- **THEN** the dialog opens automatically and the task begins executing

#### Scenario: Destroy removes all DOM
- **WHEN** `sdk.destroy()` is called
- **THEN** no SDK-owned DOM nodes remain in the document, and `window.MyAgentSDK` remains defined but holds no active instance

### Requirement: Error Handling and Recovery
The SDK SHALL render user-facing error messages in Chinese for common failure modes and MUST NOT crash the host page. Network and LLM errors MUST be retried with exponential backoff up to 3 times before surfacing to the user.

#### Scenario: Proxy unreachable
- **WHEN** the proxy URL returns a connection error (ECONNREFUSED, network failure)
- **THEN** the dialog shows "无法连接助手服务，请检查代理是否启动" and offers a retry control

#### Scenario: Proxy returns 401
- **WHEN** the proxy returns HTTP 401
- **THEN** the dialog shows "API Key 无效，请检查代理配置" and does not retry

#### Scenario: Transient 5xx
- **WHEN** the proxy returns 5xx or a network timeout occurs
- **THEN** the SDK retries up to 3 times with exponential backoff; if all fail, a retry-offering error is shown

### Requirement: Safety Bounds
The SDK MUST cap the number of agent steps per task at a configurable `maxSteps` value (default 40) and MUST disable experimental / high-risk tools (`execute_javascript`) by default.

#### Scenario: maxSteps ceiling
- **WHEN** an agent task exceeds `maxSteps` iterations without reaching a terminal state
- **THEN** the SDK stops the agent and shows "任务过于复杂，已停止"

#### Scenario: execute_javascript disabled
- **WHEN** the LLM emits a tool call for `execute_javascript`
- **THEN** the SDK rejects the tool call without executing it and the dialog surfaces a safety notice
