/**
 * Retries an async function on 429 (rate limit) errors using exponential
 * backoff with jitter.
 *
 * Why this instead of just increasing delays everywhere?
 * Free-tier rate limits are a rolling window, not a fixed pause — the
 * correct fix is "wait, then retry, waiting longer each time" rather than
 * a fixed sleep, since we don't know exactly when the window resets.
 */
/**
 * Retries an async function on 429 (rate limit) errors using exponential
 * backoff with jitter.
 *
 * Why this instead of just increasing delays everywhere?
 * Free-tier rate limits are a rolling window, not a fixed pause — the
 * correct fix is "wait, then retry, waiting longer each time" rather than
 * a fixed sleep, since we don't know exactly when the window resets.
 *
 * Why detect "daily" quota separately?
 * A per-minute (RPM) limit clears within ~60s, so retrying makes sense.
 * A per-day (RPD) limit won't clear until midnight Pacific Time — retrying
 * for a few minutes just wastes time and produces a confusing wall of
 * retry logs. We surface a clearer message for that case instead.
 */
async function withRetry(fn, { maxRetries = 6, baseDelayMs = 3000 } = {}) {
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const message = err?.message || "";
      const is429 = err?.status === 429 || message.includes("429") || message.includes("RESOURCE_EXHAUSTED");

      if (!is429) throw err;

      const looksLikeDailyQuota = /per[\s_-]?day|daily|RPD/i.test(message);
      if (looksLikeDailyQuota) {
        throw new Error(
          "Daily Gemini free-tier quota appears to be exhausted. This resets at midnight Pacific Time — retrying won't help right now. Check https://ai.dev/rate-limit for exact usage, or use a fresh API key/project."
        );
      }

      if (attempt === maxRetries) {
        throw new Error(
          `Still rate-limited after ${maxRetries} retries (~${Math.round(
            baseDelayMs * (Math.pow(2, maxRetries) - 1) / 1000
          )}s total wait). This may be a daily quota limit rather than a per-minute one — check https://ai.dev/rate-limit. Original error: ${message}`
        );
      }

      const jitter = Math.random() * 500;
      const delay = baseDelayMs * Math.pow(2, attempt) + jitter;
      console.log(
        `Rate limited (429). Retrying in ${Math.round(delay / 1000)}s... (attempt ${attempt + 1}/${maxRetries})`
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

module.exports = { withRetry };
