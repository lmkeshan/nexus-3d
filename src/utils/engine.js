import startSound from '../assets/sounds/engine-start.mp3'
import idleSound from '../assets/sounds/engine-idle.mp3'
import revSound from '../assets/sounds/engine-rev.mp3'

// how often the cylinders fire in each recording (Hz), so both can play at the same revs
const IDLE_HZ = 40
const REV_HZ = 130

// parts that repeat cleanly, in seconds
const IDLE_LOOP = { start: 0.32, length: 6.1927, fade: 0.3 }
const REV_LOOP = { start: 0.79, length: 1.3465, fade: 0.1 }

// the recordings are at very different levels
const START_GAIN = 1.5
const IDLE_GAIN = 4.5
const REV_GAIN = { soft: 1, hard: 2.2 }

const START_AT = 0.3
const SETTLE_AFTER = 1.2
const SETTLE_TIME = 1.5

const clamp01 = (value) => Math.min(Math.max(value, 0), 1)

async function load(context, url) {
  const response = await fetch(url)
  return context.decodeAudioData(await response.arrayBuffer())
}

// Blend the end of the loop into its start so there is no click
function createLoop(context, sound, { start, length, fade }) {
  const rate = sound.sampleRate
  const from = Math.round(start * rate)
  const size = Math.round(length * rate)
  const blend = Math.round(fade * rate)
  const loop = context.createBuffer(sound.numberOfChannels, size, rate)

  for (let channel = 0; channel < sound.numberOfChannels; channel++) {
    const input = sound.getChannelData(channel)
    const output = loop.getChannelData(channel)
    output.set(input.subarray(from, from + size))

    for (let i = 0; i < blend; i++) {
      const t = i / blend
      output[i] = input[from + i] * t + input[from + size + i] * (1 - t)
    }
  }

  return loop
}

export function createEngine() {
  const context = new AudioContext()
  const pan = context.createStereoPanner()
  pan.connect(context.destination)

  let sounds
  let engine

  Promise.all([startSound, idleSound, revSound].map((url) => load(context, url)))
    .then(([start, idle, rev]) => {
      sounds = {
        start,
        idle: createLoop(context, idle, IDLE_LOOP),
        rev: createLoop(context, rev, REV_LOOP)
      }
    })
    .catch(() => {})

  const play = (buffer, output, loop) => {
    const source = context.createBufferSource()
    const gain = context.createGain()
    source.buffer = buffer
    source.loop = loop
    source.connect(gain).connect(output)
    source.start(0, loop ? 0 : START_AT)
    return { source, gain: gain.gain }
  }

  const start = () => {
    const now = context.currentTime
    const settled = now + SETTLE_AFTER + SETTLE_TIME

    const output = context.createGain()
    output.connect(pan)

    // the starter fades into the running engine
    const running = context.createGain()
    running.connect(output)
    running.gain.setValueAtTime(0, now)
    running.gain.setValueAtTime(0, now + SETTLE_AFTER)
    running.gain.linearRampToValueAtTime(1, settled)

    const starter = play(sounds.start, output, false)
    starter.gain.setValueAtTime(START_GAIN, now)
    starter.gain.setValueAtTime(START_GAIN, now + SETTLE_AFTER)
    starter.gain.linearRampToValueAtTime(0, settled)

    const idle = play(sounds.idle, running, true)
    const rev = play(sounds.rev, running, true)
    idle.gain.value = 0
    rev.gain.value = 0
    engine = { output, starter, idle, rev }
  }

  const stop = () => {
    const { output, starter, idle, rev } = engine
    const now = context.currentTime
    output.gain.setTargetAtTime(0, now, 0.15)
    for (const { source } of [starter, idle, rev]) source.stop(now + 1)
    engine = null
  }

  return {
    context,

    // revs: how often the engine fires (Hz), load: 0 to 1, side: -1 left to 1 right
    update({ on, revs, load, side }) {
      if (!sounds || context.state !== 'running') return
      if (on && !engine) start()
      if (!on && engine) stop()
      if (!engine) return

      const now = context.currentTime
      const set = (param, value) => param.setTargetAtTime(value, now, 0.04)

      const mix = clamp01((revs - 55) / 45) * (Math.PI / 2)
      set(engine.idle.source.playbackRate, revs / IDLE_HZ)
      set(engine.rev.source.playbackRate, revs / REV_HZ)
      set(engine.idle.gain, Math.cos(mix) * IDLE_GAIN)
      set(engine.rev.gain, Math.sin(mix) * (REV_GAIN.soft + (REV_GAIN.hard - REV_GAIN.soft) * load))
      set(pan.pan, side)
    },

    // fade out before closing, so it doesn't cut off with a click
    close() {
      if (engine) stop()
      setTimeout(() => context.close(), 1000)
    }
  }
}
