import { sCircle, sLine, sRect, sText, tCircle, tLine, tRect, thumbSvg } from "../../draw.js";
import { BG, BLUE, DIM, INK, INV, MID, RED, RING, SOFT, SUB, mountUser, packet, path, pulse, replay, seed } from "./user.js";

export const TOOLS = Object.freeze([
  { id: "saw", label: "Saw", x: 112 },
  { id: "drill", label: "Drill", x: 224 },
  { id: "plane", label: "Plane", x: 336 },
  { id: "clamp", label: "Clamp", x: 448 },
]);

export function deriveToolLibrary(events) {
  return replay(events, {
    loans: [],          // [{ id: "L1", tool: "saw" }, ...]
    nextLoanSeq: 1,
    pending: 0,         // updates on their way to the member card
    cardCount: 0,       // member:m4's count (follows a moment later!)
    reminderState: "idle", // "idle" | "running" | "crashed"
    reminderSeq: 1,
    last: null,
  }, (s, event) => {
    if (event.type === "borrow") {
      if (!TOOLS.some((t) => t.id === event.tool)) return;
      if (s.loans.some((l) => l.tool === event.tool)) return;
      const loanId = `L${s.nextLoanSeq++}`;
      s.pending += 1;
      s.loans = [...s.loans, { id: loanId, tool: event.tool }];
      if (s.reminderState === "idle") s.reminderState = "running";
      return { kind: "borrow", tool: event.tool, loanId };
    }
    if (event.type === "return") {
      const target = s.loans[0];
      if (!target) return;
      s.loans = s.loans.slice(1);
      s.pending += 1;
      if (s.loans.length === 0 && s.reminderState === "running") {
        s.reminderState = "idle";
      }
      return { kind: "return", tool: target.tool, loanId: target.id };
    }
    if (event.type === "sync-card") {
      s.cardCount = s.loans.length;
      s.pending = 0;
      return { kind: "sync", count: s.cardCount };
    }
    if (event.type === "crash-reminder") {
      s.reminderState = "crashed";
      return { kind: "crash", reminder: `r${s.reminderSeq}` };
    }
    if (event.type === "restart-reminder") {
      s.reminderSeq += 1;
      s.reminderState = s.loans.length > 0 ? "running" : "idle";
      return { kind: "restart", reminder: `r${s.reminderSeq}` };
    }
  });
}

export function toolLibraryView(events, ui) {
  const s = deriveToolLibrary(events);
  const nextTool = TOOLS.find((t) => !s.loans.some((l) => l.tool === t.id)) ?? null;
  const oldestLoan = s.loans[0] ?? null;
  const cardLagging = s.pending > 0;
  const last = s.last;

  let report = "Four tools hang on the pegboard; the member card, each loan slip, and the reminder timer are separate objects.";
  if (ui?.lastDuplicateId) {
    report = `Library message ${ui.lastDuplicateId} arrived twice and changed nothing.`;
  } else if (last?.kind === "borrow") {
    const label = TOOLS.find((t) => t.id === last.tool)?.label ?? last.tool;
    report = `Loan ${last.loanId} opened for ${label}; the member card is a separate object, so its count follows a moment later.`;
  } else if (last?.kind === "return") {
    const label = TOOLS.find((t) => t.id === last.tool)?.label ?? last.tool;
    report = `Loan ${last.loanId} closed and ${label} is back on the shelf; the member card hears about it a moment later.`;
  } else if (last?.kind === "sync") {
    report = `The member card caught up to ${last.count} open ${last.count === 1 ? "loan" : "loans"}; separate objects never update in one shared step.`;
  } else if (last?.kind === "crash") {
    report = `Reminder ${last.reminder} crashed; the member card and ${s.loans.length === 0 ? "the shelf" : s.loans.length === 1 ? "the open loan" : `all ${s.loans.length} open loans`} are untouched.`;
  } else if (last?.kind === "restart") {
    report = `A fresh reminder, ${last.reminder}, took over; the member card and the loans never noticed.`;
  }

  const controls = [
    {
      label: nextTool ? `Borrow ${nextTool.label}` : "All tools borrowed",
      primary: Boolean(nextTool) && !cardLagging,
      disabled: !nextTool,
      event: () => nextTool && ({ type: "borrow", tool: nextTool.id }),
    },
    {
      label: oldestLoan ? `Close loan ${oldestLoan.id}` : "No open loan",
      primary: !nextTool,
      disabled: !oldestLoan,
      event: () => ({ type: "return" }),
    },
    {
      label: s.reminderState === "crashed" ? "Restart reminder" : "Crash reminder",
      primary: false,
      disabled: false,
      event: () => ({ type: s.reminderState === "crashed" ? "restart-reminder" : "crash-reminder" }),
    },
    {
      label: cardLagging ? "Catch up card count" : "Card count in sync",
      primary: cardLagging,
      disabled: !cardLagging,
      event: () => ({ type: "sync-card" }),
    },
  ];

  return { ...s, nextTool, oldestLoan, cardLagging, report, controls };
}

