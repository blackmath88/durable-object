import assert from "node:assert/strict";
import test from "node:test";
import press from "./first-broken-page.js";
import postcard from "./infinite-postcard.js";

const list = (...types) => types.map((type) => ({ type, count: 6 }));

test("the press cancels at the first fault and accounts for exactly the already produced sheets", () => {
  const rule = new Function("early", "page", "fault", "produced", press.rule());
  const cases = [list("read", "cancel"), list("read", "read"), list("cancel", "restart", "read", "read", "read")];
  assert.equal(rule(false, 1, 2, 3), null);
  for (const events of cases) {
    const s = press.view(events);
    const extra = rule(s.stopped === "early", s.delivered, s.fault, s.produced);
    assert.equal(extra, s.produced - s.delivered);
    assert.match(s.report, new RegExp(`but ${extra} sheets? (were|was) already past the rollers`));
    assert.deepEqual(press.view([...events, ...list("read")]), s);
    if (s.stopped === "broken") assert.equal(s.delivered, s.fault);
  }
});

test("tearing fixes the cut word and does not print the already composed words", () => {
  const early = list("print", "tear");
  const late = [...list("print"), { type: "print", count: 1 }, ...list("tear")];
  const one = postcard.view(early), two = postcard.view(late);
  assert.equal(one.delivered, 6);
  assert.equal(two.delivered, 7);
  assert.match(one.report, /the basil, I\./);
  assert.match(two.report, /basil, I left\./);
  assert.deepEqual(postcard.view([...late, ...list("print")]), two);
  assert.equal(postcard.view([...late, ...list("restart")]).delivered, 0);
  const endless = postcard.view(Array.from({ length: 20 }, () => ({ type: "print", count: 6 })));
  assert.equal(endless.delivered, 120);
});
