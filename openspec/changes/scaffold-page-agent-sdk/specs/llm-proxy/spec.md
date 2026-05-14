## ADDED Requirements

### Requirement: Single-Port Service
The local Node service SHALL listen on a single configurable TCP port (default `3000`) and serve three distinct route groups from the same process: LLM proxy, SDK bundle hosting, and demo page hosting.

#### Scenario: All routes respond on one port
- **WHEN** the server is started with `node server/server.js`
- **THEN** `GET /sdk/agent-sdk.umd.js`, `GET /demo/`, and `POST /v1/chat/completions` all succeed against `localhost:3000` in the same process

#### Scenario: Configurable port
- **WHEN** the server is started with `PORT=4000 node server/server.js`
- **THEN** the service binds to port 4000 and all routes respond there

### Requirement: DeepSeek Reverse Proxy
The service SHALL accept `POST /v1/chat/completions` requests in OpenAI-compatible format, inject the `DEEPSEEK_API_KEY` environment variable as the `Authorization: Bearer <key>` header, forward the request to `https://api.deepseek.com/v1/chat/completions`, and return the response (including SSE streaming) to the client unchanged.

#### Scenario: Successful proxy call
- **WHEN** a client POSTs a valid OpenAI-compatible chat request to `/v1/chat/completions` with any or no Authorization header
- **THEN** the server forwards the request to DeepSeek with the server-side API key and pipes the response (status, headers, body) back to the client

#### Scenario: Streaming support
- **WHEN** a client sends `"stream": true` in the request body
- **THEN** the server forwards the request with streaming enabled and pipes the SSE response chunks back without buffering the entire body

#### Scenario: Missing API key in env
- **WHEN** the server starts without `DEEPSEEK_API_KEY` set in the environment
- **THEN** the server logs a clear error on startup and responds to `/v1/chat/completions` requests with HTTP 500 and a JSON body `{"error": "DEEPSEEK_API_KEY not configured"}`

### Requirement: API Key Confinement
The `DEEPSEEK_API_KEY` MUST never appear in any response body, log line, or error message returned to the client. It MUST be read only from the process environment (loaded from `.env`) and MUST NOT be committed to the repository.

#### Scenario: Key never leaks in error response
- **WHEN** the upstream DeepSeek API returns any response (success, 4xx, or 5xx)
- **THEN** the response body forwarded to the client contains no substring matching the server's `DEEPSEEK_API_KEY` value

#### Scenario: Example env file present, real env ignored
- **WHEN** the repository is inspected
- **THEN** a `.env.example` file exists with a placeholder value, and `.env` is listed in `.gitignore`

### Requirement: CORS for Cross-Origin Host Pages
The service SHALL respond to all routes with CORS headers that allow any origin (`Access-Control-Allow-Origin: *`) and the HTTP methods and headers needed for `<script>` loading and `POST /v1/chat/completions` calls from any host page.

#### Scenario: Preflight from host origin
- **WHEN** a browser sends an OPTIONS preflight for `/v1/chat/completions` from a host page origin (e.g., `https://app.example.com`)
- **THEN** the server responds with `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: POST, OPTIONS`, and `Access-Control-Allow-Headers: Content-Type, Authorization` and HTTP 204

#### Scenario: SDK fetched cross-origin
- **WHEN** a host page at origin A loads `<script src="http://localhost:3000/sdk/agent-sdk.umd.js">`
- **THEN** the script loads successfully and subsequent `fetch('/v1/chat/completions')` calls from the SDK do not fail with CORS errors

### Requirement: SDK Static Hosting
The service SHALL serve the built SDK bundle and source map under `GET /sdk/*`, resolving files from the `sdk/dist/` directory with appropriate `Content-Type` headers (`application/javascript` for `.js`, `application/json` for `.map`).

#### Scenario: Bundle served with correct content type
- **WHEN** a client requests `GET /sdk/agent-sdk.umd.js`
- **THEN** the response has `Content-Type: application/javascript; charset=utf-8` and the body is the UMD bundle contents

#### Scenario: Missing build
- **WHEN** the SDK has not been built and `sdk/dist/agent-sdk.umd.js` does not exist
- **THEN** the server responds HTTP 404 with a JSON body explaining that the SDK bundle is missing and must be built

### Requirement: Demo Page Static Hosting
The service SHALL serve the fake-SaaS demo page and its assets under `GET /demo/*`, resolving files from the `demo/` directory, with `GET /demo/` defaulting to `index.html`.

#### Scenario: Demo root
- **WHEN** a browser navigates to `http://localhost:3000/demo/`
- **THEN** `demo/index.html` is returned with `Content-Type: text/html`

#### Scenario: Demo assets
- **WHEN** the demo page requests assets such as `styles.css` or images
- **THEN** the server resolves them relative to the `demo/` directory with appropriate content types

### Requirement: Graceful Startup Banner
On startup the service SHALL log a human-readable banner that lists the three available URLs (SDK bundle, demo, proxy endpoint) so the developer can verify the service is ready.

#### Scenario: Startup output
- **WHEN** the server starts successfully
- **THEN** stdout includes lines showing `SDK: http://localhost:<port>/sdk/agent-sdk.umd.js`, `Demo: http://localhost:<port>/demo/`, and `Proxy: http://localhost:<port>/v1/chat/completions`
