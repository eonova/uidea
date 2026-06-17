/**
 * 服务商目录。多数服务兼容 OpenAI 的 `/chat/completions` 协议
 * （Bearer 认证 + 可选 response_format: json_object），共用同一套
 * api/deepseek.ts 调用逻辑。
 *
 * 例外：Anthropic 原生接口（/v1/messages，x-api-key）不兼容该协议，
 * 由 api/deepseek.ts 中的 isAnthropic 分支单独处理；如偏好 Bearer 语义，
 * 也可用 OpenRouter 的 anthropic/claude-* 调用。
 */

export interface ModelOption {
  value: string
  label: string
}

export interface Provider {
  id: string
  label: string
  base: string
  keyUrl: string
  models: ModelOption[]
  /** 自定义服务商：地址与模型均由用户手填 */
  custom?: boolean
}

export const PROVIDERS: Provider[] = [
  {
    id: 'deepseek',
    label: 'DeepSeek',
    base: 'https://api.deepseek.com',
    keyUrl: 'platform.deepseek.com',
    models: [
      { value: 'deepseek-chat', label: 'deepseek-chat（推荐）' },
      { value: 'deepseek-reasoner', label: 'deepseek-reasoner' },
    ],
  },
  {
    id: 'openai',
    label: 'OpenAI',
    base: 'https://api.openai.com/v1',
    keyUrl: 'platform.openai.com',
    models: [
      { value: 'gpt-4o', label: 'gpt-4o' },
      { value: 'gpt-4o-mini', label: 'gpt-4o-mini（性价比）' },
      { value: 'gpt-4.1', label: 'gpt-4.1' },
      { value: 'gpt-4.1-mini', label: 'gpt-4.1-mini' },
      { value: 'o4-mini', label: 'o4-mini（推理）' },
    ],
  },
  {
    id: 'moonshot',
    label: 'Moonshot · Kimi',
    base: 'https://api.moonshot.cn/v1',
    keyUrl: 'platform.moonshot.cn',
    models: [
      { value: 'kimi-latest', label: 'kimi-latest' },
      { value: 'moonshot-v1-8k', label: 'moonshot-v1-8k' },
      { value: 'moonshot-v1-32k', label: 'moonshot-v1-32k' },
      { value: 'moonshot-v1-128k', label: 'moonshot-v1-128k' },
    ],
  },
  {
    id: 'zhipu',
    label: '智谱 · GLM',
    base: 'https://open.bigmodel.cn/api/paas/v4',
    keyUrl: 'bigmodel.cn',
    models: [
      { value: 'glm-4-plus', label: 'glm-4-plus' },
      { value: 'glm-4-air', label: 'glm-4-air' },
      { value: 'glm-4-flash', label: 'glm-4-flash（免费）' },
      { value: 'glm-4-long', label: 'glm-4-long' },
    ],
  },
  {
    id: 'qwen',
    label: '通义千问 · Qwen',
    base: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    keyUrl: 'dashscope.console.aliyun.com',
    models: [
      { value: 'qwen-plus', label: 'qwen-plus' },
      { value: 'qwen-max', label: 'qwen-max' },
      { value: 'qwen-turbo', label: 'qwen-turbo' },
      { value: 'qwen-long', label: 'qwen-long' },
    ],
  },
  {
    id: 'siliconflow',
    label: '硅基流动 · SiliconFlow',
    base: 'https://api.siliconflow.cn/v1',
    keyUrl: 'siliconflow.cn',
    models: [
      { value: 'deepseek-ai/DeepSeek-V3', label: 'DeepSeek-V3' },
      { value: 'deepseek-ai/DeepSeek-R1', label: 'DeepSeek-R1（推理）' },
      { value: 'Qwen/Qwen2.5-72B-Instruct', label: 'Qwen2.5-72B' },
    ],
  },
  {
    id: 'anthropic',
    label: 'Anthropic · Claude',
    base: 'https://api.anthropic.com/v1',
    keyUrl: 'console.anthropic.com',
    models: [
      { value: 'claude-sonnet-4-6', label: 'claude-sonnet-4-6（推荐 · 均衡）' },
      { value: 'claude-opus-4-8', label: 'claude-opus-4-8（最强）' },
      { value: 'claude-haiku-4-5', label: 'claude-haiku-4-5（最快）' },
    ],
  },
  {
    id: 'openrouter',
    label: 'OpenRouter（聚合）',
    base: 'https://openrouter.ai/api/v1',
    keyUrl: 'openrouter.ai',
    models: [
      { value: 'deepseek/deepseek-chat', label: 'deepseek-chat' },
      { value: 'openai/gpt-4o', label: 'gpt-4o' },
      { value: 'anthropic/claude-3.5-sonnet', label: 'claude-3.5-sonnet' },
      { value: 'google/gemini-2.0-flash-001', label: 'gemini-2.0-flash' },
      { value: 'meta-llama/llama-3.3-70b-instruct', label: 'llama-3.3-70b' },
    ],
  },
  {
    id: 'custom',
    label: '自定义 / 自建代理',
    base: '',
    keyUrl: '',
    models: [],
    custom: true,
  },
]

export const DEFAULT_PROVIDER = PROVIDERS[0]

export function getProvider(id: string): Provider {
  return PROVIDERS.find((p) => p.id === id) ?? DEFAULT_PROVIDER
}

/** 根据已保存的 base 反推服务商（用于旧配置迁移） */
export function providerByBase(base: string): Provider | undefined {
  const norm = (s: string) => s.replace(/\/+$/, '')
  return PROVIDERS.find((p) => !p.custom && norm(p.base) === norm(base))
}
