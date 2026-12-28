import * as Clipboard from "expo-clipboard";

export const SECRET_COPIED = "Copied";
export const copyPublic = (text: string) => Clipboard.setStringAsync(text);
export const copySecret = (secret: string) => Clipboard.setStringAsync(secret);
