import { LinearTransition, ReduceMotion } from "react-native-reanimated";

/** Rows go straight to their place: while a list opens, they only move because it measures them. */
export const THREAD_LIST_ROW_NO_LAYOUT = LinearTransition.reduceMotion(ReduceMotion.Always);

export const THREAD_LIST_ROW_LAYOUT = LinearTransition.duration(180).reduceMotion(
  ReduceMotion.System,
);
