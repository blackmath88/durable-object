// The imported module owns the player, not the cover entrance or the live region.
// The HTML is the canonical final frame; playback changes only attributes on its marks.
const mounted = new WeakMap();
const END = 8180;
const ROW = 130;
const ORIGIN = { x: 13, y: 69, r: 4.5 };
const requests = [[240, 630], [1130, 1520], [2550, 2940], [3090, 3480], [4930, 5350], [6040, 6460]];
const replies = [[690, 1050, 0, '1'], [1580, 1940, 1, '1'], [5460, 5890, 4, '1'], [6570, 7010, 5, '2']];
const statuses = [
  [1940, 'The Worker answers one both times and keeps no count.'],
  [3480, 'The database still holds one and sends no reply to either request.'],
  [7820, 'The named Durable Object tally slash seven answers one then two and still holds two inside while asleep.'],
];
const summary = 'The Worker answers one twice, the database holds one without answering, and tally slash seven answers one then two and keeps two inside while asleep.';
const stops = [2100, 3960];
const walking = 410;
const seen = (el, yes) => el.setAttribute('visibility', yes ? 'visible' : 'hidden');
const clamp = p => Math.min(1, Math.max(0, p));
const fraction = (t, a, b) => clamp((t - a) / (b - a));
const ease = p => p * p * (3 - 2 * p);
const mix = (a, b, p) => a + (b - a) * p;

