import type { PageAgentCore, AgentActivity } from '@page-agent/core'
import { mapErrorMessage } from '../errors'

export interface ActivityStreamHandle {
  el: HTMLDivElement
  pushUserMessage(text: string): void
  pushSystemMessage(text: string, kind?: 'error' | 'completed'): void
  reset(): void
  dispose(): void
}

const CN = {
  thinking: '正在思考...',
  executing: (tool: string) => `正在执行：${tool}`,
  executed: (tool: string) => `已完成：${tool}`,
  retrying: (a: number, m: number) => `重试中（第 ${a}/${m} 次）...`,
}

function appendCard(container: HTMLElement, cls: string, content: Node | string): HTMLDivElement {
  const card = document.createElement('div')
  card.className = `card ${cls}`
  if (typeof content === 'string') card.textContent = content
  else card.appendChild(content)
  container.appendChild(card)
  container.scrollTop = container.scrollHeight
  return card
}

function emptyHint(): HTMLDivElement {
  const hint = document.createElement('div')
  hint.className = 'empty-hint'
  hint.innerHTML = `欢迎使用 AI 助手<br/>试试输入 <code>筛选出已完成的订单</code>`
  return hint
}

export function createActivityStream(agent: PageAgentCore): ActivityStreamHandle {
  const el = document.createElement('div')
  el.className = 'activity'
  el.setAttribute('role', 'log')
  el.setAttribute('aria-live', 'polite')
  el.appendChild(emptyHint())

  let currentThinking: HTMLDivElement | null = null

  function clearThinking() {
    if (currentThinking && currentThinking.parentElement === el) {
      currentThinking.remove()
    }
    currentThinking = null
  }

  function clearEmpty() {
    const hint = el.querySelector('.empty-hint')
    if (hint) hint.remove()
  }

  function onActivity(e: Event) {
    const detail = (e as CustomEvent<AgentActivity>).detail
    if (!detail) return
    clearEmpty()
    switch (detail.type) {
      case 'thinking': {
        clearThinking()
        currentThinking = appendCard(el, 'thinking', CN.thinking)
        break
      }
      case 'executing': {
        clearThinking()
        const card = document.createElement('div')
        const title = document.createElement('div')
        title.textContent = CN.executing(detail.tool)
        card.appendChild(title)
        if (detail.input) {
          const pre = document.createElement('pre')
          pre.textContent = safeStringify(detail.input)
          card.appendChild(pre)
        }
        appendCard(el, 'executing', card)
        break
      }
      case 'executed': {
        const card = document.createElement('div')
        const title = document.createElement('div')
        title.textContent = CN.executed(detail.tool)
        card.appendChild(title)
        if (detail.output) {
          const meta = document.createElement('div')
          meta.className = 'meta'
          const truncated = detail.output.length > 200 ? detail.output.slice(0, 200) + '...' : detail.output
          meta.textContent = truncated
          card.appendChild(meta)
        }
        appendCard(el, 'executed', card)
        break
      }
      case 'retrying': {
        clearThinking()
        appendCard(el, 'retrying', CN.retrying(detail.attempt, detail.maxAttempts))
        break
      }
      case 'error': {
        clearThinking()
        appendCard(el, 'error', mapErrorMessage(detail.message))
        break
      }
    }
  }

  agent.addEventListener('activity', onActivity)

  return {
    el,
    pushUserMessage(text: string) {
      clearEmpty()
      appendCard(el, 'user', text)
    },
    pushSystemMessage(text: string, kind: 'error' | 'completed' = 'completed') {
      clearEmpty()
      clearThinking()
      appendCard(el, kind, text)
    },
    reset() {
      el.innerHTML = ''
      el.appendChild(emptyHint())
      currentThinking = null
    },
    dispose() {
      agent.removeEventListener('activity', onActivity)
    },
  }
}

function safeStringify(v: unknown): string {
  try {
    if (typeof v === 'string') return v
    return JSON.stringify(v, null, 2)
  } catch {
    return String(v)
  }
}
