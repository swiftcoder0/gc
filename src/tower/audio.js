export function createAudio() {
  let ctx, gain, motor
  function close() {
    if (ctx) ctx.close().catch(() => {})
    ctx = gain = motor = null
  }
  return {
    start() {
      if (!window.AudioContext) return
      if (!ctx) {
        ctx = new AudioContext()
        motor = ctx.createOscillator()
        gain = ctx.createGain()
        gain.gain.value = 0
        motor.connect(gain).connect(ctx.destination)
        motor.start()
      }
      ctx.resume().catch(() => {})
    },
    speed(v) {
      if (!ctx) return
      motor.frequency.setTargetAtTime(42 + Math.abs(v) * 1.8, ctx.currentTime, 0.12)
      gain.gain.setTargetAtTime(Math.min(0.055, Math.abs(v) * 0.004), ctx.currentTime, 0.09)
    },
    arrive() {
      if (!ctx) return
      for (const [i, freq] of [740, 1108.73].entries()) {
        const note = ctx.createOscillator(),
          volume = ctx.createGain(),
          at = ctx.currentTime + i * 0.11
        note.frequency.value = freq
        note.connect(volume).connect(ctx.destination)
        volume.gain.setValueAtTime(0.042, at)
        volume.gain.exponentialRampToValueAtTime(0.0001, at + 1.1)
        note.start(at)
        note.stop(at + 1.12)
      }
    },
    close,
  }
}
