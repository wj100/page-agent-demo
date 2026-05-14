export function resolveProxyUrl(explicit?: string): string {
  if (explicit) return stripTrailingSlash(explicit)

  const fromScript = (() => {
    try {
      const s = document.currentScript as HTMLScriptElement | null
      if (s && s.src) return new URL(s.src).origin
    } catch {
    }
    return null
  })()
  if (fromScript) return fromScript

  const fromGlobal = (window as unknown as { __MY_AGENT_SDK_URL__?: string }).__MY_AGENT_SDK_URL__
  if (fromGlobal) return stripTrailingSlash(fromGlobal)

  return 'http://localhost:3000'
}

function stripTrailingSlash(s: string): string {
  return s.replace(/\/+$/, '')
}
