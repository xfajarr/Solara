let secret: string | null = null;
let record: string | null = null;

export const readDeviceSecret = async () => secret;
export const readDeviceRecord = async () => record;

export async function writeDeviceSecret(next: string): Promise<void> {
  secret = next;
}

export async function writeDeviceRecord(next: string): Promise<void> {
  record = next;
}

export async function clearDeviceVault(): Promise<void> {
  secret = null;
  record = null;
}
