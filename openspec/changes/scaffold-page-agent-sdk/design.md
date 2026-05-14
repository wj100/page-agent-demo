## Context

`alibaba/page-agent` is a MIT-licensed client-side GUI agent that turns the DOM into LLM-readable text and executes LLM tool calls as synthetic DOM events. It ships both a high-level `PageAgent` class (with a built-in Panel UI) and a lower-level `PageAgentCore` class (headless). It natively supports OpenAI-compatible LLM endpoints, including DeepSeek (`baseURL: https://api.deepseek.com/v1`).

For this project the user wants to embed a "tell the assistant what you want" control into an existing SaaS product by pasting a `script` tag or a DevTools snippet. Three constraints shape the architecture:

1. **API key must not be in the browser.** The DeepSeek key lives in a local Node process's `.env`; the browser talks to that process, which forwards to DeepSeek.
2. **Zero build step in the host product.** A single UMD file loaded via a `script` tag is the only integration surface.
3. **UI must not collide with host styles.** Host SaaS CSS is unknown and often aggressive.

The repository is empty today. This change scaffolds the whole thing.

## Goals / Non-Goals

**Goals:**
- Host product gets the FAB + dialog by adding one `script` tag or pasting ~5 lines into DevTools.
- `MyAgentSDK.init()` with zero arguments is the happy path and must work.
- `DEEPSEEK_API_KEY` never leaves the Node process.
- SDK UI is fully isolated from host CSS (Shadow DOM).
- A fake SaaS demo lets any reader verify the system end-to-end locally within 60 seconds.
- Single Node process hosts three things (LLM proxy, SDK bundle, demo) so there is exactly one `node server/server.js` to run.

**Non-Goals:**
- Host-registered custom tools (deferred; v1 is DOM-only).
- Multi-tenant key management, per-user rate limiting, auth on the proxy.
- HTTPS, production deployment, containerization.
- NPM publication.

## Decisions

### D1. Wrap PageAgentCore, not PageAgent

**Choice:** the SDK uses `PageAgentCore` from `@page-agent/core` and renders its own FAB + dialog.

**Why:** the built-in `PageAgent` Panel is injected into `document.body` directly and offers limited customization; its CSS can leak to the host page. `PageAgentCore` is event-driven (`activity`, `statuschange`, `historychange`) which is perfect for our own dialog to render.

**Alternatives considered:** use `PageAgent` and restyle the Panel — rejected because Shadow DOM isolation and FAB ergonomics become fights with the library.

### D2. Shadow DOM for all SDK-owned UI

**Choice:** create a single root `div` in `document.body` and attach an open shadow root. All FAB, dialog, and style nodes live inside the shadow root.

**Why:** host pages routinely have global `button`, `*`, or reset rules that destroy third-party widgets. Shadow DOM is the only reliable answer.

**Trade-off:** DevTools inspection requires opening the shadow root explicitly. Accepted — the cost is small, and users can still inspect.

### D3. Single Node service on one port

**Choice:** one Node process binds port 3000 and handles three route groups (`/v1/chat/completions`, `/sdk/*`, `/demo/*`).

**Why:** simplifies the "how do I run this" story to `node server/server.js`. Avoids two separate services, two ports, two sets of CORS config.

**Alternative:** two processes (proxy + static) — rejected as unnecessary.

**Implementation:** use `node:http` standard library only, no express/fastify. Keeps the server file under ~150 lines and dependency-free (except `dotenv`).

### D4. Proxy URL auto-derivation from script src

**Choice:** when `init()` is called without `proxyUrl`, the SDK reads `document.currentScript.src`, takes its origin, and uses that as the proxy base URL.

**Why:** eliminates the most common integration mistake ("I forgot to configure the URL"). For the DevTools paste path, the user just uses the same origin they loaded the script from.

**Fallback:** if `document.currentScript` is null (async inject), fall back to `window.__MY_AGENT_SDK_URL__` or `http://localhost:3000`.

### D5. Bundle shape: UMD via Vite

**Choice:** Vite in library mode, output format `umd`, single file at `sdk/dist/agent-sdk.umd.js`, globals object `MyAgentSDK`.

**Why:** Vite gives us zero-config TypeScript, fast watch mode, and `lib` build handles UMD cleanly. `@page-agent/core` is bundled in (not externalized) so the host needs zero extra scripts.

**Trade-off:** bundle size ~200–300KB. Acceptable for a dev-focused tool; can revisit with code-splitting later.

### D6. OpenAI-compatible wire format

**Choice:** the proxy implements exactly `POST /v1/chat/completions` in OpenAI shape. The SDK passes a dummy `apiKey: 'proxy'` to `PageAgentCore` because the library requires a non-empty string but the proxy ignores it.

