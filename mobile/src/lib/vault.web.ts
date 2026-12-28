const KEY = "solara.play-wallet";

export const readSecret = async () => sessionStorage.getItem(KEY);
export const writeSecret = async (secret: string) => sessionStorage.setItem(KEY, secret);
