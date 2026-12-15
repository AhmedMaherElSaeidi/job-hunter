export class ProviderError extends Error {
  constructor(message, { status = 0, quota = false } = {}) {
    super(message);
    this.name = "ProviderError";
    this.status = status;
    this.quota = quota;
  }
}

/** Heuristic: HTTP 402, or 403 whose body talks about limits, credits or usage. */
export const looksLikeQuota = (status, text = "") =>
  status === 402 || (status === 403 && /limit|quota|credit|usage|exceeded/i.test(text));
