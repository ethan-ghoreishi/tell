import test from "node:test";
import assert from "node:assert/strict";
import { day, current, ready, read, update, normal } from "../src/model.js";
const empty = { version: 1, items: [] };
const item = { id: crypto.randomUUID(), title: "Buy?", steps: [] };
const start = update(empty, item, "open");
test("a new question is actionable without sorting", () =>
  assert.ok(ready(current(start.items[0]))));
test("repeat wording", () => assert.equal(normal("Buy?"), normal("buy")));
test("local calendar date", () =>
  assert.equal(day(new Date(2027, 0, 2, 0, 1)), "2027-01-02"));
test("wait until the chosen day", () => {
  const s = current(
    update(start, start.items[0], "wait", { date: "2027-01-02" }).items[0],
  );
  assert.ok(!ready(s, "2027-01-01"));
  assert.ok(ready(s, "2027-01-02"));
});
test("an event is never inferred", () =>
  assert.ok(!ready({ kind: "wait", condition: "Approval" })));
test("a second decision preserves the first call and its condition", () => {
  let d = start;
  for (const [kind, text, condition] of [
    ["done", "No", "Price falls"],
    ["open"],
    ["done", "Yes"],
  ]) {
    d = read(JSON.stringify(update(d, d.items[0], kind, { text, condition })));
  }
  assert.equal(d.items.length, 1);
  assert.equal(d.items[0].steps[1].condition, "Price falls");
  assert.equal(current(d.items[0]).text, "Yes");
  assert.equal(start.items[0].steps.length, 1);
});
test("reject malformed records and duplicate IDs", () => {
  for (const x of [
    null,
    { version: 2, items: [] },
    { version: 1, items: [item] },
    { ...start, items: [...start.items, ...start.items] },
    update(start, item, "done"),
    update(start, item, "wait", { date: "2027-02-30" }),
  ])
    assert.throws(() => read(JSON.stringify(x)));
});
