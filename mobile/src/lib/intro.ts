import AsyncStorage from "@react-native-async-storage/async-storage";

const SEEN_KEY = "solara:intro-seen";

export const introSeen = (): Promise<boolean> => AsyncStorage.getItem(SEEN_KEY).then((value) => value !== null).catch(() => false);

export const markIntroSeen = (): Promise<void> => AsyncStorage.setItem(SEEN_KEY, "1").catch(() => undefined);
