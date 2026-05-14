export interface GlowHandle {
  start(): void
  stop(): void
  dispose(): void
}

const HOST_ID = '__my_agent_sdk_glow__'
const STYLE_ID = '__my_agent_sdk_glow_style__'

const GLOW_CSS = `
#${HOST_ID} {
  position: fixed;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.35s ease;
  border-radius: 2px;
}
#${HOST_ID}.active {
  opacity: 1;
  animation: __my_agent_sdk_glow_swap 2.6s ease-in-out infinite;
}
@keyframes __my_agent_sdk_glow_swap {
  0%, 100% {
    box-shadow:
      inset 0 0 12px 0 rgba(56, 120, 255, 1),
      inset 0 0 28px 4px rgba(56, 120, 255, 0.65);
  }
  50% {
    box-shadow:
      inset 0 0 12px 0 rgba(200, 80, 180, 1),
      inset 0 0 28px 4px rgba(200, 80, 180, 0.65);
  }
}
@media (prefers-reduced-motion: reduce) {
  #${HOST_ID}.active {
    animation: none;
    box-shadow:
      inset 0 0 12px 0 rgba(56, 120, 255, 1),
      inset 0 0 28px 4px rgba(140, 100, 220, 0.6);
  }
}
`

export function createGlow(zIndex: number): GlowHandle {
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = GLOW_CSS
    document.head.appendChild(style)
  }

  const host = document.createElement('div')
  host.id = HOST_ID
  host.setAttribute('aria-hidden', 'true')
  host.style.zIndex = String(Math.max(0, zIndex - 1))
  document.body.appendChild(host)

  return {
    start() { host.classList.add('active') },
    stop()  { host.classList.remove('active') },
    dispose() {
      try { host.remove() } catch {}
      try { document.getElementById(STYLE_ID)?.remove() } catch {}
    },
  }
}
