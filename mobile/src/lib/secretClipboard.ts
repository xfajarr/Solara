import * as Clipboard from "expo-clipboard";

const CLEAR_AFTER_MS = 60000;

let clearing: ReturnType<typeof setTimeout> | undefined;

export const SECRET_COPIED = "Copied, clears in 60 s";

export function copyPublic(text: string): Promise<boolean> {
  clearTimeout(clearing);
  return Clipboard.setStringAsync(text);
}

export async function copySecret(secret: string): Promise<boolean> {
  const copied = await Clipboard.setStringAsync(secret);
  clearTimeout(clearing);
  clearing = setTimeout(() => { Clipboard.setStringAsync("").catch(() => undefined); }, CLEAR_AFTER_MS);
  return copied;
}
