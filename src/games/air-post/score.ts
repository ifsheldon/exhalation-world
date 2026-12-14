// Three beats to a bar. Each row has a bass, a voicing and six eighth-note
// positions. A zero lets the previous note ring into the space after it.
type Bar = readonly [number, readonly [number, number, number], readonly number[]]
const flight = [
  [43, [55, 59, 62], [71, 0, 0, 74, 69, 67]],
  [42, [54, 57, 62], [66, 0, 69, 0, 62, 0]],
  [40, [55, 59, 64], [64, 67, 71, 0, 0, 74]],
  [38, [54, 59, 62], [69, 0, 66, 0, 0, 0]],
  [36, [55, 59, 64], [67, 0, 0, 71, 76, 74]],
  [35, [55, 59, 62], [71, 0, 67, 0, 0, 62]],
  [33, [52, 55, 60], [64, 0, 67, 69, 72, 0]],
  [38, [54, 57, 60], [69, 0, 0, 0, 0, 66]],
] as const satisfies readonly Bar[]
const clock = [
  [40, [55, 59, 64], [67, 0, 0, 71, 66, 64]],
  [39, [54, 59, 63], [63, 0, 66, 0, 0, 0]],
  [38, [55, 59, 64], [0, 64, 71, 0, 74, 0]],
  [37, [52, 57, 61], [73, 0, 69, 0, 0, 0]],
  [36, [55, 59, 64], [71, 0, 0, 72, 67, 64]],
  [35, [54, 59, 62], [62, 0, 66, 0, 0, 0]],
  [33, [52, 55, 60], [60, 64, 0, 67, 66, 64]],
  [35, [51, 57, 59], [63, 0, 0, 0, 0, 0]],
] as const satisfies readonly Bar[]
const vanes = [
  [40, [55, 59, 64], [64, 0, 71, 0, 0, 74]],
  [43, [55, 59, 62], [76, 74, 71, 0, 67, 0]],
  [45, [57, 60, 64], [69, 0, 0, 72, 76, 79]],
  [42, [54, 57, 62], [78, 0, 74, 0, 0, 69]],
  [43, [55, 59, 62], [71, 0, 74, 79, 78, 74]],
  [36, [55, 59, 64], [76, 0, 0, 72, 71, 67]],
  [33, [52, 55, 60], [69, 0, 72, 0, 0, 69]],
  [38, [54, 57, 62], [66, 0, 0, 0, 0, 0]],
] as const satisfies readonly Bar[]
const horizon = [
  [43, [55, 59, 62], [71, 0, 0, 74, 69, 67]],
  [47, [59, 62, 66], [78, 0, 0, 74, 0, 0]],
  [48, [55, 60, 64], [76, 0, 0, 0, 0, 72]],
  [36, [55, 60, 63], [75, 0, 0, 0, 0, 0]],
  [35, [55, 59, 62], [74, 0, 71, 0, 0, 67]],
  [33, [52, 55, 60], [64, 0, 0, 67, 69, 72]],
  [38, [54, 57, 62], [71, 0, 69, 0, 66, 0]],
  [43, [55, 59, 62], [67, 0, 0, 0, 0, 0]],
] as const satisfies readonly Bar[]

// The steep descent of the clock reappears at dusk, now an octave lower.
const chapters = [
  { bpm: 98, parts: [flight, vanes, flight, horizon] },
  { bpm: 88, parts: [clock, vanes, clock, flight] },
  { bpm: 112, parts: [vanes, flight, vanes, horizon] },
  { bpm: 72, parts: [clock, horizon, clock, vanes] },
  { bpm: 90, parts: [horizon, flight, vanes, horizon] },
] as const
type Cue =
  'wing' | 'spark' | 'letter' | 'click' | 'ready' | 'bell' | 'stamp' | 'air' | 'finish' | 'chorus' | 'solo'
const hz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12)

class Orchestra {
  private readonly bus: GainNode
  readonly master: GainNode
  private readonly noise: AudioBuffer
  private readonly waves: Record<'felt' | 'bow' | 'flute', PeriodicWave>
  private readonly last = new Map<Cue, number>()

