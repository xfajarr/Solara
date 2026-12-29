import type { NativeIntent } from "expo-router";
import { SIGNED_IN_PATH } from "@/lib/paths";

export const redirectSystemPath: NativeIntent["redirectSystemPath"] = ({ path, initial }) => {
  if (!path.includes(SIGNED_IN_PATH)) return path;
  return initial ? "/" : null;
};