**Why:** `@page-agent/core` speaks OpenAI protocol natively. Matching that on the proxy means zero translation code and zero fiddling with library internals.

### D7. Streaming SSE pass-through

**Choice:** proxy uses `fetch` + `ReadableStream.pipeTo` to stream SSE bytes from DeepSeek back to the client without buffering.

**Why:** `PageAgentCore` may use streaming responses; we do not want to collapse them. Also keeps time-to-first-token low for the dialog's activity stream.

### D8. Safety defaults

**Choice:** disable `execute_javascript` and other experimental tools by default; cap at `maxSteps: 40`.

**Why:** the SDK will be loaded on arbitrary host pages. A rogue LLM tool call that runs arbitrary JS in the host context is an XSS vector.

## Public API Shapes

SDK entry (`sdk/src/index.ts`):

```ts
export interface InitOptions {
  proxyUrl?: string
  model?: string
  language?: 'zh-CN' | 'en-US'
  position?: 'bottom-right' | 'bottom-left'
  zIndex?: number
  maxSteps?: number
  autoOpen?: boolean
}

export interface SDKInstance {
  open(): void
  close(): void
  toggle(): void
  execute(task: string): Promise<void>
  destroy(): void
}

export function init(options?: InitOptions): SDKInstance

declare global {
  interface Window {
    MyAgentSDK: { init: typeof init }
  }
}
```

Server (`server/server.js`) routes:

| Method | Path | Purpose |
|---|---|---|
| POST | `/v1/chat/completions` | LLM reverse proxy |
| OPTIONS | `/v1/chat/completions` | CORS preflight |
| GET | `/sdk/*` | Serves files from `sdk/dist/` |
| GET | `/demo` then redirect to `/demo/` | Convenience redirect |
| GET | `/demo/*` | Serves files from `demo/`, defaults to `index.html` |
| GET | `/` | Landing with links to the above |

## Repository Layout

```
page-agent-demo/
├── README.md
├── .env.example                  DEEPSEEK_API_KEY=sk-...
├── .gitignore                    includes .env, node_modules, sdk/dist
├── package.json                  workspaces: sdk, server
├── sdk/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts              exports init(); attaches to window
│       ├── agent.ts              PageAgentCore wiring
│       ├── ui/
│       │   ├── root.ts           Shadow DOM host
│       │   ├── fab.ts
│       │   ├── dialog.ts
│       │   └── activity-stream.ts
│       ├── llm/
│       │   └── client.ts         baseURL resolution
│       └── styles.ts             CSS string injected into shadow root
├── server/
│   ├── package.json
│   └── server.js
├── demo/
│   ├── index.html                order management fake SaaS
│   ├── app.js                    mock DB + UI behavior
│   └── styles.css
└── openspec/                     this folder
```

## Risks / Trade-offs

- **[Risk] CORS edge cases in some browsers/extensions** → Mitigation: proxy returns `*` for all origins in dev; document the constraint in README; add a clear error surface in the dialog ("无法连接助手服务...").
- **[Risk] Shadow DOM blocks some global CSS resets the host expects on its own DOM** → We only put SDK UI in the shadow root; host DOM is untouched. No risk to host.
- **[Risk] `document.currentScript` is null for dynamically appended scripts in some code paths** → Mitigation: fallback order (explicit `proxyUrl` option → `window.__MY_AGENT_SDK_URL__` → `http://localhost:3000`).
- **[Risk] `@page-agent/core` API churn** → Mitigation: pin exact version in `sdk/package.json`; re-run integration test (demo) whenever bumping.
- **[Risk] DeepSeek API format drift from OpenAI** → Mitigation: proxy does not transform the request body, so any DeepSeek-specific fields pass through unchanged. Document in README that the SDK assumes OpenAI-compatible responses.
- **[Trade-off] UMD bundle size (~200–300KB)** → Acceptable for dev tool; reconsider with code-splitting if public distribution becomes a goal.
- **[Trade-off] `node:http` raw server vs framework** → Simpler and dependency-free, at the cost of more manual parsing (query, body, path). File stays ~150 lines.

## Migration Plan

This is a greenfield project — no migration. Rollback = delete the repo contents. No existing specs are modified.

## Open Questions

- Should the proxy optionally log request/response bodies to a local file for debugging? (Deferred; add later behind a `DEBUG_LOG=1` env flag if needed.)
- Should the FAB be draggable by the user? (Deferred; fixed bottom-right for v1.)
- Should we ship a dark-mode variant? (Deferred; the dialog uses neutral colors that work on light backgrounds; dark support added if the demo later needs it.)
