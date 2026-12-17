import assert from "node:assert/strict";
import { test } from "node:test";
import { bySeverity } from "./levels.ts";

test("cel mai grav e primul; necunoscut stă peste scăzut", () => {
  const sorted = bySeverity([{ level: "scazut" }, { level: "necunoscut" }, { level: "ridicat" }, { level: "moderat" }] as const);
  assert.deepEqual(
    sorted.map((x) => x.level),
    ["ridicat", "moderat", "necunoscut", "scazut"],
  );
});
