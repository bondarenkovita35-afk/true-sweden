import test from "node:test";
import assert from "node:assert/strict";

import { assertAllowedTransition, isTerminalStatus } from "../../src/lib/orderFlow";

test("orderFlow: allows valid transitions", () => {
  assert.doesNotThrow(() => assertAllowedTransition("PROCESSING", "AWAITING_PAYMENT"));
  assert.doesNotThrow(() => assertAllowedTransition("AWAITING_PAYMENT", "PAID"));
  assert.doesNotThrow(() => assertAllowedTransition("PAID", "PURCHASED"));
  assert.doesNotThrow(() => assertAllowedTransition("PURCHASED", "SHIPPED"));
  assert.doesNotThrow(() => assertAllowedTransition("SHIPPED", "DELIVERED"));
});

test("orderFlow: blocks invalid transitions", () => {
  assert.throws(() => assertAllowedTransition("PROCESSING", "PAID"));
  assert.throws(() => assertAllowedTransition("DELIVERED", "SHIPPED"));
  assert.throws(() => assertAllowedTransition("CANCELLED", "PROCESSING"));
});

test("orderFlow: terminal statuses", () => {
  assert.equal(isTerminalStatus("DELIVERED"), true);
  assert.equal(isTerminalStatus("CANCELLED"), true);
  assert.equal(isTerminalStatus("PAID"), false);
});
