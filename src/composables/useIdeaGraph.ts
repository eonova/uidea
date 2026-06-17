import { reactive, ref, computed } from 'vue'
import type { AppConfig, GenMode, GraphLink, IdeaNode, IdeaResult, NameResult } from '../types'
import {
  fetchAssociations,
  fetchIdeas,
  fetchNaming,
  fetchTranslation,
} from '../api/deepseek'
import { DEFAULT_PROVIDER, providerByBase } from '../providers'

/* ------------------------------------------------------------------ */
/*  persistent config                                                  */
/* ------------------------------------------------------------------ */
const LS = {
  key: 'ib_key',
  model: 'ib_model',
  base: 'ib_base',
  provider: 'ib_provider',
  keys: 'ib_keys',
} as const

/** 每个服务商各自保存一份 Key，切换时无需重填 */
function loadKeys(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(LS.keys) || '{}')
  } catch {
    return {}
  }
}
const keys = reactive<Record<string, string>>(loadKeys())

/** 推断初始服务商：优先已存的 provider，其次按 base 反推，最后用默认值 */
const savedBase = localStorage.getItem(LS.base) || DEFAULT_PROVIDER.base
const initialProvider =
  localStorage.getItem(LS.provider) || providerByBase(savedBase)?.id || DEFAULT_PROVIDER.id

const config = reactive<AppConfig>({
  provider: initialProvider,
  key: keys[initialProvider] ?? localStorage.getItem(LS.key) ?? '',
  model: localStorage.getItem(LS.model) || DEFAULT_PROVIDER.models[0].value,
  base: savedBase,
})

function saveConfig(next: Partial<AppConfig>) {
  Object.assign(config, next)
  if (!config.base) config.base = DEFAULT_PROVIDER.base
  keys[config.provider] = config.key
  localStorage.setItem(LS.provider, config.provider)
  localStorage.setItem(LS.key, config.key)
  localStorage.setItem(LS.model, config.model)
  localStorage.setItem(LS.base, config.base)
  localStorage.setItem(LS.keys, JSON.stringify(keys))
}

/* ------------------------------------------------------------------ */
/*  graph state                                                        */
/* ------------------------------------------------------------------ */
const nodes = reactive<IdeaNode[]>([])
const links = reactive<GraphLink[]>([])
const history = reactive<number[]>([])
const view = reactive({ x: 0, y: 0, k: 1 })
const started = ref(false)
let nextId = 1

const selectedNodes = computed(() => nodes.filter((n) => n.selected))
const expanding = computed(() => nodes.some((n) => n.loading))
const zoomPct = computed(() => Math.round(view.k * 100))
const byId = (id: number) => nodes.find((n) => n.id === id)

const SEED_WORDS = [
  '宇宙', '时间', '孤独', '镜子', '迷宫', '潮汐', '齿轮', '萤火', '边界', '回声',
  '尘埃', '候鸟', '涟漪', '裂缝', '晨雾', '灯塔', '藤蔓', '磁场', '拓扑', '褶皱',
  '共生', '晶体', '漂流', '虫洞', '悖论', '花火', '沙漏', '棱镜', '苔藓', '星轨',
]

/* ------------------------------------------------------------------ */
/*  UI state                                                           */
/* ------------------------------------------------------------------ */
const toast = reactive({ msg: '', visible: false })
let toastTimer: ReturnType<typeof setTimeout> | null = null
function showToast(msg: string) {
  toast.msg = msg
  toast.visible = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.visible = false), 2600)
}

const settingsOpen = ref(false)

/* ------------------------------------------------------------------ */
/*  theme (day / night)                                                */
/* ------------------------------------------------------------------ */
type Theme = 'light' | 'dark'
function initialTheme(): Theme {
  const saved = localStorage.getItem('ib_theme')
  if (saved === 'light' || saved === 'dark') return saved
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}
const theme = ref<Theme>(initialTheme())
function applyTheme() {
  if (typeof document !== 'undefined') document.documentElement.dataset.theme = theme.value
}
applyTheme()
function setTheme(t: Theme) {
  theme.value = t
  localStorage.setItem('ib_theme', t)
  applyTheme()
}
function toggleTheme() {
  setTheme(theme.value === 'dark' ? 'light' : 'dark')
}

