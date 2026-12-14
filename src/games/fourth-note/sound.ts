// A slow score in D. The clock stays on one-second beats while the air changes tempo.
const rooms = {
  room: { tick: 0.37, wind: 0.23 },
  clock: { tick: 1.0, wind: 0.16 },
  lungs: { tick: 0.36, wind: 0.84 },
  controls: { tick: 0.48, wind: 0.33 },
  optics: { tick: 0.25, wind: 0.23 },
  memory: { tick: 0.14, wind: 0.42 },
  brain: { tick: 0.09, wind: 0.64 },
  micro: { tick: 0.0, wind: 0.95 },
  ending: { tick: 0.33, wind: 0.24 },
}

type Place = keyof typeof rooms
type Cue = 'click' | 'success' | 'air' | 'focus' | 'pulse' | 'chime' | 'error' | 'note'
const notes = [293.66, 349.23, 440, 523.25]

function glide(param: AudioParam, value: number, at: number, seconds: number) {
  param.cancelScheduledValues(at)
  param.setTargetAtTime(value, at, seconds)
}

// One bar per row. MIDI pitches for bass, sustained strings and the eight
// eighth-note slots of the felt piano. A zero leaves the preceding note ringing.
// D4, A4, F4, C5 are the four keys in the anatomist's exercise.
const bars = [
  [38, [53, 57, 64], [62, 0, 0, 69, 0, 65, 0, 72]],
  [34, [53, 57, 62], [0, 0, 69, 0, 0, 62, 0, 0]],
  [33, [53, 60, 67], [0, 65, 0, 67, 0, 69, 0, 0]],
  [36, [52, 55, 62], [67, 0, 0, 0, 64, 0, 62, 0]],
  [31, [53, 58, 62], [0, 0, 65, 0, 0, 69, 0, 70]],
  [41, [50, 57, 60], [69, 0, 0, 0, 0, 65, 0, 62]],
  [40, [55, 58, 62], [0, 0, 64, 0, 0, 0, 67, 0]],
  [33, [52, 55, 61], [64, 0, 61, 0, 0, 0, 0, 0]],
  [38, [53, 57, 64], [62, 0, 0, 0, 69, 0, 0, 0]],
  [36, [52, 55, 62], [0, 65, 0, 0, 72, 0, 0, 69]],
  [34, [53, 57, 62], [0, 0, 70, 0, 0, 0, 67, 0]],
  [31, [52, 58, 62], [0, 0, 65, 0, 0, 64, 0, 0]],
  [33, [53, 60, 64], [60, 0, 0, 0, 0, 65, 0, 69]],
  [38, [53, 57, 60], [72, 0, 0, 0, 69, 0, 65, 0]],
  [34, [53, 57, 62], [0, 0, 62, 0, 0, 0, 0, 0]],
  [33, [52, 57, 62], [0, 64, 0, 0, 0, 0, 0, 0]],
] as const
const eighth = 30 / 66

class Score {
  private level: GainNode
  private melody: GainNode
  private waves: Record<'bass' | 'bow' | 'felt' | 'pluck', PeriodicWave>
  private step = 0
  private next = 0
  private playing = false

  constructor(
    private ctx: AudioContext,
    output: GainNode,
  ) {
    this.level = ctx.createGain()
    this.level.gain.value = 0
    this.melody = ctx.createGain()
    this.melody.connect(this.level).connect(output)
    const wave = (...harmonics: number[]) =>
      ctx.createPeriodicWave(new Float32Array(harmonics.length + 1), new Float32Array([0, ...harmonics]))
    this.waves = {
      bass: wave(1, 0.57, 0.23, 0.11, 0.09, 0.045),
      bow: wave(1, 0.25, 0.14, 0.17, 0.047, 0.03, 0.01),
      felt: wave(1, 0.49, 0.31, 0.24, 0.105, 0.084, 0.042, 0.024),
      pluck: wave(1, 0.61, 0.17, 0.06, 0.115, 0.08, 0.039, 0.042),
    }
  }

  mix(place: Place, level: number) {
    this.playing = level > 0
    const listening = place === 'clock' || place === 'controls'
    const depth = listening ? 0.29 : place === 'micro' ? 0.52 : 1
    glide(this.level.gain, level * depth, this.ctx.currentTime, 0.11)
    // Leave space for the player's timing and the reference notes.
    glide(this.melody.gain, listening ? 0 : 1, this.ctx.currentTime, 0.07)
  }

