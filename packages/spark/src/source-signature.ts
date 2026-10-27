/** Compact change key for local, serializable inputs; never used as a security digest. */
export function sourceSignature(value: unknown): string {
  let first = 2166136261,
    second = 5381;
  const text = (input: string) => {
    first = Math.imul(first ^ input.length, 16777619);
    second = Math.imul(second, 33) ^ input.length;
    for (let index = 0; index < input.length; index++) {
      const code = input.charCodeAt(index);
      first = Math.imul(first ^ code, 16777619);
      second = Math.imul(second, 33) ^ code;
    }
  };
  const visit = (input: unknown): void => {
    if (input === null) {
      text("null");
      return;
    }
    if (Array.isArray(input)) {
      text("array:" + input.length);
      input.forEach(visit);
      return;
    }
    if (typeof input === "object") {
      const record = input as Record<string, unknown>;
      const keys = Object.keys(record).sort();
      text("object:" + keys.length);
      keys.forEach((key) => {
        text(key);
        visit(record[key]);
      });
      return;
    }
    text(typeof input);
    text(String(input));
  };
  visit(value);
  return (
    "source-v1:" +
    (first >>> 0).toString(16) +
    ":" +
    (second >>> 0).toString(16)
  );
}
