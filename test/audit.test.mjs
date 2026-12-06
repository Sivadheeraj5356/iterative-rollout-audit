import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { auditRollout, checkReproducible } from "../audit.mjs";

const good = readFileSync(new URL("../fixtures/good.jsonl", import.meta.url), "utf8")
  .trim().split("\n");
const bad = readFileSync(new URL("../fixtures/bad.jsonl", import.meta.url), "utf8")
  .trim().split("\n");

test("well-formed rollout passes", () => {
  assert.deepEqual(auditRollout(good), []);
});

test("a rerun with the same seed reproduces", () => {
  assert.equal(checkReproducible(good, [...good]), true);
});

test("step gap is flagged", () => {
  const broken = [good[0], good[2]];
  assert.ok(auditRollout(broken).some((e) => e.includes("does not follow")));
});

test("missing seed is flagged", () => {
  const rec = JSON.parse(good[0]);
  delete rec.seed;
  assert.ok(auditRollout([JSON.stringify(rec)]).some((e) => e.includes("seed")));
});

test("reward outside [-1, 1] is flagged", () => {
  const rec = JSON.parse(good[0]);
  rec.reward = 5;
  assert.ok(auditRollout([JSON.stringify(rec)]).some((e) => e.includes("outside")));
});

test("duplicate step is flagged", () => {
  assert.ok(auditRollout([good[0], good[0]]).some((e) => e.includes("duplicate")));
});

test("invalid JSON line is flagged", () => {
  assert.ok(auditRollout(["{not json"]).some((e) => e.includes("not valid JSON")));
});

test("missing final record is flagged", () => {
  assert.ok(auditRollout([good[0]]).some((e) => e.includes("final")));
});

test("two final records are flagged", () => {
  const extra = JSON.parse(good[good.length - 1]);
  extra.step = 3;
  assert.ok(auditRollout([...good, JSON.stringify(extra)]).some((e) => e.includes("final")));
});

test("different action under same seed is not a reproduction", () => {
  const other = good.map((l, i) => {
    if (i !== 1) return l;
    const r = JSON.parse(l);
    r.action = { type: "different" };
    return JSON.stringify(r);
  });
  assert.equal(checkReproducible(good, other), false);
});
