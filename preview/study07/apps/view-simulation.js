import { mountSession, seed } from "./session/session.js";

export const press = (label, type, disabled = false, primary = false, fields = {}) =>
  ({ label, disabled, primary, event: () => ({ type, ...fields }) });

const sameMessage = (a, b) => a === b || (a?.id != null && a.id === b?.id);

export function simulation({ view, draw, motion = () => undefined, audio, ...app }) {
  return {
    seed, ...app, kind: "simulation",
    controls: (events) => view(events).controls,
    report: (events, ui) => ui?.lastDuplicateId != null
      ? "The same message arrived twice, so nothing changed." : view(events).report,
    options: (ui) => audio
      ? [{ label: "Mute", active: Boolean(ui?.muted), patch: { muted: !ui?.muted } }] : [],
    ...(audio ? { defaultUi: { muted: false } } : {}),
    mount(stage, settings) {
      const art = mountSession(stage, settings, view, draw, motion);
      if (!audio) return art;
      const speaker = makeSpeaker(stage.ownerDocument.defaultView);
      let heard;
      return {
        show(events, newest, ui) {
          art.show(events, newest, ui);
          const s = view(events);
          const event = Array.isArray(newest) ? newest.at(-1) : newest;
          const tail = s.last ? events[s.last.index] : undefined;
          const changed = !sameMessage(tail, heard);
          const fresh = event && changed && s.last?.index === events.length - 1 && sameMessage(event, tail);
          if (ui?.muted || (!fresh && changed)) speaker.silence();
          else if (fresh && ui?.lastDuplicateId == null) audio(s, speaker);
          heard = tail;
        },
        destroy() { art.destroy(); speaker.destroy(); },
      };
    },
  };
}

// Each mounted instrument owns its nodes; audio time never advances the model.
function makeSpeaker(win) {
  let context, dead = false;
  const voices = new Set();
  function detach(voice) {
    voice.osc.onended = null;
    voice.osc.disconnect();
    voice.gain.disconnect();
    voices.delete(voice);
  }
  function silence() {
    for (const voice of voices) {
      voice.osc.stop(context.currentTime);
      detach(voice);
    }
  }
  return {
    silence,
    tone(hz, offset, length, level, attack, type = "triangle") {
      if (dead) return;
      const Audio = win?.AudioContext || win?.webkitAudioContext;
      if (!Audio) return;
      try { context ??= new Audio(); } catch { return; }
      if (context.state === "suspended") context.resume()?.catch(() => {});
      const at = context.currentTime + 0.02 + offset;
      const osc = context.createOscillator(), gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(hz, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(level, at + attack);
      osc.connect(gain).connect(context.destination);
      const voice = { osc, gain };
      voices.add(voice);
      osc.onended = () => detach(voice);
      osc.start(at);
      if (length != null) {
        gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
        osc.stop(at + length + 0.01);
      }
    },
    destroy() {
      silence();
      dead = true;
      if (context && context.state !== "closed") context.close()?.catch(() => {});
      context = null;
    },
  };
}
