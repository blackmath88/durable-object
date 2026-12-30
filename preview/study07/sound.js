// Local Web Audio synthesizer for the turntable application.
// Sound starts only after an explicit user tap, uses zero external files,
// and degrades silently when muted or when AudioContext is unavailable.

const SCALE_SEMITONES = [0, 2, 3, 7, 10, 12, 14, 15, 19, 15, 14, 12, 10, 7, 5, 3];

export function createSoundEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playGroove(step, actor = "A") {
    const audio = ensureContext();
    if (!audio) return false;

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const semi = SCALE_SEMITONES[((step % 16) + 16) % 16];

    // Two distinct voices: Player A is a warm low-mid triangle, Player B is a brighter octave-up sine.
    const isB = actor === "B";
    const baseHz = isB ? 330 : 196;
    osc.type = isB ? "sine" : "triangle";
    osc.frequency.setValueAtTime(baseHz * Math.pow(2, semi / 12), now);

    const peak = isB ? 0.1 : 0.13;
    const decay = isB ? 0.28 : 0.36;
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + decay);

    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + decay + 0.02);
    return true;
  }

  return {
    playGroove,
    isMuted: () => muted,
    setMuted(v) {
      muted = Boolean(v);
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
