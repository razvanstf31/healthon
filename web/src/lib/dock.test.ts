import assert from "node:assert/strict";
import { test } from "node:test";
import { dragTo, nearestStop, nextStop, type Stops } from "./dock.ts";

const STOPS: Stops = [72, 270, 620];

test("lăsat încet, panoul se așază pe oprirea cea mai apropiată", () => {
  assert.equal(nearestStop(STOPS, 60), 0);
  assert.equal(nearestStop(STOPS, 160), 0);
  assert.equal(nearestStop(STOPS, 180), 1);
  assert.equal(nearestStop(STOPS, 440), 1);
  assert.equal(nearestStop(STOPS, 450), 2);
  assert.equal(nearestStop(STOPS, 900), 2);
});

test("un gest rapid trece de jumătatea drumului", () => {
  // De la mijloc, 40 px în jos dar repede: ajunge jos, nu se întoarce.
  assert.equal(nearestStop(STOPS, 310, 1.5), 2);
  // De jos, aruncat în sus: sare peste mijloc doar dacă e foarte rapid.
  assert.equal(nearestStop(STOPS, 580, -1.2), 1);
  assert.equal(nearestStop(STOPS, 580, -3), 0);
  // Viteza în sens opus învinge o poziție aflată aproape de o oprire.
  assert.equal(nearestStop(STOPS, 250, 1.2), 2);
});

test("mânerul urcă o oprire, iar de sus coboară jos", () => {
  assert.equal(nextStop(2), 1);
  assert.equal(nextStop(1), 0);
  assert.equal(nextStop(0), 2);
});

test("dincolo de capete panoul cedează doar o treime", () => {
  assert.equal(dragTo(STOPS, 300), 300);
  assert.equal(dragTo(STOPS, 42), 62);
  assert.equal(dragTo(STOPS, 680), 640);
});