const ctxMenu = reactive({ open: false, x: 0, y: 0, nodeId: -1 })
function openCtxMenu(nodeId: number, x: number, y: number) {
  ctxMenu.open = true
  ctxMenu.x = x
  ctxMenu.y = y
  ctxMenu.nodeId = nodeId
}
function closeCtxMenu() {
  ctxMenu.open = false
  ctxMenu.nodeId = -1
}

const drawer = reactive({
  open: false,
  loading: false,
  mode: 'ideas' as GenMode,
  words: [] as string[],
  ideas: [] as IdeaResult[],
  names: [] as NameResult[],
  error: '',
})

/** 中央“正在融合灵感”加载弹窗 */
const genLoading = ref(false)

/* ------------------------------------------------------------------ */
/*  sizing helpers                                                     */
/* ------------------------------------------------------------------ */
export function nodeSize(n: IdeaNode): number {
  if (n.level === 0) return 132
  if (n.selected) return 116
  if (n.level === 1) return 100
  return Math.max(72, 96 - (n.level - 1) * 8)
}
export function fontFor(size: number): number {
  return Math.max(12, Math.round(size * 0.135))
}

function viewportCenterWorld() {
  return {
    x: (window.innerWidth / 2 - view.x) / view.k,
    y: (window.innerHeight / 2 - view.y) / view.k,
  }
}

/* ------------------------------------------------------------------ */
/*  force simulation (auto-spread)                                     */
/* ------------------------------------------------------------------ */
let simAlpha = 0
let simRunning = false

/** 节点分布稀疏程度：0.5（紧凑）~ 2（稀疏），默认 1 */
const spacing = ref(localStorage.getItem('ib_spacing') ? Number(localStorage.getItem('ib_spacing')) : 1)
function setSpacing(v: number) {
  spacing.value = Math.min(2, Math.max(0.5, v))
  localStorage.setItem('ib_spacing', String(spacing.value))
  reheat(0.7)
}

function reheat(a = 0.9) {
  simAlpha = Math.max(simAlpha, a)
  if (!simRunning) {
    simRunning = true
    requestAnimationFrame(simStep)
  }
}

function simStep() {
  const n = nodes.length
  if (n === 0) {
    simRunning = false
    return
  }
  const alpha = simAlpha
  const sp = spacing.value

  for (const a of nodes) a.r = nodeSize(a) / 2

  // many-body repulsion + hard collision separation
  for (let i = 0; i < n; i++) {
    const a = nodes[i]
    for (let j = i + 1; j < n; j++) {
      const b = nodes[j]
      let dx = b.x - a.x
      let dy = b.y - a.y
      let d2 = dx * dx + dy * dy
      if (d2 === 0) {
        dx = Math.random() - 0.5
        dy = Math.random() - 0.5
        d2 = dx * dx + dy * dy
      }
      const d = Math.sqrt(d2)
      const rep = (5200 * alpha * sp * sp) / d2
      const fx = (dx / d) * rep
      const fy = (dy / d) * rep
      a.vx -= fx
      a.vy -= fy
      b.vx += fx
      b.vy += fy
      const min = (a.r ?? 0) + (b.r ?? 0) + 26 * sp
      if (d < min) {
        const push = ((min - d) / d) * 0.5
        a.vx -= dx * push
        a.vy -= dy * push
        b.vx += dx * push
        b.vy += dy * push
      }
    }
  }

  // link springs
  for (const l of links) {
    const a = byId(l.a)
    const b = byId(l.b)
    if (!a || !b) continue
    const dx = b.x - a.x
    const dy = b.y - a.y
    const d = Math.hypot(dx, dy) || 0.01
    const target = (a.r ?? 0) + (b.r ?? 0) + 95 * sp
    const k = ((d - target) / d) * 0.16 * alpha
    a.vx += dx * k
    a.vy += dy * k
    b.vx -= dx * k
    b.vy -= dy * k
  }

  // integrate
  for (const nd of nodes) {
    if (nd.fx != null) {
      nd.x = nd.fx
      nd.y = nd.fy as number
      nd.vx = 0
      nd.vy = 0
      continue
    }
    nd.vx *= 0.62
    nd.vy *= 0.62
    const sp = Math.hypot(nd.vx, nd.vy)
    const max = 60
    if (sp > max) {
      nd.vx = (nd.vx / sp) * max
      nd.vy = (nd.vy / sp) * max
    }
    nd.x += nd.vx
    nd.y += nd.vy
  }

  simAlpha *= 0.972
  if (simAlpha > 0.015) {
    requestAnimationFrame(simStep)
  } else {
    simRunning = false
  }
}

