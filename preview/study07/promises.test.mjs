// What every local simulation promises, checked on all of them: controls are pressed in a fixed
// pseudo-random order, and the picture may only depend on the list of events.
import assert from 'node:assert/strict'
import test from 'node:test'
import { JSDOM } from 'jsdom'
import { createEventStore } from './events.js'
import { getAllExampleIds, getAppsForExample } from './apps/registry.js'

const { window } = new JSDOM('<!doctype html><body></body>', { pretendToBeVisual: true })
globalThis.window = window; globalThis.document = window.document
const TOKENS = new Set(['ink', 'inv', 'mid', 'dim', 'ring', 'soft', 'sub', 'bg', 'line', 'blue', 'on-blue', 'red', 'lift'])

function clock() {
  let now = 0, id = 0; const f = new Map()
  return { now: () => now, raf: (g) => (f.set(++id, g), id), cancelRaf: (i) => f.delete(i), pending: () => f.size,
    step(ms) { now += ms; const all = [...f.values()]; f.clear(); all.forEach((g) => g(now)) } }
}
const silent = () => { const calls = []; return { calls, engine: new Proxy({}, { get: (_, k) => (...a) => { calls.push([k, ...a]); return k === 'isMuted' ? false : undefined } }) } }
const dice = (seed) => () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)

// A walk is every state someone could reach by pressing 40 controls.
function walk(app, seed) {
  const store = createEventStore(), roll = dice(seed), states = []
  let ui = { ...(app.defaultUi ?? {}) }, newest = null
  for (let i = 0; i <= 40; i++) {
    const events = store.get(app.list, app.seed)
    states.push({ events, ui, newest })
    const options = app.options?.(ui) ?? [], controls = app.controls(events, ui).filter((c) => !c.disabled)
    assert.ok(controls.length, 'there is always something to do')
    if (options.length && roll() < 0.15) { ui = { ...ui, ...options[Math.floor(roll() * options.length)].patch }; newest = null; continue }
    const c = controls[Math.floor(roll() * controls.length)]
    const added = store.append(app.list, typeof c.event === 'function' ? c.event() : c.event, app.seed).added
    newest = added.length ? added : null
  }
  return states
}

// Where a word stands, estimated from its letters and every transform around it. No browser needed.
const letter = (c) => /[ilIj:.,’'“”|!]/.test(c) ? 0.27 : /[MWmw]/.test(c) ? 0.85 : /[A-Z]/.test(c) ? 0.67 : c === ' ' ? 0.28 : 0.55
function matrix(el) {
  let m = [1, 0, 0, 1, 0, 0]
  const mul = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f]
  for (const [, kind, args] of (el.getAttribute?.('transform') ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [a, b = 0, c = 0] = args.trim().split(/[\s,]+/).map(Number), r = a * Math.PI / 180
    if (kind === 'translate') m = mul(m, [1, 0, 0, 1, a, b])
    else if (kind === 'scale') m = mul(m, [a, 0, 0, args.trim().split(/[\s,]+/).length > 1 ? b : a, 0, 0])
    else if (kind === 'rotate') m = mul(mul(mul(m, [1, 0, 0, 1, b, c]), [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]), [1, 0, 0, 1, -b, -c])
    else throw new Error(`unknown transform ${kind}`)
  }
  return el.parentNode?.getAttribute ? mul(matrix(el.parentNode), m) : m
}
function wordBox(el) {
  const [x, y, size] = ['x', 'y', 'font-size'].map((k) => +(el.getAttribute(k) ?? 0)), name = el.textContent.trim()
  const w = [...name].reduce((n, c) => n + letter(c), 0) * size, anchor = el.getAttribute('text-anchor')
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x, [a, b, c, d, e, f] = matrix(el)
  const corners = [[left, y - size * 0.74], [left + w, y - size * 0.74], [left, y + size * 0.16], [left + w, y + size * 0.16]].map(([p, q]) => [a * p + c * q + e, b * p + d * q + f])
  const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1])
  return { name, corners, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}
// Two boxes are apart if some edge of either separates them, also when they stand at an angle.
const apart = (v, w) => [v, w].some(({ corners: [p, q, r] }) => [[q[0] - p[0], q[1] - p[1]], [r[0] - p[0], r[1] - p[1]]].some(([dx, dy]) => {
  const on = (box) => box.corners.map(([x, y]) => x * dx + y * dy), a = on(v), b = on(w)
  return Math.max(...a) <= Math.min(...b) || Math.max(...b) <= Math.min(...a)
}))

