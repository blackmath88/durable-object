import { clamp01, sCircle, sLine, sRect, sText, tCircle, tLine, tRect, thumbSvg } from "../../draw.js";
import { BG, BLUE, INK, INV, MID, RED, RING, deviceMark, mountSession, packet, path, pulse, replay, seed, sessionDisc } from "./session.js";

const STEPS = Object.freeze(["Read the brief", "Make the edit", "Check the result", "Pack the result"]);

export function deriveWorkshop(events) {
  return replay(events, {
    laptop: true, phone: false, machine: 1, saved: [], abandoned: null, last: null,
  }, (s, event) => {
    const step = s.saved.length;
    switch (event.type) {
      case "laptop":
        if (!s.laptop) return;
        s.laptop = false;
        return { kind: "close" };
      case "phone":
        if (s.phone) return;
        s.phone = true;
        return { kind: "open" };
      case "lose":
        if (event.machine !== s.machine || event.step !== step || step === STEPS.length) return;
        s.abandoned = receipt(step, s.machine);
        s.machine++;
        return { kind: "replace", step };
      case "receipt":
        if (event.id == null) return;
        if (s.saved.some((row) => row.id === event.id)) return;
        if (event.step !== step || event.machine !== s.machine || step === STEPS.length) {
          if (event.id === s.abandoned?.id) s.abandoned = null;
          return { kind: "refuse" };
        }
        s.saved.push({ id: event.id, step, machine: event.machine, text: STEPS[step] });
        return { kind: "record", step };
    }
  });
}

function receipt(step, machine, id = `job-${step + 1}-machine-${machine}`) {
  return { type: "receipt", id, step, machine };
}

export function workshopView(events) {
  const s = deriveWorkshop(events);
  const step = s.saved.length;
  const done = step === STEPS.length;
  const lastReceipt = s.saved.at(-1);
  const retry = {
    label: "Send the last receipt again",
    disabled: !lastReceipt,
    event: () => lastReceipt && receipt(lastReceipt.step, lastReceipt.machine, lastReceipt.id),
  };
  const canSendLate = s.abandoned && s.abandoned.step < step;
  const messages = {
    close: done
      ? "The finished list stays put because shutting the laptop only closes a view."
      : "The machine keeps working because shutting the laptop only closes a view.",
    open: done
      ? "The phone reads the finished list from the session, not from the laptop."
      : `The phone opens at “${STEPS[step]}” because it reads the session, not the laptop.`,
    replace: `Machine ${s.machine} restarts “${STEPS[step]}” because the unfinished work was never recorded.`,
    refuse: "The late receipt changes nothing because its machine or step is no longer current.",
    record: done
      ? "The job is finished because the session recorded the last receipt before replying."
      : `The session recorded “${lastReceipt?.text}” before replying, so the machine can move on.`,
  };
  return {
    ...s,
    done,
    rows: STEPS.map((text, i) => ({ text, status: i < step ? "recorded" : i === step ? "working" : "waiting" })),
    watchers: { laptop: s.laptop ? s.saved : null, phone: s.phone ? s.saved : null },
    report: messages[s.last?.kind] ?? "The machine starts the first step because the named session already holds the plan.",
    controls: [
      done ? { ...retry, primary: true }
        : { label: "Let it work on", primary: true, event: () => receipt(step, s.machine) },
      s.laptop
        ? { label: "Close the laptop", event: () => ({ type: "laptop" }) }
        : { label: "Open the phone", disabled: s.phone, event: () => ({ type: "phone" }) },
      ...(canSendLate ? [{ label: "Send the lost machine’s receipt", event: () => ({ ...s.abandoned }) }] : []),
      ...(!done || !canSendLate
        ? [{ label: "Lose the machine", disabled: done, event: () => ({ type: "lose", step, machine: s.machine }) }] : []),
      ...(!done ? [retry] : []),
    ],
  };
}

const rule = () => `// A fresh Durable Object can read the same job; the worker is separate.
const job = await ctx.storage.get("job");
if (job.saved.some(r => r.id === receipt.id)) return job;
if (receipt.machine !== job.machine || receipt.step !== job.saved.length
    || job.saved.length === job.plan.length) return job;
job.saved.push(receipt);
await ctx.storage.put("job", job); // before replying
return job;`;

