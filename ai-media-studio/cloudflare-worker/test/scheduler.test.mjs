import test from "node:test";
import assert from "node:assert/strict";
import { shouldEnqueueDailySciencePipeline, dailyScienceIdempotencyKey } from "../src/scheduler.mjs";

const now = new Date("2026-12-29T12:00:00.000Z");
const job = (status, createdAt, pipelineId = "daily_science_video") => ({
  status,
  created_at: createdAt,
  payload: { pipeline: { id: pipelineId } }
});

test("does not enqueue another run while a pipeline is queued", () => {
  assert.equal(shouldEnqueueDailySciencePipeline([
    job("queued", "2026-12-28T08:00:00.000Z")
  ], now), false);
});

test("does not enqueue another run while a pipeline is running", () => {
  assert.equal(shouldEnqueueDailySciencePipeline([
    job("running", "2026-12-28T08:00:00.000Z")
  ], now), false);
});

test("allows today's run after an earlier video reaches owner review", () => {
  assert.equal(shouldEnqueueDailySciencePipeline([
    job("needs_review", "2026-12-28T08:00:00.000Z")
  ], now), true);
});

test("allows tomorrow's run after an earlier video is approved", () => {
  assert.equal(shouldEnqueueDailySciencePipeline([
    job("approved", "2026-12-29T00:00:00.000Z")
  ], new Date("2026-12-30T00:01:00.000Z")), true);
});

test("does not enqueue twice on the same UTC day after completion", () => {
  assert.equal(shouldEnqueueDailySciencePipeline([
    job("needs_review", "2026-12-29T02:00:00.000Z")
  ], now), false);
});

test("ignores jobs from unrelated workflows", () => {
  assert.equal(shouldEnqueueDailySciencePipeline([
    job("queued", "2026-12-29T02:00:00.000Z", "digital_product")
  ], now), true);
});

test("uses a stable UTC idempotency key", () => {
  assert.equal(dailyScienceIdempotencyKey(now), "daily-science-video-2026-12-29");
});
