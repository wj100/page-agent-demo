import { SDK_STYLES } from '../styles'

export interface ShadowMount {
  host: HTMLDivElement
  shadow: ShadowRoot
}

export function mountShadowRoot(zIndex: number): ShadowMount {
  const host = document.createElement('div')
  host.id = 'my-agent-sdk-root'
  host.style.all = 'initial'
  host.style.position = 'fixed'
  host.style.top = '0'
  host.style.left = '0'
  host.style.width = '0'
  host.style.height = '0'
  host.style.zIndex = String(zIndex)
  host.style.pointerEvents = 'none'

  const shadow = host.attachShadow({ mode: 'open' })

  const style = document.createElement('style')
  style.textContent = SDK_STYLES
  shadow.appendChild(style)

  document.body.appendChild(host)
  return { host, shadow }
}
