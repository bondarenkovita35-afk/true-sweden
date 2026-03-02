import test from "node:test";
import assert from "node:assert/strict";

import { runTryOn } from "../../src/lib/tryon/provider";

test("tryon provider: demo mode returns input image", async () => {
  process.env.TRYON_PROVIDER = "demo";
  const r = await runTryOn({
    inputImageUrl: "https://example.com/person.png",
    garmentImageUrl: "https://example.com/garment.png",
    mode: "single",
  });
  assert.equal(r.provider, "demo");
  assert.equal(r.resultImageUrl, "https://example.com/person.png");
});

test("tryon provider: fal without key throws", async () => {
  process.env.TRYON_PROVIDER = "fal";
  delete process.env.FAL_KEY;

  await assert.rejects(
    () =>
      runTryOn({
        inputImageUrl: "https://example.com/person.png",
        garmentImageUrl: "https://example.com/garment.png",
        mode: "single",
      }),
    /FAL_KEY is missing/
  );
});
