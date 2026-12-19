import { getAgent, supportsCapability, ORCHESTRATOR_ID } from "./agents.js";

export const JOB_STATES = Object.freeze([
  "queued",
  "running",
  "needs_review",
  "approved",
  "rejected",
  "failed",
  "published",
  "delivered",
  "cancelled"
]);

const TRANSITIONS = Object.freeze({
  queued: new Set(["running", "cancelled"]),
  running: new Set(["queued", "needs_review", "failed", "cancelled"]),
  needs_review: new Set(["approved", "rejected", "cancelled"]),
  approved: new Set(["published", "delivered", "cancelled"]),
  rejected: new Set(["queued", "cancelled"]),
  failed: new Set(["queued", "cancelled"]),
  published: new Set(),
  delivered: new Set(),
  cancelled: new Set()
});

export function createJob({
  taskId,
  idempotencyKey,
  agentId,
  capability,
  objective,
  inputRefs = [],
  maxAttempts = 2,
  maxCost = 0,
  requiresOwnerApproval = true
} = {}) {
  if (!taskId || !idempotencyKey || !objective) {
    throw new Error("taskId, idempotencyKey and objective are required.");
  }
  const agent = getAgent(agentId);
  if (!agent) throw new Error(`Unknown agent: ${agentId}`);
  if (!supportsCapability(agentId, capability)) {
    throw new Error(`Agent ${agentId} does not support capability ${capability}.`);
  }
  if (!Number.isInteger(maxAttempts) || maxAttempts < 0 || maxAttempts > 2) {
    throw new Error("maxAttempts must be an integer between 0 and 2.");
  }
  if (typeof maxCost !== "number" || maxCost < 0) {
    throw new Error("maxCost must be a non-negative number.");
  }

  return {
    taskId,
    idempotencyKey,
    agentId,
    capability,
    objective,
    inputRefs,
    status: "queued",
    attempts: 0,
    maxAttempts,
    maxCost,
    requiresOwnerApproval,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

export function transitionJob(job, nextState, actorId) {
  if (!job || !JOB_STATES.includes(job.status)) {
    throw new Error("Invalid job or current state.");
  }
  if (!JOB_STATES.includes(nextState)) {
    throw new Error(`Unknown job state: ${nextState}`);
  }
  if (!TRANSITIONS[job.status].has(nextState)) {
    throw new Error(`Invalid transition: ${job.status} -> ${nextState}`);
  }

  const isOwnerDecision = ["approved", "rejected"].includes(nextState);
  if (isOwnerDecision && actorId !== "owner") {
    throw new Error("Only the owner can approve or reject a review item.");
  }
  if (["published", "delivered"].includes(nextState) && actorId !== ORCHESTRATOR_ID) {
    throw new Error("Only the orchestrator may record a completed release action.");
  }

  const attempts = nextState === "running" ? job.attempts + 1 : job.attempts;
  if (nextState === "running" && attempts > job.maxAttempts + 1) {
    throw new Error("Maximum task attempts exceeded.");
  }

  return {
    ...job,
    status: nextState,
    attempts,
    updatedAt: new Date().toISOString()
  };
}

export function canStartJob({ activeSubstantialJobs = 0, maxConcurrent = 2, isSubstantial = true } = {}) {
  if (!Number.isInteger(activeSubstantialJobs) || activeSubstantialJobs < 0) {
    throw new Error("activeSubstantialJobs must be a non-negative integer.");
  }
  if (!Number.isInteger(maxConcurrent) || maxConcurrent < 1) {
    throw new Error("maxConcurrent must be a positive integer.");
  }
  return !isSubstantial || activeSubstantialJobs < maxConcurrent;
}

export function canExecuteRelease({ status, qaStatus, ownerApproval, approvedVersion, currentVersion, rightsCleared, expertReviewStatus } = {}) {
  if (status !== "approved") return { allowed: false, reason: "Job must be approved before release." };
  if (qaStatus !== "pass") return { allowed: false, reason: "Independent QA must pass." };
  if (ownerApproval !== "approved") return { allowed: false, reason: "Explicit owner approval is required." };
  if (!approvedVersion || approvedVersion !== currentVersion) {
    return { allowed: false, reason: "Owner approval must match the current version." };
  }
  if (!rightsCleared) return { allowed: false, reason: "Asset rights are not cleared." };
  if (!["not_required", "approved"].includes(expertReviewStatus)) {
    return { allowed: false, reason: "Required expert review is incomplete." };
  }
  return { allowed: true, reason: "Release action may proceed." };
}
