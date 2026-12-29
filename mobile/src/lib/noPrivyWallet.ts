import type { PrivyWallet } from "@/hooks/usePrivyWallet";

const nothing = async () => undefined;

export const noPrivyWallet = (notice: string): PrivyWallet => ({
  status: "none",
  notice,
  signedIn: false,
  sentTo: null,
  address: null,
  account: { status: "idle", data: undefined, reload: () => undefined },
  busy: false,
  problem: "",
  clearProblem: () => undefined,
  reload: () => undefined,
  sendCode: nothing,
  changeEmail: () => undefined,
  login: nothing,
  loginWithGoogle: nothing,
  createWallet: nothing,
  logout: nothing,
  sign: async () => { throw new Error("There is no wallet to sign with"); }
});
