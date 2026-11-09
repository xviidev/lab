export const durations = ["1", "3", "5", "10"] as const;
export const defaultDuration = "3";
export const durationHeader = "X-Relay-Duration";

export function isDuration(value: string) {
  return durations.some((duration) => duration === value);
}
