export interface FabOptions {
  shadow: ShadowRoot
  position: 'bottom-right' | 'bottom-left'
  onClick: () => void
}

export function createFab(options: FabOptions): HTMLButtonElement {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = `fab pos-${options.position}`
  btn.setAttribute('aria-label', 'AI 助手')
  btn.textContent = '✦'
  btn.style.pointerEvents = 'auto'

  btn.addEventListener('click', () => options.onClick())
  options.shadow.appendChild(btn)
  return btn
}