  private play(
    voice: keyof Score['waves'],
    at: number,
    midi: number,
    volume: number,
    pan: number,
    cents = 0,
  ) {
    const ctx = this.ctx
    const bowed = voice === 'bow' || voice === 'bass'
    const hz = 440 * 2 ** ((midi - 69 + cents / 100) / 12)
    const osc = ctx.createOscillator()
    osc.setPeriodicWave(this.waves[voice])
    osc.frequency.value = hz
    const amp = ctx.createGain()
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = pan
    const end = at + (bowed ? eighth * 11 : voice === 'felt' ? 4.9 : 1.9)
    amp.gain.setValueAtTime(0, at)
    if (bowed) {
      amp.gain.linearRampToValueAtTime(volume, at + (voice === 'bow' ? 1.39 : 0.66))
      amp.gain.linearRampToValueAtTime(volume * 0.73, at + eighth * 7.8)
      amp.gain.linearRampToValueAtTime(0, end)
      osc.connect(amp).connect(stereo).connect(this.level)
    } else {
      // A hammer or a pluck loses its bright partials much sooner than its body.
      const felt = voice === 'felt'
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.Q.value = 0.36
      filter.frequency.setValueAtTime(hz * (felt ? 7 : 8), at)
      filter.frequency.exponentialRampToValueAtTime(hz * (felt ? 2.1 : 1.27), at + (felt ? 0.38 : 0.23))
      amp.gain.linearRampToValueAtTime(volume, at + (felt ? 0.009 : 0.004))
      amp.gain.exponentialRampToValueAtTime(volume * 0.38, at + (felt ? 0.49 : 0.22))
      amp.gain.exponentialRampToValueAtTime(0.00001, end)
      osc.connect(filter).connect(amp).connect(stereo).connect(this.melody)
    }
    osc.start(at)
    osc.stop(end)
  }

  schedule() {
    const now = this.ctx.currentTime
    if (this.next > now + 0.19) return
    const t = Math.max(this.next, now + 0.008)
    const bar = Math.floor(this.step / 8)
    const slot = this.step % 8
    const secondPass = bar >= bars.length
    const [bass, chord, line] = bars[bar % bars.length]
    this.next = t + eighth
    this.step = (this.step + 1) % (bars.length * 16)
    if (!this.playing) return
    if (slot === 0) {
      this.play('bass', t, bass, 0.043, -0.044)
      for (const pitch of chord) {
        this.play('bow', t, pitch, 0.016, -0.48, -4)
        this.play('bow', t, pitch, 0.016, 0.48, 4)
      }
    }
    const note = line[slot]
    if (note) {
      const level = slot % 4 === 0 ? 0.081 : 0.061
      const strike = t + (slot % 2 ? 0.016 : 0)
      this.play('felt', strike, note, level, -0.19)
      this.play('felt', strike + 0.006, note, level * 0.53, 0.22, 5)
    }
    // A high counterline enters on the second pass and answers in the gaps.
    const pluck = secondPass ? [1, 3, 6] : [2, 6]
    if (pluck.includes(slot) && !note && bar % 8 !== 7) {
      const degree = (slot + bar) % chord.length
      this.play('pluck', t + 0.023, chord[degree] + 12, secondPass ? 0.051 : 0.044, 0.37)
    }
  }
}

// All short sounds own finite sources. Only the room air and its modulation loop.
class Workshop {
  readonly context = new AudioContext()
  readonly master = this.context.createGain()
  private bus = this.context.createGain()
  readonly score = new Score(this.context, this.bus)
  private air = this.context.createGain()
  private wind = this.context.createBiquadFilter()
  private noise = this.context.createBuffer(2, this.context.sampleRate * 3, this.context.sampleRate)
  private last = new Map<Cue, number>()
  private beat = 0
  private nextBeat = 0
  private nextGlint = 0

