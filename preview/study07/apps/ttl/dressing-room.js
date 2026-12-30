import { sCircle, sLine, sRect, sText, tCircle, tLine, tRect, thumbSvg } from "../../draw.js";
import { BG, BLUE, DIM, INK, INV, MID, RING, SOFT, SUB, mountTtl, path, pulse, replay, seed } from "./ttl.js";

const TTL_HOURS = 2;
const BANDS = Object.freeze([
  { name: "The Static", lights: "Warm 80%", kettle: "88 C", note: "extra kazoo" },
  { name: "Low Tide", lights: "Dim 35%", kettle: "94 C", note: "two left socks" },
  { name: "Paper Boats", lights: "Bright 95%", kettle: "82 C", note: "lucky banana" },
]);

function formatHour(h) {
  const hh = ((18 + h) % 24 + 24) % 24;
  return `${String(hh).padStart(2, "0")}:00`;
}

export function deriveDressingRoom(events) {
  return replay(events, {
    hour: 0,
    bandIndex: 0,
    setup: { ...BANDS[0] },
    alarmAt: TTL_HOURS,
    clearedCount: 0,
    last: null,
  }, (s, event) => {
    if (event.type === "visit") {
      s.hour += 1;
      if (s.setup) {
        s.alarmAt = s.hour + TTL_HOURS;
        return { kind: "visit", hour: s.hour, alarmAt: s.alarmAt, blank: false };
      }
      return { kind: "visit", hour: s.hour, alarmAt: s.alarmAt, blank: true };
    }
    if (event.type === "quiet") {
      s.hour += TTL_HOURS;
      const hadSetup = Boolean(s.setup);
      if (s.alarmAt != null && s.hour >= s.alarmAt) {
        s.setup = null;
        s.alarmAt = null;
        s.clearedCount += 1;
        return { kind: "expire", hour: s.hour, hadSetup };
      }
      return { kind: "quiet", hour: s.hour };
    }
    if (event.type === "next-band") {
      s.bandIndex = (s.bandIndex + 1) % BANDS.length;
      const band = BANDS[s.bandIndex];
      const foundBlank = !s.setup;
      if (s.setup) {
        s.hour += 1; // opening the occupied room is a visit like any other
        s.alarmAt = s.hour + TTL_HOURS;
      }
      return { kind: "open", band: band.name, foundBlank };
    }
    if (event.type === "save-setup") {
      const band = BANDS[s.bandIndex];
      s.setup = { ...band };
      s.alarmAt = s.hour + TTL_HOURS;
      return { kind: "save", band: band.name, alarmAt: s.alarmAt };
    }
  });
}

export function dressingRoomView(events, ui) {
  const s = deriveDressingRoom(events);
  const currentBand = BANDS[s.bandIndex];
  const hasData = Boolean(s.setup);
  const last = s.last;

  let report = `${s.setup?.name ?? currentBand.name} left mirror lights, kettle, and a rider note on room:backstage-2; an alarm set for ${formatHour(s.alarmAt ?? 2)} will delete it all.`;
  if (ui?.lastDuplicateId) {
    report = `Room message ${ui.lastDuplicateId} arrived twice and changed nothing.`;
  } else if (last?.kind === "visit") {
    report = last.blank
      ? `Visited room:backstage-2 at ${formatHour(last.hour)}: the tablet is blank and no alarm is scheduled.`
      : `Visited at ${formatHour(last.hour)}: every visit moves the alarm further away, now ${formatHour(last.alarmAt)}.`;
  } else if (last?.kind === "expire") {
    report = last.hadSetup
      ? `Quiet time passed (${formatHour(last.hour)}): this time the alarm rang punctually and deleteAll() wiped the setup. Only the data goes; room:backstage-2 still works.`
      : `Quiet time passed (${formatHour(last.hour)}); the room was already blank.`;
  } else if (last?.kind === "open") {
    report = last.foundBlank
      ? `${last.band} opened room:backstage-2 and found a blank tablet; the old band's data is gone, while the room name still works.`
      : `${last.band} opened room:backstage-2 before expiry and saw the setup ${s.setup.name} left; that visit moves the alarm to ${formatHour(s.alarmAt)}.`;
  } else if (last?.kind === "save") {
    report = `${last.band} saved their lights, kettle, and rider note on room:backstage-2; cleanup alarm set for ${formatHour(last.alarmAt)}.`;
  }

  const controls = [
    {
      label: hasData ? "Let 2 quiet hours pass" : "Open as next band",
      primary: true,
      disabled: false,
      event: () => (hasData ? { type: "quiet" } : { type: "next-band" }),
    },
    {
      label: "Visit room (+1h)",
      primary: false,
      disabled: !hasData,
      event: () => ({ type: "visit" }),
    },
    {
      label: hasData ? "Open as next band" : `Leave ${currentBand.name} setup`,
      primary: false,
      disabled: false,
      event: () => (hasData ? { type: "next-band" } : { type: "save-setup" }),
    },
  ];

  return { ...s, currentBand, hasData, report, controls };
}

export const rule = () => `timeToLiveMs = 2 * 60 * 60 * 1000; // two quiet hours
async visit(now) {
  await this.ctx.storage.setAlarm(now + this.timeToLiveMs); // moves the end back
}
async alarm() {
  await this.ctx.storage.deleteAll(); // only the data goes; the room name still works
}`;

