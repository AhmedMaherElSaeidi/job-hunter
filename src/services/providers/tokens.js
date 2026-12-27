let counter = 0;

/** Stable id for a token row, used as the React key and to match test results. */
export const newTokenId = () =>
  globalThis.crypto?.randomUUID?.() ?? `t${Date.now().toString(36)}${(counter++).toString(36)}`;

export const newToken = (value = "") => ({ id: newTokenId(), value });

export const emptyAccount = () => ({ name: "", apiUrl: "", tokens: [newToken()], remember: false, autoSwitch: true });

/** Non-empty, de-duplicated token values of an account, in the order the user listed them. */
export const activeTokens = (account) => {
  const seen = new Set();
  return (account?.tokens || [])
    .map((t) => (t.value || "").trim())
    .filter((v) => v && !seen.has(v) && seen.add(v));
};
