import { setStringAsync } from "expo-clipboard";
import { useState } from "react";
import { SmallButton } from "@/components/SmallButton";

export function CopyButton({ label, text }: { label: string; text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const press = () => {
    setStringAsync(text).then((done) => setState(done ? "copied" : "failed"), () => setState("failed"));
  };
  return <SmallButton label={state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : label} onPress={press} />;
}
