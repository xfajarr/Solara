import { useState } from "react";
import type { ReactNode } from "react";

export function Stage({ labelledBy, wide = false, children }: { labelledBy: string; wide?: boolean; children: ReactNode }) {
  const [go] = useState(() => (typeof document === "undefined" ? undefined : document.documentElement.dataset.go));
  return <section className={wide ? "stage stage--wide" : "stage"} data-go={go} aria-labelledby={labelledBy}>{children}</section>;
}
