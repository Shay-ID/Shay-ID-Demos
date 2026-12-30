import test from "node:test";
import assert from "node:assert/strict";
import { createJob, transitionJob, canStartJob, canExecuteRelease } from "../src/orchestrator.js";
import { getPipelineAgents } from "../src/agents.js";
import { classifyReviewRequirements, canRelease } from "../src/policy.js";

test("creates a queued job for a supported capability", () => {
  const job = createJob({
    taskId: "task-001",
    idempotencyKey: "idem-001",
    agentId: "media_trend_intelligence",
    capability: "trend_discovery",
    objective: "Find current, source-backed story candidates."
  });
  assert.equal(job.status, "queued");
  assert.equal(job.attempts, 0);
});

test("rejects unsupported agent capability", () => {
  assert.throws(() => createJob({
    taskId: "task-002",
    idempotencyKey: "idem-002",
    agentId: "media_studio",
    capability: "revenue_reconciliation",
    objective: "Test invalid routing."
  }));
});

test("only owner can approve or reject", () => {
  const job = createJob({
    taskId: "task-003",
    idempotencyKey: "idem-003",
    agentId: "media_studio",
    capability: "original_scriptwriting",
    objective: "Draft an original script."
  });
  const running = transitionJob(job, "running", "master_orchestrator");
  const review = transitionJob(running, "needs_review", "media_studio");
  assert.throws(() => transitionJob(review, "approved", "quality_compliance"));
  assert.equal(transitionJob(review, "approved", "owner").status, "approved");
});

test("enforces concurrency cap", () => {
  assert.equal(canStartJob({ activeSubstantialJobs: 1, maxConcurrent: 2 }), true);
  assert.equal(canStartJob({ activeSubstantialJobs: 2, maxConcurrent: 2 }), false);
});

test("release requires QA, rights, owner approval and matching version", () => {
  const valid = canExecuteRelease({
    status: "approved", qaStatus: "pass", ownerApproval: "approved",
    approvedVersion: "v3", currentVersion: "v3", rightsCleared: true,
    expertReviewStatus: "not_required"
  });
  assert.equal(valid.allowed, true);
  const invalid = canExecuteRelease({
    status: "approved", qaStatus: "pass", ownerApproval: "approved",
    approvedVersion: "v2", currentVersion: "v3", rightsCleared: true,
    expertReviewStatus: "not_required"
  });
  assert.equal(invalid.allowed, false);
});

test("clinical pregnancy claims require qualified human review", () => {
  const requirements = classifyReviewRequirements({ vertical: "pregnancy", containsClinicalClaims: true });
  assert.equal(requirements.requiresQualifiedHumanExpert, true);
  assert.equal(requirements.mayAutoPublish, false);
});

test("release policy blocks uncleared rights and incomplete expert review", () => {
  assert.equal(canRelease({
    qaStatus: "pass", ownerApproval: "approved", approvedVersion: "v1",
    currentVersion: "v1", rightsCleared: false
  }).allowed, false);
  assert.equal(canRelease({
    qaStatus: "pass", ownerApproval: "approved", approvedVersion: "v1",
    currentVersion: "v1", rightsCleared: true, expertReviewStatus: "pending"
  }).allowed, false);
});

test("product-promotion workflow includes both independent QA agents", () => {
  const ids = getPipelineAgents("product_promotion").map(agent => agent.id);
  assert.deepEqual(ids.sort(), [
    "media_quality",
    "product_promo_creative",
    "product_quality"
  ].sort());
});

test("media and product research pipelines remain independent", () => {
  const mediaIds = getPipelineAgents("media").map(agent => agent.id);
  const productIds = getPipelineAgents("products").map(agent => agent.id);
  assert.equal(mediaIds.includes("product_opportunity_intelligence"), false);
  assert.equal(productIds.includes("media_trend_intelligence"), false);
});
