import test from "node:test";
import assert from "node:assert/strict";

import { formatOrderNo, getPublicNumber } from "../../src/lib/dto/orderDto";

test("orderDto: formatOrderNo pads and prefixes", () => {
  assert.equal(formatOrderNo(1), "TS-000001");
  assert.equal(formatOrderNo(123), "TS-000123");
  assert.equal(formatOrderNo(123456), "TS-123456");
});

test("orderDto: getPublicNumber uses orderNo", () => {
  const o: any = { id: "abcd-efgh", orderNo: 42 };
  assert.equal(getPublicNumber(o), "TS-000042");
});

test("orderDto: getPublicNumber falls back to id prefix", () => {
  const o: any = { id: "abcd1234-efgh", orderNo: null };
  assert.equal(getPublicNumber(o), "abcd1234");
});
