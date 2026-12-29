export const WEB_ORIGIN = "https://solara.xfajarr-web3.workers.dev";
export const API_ORIGIN = "https://solara-api.xfajarr-web3.workers.dev";
export const PRIVY_APP_ID = process.env.EXPO_PUBLIC_PRIVY_APP_ID ?? "";
export const PRIVY_CLIENT_ID = process.env.EXPO_PUBLIC_PRIVY_CLIENT_ID ?? "";
export const PRIVY_READY = Boolean(PRIVY_APP_ID && PRIVY_CLIENT_ID);
