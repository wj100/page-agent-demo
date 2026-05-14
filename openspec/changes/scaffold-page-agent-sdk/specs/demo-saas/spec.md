## ADDED Requirements

### Requirement: Order-Management Domain
The demo page SHALL present a plausible "order management" SaaS interface (top navigation, left sidebar with sections, main content area) with enough interactive surface to exercise the SDK. The UI MUST include at minimum: an order list view, a filter bar, a "create order" form/modal, an order detail/edit view, and a statistics view.

#### Scenario: Demo loads as a single page
- **WHEN** a browser opens `http://localhost:3000/demo/`
- **THEN** the order list view is shown by default, the sidebar lists sections (订单, 统计, 客户, 设置), and the top bar shows a faux user identity

#### Scenario: Enough surface for agent
- **WHEN** the page is inspected
- **THEN** there exists a filter control with discoverable options (at least one `<select>` or segmented control for status), a `+ 新建订单` button, row-level action menus on each order, and a stats page with at least one aggregate number

### Requirement: Mock Data Store
The demo SHALL use an in-memory mock data store (e.g., `window.__mockDB`) that persists for the lifetime of the page and is mutated by user actions (create/edit/delete/status-change). Reloading the page MUST reset the store to seed data.

#### Scenario: Seed data
- **WHEN** the page loads
- **THEN** `window.__mockDB.orders` contains at least 20 seeded orders with varied statuses (已完成 / 待处理 / 已取消), customers, and amounts

#### Scenario: Mutations are visible
- **WHEN** a user (or the agent) performs a create/edit/delete/status-change action via the UI
- **THEN** the mock store is updated and the visible list reflects the change without a server round-trip

### Requirement: Agent-Exercisable Actions
The demo MUST support the following natural-language commands end-to-end when the SDK is injected: filter by status, create a new order with given fields, mark an order as completed, navigate between sections, and read an aggregate value from the stats view.

#### Scenario: Filter by status
- **WHEN** the user types `筛选出已完成的订单` into the dialog
- **THEN** the agent interacts with the status filter and the list updates to show only orders whose status is `已完成`

#### Scenario: Create a new order
- **WHEN** the user types `新建一个订单，客户叫赵六，金额 888`
- **THEN** the agent opens the new-order form, fills customer and amount, submits, and a new row appears in the list

#### Scenario: Change order status
- **WHEN** the user types `把订单 #002 标记为已完成`
- **THEN** the agent opens the order's action menu, selects the status change, and the row's status updates to `已完成`

#### Scenario: Read aggregate from stats
- **WHEN** the user types `统计页面里当前总金额是多少`
- **THEN** the agent navigates to the stats section and the dialog reports the aggregate figure shown on that page

### Requirement: No Framework Dependency
The demo MUST be implemented with vanilla HTML, CSS, and JavaScript — no React/Vue/Angular/etc. — so it loads without a build step and exercises the SDK in a plain-DOM environment.

#### Scenario: No bundler required
- **WHEN** the `demo/` directory is served statically
- **THEN** the page runs correctly with only HTML/CSS/JS files (no imports from `node_modules`, no transpile step)

### Requirement: SDK Auto-Injection Option
The demo `index.html` SHALL include the SDK by default (via `<script src="/sdk/agent-sdk.umd.js">` plus an `init()` call), so opening the demo URL immediately shows the FAB without any extra step.

#### Scenario: FAB visible on demo load
- **WHEN** a user opens `http://localhost:3000/demo/`
- **THEN** the SDK FAB appears in the bottom-right corner within 2 seconds of page load

### Requirement: Accessible Identifiers for Agent
Interactive elements (buttons, inputs, selects) MUST have stable, human-meaningful text labels (`<button>新建订单</button>`) or accessible names (`aria-label="状态筛选"`) so the text-based page-agent can reliably locate them by their content.

#### Scenario: All action buttons have text
- **WHEN** the DOM is inspected
- **THEN** every button the agent needs to click (`新建订单`, `保存`, `取消`, status change, etc.) has visible Chinese text content or an `aria-label`

#### Scenario: No icon-only buttons without labels
- **WHEN** an icon-only button exists (e.g., a kebab menu)
- **THEN** it has an `aria-label` describing its purpose (e.g., `aria-label="更多操作"`)
