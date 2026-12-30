import fs from "node:fs";
import assert from "node:assert/strict";

const html = fs.readFileSync(new URL("./index.html", import.meta.url), "utf8");
const match = html.match(/<script\s+id="rules">([\s\S]*?)<\/script>/);
assert.ok(match, "Could not find <script id=\"rules\"> in index.html");

const R = new Function(
  match[1] +
    "\nreturn { SENTENCES, STATIONS, createRadio, openFrom, openBoth, setStation, goToSleep, ringAlarm, revokeRemote, attachBody, receiveReport, detachBody, currentSentence, describeLast };",
)();

// 1. Normal path through all six sentences + back to nothing attached
let s = R.createRadio("radio:kitchen");
assert.equal(s.name, "radio:kitchen");
assert.equal(s.body.attached, false);
assert.equal(s.report.status, "unknown");
assert.equal(R.currentSentence(s).text, "I have a name.");

// S1: opened from two places -> one radio
s = R.openFrom(s, "kitchen");
assert.equal(s.seen.s1, false);
s = R.openFrom(s, "hall");
assert.equal(s.seen.s1, true);
assert.equal(R.currentSentence(s).text, "I remember my station.");

// S2: wish kept while nothing connected; playback stays unknown
s = R.setStation(s, "kitchen", "94.2");
assert.equal(s.wishes.station, "94.2");
assert.equal(s.report.status, "unknown");
assert.equal(s.seen.s2, true);
assert.equal(R.currentSentence(s).text, "I can sleep.");

// S3: sleep empties memory; name and station stay
s = R.goToSleep(s);
assert.equal(s.awake, false);
assert.equal(s.memory.note, null);
assert.equal(s.name, "radio:kitchen");
assert.equal(s.wishes.station, "94.2");
assert.equal(s.seen.s3, true);
assert.equal(R.currentSentence(s).text, "I can wake.");

// S4: 07:00 alarm wakes it, reads bulletin once
s = R.ringAlarm(s, "07:00 bulletin", true);
assert.equal(s.awake, true);
assert.equal(s.wishes.station, "94.2");
assert.deepEqual(s.wishes.history, ["07:00 bulletin"]);
assert.equal(s.seen.s4, true);

// Same alarm arriving twice -> bulletin still read once
s = R.ringAlarm(s, "07:00 bulletin", true);
assert.equal(s.last.kind, "alarm_dup");
assert.deepEqual(s.wishes.history, ["07:00 bulletin"]);

// S5: remote loses permission; delayed message arrives and is refused
s = R.revokeRemote(s, "hall");
assert.equal(s.remotes.hall.allowed, false);
s = R.setStation(s, "hall", "88.7");
assert.equal(s.last.kind, "refused_cmd");
assert.equal(s.last.ok, false);
assert.equal(s.wishes.station, "94.2");
assert.equal(s.seen.s5, true);

// S6: Unit A attaches (#1), reports playing; Unit B replaces A (#2), lacks speaker; A's late #1 report is refused
s = R.attachBody(s, "A", true);
assert.equal(s.body.gen, 1);
assert.equal(s.report.status, "unknown"); // wish != observed until report arrives
s = R.receiveReport(s, "A", 1, { status: "playing", station: "94.2" });
assert.equal(s.report.status, "playing");
assert.equal(s.report.station, "94.2");

s = R.attachBody(s, "B", false);
assert.equal(s.body.id, "B");
assert.equal(s.body.gen, 2);
assert.equal(s.report.status, "missing");
assert.equal(s.report.missing, "speaker");

// Late report from Unit A (#1) arrives after Unit B (#2) -> refused, name/station/history unchanged
s = R.receiveReport(s, "A", 1, { status: "playing", station: "94.2" });
assert.equal(s.last.kind, "refused_report");
assert.equal(s.last.ok, false);
assert.equal(s.last.refusedGen, 1);
assert.equal(s.name, "radio:kitchen");
assert.equal(s.wishes.station, "94.2");
assert.deepEqual(s.wishes.history, ["07:00 bulletin"]);
assert.equal(s.report.status, "missing");
assert.equal(s.seen.s6, true);

// Detach back to nothing attached; generation number stays monotonic
s = R.detachBody(s);
assert.equal(s.body.attached, false);
assert.equal(s.body.gen, 2);
assert.equal(s.report.status, "unknown");
s = R.receiveReport(s, "B", 2, { status: "playing", station: "94.2" });
assert.equal(s.last.kind, "refused_report");

// Duplicate wish message arriving twice is idempotent
let s2 = R.openBoth(R.createRadio("radio:kitchen"));
s2 = R.setStation(s2, "kitchen", "101.5");
s2 = R.setStation(s2, "kitchen", "101.5");
assert.equal(s2.wishes.station, "101.5");

console.log("check.mjs passed");