/* ------------------------------------------------------------------ */
/*  graph mutations                                                    */
/* ------------------------------------------------------------------ */
function addNode(zh: string, en: string, level: number, x: number, y: number): IdeaNode {
  const node: IdeaNode = {
    id: nextId++,
    zh: zh.trim(),
    en: en || '',
    level,
    x,
    y,
    vx: 0,
    vy: 0,
    fx: level === 0 ? x : null,
    fy: level === 0 ? y : null,
    selected: false,
    expanded: false,
    loading: false,
  }
  nodes.push(node)
  history.push(node.id)
  return node
}

function link(a: number, b: number) {
  if (a === b) return
  if (links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a))) return
  links.push({ a, b })
}

async function translateNode(node: IdeaNode) {
  if (!config.key || node.en) return
  try {
    const en = await fetchTranslation(config, node.zh)
    if (en) node.en = en
  } catch {
    /* silent */
  }
}

function submitWord(raw: string) {
  const word = raw.trim()
  if (!word) return
  if (!started.value) started.value = true

  const sel = selectedNodes.value
  const center = viewportCenterWorld()

  if (sel.length > 0) {
    let cx = 0
    let cy = 0
    sel.forEach((s) => {
      cx += s.x
      cy += s.y
    })
    cx /= sel.length
    cy /= sel.length
    const node = addNode(word, '', 1, cx + (Math.random() * 120 - 60), cy - 150)
    sel.forEach((s) => link(s.id, node.id))
    reheat(1)
    void translateNode(node)
    showToast('已与选中词相连')
  } else {
    const node = addNode(word, '', 0, center.x, center.y)
    reheat(0.6)
    void translateNode(node)
  }
}

function placeChildren(parent: IdeaNode, words: { zh: string; en: string }[]) {
  const count = words.length
  const R = Math.max(220, 160 + count * 14)
  let baseAngle = -Math.PI / 2
  const neighbors = links
    .filter((l) => l.a === parent.id || l.b === parent.id)
    .map((l) => byId(l.a === parent.id ? l.b : l.a))
    .filter((x): x is IdeaNode => !!x)
  if (neighbors.length) {
    let ax = 0
    let ay = 0
    neighbors.forEach((nb) => {
      ax += nb.x - parent.x
      ay += nb.y - parent.y
    })
    if (ax || ay) baseAngle = Math.atan2(-ay, -ax)
  }
  const span = neighbors.length ? Math.PI * 1.5 : Math.PI * 2
  words.forEach((w, i) => {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5
    const ang = baseAngle + t * span + (Math.random() * 0.18 - 0.09)
    const x = parent.x + Math.cos(ang) * R
    const y = parent.y + Math.sin(ang) * R
    const child = addNode(w.zh, w.en, parent.level + 1, x, y)
    link(parent.id, child.id)
  })
  reheat(1)
}

async function expandNode(node: IdeaNode) {
  if (node.loading) return
  if (!config.key) {
    settingsOpen.value = true
    showToast('请先填写 API Key')
    return
  }
  node.loading = true
  links.forEach((l) => {
    if (l.a === node.id || l.b === node.id) l.flow = true
  })
  try {
    const words = await fetchAssociations(config, node.zh)
    node.expanded = true
    placeChildren(node, words)
  } catch (err) {
    showToast('生成失败：' + ((err as Error).message || err))
  } finally {
    node.loading = false
    links.forEach((l) => delete l.flow)
  }
}

function toggleSelect(node: IdeaNode) {
  node.selected = !node.selected
}

function clearSelection() {
  nodes.forEach((n) => (n.selected = false))
}

