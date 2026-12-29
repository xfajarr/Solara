const BUSY = new Set([408, 425, 429]);

export const unusable = (response: Response): boolean => response.status >= 500 || BUSY.has(response.status);

export async function firstUsable(bases: (string | undefined)[], ask: (base: string) => Promise<Response>): Promise<Response> {
  const known = bases.filter((base): base is string => Boolean(base)).map((base) => base.replace(/\/+$/, ""));
  for (const base of known.slice(0, -1)) {
    const response = await ask(base).catch(() => null);
    if (response && !unusable(response)) return response;
    await response?.body?.cancel();
    console.warn("Own address gave " + (response ? response.status : "no answer") + ", trying the next one");
  }
  return ask(known[known.length - 1]);
}