  constructor() {
    const ctx = this.context
    this.master.gain.value = 0
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -20
    compressor.knee.value = 5
    compressor.ratio.value = 12
    compressor.attack.value = 0.003
    compressor.release.value = 0.24
    this.bus.connect(compressor).connect(this.master).connect(ctx.destination)

    // Two independent, decaying responses give the small metal sounds some distance.
    const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 2.65), ctx.sampleRate)
    for (let i = 0; i < 2; i++) {
      const grain = this.noise.getChannelData(i)
      for (let n = 0; n < grain.length; n++) grain[n] = Math.random() * 2 - 1
      const tail = impulse.getChannelData(i)
      for (let n = Math.floor(ctx.sampleRate * 0.021); n < tail.length; n++) {
        tail[n] = grain[n] * (1 - n / tail.length) ** 4
      }
    }
    const hall = ctx.createConvolver()
    hall.buffer = impulse
    const wet = ctx.createGain()
    wet.gain.value = 0.42
    this.bus.connect(hall).connect(wet).connect(compressor)

    const source = ctx.createBufferSource()
    source.buffer = this.noise
    source.loop = true
    const body = ctx.createBiquadFilter()
    body.type = 'bandpass'
    body.frequency.value = 167
    body.Q.value = 1.6
    const hush = ctx.createGain()
    hush.gain.value = 0.051
    source.connect(body).connect(hush).connect(this.bus)
    this.wind.type = 'bandpass'
    this.wind.Q.value = 1.1
    this.air.gain.value = 0
    source.connect(this.wind).connect(this.air).connect(this.bus)
    source.start()
    const breath = ctx.createOscillator()
    const depth = ctx.createGain()
    breath.frequency.value = 0.123
    depth.gain.value = 95
    breath.connect(depth).connect(this.wind.frequency)
    breath.start()
  }

  tune(place: Place, flow: number) {
    const now = this.context.currentTime
    const pressure = place === 'micro' ? flow : 0.45 + 0.55 * flow
    glide(this.air.gain, rooms[place].wind * pressure * 0.073, now, 0.13)
    glide(this.wind.frequency, 440 + flow * 695, now, 0.18)
  }

  private envelope(at: number, level: number, duration: number, attack: number) {
    const env = this.context.createGain()
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(level, at + attack)
    env.gain.exponentialRampToValueAtTime(0.00001, at + duration)
    env.connect(this.bus)
    return env
  }

  private tone(at: number, hz: number, level: number, duration: number, attack = 0.004) {
    const osc = this.context.createOscillator()
    osc.frequency.value = hz
    osc.connect(this.envelope(at, level, duration, attack))
    osc.start(at)
    osc.stop(at + duration)
  }

  private bell(at: number, hz: number, level: number, length: number) {
    this.tone(at, hz, level, length, 0.023)
    this.tone(at, hz * 2.013, level * 0.32, length * 0.68)
    this.tone(at, hz * 3.952, level * 0.11, length * 0.42)
  }

  private puff(at: number, hz: number, level: number, duration: number) {
    const source = this.context.createBufferSource()
    source.buffer = this.noise
    const filter = this.context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(hz, at)
    filter.frequency.exponentialRampToValueAtTime(hz * 0.31, at + duration)
    filter.Q.value = 1.3
    source.connect(filter).connect(this.envelope(at, level, duration, duration * 0.077))
    source.start(at, Math.random(), duration)
  }

  // A short look-ahead keeps the escapement regular even when rendering a busy frame.
  schedule(place: Place, flow: number) {
    const now = this.context.currentTime
    this.score.schedule()
    const { tick } = rooms[place]
    if (this.nextBeat < now + 0.16) {
      const at = Math.max(now, this.nextBeat)
      this.nextBeat = at + 1
      const beat = this.beat++
      if (tick) {
        this.puff(at, beat % 2 ? 2980 : 2080, 0.15 * tick, 0.059)
        this.tone(at + 0.015, beat % 2 ? 731 : 549, 0.024 * tick, 0.156)
      }
    }
    if (
      (place === 'micro' || place === 'brain' || place === 'memory') &&
      flow > 0.02 &&
      this.nextGlint < now + 0.16
    ) {
      const at = Math.max(now, this.nextGlint)
      const hz = notes[Math.floor(Math.random() * notes.length)] * 2
      this.nextGlint = at + (0.2 + Math.random() * 0.48) / (0.31 + flow)
      this.puff(at, hz * 3, 0.058 * flow, 0.22)
      this.tone(at, hz, 0.007 * flow, 1.46, 0.061)
    }
  }

  cue(event: Cue, note: number) {
    const t = this.context.currentTime
    if (t - (this.last.get(event) ?? -1) < 0.045) return
    this.last.set(event, t)
    switch (event) {
      case 'click':
        this.puff(t, 2600, 0.24, 0.077)
        this.tone(t + 0.014, 397, 0.05, 0.13)
        break
      case 'air':
        this.puff(t, 1130, 0.37, 1.65)
        this.tone(t + 0.04, 142, 0.041, 0.57, 0.06)
        break
      case 'focus':
        this.puff(t, 1620, 0.15, 0.73)
        this.bell(t + 0.12, 659.26, 0.023, 2)
        break
      case 'pulse':
        this.tone(t, 110, 0.083, 0.43, 0.018)
        this.puff(t + 0.135, 720, 0.29, 0.52)
        this.tone(t + 0.15, 164.81, 0.031, 0.39, 0.031)
        break
      case 'note':
        this.bell(t, notes[note] ?? notes[0], 0.071, 1.97)
        break
      case 'error':
        this.puff(t, 660, 0.29, 0.25)
        this.tone(t, 147, 0.069, 0.29)
        this.tone(t + 0.12, 98, 0.054, 0.36)
        break
      case 'chime':
        this.bell(t, 220, 0.058, 5.3)
        this.bell(t + 0.33, 329.63, 0.034, 4.48)
        break
      case 'success':
        this.bell(t, 293.66, 0.062, 2.4)
        this.bell(t + 0.17, 440, 0.042, 2.19)
        this.bell(t + 0.43, 587.33, 0.033, 3.4)
        break
    }
  }
}

