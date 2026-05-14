import type { PageAgentCore } from '@page-agent/core'
import { createAgent } from './agent'
import { resolveProxyUrl } from './llm/client'
import { createDialog, type DialogHandle } from './ui/dialog'
import { createFab } from './ui/fab'
import { createGlow, type GlowHandle } from './ui/glow'
import { mountShadowRoot, type ShadowMount } from './ui/root'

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

const GLOBAL_KEY = '__MY_AGENT_SDK_INSTANCE__' as const
const HIGHLIGHT_STYLE_ID = '__my_agent_sdk_hide_highlights__'

function ensureHighlightsHidden(): void {
  if (document.getElementById(HIGHLIGHT_STYLE_ID)) return
  const style = document.createElement('style')
  style.id = HIGHLIGHT_STYLE_ID
  style.textContent = '#playwright-highlight-container{display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important}'
  document.head.appendChild(style)
}

interface InternalState {
  mount: ShadowMount
  agent: PageAgentCore
  dialog: DialogHandle
  fab: HTMLButtonElement
  glow: GlowHandle
  onStatusChange: (e: Event) => void
}

declare global {
  interface Window {
    MyAgentSDK: { init: typeof init }
    __MY_AGENT_SDK_INSTANCE__?: SDKInstance
    __MY_AGENT_SDK_URL__?: string
  }
}

export function init(options: InitOptions = {}): SDKInstance {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('MyAgentSDK.init() must run in a browser environment')
  }

  const existing = window[GLOBAL_KEY]
  if (existing && typeof existing.destroy === 'function') {
    try { existing.destroy() } catch {}
  }

  const proxyUrl = resolveProxyUrl(options.proxyUrl)
  const position = options.position ?? 'bottom-right'
  const zIndex = options.zIndex ?? 999999

  const mount = mountShadowRoot(zIndex)
  ensureHighlightsHidden()
  const agent = createAgent({
    proxyUrl,
    model: options.model,
    language: options.language,
    maxSteps: options.maxSteps,
  })

  const dialog = createDialog({
    agent,
    shadow: mount.shadow,
    position,
  })

  const fab = createFab({
    shadow: mount.shadow,
    position,
    onClick: () => dialog.toggle(),
  })

  const glow = createGlow(zIndex)
  const onStatusChange = (e: Event) => {
    const status = (e as CustomEvent<{ status: string }>).detail?.status ?? agent.status
    if (status === 'running') glow.start()
    else glow.stop()
  }
  agent.addEventListener('statuschange', onStatusChange)

  const state: InternalState = { mount, agent, dialog, fab, glow, onStatusChange }

  const instance: SDKInstance = {
    open: () => state.dialog.open(),
    close: () => state.dialog.close(),
    toggle: () => state.dialog.toggle(),
    execute: (task: string) => state.dialog.execute(task),
    destroy() {
      try { state.agent.removeEventListener('statuschange', state.onStatusChange) } catch {}
      try { state.dialog.dispose() } catch {}
      try { state.agent.dispose() } catch {}
      try { state.glow.dispose() } catch {}
      try { state.mount.host.remove() } catch {}
      try { document.getElementById(HIGHLIGHT_STYLE_ID)?.remove() } catch {}
      try { document.getElementById('playwright-highlight-container')?.remove() } catch {}
      if (window[GLOBAL_KEY] === instance) {
        delete window[GLOBAL_KEY]
      }
    },
  }

  window[GLOBAL_KEY] = instance

  if (options.autoOpen) instance.open()

  return instance
}

if (typeof window !== 'undefined') {
  ;(window as unknown as { MyAgentSDK: { init: typeof init } }).MyAgentSDK = { init }
}
