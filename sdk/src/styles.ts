export const SDK_STYLES = `
:host {
  all: initial;
}
* {
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif;
}

:host {
  --sdk-brand-1: #5B8DEF;
  --sdk-brand-2: #7B5BEF;
  --sdk-bg: #ffffff;
  --sdk-text: #1d1d1f;
  --sdk-text-soft: #6e6e73;
  --sdk-border: #e5e5ea;
  --sdk-surface: #f5f5f7;
  --sdk-error: #d93025;
  --sdk-error-bg: #fce8e6;
  --sdk-radius: 12px;
  --sdk-shadow: 0 12px 40px rgba(0, 0, 0, 0.15);
}

.fab {
  position: fixed;
  bottom: 24px;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  border: none;
  background: linear-gradient(135deg, var(--sdk-brand-1) 0%, var(--sdk-brand-2) 100%);
  color: #fff;
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
  box-shadow: 0 6px 20px rgba(91, 141, 239, 0.4);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  user-select: none;
}
.fab.pos-bottom-right { right: 24px; }
.fab.pos-bottom-left  { left: 24px; }
.fab:hover { transform: translateY(-2px); box-shadow: 0 10px 28px rgba(91, 141, 239, 0.5); }
.fab:active { transform: translateY(0); }

.dialog {
  position: fixed;
  bottom: 96px;
  width: 380px;
  height: 560px;
  max-height: calc(100vh - 120px);
  background: var(--sdk-bg);
  border-radius: var(--sdk-radius);
  box-shadow: var(--sdk-shadow);
  display: none;
  flex-direction: column;
  overflow: hidden;
  color: var(--sdk-text);
}
.dialog.pos-bottom-right { right: 24px; }
.dialog.pos-bottom-left  { left: 24px; }
.dialog.open { display: flex; }

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--sdk-border);
  background: linear-gradient(135deg, var(--sdk-brand-1) 0%, var(--sdk-brand-2) 100%);
  color: #fff;
}
.header-title {
  font-size: 15px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}
.header-close {
  background: transparent;
  border: none;
  color: #fff;
  font-size: 20px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  line-height: 1;
}
.header-close:hover { background: rgba(255, 255, 255, 0.15); }

.activity {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  background: var(--sdk-surface);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.empty-hint {
  color: var(--sdk-text-soft);
  font-size: 13px;
  text-align: center;
  margin-top: 40px;
  line-height: 1.7;
}
.empty-hint code {
  background: #fff;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 12px;
  color: var(--sdk-text);
}

.card {
  background: #fff;
  border: 1px solid var(--sdk-border);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 13px;
  line-height: 1.5;
  word-break: break-word;
}
.card.user {
  background: linear-gradient(135deg, var(--sdk-brand-1) 0%, var(--sdk-brand-2) 100%);
  color: #fff;
  align-self: flex-end;
  border: none;
  max-width: 85%;
}
.card.thinking { color: var(--sdk-text-soft); font-style: italic; }
.card.executing { border-left: 3px solid var(--sdk-brand-1); }
.card.executed  { border-left: 3px solid #34c759; }
.card.retrying  { border-left: 3px solid #ff9500; }
.card.error {
  background: var(--sdk-error-bg);
  border-color: var(--sdk-error);
  color: var(--sdk-error);
}
.card.completed {
  background: #e8f5e9;
  border-color: #34c759;
  color: #1a7020;
}
.card .meta {
  color: var(--sdk-text-soft);
  font-size: 11px;
  margin-top: 4px;
}
.card pre {
  margin: 4px 0 0;
  padding: 6px 8px;
  background: var(--sdk-surface);
  border-radius: 6px;
  font-size: 11px;
  overflow-x: auto;
  white-space: pre-wrap;
  color: var(--sdk-text-soft);
}

.footer {
  padding: 10px 12px;
  border-top: 1px solid var(--sdk-border);
  display: flex;
  gap: 8px;
  background: #fff;
}
.input {
  flex: 1;
  border: 1px solid var(--sdk-border);
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 13px;
  font-family: inherit;
  resize: none;
  min-height: 40px;
  max-height: 120px;
  outline: none;
  color: var(--sdk-text);
  background: var(--sdk-bg);
}
.input:focus { border-color: var(--sdk-brand-1); box-shadow: 0 0 0 3px rgba(91, 141, 239, 0.15); }
.input:disabled { background: var(--sdk-surface); }

.send {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, var(--sdk-brand-1) 0%, var(--sdk-brand-2) 100%);
  color: #fff;
  cursor: pointer;
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: opacity 0.15s;
}
.send:hover:not(:disabled) { opacity: 0.9; }
.send:disabled { opacity: 0.4; cursor: not-allowed; }
.send.stop { background: var(--sdk-error); }
`
