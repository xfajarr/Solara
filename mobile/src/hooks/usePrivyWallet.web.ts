import type { PrivyWallet } from "@/hooks/usePrivyWallet";
import { noPrivyWallet } from "@/lib/noPrivyWallet";

const wallet = noPrivyWallet("Sign in on the Android app.");

export const usePrivyWallet = (): PrivyWallet => wallet;
