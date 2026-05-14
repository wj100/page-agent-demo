export function mapErrorMessage(raw: string): string {
  const text = raw.toLowerCase()

  if (
    text.includes('failed to fetch') ||
    text.includes('econnrefused') ||
    text.includes('typeerror: fetch') ||
    text.includes('load failed') ||
    (text.includes('network') && !text.includes('network error code'))
  ) {
    return '无法连接助手服务，请检查代理是否启动'
  }

  if (text.includes('deepseek_api_key not configured') || text.includes('api key not configured')) {
    return 'API Key 未配置，请在代理的 .env 中设置 DEEPSEEK_API_KEY 并重启服务器'
  }

  if (
    text.includes('401') ||
    text.includes('unauthorized') ||
    text.includes('invalid api key') ||
    text.includes('authentication fails')
  ) {
    return 'API Key 无效，请检查代理的 .env 配置'
  }

  if (text.includes('402') || text.includes('insufficient balance') || text.includes('quota')) {
    return 'DeepSeek 账户余额不足或配额已用尽'
  }

  if (text.includes('429') || text.includes('rate limit') || text.includes('too many requests')) {
    return '请求过于频繁，请稍后再试'
  }

  if (
    text.includes('internal server error') ||
    text.includes('server error') ||
    text.includes('502') ||
    text.includes('503') ||
    text.includes('504') ||
    /\b500\b/.test(text)
  ) {
    return '代理返回 500，请检查 .env 里的 DEEPSEEK_API_KEY 是否正确、是否已重启服务器'
  }

  if (text.includes('maxsteps') || text.includes('max steps') || text.includes('stopped after')) {
    return '任务过于复杂，已停止'
  }

  return raw
}