export class Soundscape {
  private place: Place = 'room'
  private pressure = 0.65
  private volume = 0.65
  private audio?: Workshop
  private enabled = false
  private clock?: number
  private pause?: number

  enable(on: boolean) {
    this.enabled = on
    if (on) document.addEventListener('visibilitychange', this.sync)
    else document.removeEventListener('visibilitychange', this.sync)
    this.sync()
  }

  scene(place: Place) {
    if (place === this.place) return
    this.place = place
    this.audio?.tune(place, this.pressure)
    this.audio?.score.mix(place, this.volume)
  }

  music(level: number) {
    if (!Number.isFinite(level)) return
    this.volume = Math.max(0, Math.min(1, level))
    this.audio?.score.mix(this.place, this.volume)
  }

  flow(amount: number) {
    if (!Number.isFinite(amount)) return
    const next = Math.max(0, Math.min(1, amount))
    if (next === this.pressure) return
    this.pressure = next
    this.audio?.tune(this.place, this.pressure)
  }

  cue(event: Cue, note = 0) {
    if (this.enabled && !document.hidden) this.audio?.cue(event, note)
  }

  private sync = () => {
    window.clearTimeout(this.pause)
    window.clearInterval(this.clock)
    if (this.enabled && !document.hidden) {
      if (typeof AudioContext === 'undefined') return
      try {
        this.audio ??= new Workshop()
      } catch (error) {
        this.unavailable(error)
        this.enable(false)
        return
      }
      const audio = this.audio
      const ctx = audio.context
      void ctx.resume().catch((error) => {
        this.unavailable(error)
        if (this.audio === audio && this.enabled) this.enable(false)
      })
      audio.tune(this.place, this.pressure)
      audio.score.mix(this.place, this.volume)
      glide(audio.master.gain, 0.56, ctx.currentTime, 0.074)
      const play = () => audio.schedule(this.place, this.pressure)
      play()
      this.clock = window.setInterval(play, 100)
    } else if (this.audio) {
      const audio = this.audio
      const ctx = audio.context
      glide(audio.master.gain, 0, ctx.currentTime, 0.012)
      this.pause = window.setTimeout(() => {
        if (this.enabled) void ctx.suspend().catch(this.unavailable)
        else {
          this.audio = undefined
          void ctx.close().catch(this.unavailable)
        }
      }, 105)
    }
  }

  private unavailable(error: unknown) {
    console.warn('Workshop audio is unavailable.', error)
  }
}
