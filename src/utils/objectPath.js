/**
 * Immutable deep update. `path` is an array of object keys,
 * e.g. updateIn(state, ['profile', 'links', 'github'], fn).
 */
export const updateIn = (obj, [head, ...rest], fn) =>
  head === undefined ? fn(obj) : { ...obj, [head]: updateIn(obj[head], rest, fn) };
