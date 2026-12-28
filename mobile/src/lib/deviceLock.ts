import * as LocalAuthentication from "expo-local-authentication";

export const hasDeviceLock = async () => (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;

export async function passDeviceLock(reason: string): Promise<void> {
  if (!(await hasDeviceLock())) return;
  const { success } = await LocalAuthentication.authenticateAsync({ promptMessage: reason, disableDeviceFallback: false });
  if (!success) throw new Error("The phone was not unlocked");
}