  constructor(readonly ctx: AudioContext) {
    this.bus = ctx.createGain()
    this.master = ctx.createGain()
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const wave = (...partials: number[]) =>
      ctx.createPeriodicWave(new Float32Array(partials.length + 1), new Float32Array([0, ...partials]))
    this.waves = {
      felt: wave(1, 0.59, 0.31, 0.16, 0.22, 0.09, 0.075, 0.065, 0.045, 0.025),
      bow: wave(1, 0.34, 0.22, 0.12, 0.13, 0.07, 0.12, 0.042, 0.03, 0.045, 0.012),
      flute: wave(1, 0.085, 0.14, 0.037, 0.021, 0.012),
    }
    this.master.gain.value = 0
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -15
    limiter.knee.value = 9
    limiter.ratio.value = 5
    limiter.attack.value = 0.003
    limiter.release.value = 0.2
    this.bus.connect(limiter).connect(this.master).connect(ctx.destination)

    const grain = this.noise.getChannelData(0)
    for (let i = 0; i < grain.length; i++) grain[i] = Math.random() * 2 - 1
    // A stereo room with a short pre-delay and a progressively darker tail.
    const room = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.95), ctx.sampleRate)
    for (let side = 0; side < 2; side++) {
      const impulse = room.getChannelData(side)
      let last = 0
      for (let i = Math.floor(ctx.sampleRate * 0.024); i < impulse.length; i++) {
        const d = i / impulse.length
        last += (0.62 - 0.57 * d) * (Math.random() * 2 - 1 - last)
        impulse[i] = last * (1 - d) ** 3
      }
    }
    const reverb = ctx.createConvolver(),
      wet = ctx.createGain()
    reverb.buffer = room
    wet.gain.value = 0.27
    this.bus.connect(reverb).connect(wet).connect(limiter)
  }

  private envelope(
    at: number,
    duration: number,
    level: number,
    pan: number,
    attack: number,
    sustain = false,
  ) {
    const env = this.ctx.createGain(),
      stereo = this.ctx.createStereoPanner()
    stereo.pan.value = pan
    env.connect(stereo).connect(this.bus)
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(level, at + attack)
    if (sustain) {
      env.gain.linearRampToValueAtTime(level * 0.78, at + duration * 0.74)
      env.gain.linearRampToValueAtTime(0, at + duration)
    } else {
      env.gain.exponentialRampToValueAtTime(level * 0.28, at + attack + (duration - attack) * 0.31)
      env.gain.exponentialRampToValueAtTime(0.00001, at + duration)
    }
    return env
  }

  private ring(at: number, freq: number, duration: number, level: number, pan: number, end = freq) {
    const osc = this.ctx.createOscillator()
    osc.frequency.setValueAtTime(freq, at)
    if (freq !== end) osc.frequency.exponentialRampToValueAtTime(end, at + duration)
    osc.connect(this.envelope(at, duration, level, pan, 0.005))
    osc.start(at)
    osc.stop(at + duration)
  }

  private rush(
    at: number,
    start: number,
    end: number,
    duration: number,
    level: number,
    pan = 0,
    rise = 0.08,
  ) {
    const src = this.ctx.createBufferSource(),
      filter = this.ctx.createBiquadFilter()
    src.buffer = this.noise
    filter.type = 'bandpass'
    filter.Q.value = 1.23
    filter.frequency.setValueAtTime(start, at)
    filter.frequency.exponentialRampToValueAtTime(end, at + duration)
    src.connect(filter).connect(this.envelope(at, duration, level, pan, duration * rise))
    src.start(at, Math.random() * (this.noise.duration - duration), duration)
  }

  private chime(at: number, pitch: number, level: number, pan: number, length = 2.6) {
    const f = hz(pitch)
    this.ring(at, f, length, level, pan)
    this.ring(at, f * 2.013, length * 0.47, level * 0.25, pan)
    this.ring(at, f * 3.984, length * 0.24, level * 0.105, pan)
  }

  private felt(at: number, pitch: number, level: number, pan: number, length = 2.7) {
    const f = hz(pitch),
      filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = 0.15
    filter.frequency.setValueAtTime(f * 8, at)
    filter.frequency.exponentialRampToValueAtTime(f * 1.65, at + length * 0.14)
    filter.connect(this.envelope(at, length, level, pan, 0.008))
    // Slightly mistuned strings on the same key beat against one another.
    for (const cents of [-3, 3]) {
      const osc = this.ctx.createOscillator()
      osc.setPeriodicWave(this.waves.felt)
      osc.frequency.value = f
      osc.detune.value = cents
      osc.connect(filter)
      osc.start(at)
      osc.stop(at + length)
    }
    this.rush(at, 1800, 450, 0.083, level * 0.36, pan)
  }

  private sing(
    voice: 'bow' | 'flute',
    at: number,
    pitch: number,
    duration: number,
    level: number,
    pan: number,
  ) {
    const osc = this.ctx.createOscillator(),
      lfo = this.ctx.createOscillator()
    const depth = this.ctx.createGain()
    const flute = voice === 'flute'
    osc.setPeriodicWave(this.waves[voice])
    osc.frequency.value = hz(pitch)
    osc.detune.setValueAtTime(flute ? -12 : -5, at)
    osc.detune.linearRampToValueAtTime(0, at + duration * 0.19)
    lfo.frequency.value = flute ? 4.9 : 5.34 + pan * 0.48
    depth.gain.setValueAtTime(0, at)
    depth.gain.linearRampToValueAtTime(flute ? 8 : 5, at + duration * 0.48)
    lfo.connect(depth).connect(osc.detune)
    osc.connect(this.envelope(at, duration, level, pan, duration * (flute ? 0.22 : 0.36), true))
    if (flute) this.rush(at, 1320, 590, 0.27, level * 0.72, pan, 0.24)
    osc.start(at)
    lfo.start(at)
    osc.stop(at + duration)
    lfo.stop(at + duration)
  }

  private current = -1
  private step = 0
  private next = 0

  // Schedule against the audio clock, independently of WebGL frame rate.
  // A change of tempo or key takes effect on a downbeat. Existing notes decay
  // naturally. If the main thread stalls, leave a breath instead of a burst.
  schedule(chapter: number) {
    const now = this.ctx.currentTime
    if (this.next < now) this.next = now + 0.012
    while (this.next < now + 0.36) {
      if (this.current !== chapter && this.step % 6 === 0) {
        this.current = chapter
        this.step = 0
      }
      const { bpm, parts } = chapters[this.current]
      const bar = Math.floor(this.step / 6),
        beat = this.step % 6
      const part = parts[Math.floor(bar / 8) % parts.length]
      const [bass, chord, tune] = part[bar % 8]
      const last = bar % 8 === 7
      const eighth = (30 / bpm) * (last ? 1.065 : 1) * (beat % 2 ? 0.965 : 1.035)
      const at = this.next
      const contour = [1, 0.89, 1.04, 0.83, 1.09, 0.95, 0.94, 0.74][bar % 8]
      const level = contour * [1, 0.76, 0.88, 0.94, 0.93][this.current]
      const soft = this.current === 3
      const ornate = this.current === 2
      const evening = this.current === 4
      const answer = Math.floor(bar / 8) % 2 === 1
      if (beat === 0) {
        this.felt(at, bass, level * 0.05, -0.17, 3.4)
        if (!last || part === horizon) {
          const pad = soft || evening ? 0.028 : 0.021
          this.sing('bow', at, chord[0], 7.1 * eighth, level * pad, -0.48)
          this.sing('bow', at + 0.03, chord[2], 6.7 * eighth, level * pad, 0.47)
        }
      }
      if (!last && (beat === 2 || (beat === 4 && !soft))) {
        this.felt(at + 0.013, chord[1], level * (beat === 2 ? 0.028 : 0.019), 0.24, 1.4)
        this.felt(at + 0.026, chord[beat === 2 ? 2 : 0], level * 0.018, 0.31, 1.22)
      }
      const pitch = tune[beat]
      if (pitch) {
        const v = level * (beat === 0 ? 1 : beat % 2 === 0 ? 0.86 : 0.76)
        const low = soft && part === clock
        const note = low ? pitch - 12 : pitch
        const wind = (ornate || evening || answer) && !tune[beat + 1] && beat < 5
        if (wind) this.sing('flute', at, note, eighth * (tune[beat + 2] ? 2.2 : 2.9), v * 0.041, -0.23)
        this.felt(at + 0.005, note, v * (wind ? 0.029 : 0.052), -0.09)
        if ((evening || ornate) && beat === 0 && bar % 2 === 0)
          this.chime(at + 0.015, pitch + 12, level * 0.013, 0.35)
      } else if (!last && beat % 2 && (ornate || (this.current === 1 && beat === 3))) {
        this.chime(at + 0.01, chord[(beat - 1) / 2] + 12, level * 0.019, 0.46, 1.47)
      }
      this.next += eighth
      this.step = (this.step + 1) % (6 * 8 * parts.length)
    }
  }

  cue(name: Cue, n: number) {
    const at = this.ctx.currentTime + 0.004
    if (at - (this.last.get(name) ?? -2) < (name === 'wing' ? 0.105 : 0.04)) return
    this.last.set(name, at)
    switch (name) {
      case 'chorus':
      case 'solo': {
        // The same phrase is answered by either a chorus or a single late bell.
        const together = name === 'chorus'
        for (const [i, pitch] of [71, 74, 76, 79, 78, 74, 71, 69, 67].entries()) {
          const start = at + i * 0.305
          const length = i === 8 ? 1.46 : 0.39
          this.sing('flute', start, pitch, length, 0.082, -0.19)
          if (together && i >= 3) this.sing('bow', start + 0.034, pitch - 12, length, 0.076, 0.28)
        }
        this.chime(at + (together ? 0.29 : 3.56), 55, 0.15, 0.06, 4.24)
        break
      }
      case 'wing':
        this.rush(at, 1280, 235, 0.27, 0.19, -0.2, 0.16)
        this.rush(at + 0.082, 750, 2280, 0.21, 0.063, 0.22, 0.24)
        this.ring(at, 367, 0.092, 0.025, 0, 245)
        break
      case 'spark': {
        const i = n <= 0 ? 0 : n === 1 ? 1 : 2
        this.chime(at, [79, 83, 86][i], 0.065, -0.25 + i * 0.21, 1.74)
        this.chime(at + 0.06, [86, 90, 95][i], 0.023, 0.35, 0.92)
        break
      }
      case 'letter':
        for (let i = 0; i < 3; i++)
          this.rush(at + i * 0.058, 1250 + i * 670, 3800 - i * 890, 0.18, 0.082, i * 0.16 - 0.16, 0.24)
        this.felt(at + 0.14, 74, 0.049, 0.11, 1.8)
        break
      case 'click':
        this.ring(at, 848, 0.07, 0.051, 0.06, 463)
        this.rush(at, 2650, 1320, 0.056, 0.106)
        break
      case 'ready':
        this.chime(at, 71, 0.063, -0.15)
        this.chime(at + 0.155, 79, 0.039, 0.15)
        break
      case 'bell': {
        const pitch = n === 3 ? 55 : 62
        this.chime(at, pitch, 0.105, 0.08, 3.34)
        this.ring(at, hz(pitch) * 2.39, 0.72, 0.019, 0.17)
        this.rush(at, 1430, 416, 0.085, 0.1)
        break
      }
      case 'stamp':
        this.ring(at, 166, 0.29, 0.19, 0, 62)
        this.ring(at + 0.019, 352, 0.17, 0.075, 0, 121)
        this.rush(at, 1800, 145, 0.195, 0.44)
        this.rush(at + 0.123, 2210, 640, 0.112, 0.17)
        break
      case 'air':
        this.rush(at, 285, 1550, 1.31, 0.15, -0.09, 0.25)
        this.rush(at + 0.18, 1240, 340, 0.96, 0.13, 0.2, 0.32)
        break
      case 'finish':
        for (const [i, pitch] of [55, 62, 71, 74, 79].entries())
          this.chime(at + i * 0.16, pitch, 0.071 - i * 0.01, i * 0.14 - 0.28, 4.7)
        this.sing('bow', at, 43, 4.15, 0.072, -0.14)
        break
    }
  }
}

