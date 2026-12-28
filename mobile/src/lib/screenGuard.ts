import { allowScreenCaptureAsync, preventScreenCaptureAsync } from "expo-screen-capture";

const TAG = "solara-secret-key";

export const blockCapture = () => preventScreenCaptureAsync(TAG);
export const allowCapture = () => allowScreenCaptureAsync(TAG);
