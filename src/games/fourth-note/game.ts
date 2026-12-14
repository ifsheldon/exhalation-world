// The visitor can conduct these experiments in any order. Only advancing the
// narrative moves the bookmark. Returning from the room never replaces it.
export const path = ['clock', 'lungs', 'controls', 'optics', 'memory', 'brain', 'micro'] as const
export type Station = (typeof path)[number]
export type Place = Station | 'room' | 'ending' | 'plates' | 'drawing' | 'porthole'
export type Mode = 'story' | 'explore'
export const score = [0, 2, 1, 3] as const
export const numerals = ['I', 'II', 'III', 'IV'] as const

export function isStation(p: string): p is Station {
  return path.some((value) => value === p)
}

export type Checkpoint = {
  chapter: Station | 'room' | 'porthole' | 'ending'
  findings: Station[]
  pressure: number
  notes: number
  prisms: number
  weak: boolean
  strong: boolean
  finished: boolean
}
export function fresh(): Checkpoint {
  return {
    chapter: 'room',
    findings: [],
    pressure: 24,
    notes: 0,
    prisms: 0,
    weak: false,
    strong: false,
    finished: false,
  }
}

export function readCheckpoint(raw: string | null): Checkpoint {
  if (!raw) return fresh()
  let value
  try {
    value = JSON.parse(raw)
  } catch {
    return fresh()
  }
  if (
    !value ||
    typeof value !== 'object' ||
    !(
      value.chapter === 'room' ||
      value.chapter === 'porthole' ||
      value.chapter === 'ending' ||
      isStation(value.chapter)
    ) ||
    !Array.isArray(value.findings) ||
    !value.findings.every(isStation) ||
    new Set(value.findings).size !== value.findings.length ||
    !['weak', 'strong', 'finished'].every((key) => typeof value[key] === 'boolean') ||
    !Number.isInteger(value.pressure) ||
    value.pressure < 0 ||
    value.pressure > 100 ||
    !['notes', 'prisms'].every((key) => Number.isInteger(value[key]) && value[key] >= 0 && value[key] <= 4)
  )
    return fresh()
  const reached =
    value.chapter === 'ending' || value.chapter === 'porthole' ? path.length : path.indexOf(value.chapter)
  if (
    value.findings.includes('optics') !== (value.prisms === 4) ||
    value.findings.includes('controls') !== (value.notes === 4) ||
    value.findings.includes('micro') !== (value.weak && value.strong) ||
    path.slice(0, Math.max(0, reached)).some((p) => !value.findings.includes(p)) ||
    (value.finished && value.chapter !== 'ending')
  )
    return fresh()
  return value
}

export class Investigation {
  mode: Mode = 'story'
  place: Place = 'room'
  constructor(public data: Checkpoint = fresh()) {
    this.place = data.chapter
  }
  get solved() {
    return isStation(this.place) && this.data.findings.includes(this.place)
  }
  get next(): Station | 'porthole' | 'ending' {
    if (this.data.chapter === 'room') return path[0]
    if (this.data.chapter === 'ending' || this.data.chapter === 'porthole') return 'ending'
    return path[path.indexOf(this.data.chapter) + 1] ?? 'porthole'
  }
  resume() {
    this.mode = 'story'
    this.place = this.data.chapter
  }
  explore(p: Exclude<Place, 'ending'> = 'room') {
    this.mode = 'explore'
    this.place = p
  }
  advance() {
    if (this.mode !== 'story' || (this.place !== 'room' && !this.solved)) return
    this.data.chapter = this.next
    this.resume()
  }
  explain(cause: 'clock' | 'thoughts') {
    if (this.mode !== 'story' || this.place !== 'porthole' || cause !== 'thoughts') return false
    this.data.chapter = 'ending'
    this.resume()
    return true
  }
  finish() {
    if (this.place === 'ending') this.data.finished = true
  }
  record(p: Station) {
    if (this.place !== p || this.solved) return
    this.data.findings.push(p)
  }
  note(n: number) {
    if (this.place !== 'controls' || this.solved) return false
    const hit = n === score[this.data.notes]
    this.data.notes = hit ? this.data.notes + 1 : Number(n === score[0])
    if (this.data.notes === 4) this.record('controls')
    return hit
  }
  trace(i: number) {
    if (this.place !== 'optics' || this.solved || i !== this.data.prisms) return false
    this.data.prisms++
    if (this.data.prisms === 4) this.record('optics')
    return true
  }
  test(current: number) {
    if (this.place !== 'micro' || this.solved) return
    if (current <= 35) this.data.weak = true
    if (current >= 65) this.data.strong = true
    if (this.data.weak && this.data.strong) this.record('micro')
  }
}
