import type { PageAgentCore } from '@page-agent/core'
import { mapErrorMessage } from '../errors'
import { createActivityStream, type ActivityStreamHandle } from './activity-stream'

export interface DialogHandle {
  el: HTMLDivElement
  open(): void
  close(): void
  toggle(): void
  isOpen(): boolean
  execute(task: string): Promise<void>
  dispose(): void
}

export interface DialogOptions {
  agent: PageAgentCore
  shadow: ShadowRoot
  position: 'bottom-right' | 'bottom-left'
  onClose?: () => void
}

export function createDialog(options: DialogOptions): DialogHandle {
  const { agent, shadow, position, onClose } = options

  const dialog = document.createElement('div')
  dialog.className = `dialog pos-${position}`
  dialog.style.pointerEvents = 'auto'
  dialog.setAttribute('role', 'dialog')
  dialog.setAttribute('aria-label', 'AI 助手对话框')

  const header = document.createElement('div')
  header.className = 'header'
  const title = document.createElement('div')
  title.className = 'header-title'
  title.innerHTML = '<span>✦</span><span>AI 助手</span>'
  const closeBtn = document.createElement('button')
  closeBtn.type = 'button'
  closeBtn.className = 'header-close'
  closeBtn.setAttribute('aria-label', '关闭')
  closeBtn.textContent = '×'
  header.appendChild(title)
  header.appendChild(closeBtn)

  const stream = createActivityStream(agent)

  const footer = document.createElement('div')
  footer.className = 'footer'
  const input = document.createElement('textarea')
  input.className = 'input'
  input.rows = 1
  input.placeholder = '告诉我你想做什么...'
  input.setAttribute('aria-label', '输入任务')
  const sendBtn = document.createElement('button')
  sendBtn.type = 'button'
  sendBtn.className = 'send'
  sendBtn.setAttribute('aria-label', '发送')
  sendBtn.textContent = '➤'
  footer.appendChild(input)
  footer.appendChild(sendBtn)

  dialog.appendChild(header)
  dialog.appendChild(stream.el)
  dialog.appendChild(footer)
  shadow.appendChild(dialog)

  let running = false

  function setRunning(next: boolean) {
    running = next
    input.disabled = next
    if (next) {
      sendBtn.classList.add('stop')
      sendBtn.textContent = '■'
      sendBtn.setAttribute('aria-label', '停止')
    } else {
      sendBtn.classList.remove('stop')
      sendBtn.textContent = '➤'
      sendBtn.setAttribute('aria-label', '发送')
    }
  }

  async function runTask(text: string) {
    const task = text.trim()
    if (!task || running) return

    stream.pushUserMessage(task)
    input.value = ''
    autosize()
    setRunning(true)

    try {
      const result = await agent.execute(task)
      if (result.success) {
        stream.pushSystemMessage(result.data || '任务完成', 'completed')
      } else {
        stream.pushSystemMessage(mapErrorMessage(result.data || '任务失败'), 'error')
      }
    } catch (err) {
      stream.pushSystemMessage(mapErrorMessage(String(err)), 'error')
    } finally {
      setRunning(false)
    }
  }

  function autosize() {
    input.style.height = 'auto'
    input.style.height = Math.min(input.scrollHeight, 120) + 'px'
  }

  closeBtn.addEventListener('click', () => {
    close()
    onClose?.()
  })

  sendBtn.addEventListener('click', () => {
    if (running) {
      agent.stop()
      stream.pushSystemMessage('已停止', 'error')
      setRunning(false)
    } else {
      void runTask(input.value)
    }
  })

  input.addEventListener('input', autosize)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault()
      if (!running) void runTask(input.value)
    }
  })

  function open() {
    dialog.classList.add('open')
    queueMicrotask(() => input.focus())
  }
  function close() {
    dialog.classList.remove('open')
  }
  function toggle() {
    if (dialog.classList.contains('open')) close()
    else open()
  }
  function isOpen() {
    return dialog.classList.contains('open')
  }

  return {
    el: dialog,
    open,
    close,
    toggle,
    isOpen,
    execute(task: string) {
      if (!isOpen()) open()
      return runTask(task)
    },
    dispose() {
      stream.dispose()
      dialog.remove()
    },
  }
}
