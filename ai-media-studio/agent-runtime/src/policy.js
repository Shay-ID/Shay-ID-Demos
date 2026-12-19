const HEALTH_VERTICALS = new Set(["health", "pregnancy", "medical", "wellbeing"]);
const SENSITIVE_VERTICALS = new Set(["politics", "breaking_news", "disaster", "finance"]);

export function classifyReviewRequirements({ vertical, containsClinicalClaims = false } = {}) {
  const normalized = String(vertical ?? "").toLowerCase();
  const health = HEALTH_VERTICALS.has(normalized);
  const sensitive = SENSITIVE_VERTICALS.has(normalized);

  return {
    requiresIndependentQa: true,
    requiresOwnerApproval: true,
    requiresQualifiedHumanExpert: health && Boolean(containsClinicalClaims),
    requiresTimestampedSources: normalized === "breaking_news" || normalized === "disaster",
    requiresEnhancedEditorialReview: health || sensitive,
    mayAutoPublish: false,
    mayAutoListProduct: false
  };
}

export function canRelease({
  qaStatus,
  ownerApproval,
  approvedVersion,
  currentVersion,
  rightsCleared,
  expertReviewStatus = "not_required"
} = {}) {
  if (qaStatus !== "pass") return { allowed: false, reason: "Independent QA has not passed." };
  if (!rightsCleared) return { allowed: false, reason: "Asset rights are not cleared." };
  if (ownerApproval !== "approved") return { allowed: false, reason: "Explicit owner approval is required." };
  if (!approvedVersion || approvedVersion !== currentVersion) {
    return { allowed: false, reason: "Approval does not match the current content version." };
  }
  if (!["not_required", "approved"].includes(expertReviewStatus)) {
    return { allowed: false, reason: "Required qualified human expert review is incomplete." };
  }
  return { allowed: true, reason: "All release gates passed." };
}
