## Why

Host SaaS products currently have no low-friction way to offer a "tell the assistant what you want" experience. Each team rolls its own chat UI, command palette, or tutorial modal. We want a drop-in SDK so any web product can paste a `<script>` tag (or a few lines in DevTools) and instantly get a natural-language control surface powered by an LLM. `alibaba/page-agent` already solves the hard part — turning DOM state into LLM-readable text and executing clicks/input as tool calls — but it does not ship with a dialog UX suited for embedding, and it has no opinionated story for keeping API keys off the browser. This change fills that gap.

## What Changes

- Add a **UMD SDK bundle** (`agent-sdk.umd.js`) that injects a floating action button (FAB) + chat dialog into any host page. Wraps `@page-agent/core`; built-in Panel is not used. UI is rendered inside a Shadow DOM for CSS isolation.
- Add a **local Node service** serving three routes on a single port: a DeepSeek reverse-proxy at `POST /v1/chat/completions` (injects `DEEPSEEK_API_KEY` server-side), a static route `GET /sdk/*` for serving the built SDK bundle, and `GET /demo/*` for a fake SaaS used for local verification.
- Add a **fake SaaS demo page** (order management: list, filter, create, edit, stats) with enough interactive surface to exercise the agent end-to-end.
- Add **dev tooling**: SDK build config (Vite UMD), a dev script that starts the server and watches the SDK, a README that documents the DevTools paste snippet, script-tag usage, and the demo URL.

## Capabilities

### New Capabilities
- `agent-sdk`: Browser-side SDK providing the FAB + dialog UI, wrapping `@page-agent/core`, and talking to an OpenAI-compatible LLM endpoint.
- `llm-proxy`: Local Node service that reverse-proxies DeepSeek, hosts the SDK bundle, and hosts the demo page.
- `demo-saas`: Standalone fake SaaS page used to verify the SDK end-to-end.

### Modified Capabilities
None — this is a greenfield project.

## Impact

- New workspace entries under `sdk/` and `server/`; new static assets under `demo/`.
- New env var: `DEEPSEEK_API_KEY` (read by server only).
- New network surface: one local port (default `3000`) serving LLM proxy + static assets, CORS open for dev.

## Non-goals

- Host products registering custom tools (explicitly deferred — v1 is DOM-only).
- Multi-tenant key management, auth, or rate limiting on the proxy.
- Production deployment hardening (HTTPS, secrets management, containerization).
- NPM publication — SDK is served directly from the local server.