export const rule = () => `// Separate lifetimes: member:m4, loan:{id}, remind:{id}.
async function borrowTool(env, loanId, tool) {
  await env.LOAN.getByName(loanId).open(tool, "m4"); // the loan exists now
  // Two more objects: either can answer late, or fail, without the other.
  await Promise.allSettled([
    env.REMINDER.getByName("r1").watch(loanId),
    env.MEMBER.getByName("m4").loanOpened(loanId),
  ]);
}`;

function drawToolSilhouette(tool, isOut) {
  const { id, x } = tool;
  const fill = isOut ? "none" : INK;
  const stroke = isOut ? RING : INK;
  const dash = isOut ? "4 3" : "";
  const sw = isOut ? 1.5 : 1.7;
  let shape = "";
  if (id === "saw") {
    shape = path("M -28 -24 L -12 -24 L -12 -4 L -28 -4 Z M -12 -20 L 30 -12 L 30 6 L -12 0 Z", { fill, stroke, sw, dash });
  } else if (id === "drill") {
    shape = path("M -26 -20 L 10 -20 L 10 -2 L -4 -2 L -8 20 L -22 20 L -18 -2 L -26 -2 Z M 10 -13 L 30 -11 L 10 -9", { fill, stroke, sw, dash });
  } else if (id === "plane") {
    shape = path("M -30 8 L 30 8 L 30 18 L -30 18 Z M -18 8 L -10 -16 L 6 -16 L 2 8 M 14 8 L 22 -8", { fill, stroke, sw, dash });
  } else if (id === "clamp") {
    shape = path("M -18 -22 L 18 -22 L 18 -12 L -8 -12 L -8 12 L 18 12 L 18 22 L -18 22 Z M 8 -12 L 8 18", { fill, stroke, sw, dash });
  }
  const peg = sCircle(x, 60, 3.2, { fill: isOut ? RING : INK });
  return peg + `<g transform="translate(${x} 112)">${shape}</g>`;
}

// Redrawn from a blank page: pegboard above a physical workshop checkout counter with
// a punched cardboard member card, a stack of loan slips on a clipboard, and a wind-up reminder timer.
export function drawToolLibrary(s) {
  // Pegboard shelf with subtle peg-hole grid
  const pegDots = [78, 168, 280, 392, 482]
    .map((px) => sCircle(px, 52, 1.5, { fill: RING }) + sCircle(px, 152, 1.5, { fill: RING }))
    .join("");
  const board = sRect(48, 34, 464, 144, { rx: 6, fill: SUB, stroke: INK, sw: 1.8 })
    + pegDots
    + sLine(42, 178, 518, 178, { stroke: INK, sw: 2.4 });

  const tools = TOOLS.map((t) => drawToolSilhouette(t, s.loans.some((l) => l.tool === t.id))).join("");

  // Checkout counter surface line at y=338
  const counter = sLine(42, 338, 518, 338, { stroke: INK, sw: 1.8 });

  // 1. Left: Punched cardboard Member Card (member:m4)
  const card = path("M 58 224 L 184 224 L 198 238 L 198 334 L 58 334 Z", {
    fill: INK,
    stroke: INK,
    sw: 1.7,
  }) + sLine(72, 250, 170, 250, { stroke: INV, sw: 1.1, opacity: 0.4 })
    + [0, 1, 2, 3].map((i) =>
      sCircle(80 + i * 28, 272, 6, {
        fill: i < s.cardCount ? BLUE : "none",
        stroke: i < s.cardCount ? BLUE : INV,
        sw: 1.4,
        opacity: i < s.cardCount ? 1 : 0.55,
      }),
    ).join("")
    + sText(128, 314, s.cardLagging ? `card: ${s.cardCount} (follows)` : `card: ${s.cardCount} synced`, {
      size: 13,
      weight: 600,
      fill: s.cardLagging ? BLUE : INV,
    })
    + sText(128, 362, "member:m4", { size: 13.5, weight: 550, fill: MID, mono: true });

  // 2. Center: Workshop clipboard holding one stacked loan slip per open loan
  const hasLoans = s.loans.length > 0;
  const slips = s.loans.map((loan, i) => {
    const off = i * 5;
    return sRect(242 + off, 232 - off, 92, 92, {
      rx: 2,
      fill: i === s.loans.length - 1 ? BG : SOFT,
      stroke: INK,
      sw: 1.5,
    });
  }).join("");
  const clipboard = sRect(232, 220, 114, 118, { rx: 5, fill: SUB, stroke: INK, sw: 1.7, dash: hasLoans ? "" : "4 4" })
    + sRect(268, 210, 42, 16, { rx: 3, fill: INK })
    + slips
    + sText(289, 286, hasLoans ? `${s.loans.length} open` : "No loans", {
      size: 14,
      weight: 650,
      fill: hasLoans ? INK : DIM,
    })
    + sText(289, 362, hasLoans ? `loan:${s.loans[0].id}` : "loan:none", {
      size: 13.5,
      weight: 550,
      fill: MID,
      mono: true,
    });

  // 3. Right: Wind-up mechanical reminder timer (separate lifetime; crashes alone)
  const crashed = s.reminderState === "crashed";
  const running = s.reminderState === "running";
  const tx = 446, ty = 282;
  const bells = path(`M ${tx - 32} ${ty - 32} A 14 14 0 0 1 ${tx - 10} ${ty - 42} Z`, { fill: crashed ? BG : INK, stroke: crashed ? RED : INK, sw: 1.5 })
    + path(`M ${tx + 32} ${ty - 32} A 14 14 0 0 0 ${tx + 10} ${ty - 42} Z`, { fill: crashed ? BG : INK, stroke: crashed ? RED : INK, sw: 1.5 })
    + sLine(tx - 24, ty + 38, tx - 30, ty + 54, { stroke: crashed ? RED : INK, sw: 2 })
    + sLine(tx + 24, ty + 38, tx + 30, ty + 54, { stroke: crashed ? RED : INK, sw: 2 });
  const timerFace = sCircle(tx, ty, 38, {
    fill: running ? INK : BG,
    stroke: crashed ? RED : INK,
    sw: crashed ? 2.2 : 1.8,
    dash: running ? "" : "5 4",
  }) + (crashed
    ? sLine(tx - 12, ty - 12, tx + 12, ty + 12, { stroke: RED, sw: 2.2 })
      + sLine(tx + 12, ty - 12, tx - 12, ty + 12, { stroke: RED, sw: 2.2 })
    : sLine(tx, ty, tx, ty - 22, { stroke: running ? INV : RING, sw: 2 })
      + sLine(tx, ty, tx + 16, ty + 4, { stroke: running ? BLUE : RING, sw: 2 })
      + sCircle(tx, ty, 3.5, { fill: running ? BLUE : RING }))
    + sText(tx, 362, `remind:r${s.reminderSeq}`, { size: 13.5, weight: 550, fill: crashed ? RED : MID, mono: true });

  // Async slip line from clipboard to member card when count lags
  const lagLine = s.cardLagging
    ? sLine(232, 278, 200, 278, { stroke: BLUE, sw: 1.8, dash: "3 3" })
    : "";

  const markup = board + tools + counter + lagLine + card + clipboard + bells + timerFace;
  const label = `Workshop tool pegboard above checkout counter with member:m4 card (${s.cardCount}), ${s.loans.length} open loan slips, and reminder timer (${s.reminderState}). ${s.report}`;
  return { markup, label };
}