function deleteNode(id: number) {
  const idx = nodes.findIndex((n) => n.id === id)
  if (idx === -1) return
  nodes.splice(idx, 1)
  for (let i = links.length - 1; i >= 0; i--) {
    if (links[i].a === id || links[i].b === id) links.splice(i, 1)
  }
  const hi = history.indexOf(id)
  if (hi !== -1) history.splice(hi, 1)
  reheat(0.6)
}

function renameNode(id: number, nextZh: string) {
  const node = byId(id)
  const zh = nextZh.trim()
  if (!node || !zh) return
  node.zh = zh
  node.en = ''
  void translateNode(node)
}

function focusNode(id: number) {
  const node = byId(id)
  if (!node) return
  view.x = window.innerWidth / 2 - node.x * view.k
  view.y = window.innerHeight / 2 - node.y * view.k
}

function zoomBy(factor: number) {
  const cx = window.innerWidth / 2
  const cy = window.innerHeight / 2
  const nk = Math.min(2.5, Math.max(0.3, view.k * factor))
  const wx = (cx - view.x) / view.k
  const wy = (cy - view.y) / view.k
  view.k = nk
  view.x = cx - wx * nk
  view.y = cy - wy * nk
}

function addRandomWord() {
  const w = SEED_WORDS[Math.floor(Math.random() * SEED_WORDS.length)]
  submitWord(w)
}

function resetAll() {
  nodes.splice(0, nodes.length)
  links.splice(0, links.length)
  history.splice(0, history.length)
  started.value = false
  view.x = 0
  view.y = 0
  view.k = 1
}

/* ------------------------------------------------------------------ */
/*  content generation                                                 */
/* ------------------------------------------------------------------ */
async function generate(mode: GenMode) {
  const sel = selectedNodes.value
  if (sel.length < 1) {
    showToast('先单击节点选中至少一个词')
    return
  }
  if (!config.key) {
    settingsOpen.value = true
    showToast('请先填写 API Key')
    return
  }
  drawer.open = false
  drawer.error = ''
  drawer.mode = mode
  drawer.words = sel.map((n) => n.zh)
  drawer.ideas = []
  drawer.names = []
  genLoading.value = true
  try {
    if (mode === 'ideas') {
      drawer.ideas = await fetchIdeas(config, drawer.words)
    } else {
      drawer.names = await fetchNaming(config, drawer.words)
    }
    drawer.open = true
  } catch (err) {
    drawer.error = (err as Error).message || String(err)
    drawer.open = true
  } finally {
    genLoading.value = false
  }
}

/** 把生成结果作为新节点加回画布，连到当前选中词 */
function addResultAsNode(zh: string) {
  const word = zh.trim()
  if (!word) return
  const sel = selectedNodes.value
  const center = viewportCenterWorld()
  let cx = center.x
  let cy = center.y
  if (sel.length) {
    cx = 0
    cy = 0
    sel.forEach((s) => {
      cx += s.x
      cy += s.y
    })
    cx /= sel.length
    cy /= sel.length
  }
  const node = addNode(word, '', 1, cx + (Math.random() * 140 - 70), cy + (Math.random() * 80 - 160))
  sel.forEach((s) => link(s.id, node.id))
  reheat(1)
  void translateNode(node)
  showToast('已加入画布')
}

/* ------------------------------------------------------------------ */
/*  singleton export                                                   */
/* ------------------------------------------------------------------ */
export function useIdeaGraph() {
  return {
    // state
    nodes,
    links,
    history,
    view,
    started,
    config,
    keys,
    selectedNodes,
    expanding,
    zoomPct,
    spacing,
    toast,
    settingsOpen,
    theme,
    toggleTheme,
    ctxMenu,
    drawer,
    genLoading,
    // lookups
    byId,
    // actions
    saveConfig,
    showToast,
    submitWord,
    expandNode,
    toggleSelect,
    clearSelection,
    deleteNode,
    renameNode,
    focusNode,
    resetAll,
    generate,
    addResultAsNode,
    addRandomWord,
    zoomBy,
    setSpacing,
    openCtxMenu,
    closeCtxMenu,
    reheat,
  }
}
