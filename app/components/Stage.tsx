import { useState } from "react";
import type { ReactNode } from "react";

export function Stage({ labelledBy, children }: { labelledBy: string; children: ReactNode }) {
  const [go] = useState(() => (typeof document === "undefined" ? undefined : document.documentElement.dataset.go));
  return <section className="stage" data-go={go} aria-labelledby={labelledBy}>{children}</section>;
}
