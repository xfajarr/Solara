export function cached<T>(load: () => Promise<T>, freshMs: number) {
  let value: { at: number; data: T } | null = null;
  let pending: Promise<{ at: number; data: T }> | null = null;
  return async (): Promise<{ at: number; data: T }> => {
    if (value && Date.now() - value.at < freshMs) return value;
    pending ||= load().then((data) => (value = { at: Date.now(), data })).finally(() => { pending = null; });
    try {
      return await pending;
    } catch (error) {
      if (value) return value;
      throw error;
    }
  };
}