function libraryMotion(s) {
  const last = s.last;
  if (!last) return null;
  if (last.kind === "borrow") {
    const tool = TOOLS.find((t) => t.id === last.tool);
    return { ms: 440, draw: (p) => packet([tool?.x ?? 280, 112], [289, 272], p, BLUE) };
  }
  if (last.kind === "return") {
    const tool = TOOLS.find((t) => t.id === last.tool);
    return { ms: 440, draw: (p) => packet([289, 272], [tool?.x ?? 280, 112], p, BLUE) };
  }
  if (last.kind === "sync") {
    return { ms: 400, draw: (p) => packet([289, 278], [128, 278], p, BLUE) };
  }
  if (last.kind === "crash") {
    return { ms: 380, draw: (p) => pulse(446, 282, 40, p, RED) };
  }
  if (last.kind === "restart") {
    return { ms: 380, draw: (p) => pulse(446, 282, 40, p, BLUE) };
  }
  return null;
}

export default {
  slug: "tool-library",
  title: "The tool library",
  line: "A member card, each tool loan, and the reminder run live in separate objects. Crash the reminder and nothing else breaks.",
  use: "use",
  kind: "simulation",
  list: "user:tool-library",
  seed,
  controls: (events, ui) => toolLibraryView(events, ui).controls,
  report: (events, ui) => toolLibraryView(events, ui).report,
  options: () => [],
  rule,
  thumb: () => thumbSvg(
    tRect(5, 6, 34, 15, { rx: 2, stroke: "currentColor", sw: 1.5 }) +
    tRect(9, 9, 8, 9, { rx: 1, fill: "currentColor" }) +
    tRect(27, 9, 8, 9, { rx: 1, stroke: "var(--blue)", sw: 1.4 }) +
    tRect(6, 26, 11, 12, { rx: 1, fill: "currentColor" }) +
    tRect(20, 26, 9, 12, { rx: 1, stroke: "var(--blue)", sw: 1.5 }) +
    tCircle(35, 32, 4.5, { stroke: "currentColor", sw: 1.5 }),
  ),
  mount: (stage, settings) => mountUser(stage, settings, toolLibraryView, drawToolLibrary, libraryMotion),
};
