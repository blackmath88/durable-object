// Shared SVG helpers aligned with Study 06's drawing language (opening.js).
// Thumbnails use strictly `currentColor` and `var(--blue)`.
// Stage drawings use Study 06's light/dark tokens only.

export const STAGE_W = 560;
export const STAGE_H = 400;
export const STAGE_BOX = `0 0 ${STAGE_W} ${STAGE_H}`;

export const THUMB_SIZE = 44;
export const THUMB_BOX = `0 0 ${THUMB_SIZE} ${THUMB_SIZE}`;

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const easeOut = (t) => {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
};
export const smoothstep = (t) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

export const escXml = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// --- Shared thumbnail helpers (strictly currentColor and var(--blue)) ---

export function thumbSvg(inner) {
  return `<svg viewBox="${THUMB_BOX}" width="${THUMB_SIZE}" height="${THUMB_SIZE}" aria-hidden="true">${inner}</svg>`;
}

export const tCircle = (cx, cy, r, { fill = "none", stroke = "none", sw = 1.6, opacity = 1 } = {}) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${opacity < 1 ? ` opacity="${opacity}"` : ""}/>`;

export const tLine = (x1, y1, x2, y2, { stroke = "currentColor", sw = 1.4, opacity = 1, cap = "round" } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="${cap}"${opacity < 1 ? ` opacity="${opacity}"` : ""}/>`;

export const tRect = (x, y, w, h, { rx = 2, fill = "none", stroke = "none", sw = 1.4, opacity = 1 } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${opacity < 1 ? ` opacity="${opacity}"` : ""}/>`;

// --- Shared stage helpers (matching opening.js proportions & strokes) ---

export const sCircle = (cx, cy, r, { fill = "none", stroke = "none", sw = 1.8, dash = "", opacity = 1 } = {}) =>
  `<circle cx="${cx.toFixed ? cx.toFixed(1) : cx}" cy="${cy.toFixed ? cy.toFixed(1) : cy}" r="${r.toFixed ? r.toFixed(1) : r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}${opacity < 1 ? ` opacity="${opacity.toFixed(3)}"` : ""}/>`;

export const sLine = (x1, y1, x2, y2, { stroke = "var(--ring)", sw = 1.35, opacity = 1, dash = "", cap = "round" } = {}) =>
  `<line x1="${x1.toFixed ? x1.toFixed(1) : x1}" y1="${y1.toFixed ? y1.toFixed(1) : y1}" x2="${x2.toFixed ? x2.toFixed(1) : x2}" y2="${y2.toFixed ? y2.toFixed(1) : y2}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="${cap}"${dash ? ` stroke-dasharray="${dash}"` : ""}${opacity < 1 ? ` opacity="${opacity.toFixed(3)}"` : ""}/>`;

export const sRect = (x, y, w, h, { rx = 6, fill = "var(--sub)", stroke = "none", sw = 1.4, opacity = 1, dash = "" } = {}) =>
  `<rect x="${x.toFixed ? x.toFixed(1) : x}" y="${y.toFixed ? y.toFixed(1) : y}" width="${w.toFixed ? w.toFixed(1) : w}" height="${h.toFixed ? h.toFixed(1) : h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}${opacity < 1 ? ` opacity="${opacity.toFixed(3)}"` : ""}/>`;

export const sText = (x, y, content, { size = 14, weight = 500, fill = "var(--ink)", anchor = "middle", mono = false, opacity = 1 } = {}) =>
  `<text x="${x.toFixed ? x.toFixed(1) : x}" y="${y.toFixed ? y.toFixed(1) : y}" text-anchor="${anchor}"${mono ? ' class="op-mono"' : ""} font-size="${size}" font-weight="${weight}" fill="${fill}"${opacity < 1 ? ` opacity="${opacity.toFixed(3)}"` : ""}>${escXml(content)}</text>`;

export function sArrowHead(x, y, angleDeg, color = "var(--ring)", opacity = 1) {
  return `<path d="M -5 -3.5 L 0 0 L -5 3.5" fill="none" stroke="${color}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angleDeg})"${opacity < 1 ? ` opacity="${opacity.toFixed(3)}"` : ""}/>`;
}

export function sNameplate(cx, y, label) {
  const w = Math.max(76, label.length * 8.2 + 20);
  return (
    sRect(cx - w / 2, y - 12, w, 24, { rx: 5, fill: "var(--soft)" }) +
    sText(cx, y + 4.5, label, { size: 13, weight: 500, fill: "var(--ink)", mono: true })
  );
}

// Default browser clock; tests can inject a deterministic controlled clock.
export function defaultClock() {
  return {
    now: () => (typeof performance !== "undefined" ? performance.now() : Date.now()),
    raf: (fn) => (typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame(fn) : setTimeout(() => fn(Date.now()), 16)),
    cancelRaf: (id) => (typeof cancelAnimationFrame !== "undefined" ? cancelAnimationFrame(id) : clearTimeout(id)),
  };
}
