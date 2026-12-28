import { useState } from "react";
import { SmallButton } from "@/components/SmallButton";
import { copyPublic } from "@/lib/secretClipboard";

type CopyButtonProps = { label: string; text: string; copied?: string; copy?: (text: string) => Promise<boolean> };

export function CopyButton({ label, text, copied = "Copied", copy = copyPublic }: CopyButtonProps) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const press = () => {
    copy(text).then((done) => setState(done ? "copied" : "failed"), () => setState("failed"));
  };
  return <SmallButton label={state === "copied" ? copied : state === "failed" ? "Couldn't copy" : label} onPress={press} />;
}
