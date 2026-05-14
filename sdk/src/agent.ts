import { PageAgentCore, type PageAgentCoreConfig } from '@page-agent/core'
import { PageController } from '@page-agent/page-controller'

export interface AgentWrapperConfig {
  proxyUrl: string
  model?: string
  language?: 'zh-CN' | 'en-US'
  maxSteps?: number
}

export function createAgent(config: AgentWrapperConfig): PageAgentCore {
  const baseURL = `${config.proxyUrl.replace(/\/+$/, '')}/v1`

  const pageController = new PageController({
    enableMask: false,
    highlightOpacity: 0,
    highlightLabelOpacity: 0,
  })

  const coreConfig: PageAgentCoreConfig = {
    baseURL,
    model: config.model ?? 'deepseek-chat',
    apiKey: 'proxy',
    language: config.language ?? 'zh-CN',
    maxSteps: config.maxSteps ?? 40,
    maxRetries: 3,
    pageController,
    experimentalScriptExecutionTool: false,
  }

  return new PageAgentCore(coreConfig)
}