export function drawDressingRoom(s) {
  const on = s.hasData;
  // Vanity mirror frame (large, centered upper half)
  const mirror = sRect(96, 36, 368, 178, { rx: 10, fill: on ? SUB : BG, stroke: INK, sw: 2 })
    + sRect(120, 58, 320, 134, { rx: 4, fill: BG, stroke: on ? INK : RING, sw: 1.4, dash: on ? "" : "5 4" });

  // 6 round vanity bulbs along top and sides of the mirror
  const bulbs = [
    [138, 47], [208, 47], [280, 47], [352, 47], [422, 47],
    [108, 125], [452, 125],
  ].map(([bx, by]) =>
    sCircle(bx, by, 7, { fill: on ? BLUE : BG, stroke: on ? INK : RING, sw: 1.5 })
    + (on ? sCircle(bx, by, 2.5, { fill: INV }) : ""),
  ).join("");

  // Inside the mirror: either the band's setup title or a clean blank reflection
  const mirrorTitle = on
    ? sText(280, 114, s.setup.name, { size: 19, weight: 650, fill: INK })
      + sText(280, 144, `${s.setup.lights} · Kettle ${s.setup.kettle}`, { size: 14, weight: 500, fill: MID })
    : sText(280, 130, "Blank room", { size: 18, weight: 550, fill: DIM });

  // Dressing table ledge at y=226
  const ledge = sLine(72, 294, 488, 294, { stroke: INK, sw: 2 });

  // Electric kettle on the left of the ledge
  const kettle = path("M 118 294 L 126 242 L 170 242 L 178 294 Z", {
    fill: on ? INK : BG,
    stroke: on ? INK : RING,
    sw: 1.8,
  }) + path("M 172 250 Q 192 252 190 274 Q 188 286 176 286", { stroke: on ? INK : RING, sw: 1.7 })
    + (on
      ? path("M 140 234 Q 136 224 142 216 M 154 234 Q 158 224 152 216", { stroke: BLUE, sw: 1.5 })
      : "");

  // Shared tablet in the center-right of the ledge holding the mildly embarrassing rider note
  const tablet = sRect(240, 232, 210, 62, { rx: 6, fill: on ? SOFT : BG, stroke: on ? INK : RING, sw: 1.7 })
    + sCircle(254, 263, 3, { fill: on ? INK : RING })
    + sText(352, 268, on ? `Note: ${s.setup.note}` : "No saved note", {
      size: 13.5,
      weight: 550,
      fill: on ? INK : DIM,
    });

  // TTL timeline bar along y=332 showing current time and alarm time
  const ttlBar = sLine(112, 332, 448, 332, { stroke: RING, sw: 1.8 })
    + sCircle(164, 332, 5, { fill: INK })
    + (on
      ? sLine(164, 332, 396, 332, { stroke: BLUE, sw: 2.2 })
        + sCircle(396, 332, 6.5, { fill: BLUE })
      : "");

  const clockLine = sText(
    280,
    364,
    on
      ? `Now ${formatHour(s.hour)} · Alarm ${formatHour(s.alarmAt)} · room:backstage-2`
      : `Now ${formatHour(s.hour)} · Data cleared · room:backstage-2`,
    { size: 13.5, weight: 500, fill: on ? MID : BLUE, mono: true },
  );

  const markup = mirror + bulbs + mirrorTitle + ledge + kettle + tablet + ttlBar + clockLine;
  const label = `Dressing room vanity mirror and tablet for room:backstage-2 (${on ? `${s.setup.name} setup active, alarm at ${formatHour(s.alarmAt)}` : "blank after TTL deleteAll"}). ${s.report}`;
  return { markup, label };
}

function dressingMotion(s) {
  const last = s.last;
  if (!last) return null;
  if (last.kind === "visit" || last.kind === "save") {
    return { ms: 400, draw: (p) => pulse(396, 332, 10, p, BLUE) };
  }
  if (last.kind === "expire") {
    return { ms: 460, draw: (p) => sRect(120, 58, 320, 134, { rx: 4, fill: BG, stroke: BLUE, sw: 1.5, opacity: (1 - p) * 0.8 }) };
  }
  if (last.kind === "open") {
    return { ms: 380, draw: (p) => pulse(280, 125, 24, p, BLUE) };
  }
  return null;
}

export default {
  slug: "dressing-room",
  title: "Borrowed dressing room",
  line: "A band leaves lights, kettle, and a rider note on a shared room tablet. After quiet hours, the next band finds it blank.",
  use: "use",
  kind: "simulation",
  list: "ttl:dressing-room",
  seed,
  controls: (events, ui) => dressingRoomView(events, ui).controls,
  report: (events, ui) => dressingRoomView(events, ui).report,
  options: () => [],
  rule,
  thumb: () => thumbSvg(
    tRect(7, 8, 30, 20, { rx: 2, stroke: "currentColor", sw: 1.7 }) +
    tCircle(13, 12, 1.8, { fill: "var(--blue)" }) +
    tCircle(22, 12, 1.8, { fill: "var(--blue)" }) +
    tCircle(31, 12, 1.8, { fill: "var(--blue)" }) +
    tLine(6, 34, 38, 34, { stroke: "currentColor", sw: 1.6 }) +
    tRect(25, 28, 10, 6, { rx: 1, fill: "currentColor" }),
  ),
  mount: (stage, settings) => mountTtl(stage, settings, dressingRoomView, drawDressingRoom, dressingMotion),
};
