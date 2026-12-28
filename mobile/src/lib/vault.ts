import * as SecureStore from "expo-secure-store";

const KEY = "solara.play-wallet";
const OPTIONS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const readSecret = () => SecureStore.getItemAsync(KEY, OPTIONS);
export const writeSecret = (secret: string) => SecureStore.setItemAsync(KEY, secret, OPTIONS);
