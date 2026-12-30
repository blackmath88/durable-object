// One local speaker. The looping buffer has its own audio clock and needs no JS tick.
const hz = (pitch) => 440 * 2 ** ((pitch - 69) / 12);
const cutoff = (percent) => 240 * 18 ** (percent / 100);
const lead = 0.34;

export function createVoices(window) {
  let audio, filter, master, loop, held;
  const phrase = new Set();
  const stop = (voice) => {
    if (!voice) return;
    voice.source.onended = null;
    // Disconnect immediately, including when a source has not reached its start time yet.
    voice.source.stop();
    voice.source.disconnect();
    voice.gain?.disconnect();
  };
  function release() { stop(held); held = null; }
  function endPhrase() { for (const voice of phrase) stop(voice); phrase.clear(); }
  function silence() {
    release();
    endPhrase();
    stop(loop);
    loop = null;
  }
  function ensure() {
    const Audio = window?.AudioContext || window?.webkitAudioContext;
    if (!Audio) return false;
    if (!audio) {
      try { audio = new Audio(); } catch { return false; }
      filter = audio.createBiquadFilter();
      filter.type = "lowpass";
      filter.Q.value = 0.35;
      master = audio.createGain();
      master.gain.value = 0.24;
      filter.connect(master).connect(audio.destination);
    }
    if (audio.state === "suspended") audio.resume()?.catch(() => {});
    return true;
  }
  function tune(percent) {
    if (audio) filter.frequency.setTargetAtTime(cutoff(percent), audio.currentTime, 0.025);
  }
  function startLoop(pitches) {
    if (loop) return;
    const rate = audio.sampleRate;
    const step = Math.round(rate * 0.35);
    const buffer = audio.createBuffer(1, step * pitches.length, rate);
    const samples = buffer.getChannelData(0);
    for (const [i, pitch] of pitches.entries()) {
      for (let frame = 0; frame < step; frame++) {
        const t = frame / rate;
        const envelope = Math.min(1, t / 0.014) * Math.max(0, 1 - t / 0.23) ** 2;
        samples[i * step + frame] = 0.2 * envelope * Math.sin(2 * Math.PI * hz(pitch) * t);
      }
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(filter);
    source.start(audio.currentTime);
    loop = { source };
  }
  function tone(pitch, when, length) {
    const source = audio.createOscillator(), gain = audio.createGain();
    source.type = "triangle";
    source.frequency.setValueAtTime(hz(pitch), when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.24, when + 0.028);
    source.connect(gain).connect(filter);
    source.start(when);
    const voice = { source, gain };
    if (length) {
      gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
      source.stop(when + length + 0.01);
      source.onended = () => {
        source.onended = null;
        source.disconnect();
        gain.disconnect();
        phrase.delete(voice);
      };
    }
    return voice;
  }
  function apply(previous, next) {
    const action = next.last;
    if (next.silent) { silence(); return; }
    if (previous.jobs.keys?.permission !== next.jobs.keys?.permission) {
      release();
      endPhrase();
    }
    if (action.kind === "release") { release(); endPhrase(); }
    const { kind } = action;
    const wakes = kind === "hold" || kind === "phrase" || kind === "turn" ||
      (kind === "join" && action.event.role === "speaker");
    if (!wakes || !ensure()) return;
    tune(next.saved.filter);
    startLoop(next.saved.loop);
    const at = audio.currentTime + lead;
    if (kind === "hold") {
      release();
      endPhrase();
      held = tone(next.saved.pitch, at);
    } else if (kind === "phrase") {
      endPhrase();
      for (const [i, offset] of [0, 3, 7, 5].entries()) {
        phrase.add(tone(next.saved.pitch + offset, at + i * 0.34, 0.29));
      }
    }
  }
  return {
    apply,
    silence,
    destroy() {
      silence();
      if (!audio) return;
      filter.disconnect();
      master.disconnect();
      if (audio.state !== "closed") audio.close()?.catch(() => {});
      audio = filter = master = null;
    },
  };
}
