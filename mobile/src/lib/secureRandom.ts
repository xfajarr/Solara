const SAMPLE_BYTES = 32;

export function assertSecureRandom(): void {
  const source = globalThis.crypto;
  if (typeof source?.getRandomValues !== "function") throw new Error("This phone has no secure random source");
  const sample = source.getRandomValues(new Uint8Array(SAMPLE_BYTES));
  const again = source.getRandomValues(new Uint8Array(SAMPLE_BYTES));
  if (sample.every((byte) => byte === 0) || sample.every((byte, index) => byte === again[index])) throw new Error("This phone has no secure random source");
}
