import type { AppConfig, AssocWord, IdeaResult, NameResult } from '../types'

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

function isAnthropic(cfg: AppConfig): boolean {
  return cfg.provider === 'anthropic' || /api\.anthropic\.com/.test(cfg.base)
}

async function readError(res: Response): Promise<string> {
  let msg = `${res.status} ${res.statusText}`
  try {
    const e = await res.json()
    // OpenAI-compatible: { error: { message } }；Anthropic: { error: { message } }
    if (e?.error?.message) msg = e.error.message
  } catch {
    /* ignore */
  }
  return msg
}

async function dsChat(
  cfg: AppConfig,
  messages: ChatMessage[],
  opts: { json?: boolean; temp?: number } = {},
): Promise<string> {
  const { json = true, temp = 1.0 } = opts
  if (!cfg.key) throw new Error('未配置 API Key')
  const base = cfg.base.replace(/\/+$/, '')

  // Anthropic 原生 Messages 协议（与 OpenAI /chat/completions 不兼容）
  if (isAnthropic(cfg)) {
    const system = messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n')
    const msgs = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role, content: m.content }))
    const res = await fetch(base + '/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cfg.key,
        'anthropic-version': '2023-06-01',
        // 允许浏览器直连（否则会被 CORS 拦截）
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: 2048,
        ...(system ? { system } : {}),
        messages: msgs,
      }),
    })
    if (!res.ok) throw new Error(await readError(res))
    const data = await res.json()
    const blocks = data?.content
    return Array.isArray(blocks)
      ? blocks
          .filter((b: { type?: string }) => b?.type === 'text')
          .map((b: { text?: string }) => b.text ?? '')
          .join('')
      : ''
  }

  // OpenAI 兼容 /chat/completions
  const body: Record<string, unknown> = {
    model: cfg.model,
    messages,
    temperature: temp,
  }
  if (json) body.response_format = { type: 'json_object' }

  const res = await fetch(base + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + cfg.key,
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) throw new Error(await readError(res))

  const data = await res.json()
  return (data?.choices?.[0]?.message?.content as string) || ''
}

function parseJSON<T = any>(content: string): T | null {
  try {
    return JSON.parse(content) as T
  } catch {
    /* fall through */
  }
  const m = content.match(/\{[\s\S]*\}/)
  if (m) {
    try {
      return JSON.parse(m[0]) as T
    } catch {
      /* ignore */
    }
  }
  return null
}

/** 生成 7-8 个关联词（辐射发散） */
export async function fetchAssociations(cfg: AppConfig, word: string): Promise<AssocWord[]> {
  const content = await dsChat(
    cfg,
    [
      {
        role: 'system',
        content:
          '你是一个创意发散助手，擅长头脑风暴与横向联想。给定一个词语，生成 7-8 个富有创意、彼此不同、能激发灵感的关联词（可包含具体事物、抽象概念、相关领域、意外角度）。每个词都要附上准确的英文翻译。严格只输出 JSON：{"words":[{"zh":"中文词","en":"english"}]}，不要任何多余文字。',
      },
      { role: 'user', content: `词语：「${word}」。请生成关联词。` },
    ],
    { json: true, temp: 1.3 },
  )
  const obj = parseJSON<{ words?: AssocWord[] }>(content)
  const words = (obj?.words ?? [])
    .filter((w) => w && w.zh)
    .slice(0, 8)
    .map((w) => ({ zh: String(w.zh).trim(), en: String(w.en ?? '').trim() }))
  if (!words.length) throw new Error('未返回有效关联词')
  return words
}

/** 翻译单个词（补全英文） */
export async function fetchTranslation(cfg: AppConfig, word: string): Promise<string> {
  if (/^[\x00-\x7F\s]+$/.test(word)) return word
  const content = await dsChat(
    cfg,
    [
      {
        role: 'system',
        content:
          'You are a translator. Output strict JSON only: {"en":"translation"}. Translate the given term into concise English (1-3 words).',
      },
      { role: 'user', content: `词语：「${word}」` },
    ],
    { json: true, temp: 0.3 },
  )
  const obj = parseJSON<{ en?: string }>(content)
  return (obj?.en ?? '').trim()
}

/** 基于选中词生成创意点子 / 方案 */
export async function fetchIdeas(cfg: AppConfig, words: string[]): Promise<IdeaResult[]> {
  const content = await dsChat(
    cfg,
    [
      {
        role: 'system',
        content:
          '你是一个资深创意策划与产品专家。基于用户给出的一组关键词，提出 5-6 个具体、可执行、有新意的创意点子或方案。每个点子包含简短标题（title）和 1-2 句说明（desc），说明要点出它如何结合这些关键词。严格只输出 JSON：{"ideas":[{"title":"标题","desc":"说明"}]}，不要多余文字。',
      },
      { role: 'user', content: `关键词：${words.map((w) => `「${w}」`).join('、')}。请发想创意点子。` },
    ],
    { json: true, temp: 1.1 },
  )
  const obj = parseJSON<{ ideas?: IdeaResult[] }>(content)
  const ideas = (obj?.ideas ?? [])
    .filter((i) => i && (i.title || i.desc))
    .map((i) => ({ title: String(i.title ?? '').trim(), desc: String(i.desc ?? '').trim() }))
  if (!ideas.length) throw new Error('未返回有效创意')
  return ideas
}

/** 基于选中词生成命名 / 标语 */
export async function fetchNaming(cfg: AppConfig, words: string[]): Promise<NameResult[]> {
  const content = await dsChat(
    cfg,
    [
      {
        role: 'system',
        content:
          '你是一个命名与品牌文案专家。基于用户给出的一组关键词，生成 6-8 个候选名字（可用于产品名、品牌名、项目名或标题），每个名字配一句精炼有记忆点的标语（slogan）。风格多样、避免重复。严格只输出 JSON：{"names":[{"name":"名字","slogan":"标语"}]}，不要多余文字。',
      },
      { role: 'user', content: `关键词：${words.map((w) => `「${w}」`).join('、')}。请生成命名与标语。` },
    ],
    { json: true, temp: 1.2 },
  )
  const obj = parseJSON<{ names?: NameResult[] }>(content)
  const names = (obj?.names ?? [])
    .filter((n) => n && (n.name || n.slogan))
    .map((n) => ({ name: String(n.name ?? '').trim(), slogan: String(n.slogan ?? '').trim() }))
  if (!names.length) throw new Error('未返回有效命名')
  return names
}
