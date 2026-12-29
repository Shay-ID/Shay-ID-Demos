export function shouldEnqueueDailySciencePipeline(jobs, now = new Date()) {
  const todayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const scienceJobs = (Array.isArray(jobs) ? jobs : []).filter(
    job => job?.payload?.pipeline?.id === "daily_science_video"
  );

  // Quota-paused queued work is still active and must not be duplicated.
  if (scienceJobs.some(job => job.status === "queued" || job.status === "running")) {
    return false;
  }

  // One new pipeline per UTC day. A finished item awaiting owner review,
  // approval or publishing does not block the next day's production.
  return !scienceJobs.some(job => {
    const createdAt = Date.parse(job.created_at || "");
    return Number.isFinite(createdAt) && createdAt >= todayStart;
  });
}

export function dailyScienceIdempotencyKey(now = new Date()) {
  return "daily-science-video-" + now.toISOString().slice(0, 10);
}
