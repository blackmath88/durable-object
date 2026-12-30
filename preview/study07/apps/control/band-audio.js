// Each press auditions two passes of the same four-beat loop. No JS tick.
const hz = (pitch) => 440 * 2 ** ((pitch - 69) / 12);
const colors = ["triangle", "sine", "sine", "triangle"];

export function scoreNotes(copies, phrase, struck, hasNote) {
  const out = [];
  for (let loop = 0; loop < 2; loop++) {
    for (const [beat, pitch] of phrase.entries()) {
      for (const [player, version] of copies.entries()) {
        if (hasNote(version, beat)) out.push({
          player, beat, pitch, offset: (loop * phrase.length + beat) * .27 + player * .011,
          peak: beat === struck ? .034 : .017,
        });
      }
    }
  }
  return out;
}

export function bandAudio(window, score) {
  let audio;
  const notes = new Set();
  function disconnect(n) {
    n.osc.onended = null;
    n.osc.disconnect();
    n.gain.disconnect();
    n.pan?.disconnect();
    notes.delete(n);
  }
  function silence() {
    for (const n of notes) {
      disconnect(n);
      n.osc.stop();
    }
  }
  return {
    play(state) {
      silence();
      const Audio = window?.AudioContext || window?.webkitAudioContext;
      if (!Audio) return;
      try { audio ??= new Audio(); } catch { return; }
      if (audio.state === "suspended") audio.resume()?.catch(() => {});
      const lead = audio.currentTime + .065;
      for (const { player, pitch, offset, peak } of score(state)) {
        const osc = audio.createOscillator(), gain = audio.createGain(), pan = audio.createStereoPanner?.();
        const at = lead + offset;
        osc.type = colors[player];
        osc.frequency.setValueAtTime(hz(pitch), at);
        gain.gain.setValueAtTime(.0001, at);
        gain.gain.exponentialRampToValueAtTime(peak, at + .016);
        gain.gain.exponentialRampToValueAtTime(.0001, at + .16);
        osc.connect(gain);
        if (pan) {
          pan.pan.value = [-.65, -.22, .22, .65][player];
          gain.connect(pan);
          pan.connect(audio.destination);
        } else gain.connect(audio.destination);
        const n = { osc, gain, pan };
        notes.add(n);
        osc.onended = () => disconnect(n);
        osc.start(at);
        osc.stop(at + .175);
      }
    },
    silence,
    destroy() {
      silence();
      if (audio && audio.state !== "closed") audio.close()?.catch(() => {});
      audio = null;
    },
  };
}