export function mount(host, { reducedMotion, onStatus } = {}) {
  const stage = host.querySelector('.opening-stage');
  if (!stage) throw new TypeError('An opening-stage SVG inside host is required');
  mounted.get(host)?.destroy();

  const view = host.ownerDocument.defaultView;
  const preference = view.matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = () => reducedMotion ?? preference.matches;
  const copy = [...host.querySelectorAll('.opening-copy p')];
  const rows = [...stage.querySelectorAll('[data-row]')];
  const asks = rows.map(row => [...row.querySelectorAll('[data-ask]')]);
  const answers = rows.map(row => [...row.querySelectorAll('[data-reply]')]);
  const returns = rows.map(row => row.querySelector('[data-return]'));
  const find = name => stage.querySelector(`[data-${name}]`);
  const person = find('person');
  const packet = find('packet');
  const packetValue = find('packet-value');
  const packetRect = packet.querySelector('rect');
  const boundary = find('boundary');
  const awake = find('awake');
  const privateMark = find('private');
  const value = find('value');
  const plate = find('plate');
  const objectAsk = find('object-ask');
  const replay = host.querySelector('.opening-replay');

  let mode = 'ready';
  let elapsed = 0;
  let anchor = 0;
  let frame = null;
  let nextStatus = 0;
  let revision = 0;
  let moving = null;
  let moment = 0;

  function draw(t) {
    const final = t >= END;
    moment = t >= stops[1] + walking ? 2 : t >= stops[0] + walking ? 1 : 0;
    host.toggleAttribute('data-playing', !final);
    copy.forEach((line, i) => line.toggleAttribute('data-current', !final && i === moment));
    const legs = stops.map(a => fraction(t, a, a + walking));
    person.setAttribute('cy', ORIGIN.y + ROW * legs.reduce((sum, p) => sum + ease(p), 0));
    moving = legs.some(p => p > 0 && p < 1) ? 'person' : null;

    asks.forEach((entries, row) => entries.forEach((el, i) => seen(el, t >= requests[row * 2 + i][1])));
    replies.forEach(([, end, index], i) => seen(answers[Math.floor(index / 2)][i % 2], t >= end));
    seen(returns[0], t >= replies[0][0]);
    seen(rows[1], t >= stops[0] + walking);
    seen(rows[2], t >= 4400);
    seen(returns[2], t >= replies[2][0]);
    seen(objectAsk, t >= 4870);
    seen(plate, t >= 4870);
    seen(privateMark, t >= replies[2][0]);
    value.textContent = t >= replies[3][0] ? '2' : '1';

    const arrival = fraction(t, 4400, 4870);
    const sleep = fraction(t, 7440, 7820);
    const radius = mix(17, 37, ease(arrival));
    boundary.setAttribute('r', radius);
    awake.setAttribute('r', radius);
    awake.setAttribute('opacity', t < 4400 ? 0 : 1 - ease(sleep));
    if (arrival > 0 && arrival < 1) moving = 'arrival';
    if (sleep > 0 && sleep < 1) moving = 'sleep';

    const ask = requests.findIndex(([a, b]) => t >= a && t < b);
    const reply = replies.find(([a, b]) => t >= a && t < b);
    const index = reply?.[2] ?? ask;
    seen(packet, index !== -1);
    if (index !== -1) {
      const row = Math.floor(index / 2);
      const endX = index % 2 ? 113 : 70;
      const range = reply ?? requests[ask];
      const p = ease(fraction(t, range[0], range[1]));
      // The leading edge of each request meets the recipient. The return
      // starts at that same boundary, before settling into its receipt slot.
      const edge = row === 2 ? 189 : 195;
      const x = reply ? mix(edge - 14, endX, p) : mix(32, edge - 16, p);
      packet.setAttribute('transform', `translate(${x} ${row * ROW + (reply ? 84 : 55)})`);
      packet.classList.toggle('opening-request', !reply);
      packet.classList.toggle('opening-reply', Boolean(reply));
      packetRect.setAttribute('x', reply ? '-14' : '-16');
      packetRect.setAttribute('width', reply ? '28' : '32');
      packetValue.textContent = reply?.[3] ?? '+1';
      moving = reply ? 'reply' : 'request';
    }
  }

  function cancel() {
    if (frame !== null) view.cancelAnimationFrame(frame);
    frame = null;
  }
  function notify(t) {
    const stamp = revision;
    while (revision === stamp && nextStatus < statuses.length && t >= statuses[nextStatus][0]) {
      const [, sentence] = statuses[nextStatus++];
      onStatus?.(sentence);
    }
  }
  function schedule() {
    if (mode === 'playing' && frame === null) frame = view.requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = null;
    if (mode !== 'playing') return;
    elapsed = Math.min(END, Math.max(elapsed, now - anchor));
    if (elapsed === END) mode = 'final';
    draw(elapsed);
    notify(elapsed);
    schedule();
  }
  function showFinal() {
    if (mode === 'destroyed') return;
    const alreadyFinal = mode === 'final';
    revision++;
    cancel();
    mode = 'final';
    elapsed = END;
    nextStatus = statuses.length;
    draw(elapsed);
    if (!alreadyFinal) onStatus?.(summary);
  }
  function play() {
    if (mode === 'destroyed') return;
    if (reduce()) return showFinal();
    revision++;
    cancel();
    mode = 'playing';
    elapsed = 0;
    nextStatus = 0;
    anchor = view.performance.now();
    draw(elapsed);
    schedule();
  }
  function pause() {
    if (mode !== 'playing') return;
    revision++;
    cancel();
    mode = 'paused';
    // Freeze the last rendered frame; do not jump forward on click.
  }
  function resume() {
    if (mode !== 'paused') return;
    if (reduce()) return showFinal();
    mode = 'playing';
    anchor = view.performance.now() - elapsed;
    schedule();
  }
  function preferenceChanged() {
    if (reduce()) showFinal();
  }
  function destroy() {
    if (mode === 'destroyed') return;
    revision++;
    cancel();
    replay?.removeEventListener('click', play);
    if (reducedMotion === undefined) preference.removeEventListener('change', preferenceChanged);
    if (replay) replay.hidden = true;
    mode = 'destroyed';
    elapsed = END;
    draw(elapsed);
    mounted.delete(host);
  }
  function getState() {
    return { mode, elapsed, duration: END, moment: moment + 1, moving, pendingFrame: frame !== null, reducedMotion: reduce() };
  }
  function firstPoint() {
    const matrix = stage.getScreenCTM();
    if (!matrix) return null;
    const mapped = new view.DOMPoint(ORIGIN.x, ORIGIN.y).matrixTransform(matrix);
    const { left, top } = host.getBoundingClientRect();
    return { x: mapped.x - left, y: mapped.y - top, r: ORIGIN.r * Math.hypot(matrix.a, matrix.b) };
  }
  const controller = { play, pause, resume, showFinal, destroy, getState, firstPoint };
  mounted.set(host, controller);
  replay?.addEventListener('click', play);
  if (replay) replay.hidden = false;
  if (reducedMotion === undefined) preference.addEventListener('change', preferenceChanged);
  if (reduce()) showFinal();
  else draw(0);
  return controller;
}
