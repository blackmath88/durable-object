// Runs the real offline file, with the real drawing engine, router and gallery, in jsdom.
// No browser and no picture: canvas calls go nowhere, time only moves when a test moves it.
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { JSDOM, VirtualConsole } from 'jsdom'

const page = readFileSync(new URL('./dist/Durable-Objects-07-Gallery.html', import.meta.url), 'utf8')
// Turns, not milliseconds: Back needs a few turns of the event loop, however busy the machine is.
const settle = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 1)) }

export function open(hash, { calm = false } = {}) {
  const errors = [], requests = []
  const vc = new VirtualConsole()
  vc.on('jsdomError', (e) => { if (!/Not implemented/.test(e.message)) errors.push(e) })
  let now = 0, id = 0
  const frames = new Map(), media = []
  const dom = new JSDOM(page, {
    url: 'https://study.test/' + hash, runScripts: 'dangerously', virtualConsole: vc, pretendToBeVisual: true, // else the page counts as hidden and nothing plays
    beforeParse(w) {
      const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 7 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'createImageData' || k === 'getImageData' ? (a, b, c, d) => ({ data: new Uint8ClampedArray(4 * (c ?? a) * (d ?? b)), width: c ?? a, height: d ?? b }) : () => {}, set: (t, k, v) => (t[k] = v, true) })
      w.HTMLCanvasElement.prototype.getContext = () => ctx
      Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', { get: () => 800 })
      Object.defineProperty(w.HTMLElement.prototype, 'clientHeight', { get: () => 600 })
      w.HTMLElement.prototype.checkVisibility = function () { return !this.closest('[hidden]') }
      w.HTMLElement.prototype.scrollIntoView = () => {}
      w.HTMLElement.prototype.scrollBy = function () { (w.__scrolled ??= []).push(this.id) }
      w.Path2D = class { constructor() { const self = new Proxy({}, { get: () => () => self }); return self } }
      w.DOMMatrix = w.Path2D
      w.scrollTo = () => {}
      w.ResizeObserver = class { observe() {} disconnect() {} }
      w.IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} }
      w.matchMedia = (q) => { const m = { media: q, matches: /reduced-motion/.test(q) && calm, l: new Set(), addEventListener: (_, f) => m.l.add(f), removeEventListener: (_, f) => m.l.delete(f) }; media.push(m); return m }
      w.performance.now = () => now
      w.requestAnimationFrame = (f) => (frames.set(++id, f), id)
      w.cancelAnimationFrame = (i) => frames.delete(i)
      w.fetch = (u) => { requests.push(u); return Promise.reject(new Error('no network')) }
    },
  })
  const w = dom.window, $ = (s) => w.document.querySelector(s)
  return {
    w, $, errors, requests,
    all: (s) => [...w.document.querySelectorAll(s)],
    async run(ms) { for (let t = 0; t < ms; t += 40) { now += 40; const f = [...frames.values()]; frames.clear(); f.forEach((g) => g(now)); for (let k = 0; k < 10; k++) await null } },
    async click(el) { el.focus(); el.click(); await settle() },
    async key(key) { (w.document.activeElement ?? w.document.body).dispatchEvent(new w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); await settle() },
    row: (slug) => $(`.gallery-row[data-app-slug="${slug}"]`),
    button: (text) => [...w.document.querySelectorAll('.gallery-panel button')].find((b) => b.textContent.startsWith(text)),
    big: () => w.__shallows.catalogue.getBigStage(),
    async motion(on) { calm = on; for (const m of media) if (/reduced-motion/.test(m.media)) { m.matches = on; m.l.forEach((f) => f({ matches: on })) } await settle() },
    close: () => w.close(),
  }
}
const it = (name, hash, fn, o) => test(name, async () => { const p = open(hash, o); try { await settle(); if (!p.w.__shallows) throw p.errors[0]?.detail ?? p.errors[0] ?? new Error('page did not start'); await fn(p); assert.deepEqual(p.errors.map((e) => e.detail?.stack ?? e.message), []); assert.deepEqual(p.requests, []) } finally { p.close() } })

