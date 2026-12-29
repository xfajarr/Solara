import { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";

export type Motion = Animated.Value | Animated.AnimatedInterpolation<number>;

export type Stage = { side: number; panelWidth: number; clock: Animated.Value; travel: Motion; lively: boolean };

const CLOCK_MS = 2400;
const POP_MS = 750;
const FADE_MS = 260;
const STAGGER_MS = 90;
const RISE = 24;
const SAMPLES = 24;

const STEPS = Array.from({ length: SAMPLES + 1 }, (_, index) => index / SAMPLES);

const springAt = (share: number) => {
  const seconds = (share * POP_MS) / 1000;
  return share === 1 ? 1 : 1 - Math.exp(-7 * seconds) * (Math.cos(11 * seconds) + (7 / 11) * Math.sin(11 * seconds));
};

export const startOf = (order: number) => order * STAGGER_MS;

export const pop = (clock: Animated.Value, startMs: number, from: number, to: number) => clock.interpolate({
  inputRange: STEPS.map((share) => startMs + share * POP_MS),
  outputRange: STEPS.map((share) => from + (to - from) * springAt(share)),
  extrapolate: "clamp"
});

export const rise = (clock: Animated.Value, startMs: number) => pop(clock, startMs, RISE, 0);

export const fade = (clock: Animated.Value, startMs: number) => clock.interpolate({ inputRange: [startMs, startMs + FADE_MS], outputRange: [0, 1], extrapolate: "clamp" });

export const bob = (loop: Animated.Value, reach: number) => loop.interpolate({ inputRange: STEPS, outputRange: STEPS.map((share) => reach * Math.sin(2 * Math.PI * share)) });

export const pulse = (loop: Animated.Value, rest: number, reach: number) => loop.interpolate({ inputRange: STEPS, outputRange: STEPS.map((share) => rest + ((reach - rest) * (1 - Math.cos(2 * Math.PI * share))) / 2) });

export function useClock(active: boolean, still: boolean) {
  const clock = useRef(new Animated.Value(still ? CLOCK_MS : 0)).current;

  useEffect(() => {
    if (still || !active) return;
    const run = Animated.timing(clock, { toValue: CLOCK_MS, duration: CLOCK_MS, easing: Easing.linear, useNativeDriver: true });
    run.start();
    return () => {
      run.stop();
      clock.setValue(0);
    };
  }, [active, clock, still]);

  return clock;
}

export function useLoop(periodMs: number, running: boolean) {
  const loop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!running) return;
    const run = Animated.loop(Animated.timing(loop, { toValue: 1, duration: periodMs, easing: Easing.linear, isInteraction: false, useNativeDriver: true }));
    run.start();
    return () => {
      run.stop();
      loop.setValue(0);
    };
  }, [loop, periodMs, running]);

  return loop;
}
