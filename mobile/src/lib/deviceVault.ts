import * as SecureStore from "expo-secure-store";

const SECRET = "solara.device-wallet";
const RECORD = "solara.device-wallet-record";
const OPTIONS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const readDeviceSecret = () => SecureStore.getItemAsync(SECRET, OPTIONS);
export const writeDeviceSecret = (secret: string) => SecureStore.setItemAsync(SECRET, secret, OPTIONS);
export const readDeviceRecord = () => SecureStore.getItemAsync(RECORD, OPTIONS);
export const writeDeviceRecord = (record: string) => SecureStore.setItemAsync(RECORD, record, OPTIONS);

export async function clearDeviceVault(): Promise<void> {
  await SecureStore.deleteItemAsync(SECRET, OPTIONS);
  await SecureStore.deleteItemAsync(RECORD, OPTIONS);
}
