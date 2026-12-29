import { PrivyProvider } from "@privy-io/expo";
import type { ReactNode } from "react";
import { PRIVY_APP_ID, PRIVY_CLIENT_ID, PRIVY_READY } from "@/config";

export function PrivyRoot({ children }: { children: ReactNode }) {
  if (!PRIVY_READY) return children;
  return <PrivyProvider appId={PRIVY_APP_ID} clientId={PRIVY_CLIENT_ID}>{children}</PrivyProvider>;
}
