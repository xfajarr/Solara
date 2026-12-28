import { useEffect, useRef, useState } from "react";
import { allowCapture, blockCapture } from "@/lib/screenGuard";

export type ScreenGuard = { active: boolean; failed: boolean; retry: () => void };

export function useScreenGuard(wanted: boolean): ScreenGuard {
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const asked = useRef(false);

  useEffect(() => {
    if (!wanted && !asked.current) return;
    let live = true;
    const settle = (nextActive: boolean, nextFailed: boolean) => {
      if (!live) return;
      setActive(nextActive);
      setFailed(nextFailed);
    };
    asked.current = wanted;
    if (wanted) blockCapture().then(() => settle(true, false), () => settle(false, true));
    else allowCapture().then(() => settle(false, false), () => settle(false, false));
    return () => { live = false; };
  }, [wanted, attempt]);

  return { active, failed, retry: () => setAttempt((count) => count + 1) };
}