it('the drawing really plays here, so the tests that say it waits mean something', '#counter', async (p) => {
  const i = p.big().P.i; await p.run(30000); assert.ok(p.big().P.i > i)
})
it('all 19 examples show the heading and at least two rows', '', async (p) => {
  const ids = p.w.__shallows.catalogue.getIds()
  assert.equal(ids.length, 19)
  for (const id of ids) {
    p.w.__shallowsRouter.open(id); await null
    assert.equal(p.$('.app-gallery h3').textContent, 'Where would I use this?', id)
    assert.equal(p.all('.gallery-row').length, 2, id)
  }
})
it('"2 more" shows four rows, "Show fewer" two, and the keyboard stays on the control', '#counter', async (p) => {
  await p.click(p.$('.gallery-more')); assert.equal(p.all('.gallery-row').length, 4)
  assert.equal(p.w.document.activeElement, p.$('.gallery-more'))
  await p.click(p.$('.gallery-more')); assert.equal(p.all('.gallery-row').length, 2)
  assert.equal(p.w.document.activeElement, p.$('.gallery-more'))
})
for (const playing of [false, true]) it(`returning restores step, ${playing ? 'playing' : 'paused'}, scroll and focus`, '#counter', async (p) => {
  await p.click(p.all('#cat-beats button')[1]); await p.run(400)
  if (!playing) await p.click(p.$('#cat-pp'))
  assert.equal(p.big().P.i, 1); assert.equal(p.big().P.play, playing)
  p.$('#cat-side').scrollTop = 321
  await p.click(p.row('turntable')); await p.click(p.button('Push')); await p.run(30000)
  assert.equal(p.big().P.i, 1, 'the explanation waits')
  await p.key('Escape')
  assert.equal(p.w.location.hash, '#counter')
  assert.equal(p.big().P.i, 1); assert.equal(p.big().P.play, playing)
  assert.equal(p.$('#cat-side').scrollTop, 321)
  assert.equal(p.w.document.activeElement, p.row('turntable'))
  await p.run(30000)
  if (playing) assert.ok(p.big().P.i > 1, `it goes on, now at ${p.big().P.i}`); else assert.equal(p.big().P.i, 1, 'it stays')
  assert.equal(p.w.__scrolled, undefined, 'the drawing never scrolls the column')
  await p.key('Escape'); assert.equal(p.w.__shallows.catalogue.getOpen(), null)
})
it('from a deep link, changing rows and folding back leads to the explanation', '#counter/nightclub', async (p) => {
  await p.click(p.row('turntable')); assert.equal(p.w.location.hash, '#counter/turntable')
  await p.click(p.$('.exp-return')); assert.equal(p.w.location.hash, '#counter')
  assert.equal(p.$('.exp-body').hidden, false)
})
it('leaving for the next example from an open application still leads Back to the gallery', '', async (p) => {
  p.w.__shallowsRouter.open('counter'); await settle()
  await p.click(p.row('nightclub')); await p.click(p.$('#cat-next')); await p.key('Escape')
  assert.equal(p.w.__shallows.catalogue.getOpen(), null)
})
it('pressing any control keeps the keyboard on that control', '#counter/camera', async (p) => {
  for (const slug of ['camera', 'nightclub', 'turntable', 'gpu-hour']) {
    if (p.row(slug).getAttribute('aria-expanded') !== 'true') await p.click(p.row(slug))
    const n = p.all('.gallery-panel button').length
    for (let i = 0; i < n; i++) { const b = p.all('.gallery-panel button')[i]; if (b.disabled) continue; await p.click(b)
      assert.equal(p.w.document.activeElement, p.all('.gallery-panel button')[i], `${slug}, button ${i}`) }
  }
})
it('a screen reader hears results: the live sentence is one lasting element', '#counter/nightclub', async (p) => {
  const live = p.$('[data-study-status]'); assert.ok(live); const before = live.textContent
  await p.click(p.button('Both at once')); assert.equal(p.$('[data-study-status]'), live); assert.notEqual(live.textContent, before)
})
it('motion can be switched off while an application is open', '#counter/turntable', async (p) => {
  await p.motion(true); await p.click(p.button('Push'))
  const still = p.$('.app-stage-svg').innerHTML; await p.run(2000)
  assert.equal(p.$('.app-stage-svg').innerHTML, still)
})
it('switching motion while an application is open keeps the step of the explanation', '#counter', async (p) => {
  await p.click(p.all('#cat-beats button')[1]); await p.run(400); await p.click(p.$('#cat-pp'))
  await p.click(p.row('nightclub')); await p.motion(true); await p.key('Escape'); await settle()
  assert.equal(p.big().P.i, 1)
})
it('the drawing also waits behind a concept', '#memory', async (p) => {
  const i = p.big().P.i; await p.click(p.all('.gallery-row')[0]); await p.run(60000); assert.equal(p.big().P.i, i)
})
it('the turntable only speaks of refusals that happened', '#counter/nightclub', async (p) => {
  await p.click(p.button('Let one out')); await p.click(p.button('Both at once'))
  await p.click(p.row('turntable')); await p.click(p.button('Push'))
  assert.match(p.$('[data-study-status]').textContent, /turned away/)
  await p.click(p.button('Reset')); await p.click(p.row('nightclub'))
  for (let i = 0; i < 3; i++) await p.click(p.button('Let one out'))
  for (const b of ['Door A', 'Door A']) await p.click(p.button(b))
  await p.click(p.row('turntable')); assert.doesNotMatch(p.$('[data-study-status]').textContent, /turned away/)
})
it('Next pressed twice in a hurry still leaves one way back', '', async (p) => {
  p.w.__shallowsRouter.open('counter'); await settle(); await p.click(p.row('nightclub'))
  p.$('#cat-next').click(); p.$('#cat-next').click(); await settle(); await settle()
  assert.equal(p.w.__shallows.catalogue.getOpen(), 'memory'); await p.key('Escape')
  assert.equal(p.w.__shallows.catalogue.getOpen(), null)
})
it('ten switches add nothing, and one push is 16 in both', '#counter/turntable', async (p) => {
  const n = () => p.w.__studyGallery.getStore().get('counter:main').length
  await p.click(p.button('Push')); assert.equal(n(), 16)
  for (let i = 0; i < 10; i++) await p.click(p.row(i % 2 ? 'turntable' : 'nightclub'))
  assert.equal(n(), 16)
})
it('opening an example puts the keyboard on its title, and it stays there', '', async (p) => {
  await p.click(p.$('#cat-grid [data-id="counter"]'))
  assert.equal(p.w.document.activeElement?.id, 'cat-example-heading')
})
it('"Show fewer" with its own row open leads to a control that still exists', '#counter', async (p) => {
  await p.click(p.$('.gallery-more')); await p.click(p.row('camera')); await p.click(p.$('.gallery-more')); await settle()
  assert.equal(p.w.location.hash, '#counter'); assert.equal(p.all('.gallery-row').length, 2)
  assert.equal(p.w.document.activeElement, p.$('.gallery-more'))
})
it('a receipt that is sent again gets an answer and adds nothing', '#session/workshop', async (p) => {
  await p.click(p.button('Let it work on')); const before = p.$('[data-study-status]').textContent
  await p.click(p.button('Send the last receipt again'))
  assert.notEqual(p.$('[data-study-status]').textContent, before)
  assert.equal(p.w.__studyGallery.getStore().get('session:job').length, 1)
})
it('all flagships open by address and share their list where they should', '#hib/save-file', async (p) => {
  await p.click(p.button('Close phone')); await p.click(p.row('sleeping-city'))
  assert.match(p.$('.app-stage-svg').getAttribute('aria-label'), /5|7/)
  for (const [id, slug] of [['ws', 'night-bus'], ['ws', 'patch-cables'], ['session', 'relay-camera'], ['hib', 'sleeping-city']]) {
    p.w.location.hash = `${id}/${slug}`; await settle(); await settle()
    assert.equal(p.row(slug)?.getAttribute('aria-expanded'), 'true', slug); assert.equal(p.all('.app-stage-svg').length, 1)
  }
})
it('ringing another building is not reported as Oak reading its line', '#hib/sleeping-city', async (p) => {
  await p.click(p.button('Let it get quiet')); await p.click(p.button('Elm')); await p.click(p.button('Ring Elm'))
  await p.click(p.row('save-file'))
  assert.match(p.$('[data-study-status]').textContent, /Oak is asleep/)
})
it('Reset leads to the first picture, but keeps the sound off', '#hib/save-file', async (p) => {
  const first = p.$('.app-stage-svg').innerHTML
  await p.click(p.button('Also write')); await p.click(p.button('Close phone')); await p.click(p.button('Reset'))
  assert.equal(p.$('.app-stage-svg').innerHTML, first)
  p.w.location.hash = 'ws/night-bus'; await settle(); await settle()
  await p.click(p.button('Mute')); await p.click(p.button('Reset')); assert.equal(p.button('Mute').getAttribute('aria-pressed'), 'true')
})
it('the recorded experiment still opens, and Escape leads back', '#counter/machine', async (p) => {
  assert.ok(p.$('#cat-door .door-figure').children.length); await p.key('Escape')
  assert.equal(p.w.location.hash, '#counter'); assert.equal(p.all('.gallery-row').length, 2)
})
it('all 40 applications: Mute never comes first, and the main button moves something', '#counter', async (p) => {
  const seen = []
  for (const exampleId of p.w.__shallows.catalogue.getIds()) {
    p.w.location.hash = exampleId; await settle()
    if (p.$('.gallery-more')?.getAttribute('aria-expanded') === 'false') await p.click(p.$('.gallery-more'))
    for (const slug of p.all('.gallery-row').map((r) => r.dataset.appSlug)) {
      p.w.location.hash = `${exampleId}/${slug}`; await settle()
      const name = `${exampleId}/${slug}`, art = p.$('.app-stage-svg'); assert.ok(art, `${name} is playable`)
      const first = p.$('.gallery-panel .panel-options button, .gallery-panel .panel-controls button')
      assert.notEqual(first.textContent, 'Mute', name)
      const look = () => p.$('.app-stage-svg').innerHTML + p.$('.panel-report').textContent
      const before = look(); await p.click(p.$('.panel-controls .btn.p') ?? p.$('.panel-controls button')); await p.run(1200)
      assert.notEqual(look(), before, name); seen.push(name)
    }
  }
  assert.equal(seen.length, 40)
})