export function drawWorkshop(s) {
  const mark = (x, y, status) => status === "recorded"
    ? path(`M${x - 3} ${y}l2.5 2.5 4.5-5`, { stroke: INK, sw: 1.5 })
    : sCircle(x, y, status === "working" ? 3.2 : 2.4,
      { fill: status === "working" ? INK : "none", stroke: status === "working" ? INK : RING, sw: 1.2 });
  const writeRows = (x, y, gap, size) => s.rows.map(({ text, status }, i) => {
    const at = y + i * gap;
    return `<g data-step="${status}">${mark(x, at - 4, status)}${sText(x + 11, at, text,
      { size, anchor: "start", fill: status === "waiting" ? MID : INK, weight: status === "working" ? 650 : 450 })}</g>`;
  }).join("");
  const label = (x, y, text) => sText(x, y, text, { size: 14, fill: MID });
  const phone = s.phone
    ? sRect(6, 187, 144, 116, { rx: 12, fill: INK })
      + sRect(11, 198, 134, 91, { rx: 4, fill: INV })
      + sLine(72, 295, 85, 295, { stroke: INV, sw: 1.5 })
      + `<g data-phone-list="">${writeRows(17, 217, 20, 13)}</g>`
    : deviceMark("phone", 81, 244, false);
  const connections = (s.laptop ? path("M101 117C131 117 143 129 174 141", { stroke: RING }) : "")
    + (s.phone ? path("M150 245C164 245 170 230 181 222", { stroke: RING }) : "")
    + sLine(395, 180, 453, 180, { stroke: RING });
  const sheet = sRect(193, 113, 174, 143, { rx: 3, fill: INV })
    + sLine(208, 140, 352, 140, { stroke: RING })
    + sText(208, 132, "Job steps", { anchor: "start", size: 14, weight: 650 })
    + `<g data-session-list="">${writeRows(213, 162, 25, 15)}</g>`;
  const bench = sessionDisc(280, 182, 128)
    + sText(280, 94, "session:91", { size: 18, fill: INV, weight: 600 })
    + path("M180 257h200l-8 9H188z M203 266h8l4 15h-7z M349 266h8l-5 15h-7z", { fill: INV })
    + sheet;
  const laptop = (s.laptop ? deviceMark("laptop", 81, 117, true)
    : path("M62 121h38l-4 5H66z M66 117h30", { stroke: INK }))
    + label(81, 154, s.laptop ? "Laptop watching" : "Laptop closed");
  const worker = sRect(458, 159, 48, 42, { rx: 4, fill: s.done ? BG : INK, stroke: INK, sw: 1.5 })
    + sLine(468, 169, 495, 169, { stroke: s.done ? RING : INV })
    + sLine(468, 177, 495, 177, { stroke: s.done ? RING : INV })
    + sCircle(469, 189, 2.8, { fill: s.done ? RING : INV })
    + sText(482, 226, `Machine ${s.machine}`, { size: 15, weight: 650 })
    + label(482, 248, s.done ? "Job finished" : s.last?.kind === "replace" ? "Redoing this step" : "Doing the work");
  const note = s.last?.kind === "refuse" ? "Late receipt refused" : "Named Durable Object";
  const markup = label(81, 75, "Watching devices") + label(482, 75, "Separate worker")
    + connections + bench + laptop + phone + label(81, 326, s.phone ? "Phone watching" : "Phone not open") + worker
    + (s.saved.length ? label(482, 276, "Same receipt ID,") + label(482, 294, "same saved list") : "")
    + sText(280, 334, note, { size: 14, fill: s.last?.kind === "refuse" ? RED : MID })
    + sText(280, 362, "The session writes to ctx.storage before it answers.", { size: 14 })
    + sText(280, 385, "Two sessions can’t change something together in one step.", { size: 14, fill: MID });
  const ledger = s.rows.map(({ text, status }) => `${text}: ${status}`).join("; ");
  const screen = s.phone ? "The phone shows this same list. " : "";
  return { markup, label: `Session 91. ${ledger}. ${screen}${s.report}` };
}

function workshopMotion(s) {
  switch (s.last.kind) {
    case "record":
      return { ms: 590, draw(p) {
        const y = 158 + 25 * s.last.step;
        if (p < 0.57) return packet([455, 180], [351, y], p / 0.57);
        const q = (p - 0.57) / 0.43;
        return pulse(351, y, 4, q)
          + (s.phone ? packet([180, 223], [152, 245], q) : "")
          + (s.laptop ? packet([169, 141], [103, 117], q) : "");
      } };
    case "open":
      return { ms: 350, draw: (p) => packet([184, 222], [150, 244], p) };
    case "close":
      return { ms: 290, draw: (p) => sLine(101 + 66 * p, 117 + 24 * p, 169, 141, { opacity: 1 - p }) };
    case "replace":
      return { ms: 610, draw: (p) => p < 0.38
        ? pulse(482, 180, 24, p / 0.38, RED)
        : packet([408, 180], [458, 180], (p - 0.38) / 0.62) };
    case "refuse":
      return { ms: 410, draw: (p) => p < 0.66
        ? packet([450, 180], [411, 180], p / 0.66, RED)
        : pulse(410, 180, 4, clamp01((p - 0.66) / 0.34), RED) };
  }
}

export default {
  slug: "workshop", title: "Close the laptop", use: "use", kind: "simulation",
  list: "session:job", seed,
  line: "A separate machine does the work; a named Durable Object keeps the job when the laptop shuts.",
  controls: (events) => workshopView(events).controls,
  report: (events, ui) => ui?.lastDuplicateId
    ? "The session already has this receipt, so sending it again adds nothing to the list."
    : workshopView(events).report,
  options: () => [],
  rule,
  thumb: () => thumbSvg(
    tRect(6, 12, 12, 8, { stroke: "currentColor" }) +
    tLine(4, 22, 20, 22) +
    tCircle(31, 26, 12, { stroke: "currentColor", sw: 1.6 }) +
    tRect(24, 19, 14, 11, { stroke: "currentColor", rx: 1 }) +
    tLine(28, 23, 34, 23) + tLine(28, 26, 34, 26) +
    tLine(22, 31, 40, 31) + tLine(25, 32, 24, 35) + tLine(37, 32, 38, 35) +
    tCircle(21, 17, 2.1, { fill: BLUE }),
  ),
  mount: (stage, settings) => mountSession(stage, settings, workshopView, drawWorkshop, workshopMotion),
};
