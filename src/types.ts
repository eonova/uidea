export interface IdeaNode {
  id: number
  zh: string
  en: string
  level: number
  x: number
  y: number
  vx: number
  vy: number
  fx: number | null
  fy: number | null
  selected: boolean
  expanded: boolean
  loading: boolean
  /** cached radius used by the force simulation */
  r?: number
}

export interface GraphLink {
  a: number
  b: number
  flow?: boolean
}

export type GenMode = 'ideas' | 'naming'

export interface IdeaResult {
  title: string
  desc: string
}

export interface NameResult {
  name: string
  slogan: string
}

export interface AppConfig {
  key: string
  model: string
  base: string
  provider: string
}

export interface AssocWord {
  zh: string
  en: string
}