export class AirScore {
  private player?: Orchestra
  private enabled = false
  private silent = false
  private paused = false
  private index = 0
  private timer?: number
  private suspension?: number

  // Only call this from a user gesture. Muting before entry creates no context.
  unlock() {
    this.enabled = true
    this.sync()
  }
  chapter(index: number) {
    if (!Number.isInteger(index) || index < 0 || index >= chapters.length)
      throw new RangeError('Unknown Air Post chapter')
    this.index = index
  }
  mute(muted: boolean) {
    this.silent = muted
    this.sync()
  }
  pause(paused: boolean) {
    this.paused = paused
    this.sync()
  }
  cue(name: Cue, n = 0) {
    if (!this.silent && !this.paused) this.player?.cue(name, n)
  }

  private sync() {
    if (!this.enabled || typeof AudioContext === 'undefined') return
    if (this.silent || this.paused) {
      const player = this.player
      if (!player || this.timer === undefined) return
      window.clearInterval(this.timer)
      this.timer = undefined
      player.master.gain.setTargetAtTime(0, player.ctx.currentTime, 0.011)
      this.suspension = window.setTimeout(() => void player.ctx.suspend().catch(this.failed), 85)
      return
    }
    if (!this.player) {
      let ctx: AudioContext | undefined
      try {
        ctx = new AudioContext()
        this.player = new Orchestra(ctx)
      } catch (error) {
        void ctx?.close().catch(this.failed)
        this.failed(error)
        this.enabled = false
        return
      }
    }
    const player = this.player
    window.clearTimeout(this.suspension)
    // A pending suspend can still report "running" on a fast unmute.
    if (this.timer === undefined || player.ctx.state !== 'running')
      void player.ctx.resume().catch(this.failed)
    if (this.timer !== undefined) return
    player.master.gain.setTargetAtTime(0.91, player.ctx.currentTime, 0.039)
    const tick = () => player.schedule(this.index)
    tick()
    this.timer = window.setInterval(tick, 84)
  }

  private failed(error: unknown) {
    console.warn('The Air Post audio is unavailable.', error)
  }
}