for (const id of getAllExampleIds()) for (const app of getAppsForExample(id).filter((a) => a.kind === 'simulation')) {
  const name = `${id}/${app.slug}`
  const still = ({ events, ui }) => { const s = document.createElement('div'), a = app.mount(s, { reducedMotion: true, clock: clock(), sound: silent().engine }); a.show(events, null, ui); const html = s.innerHTML; a.destroy(); assert.equal(s.innerHTML, '', 'nothing stays on the stage'); return html }

  test(`${name}: the same presses give the same events, today and tomorrow`, () => {
    const list = (s) => s.at(-1).events
    assert.deepEqual(list(walk(app, 7)), list(walk(app, 7)))
  })
  for (const seed of [1, 2, 3]) test(`${name}: playing, interrupting and jumping end in one picture (${seed})`, () => {
    const stage = document.createElement('div'), c = clock(), s = silent()
    const live = app.mount(stage, { clock: c, sound: s.engine }), roll = dice(seed + 50)
    for (const [i, state] of walk(app, seed).entries()) {
      live.show(state.events, state.newest, state.ui)
      if (roll() < 0.4) { c.step(90); continue }        // interrupted
      for (let k = 0; k < 200 && c.pending(); k++) c.step(50)
      assert.equal(c.pending(), 0, 'every movement ends')
      assert.equal(stage.innerHTML, still(state), `after ${i} presses`)
    }
    live.destroy(); live.destroy(); assert.equal(c.pending(), 0); assert.equal(stage.innerHTML, '')
  })
  test(`${name}: words, colours and sizes`, () => {
    assert.ok(app.line.length <= 140, 'line'); assert.ok(app.title.length <= 48, 'title')
    for (const state of [1, 2, 3].flatMap((s) => walk(app, s))) {
      const { events, ui } = state, svg = still(state)
      const controls = app.controls(events, ui); assert.ok(controls.length <= 5, 'at most five controls')
      assert.equal(new Set(controls.map((c) => c.label)).size, controls.length, 'labels differ')
      const report = app.report(events, ui)
      assert.ok(report.length > 10 && report.length < 260, report); assert.doesNotMatch(report + svg, /undefined|NaN|\[object|null/)
      assert.doesNotMatch(svg, /#[0-9a-f]{3,8}\b|rgb\(|gradient|text-transform/i, 'only the colours of the page')
      for (const [, t] of svg.matchAll(/var\(--([\w-]+)/g)) assert.ok(TOKENS.has(t), `--${t}`)
      for (const [, n] of svg.matchAll(/font-size="([\d.]+)"/g)) assert.ok(+n >= 10.5, `letters of ${n}`)
      assert.match(svg, /aria-label="[^"]{12,}/)
    }
  })
  test(`${name}: words stay on the stage and clear of each other`, () => {
    for (const state of [1, 2, 3, 4].flatMap((s) => walk(app, s))) {
      const box = document.createElement('div'); box.innerHTML = still(state)
      const words = [...box.querySelectorAll('text')].filter((t) => t.textContent.trim()).map(wordBox)
      for (const w of words) assert.ok(w.x0 >= 0 && w.x1 <= 560 && w.y0 >= 0 && w.y1 <= 400, `“${w.name}” leaves the stage: ${JSON.stringify(w)}`)
      for (const [i, v] of words.entries()) for (const w of words.slice(i + 1))
        assert.ok(apart(v, w), `“${v.name}” runs into “${w.name}”`)
    }
  })
  test(`${name}: opening and jumping make no sound`, () => {
    const s = silent(), a = app.mount(document.createElement('div'), { clock: clock(), sound: s.engine })
    for (const state of walk(app, 4)) a.show(state.events, null, state.ui)
    assert.deepEqual(s.calls.filter(([k]) => /play|start|note|hold/i.test(k)), []); a.destroy()
  })
}
test('no two thumbnails are the same drawing', () => {
  const shape = (svg) => [...svg.matchAll(/<(\w+)/g)].map((m) => m[1]).join(' ')
  const seen = new Map()
  for (const id of getAllExampleIds()) for (const a of getAppsForExample(id)) if (a.thumb) {
    const svg = a.thumb(); assert.doesNotMatch(svg.replaceAll('currentColor', '').replaceAll('var(--blue)', ''), /(fill|stroke)="(?!none|")[^"]+"/, a.slug)
    const k = shape(svg); assert.ok(!seen.has(k), `${a.slug} is built like ${seen.get(k)}`); seen.set(k, a.slug)
  }
})
