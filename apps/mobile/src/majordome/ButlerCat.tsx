import {
  BUTLER_CATS,
  type ButlerCat,
  type ButlerCatMood,
  butlerCatFor,
  butlerCatSvg,
} from "@t3tools/shared/majordomeButlerCats";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { Keyframe, useReducedMotion } from "react-native-reanimated";
import { SvgXml } from "react-native-svg";

/** How the owner answered the request a cat brought; null until they do, or when it failed. */
export type CatReaction = "accept" | "decline" | null;

const DRAWINGS = new Map<string, string>();

function drawing(cat: ButlerCat, mood: ButlerCatMood): string {
  const key = `${cat}:${mood}`;
  let xml = DRAWINGS.get(key);
  if (xml === undefined) {
    xml = butlerCatSvg(cat, mood);
    DRAWINGS.set(key, xml);
  }
  return xml;
}

// Each move plays once, when the sticker mounts; a new `key` replays it. Nothing loops.
const POP_IN = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 16 }, { scale: 0.6 }] },
  60: { opacity: 1, transform: [{ translateY: -3 }, { scale: 1.06 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
}).duration(420);

const HOP = new Keyframe({
  0: { transform: [{ translateY: 0 }, { scale: 1 }] },
  35: { transform: [{ translateY: -12 }, { scale: 1.08 }] },
  70: { transform: [{ translateY: 0 }, { scale: 0.96 }] },
  100: { transform: [{ translateY: 0 }, { scale: 1 }] },
}).duration(420);

const SHAKE = new Keyframe({
  0: { transform: [{ rotate: "0deg" }] },
  25: { transform: [{ rotate: "-10deg" }] },
  50: { transform: [{ rotate: "9deg" }] },
  75: { transform: [{ rotate: "-5deg" }] },
  100: { transform: [{ rotate: "0deg" }] },
}).duration(380);

const STRETCH = new Keyframe({
  0: { transform: [{ translateY: 0 }, { scale: 1 }] },
  40: { transform: [{ translateY: -6 }, { scale: 1.1 }] },
  100: { transform: [{ translateY: 0 }, { scale: 1 }] },
}).duration(360);

/**
 * The small vibration that goes with the owner's answer, then a pause as long as the cat's hop or
 * head shake: the card goes once the answer lands, and a local server answers before the move ends.
 */
export async function catReacts(reaction: Exclude<CatReaction, null>): Promise<void> {
  void (reaction === "accept"
    ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
  await new Promise((resolve) => setTimeout(resolve, 420));
}

/** Eyes shut for a moment every 6 to 10 seconds while `active`. */
function useBlink(active: boolean): boolean {
  const [shut, setShut] = useState(false);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- a timer closes the eyes now and then
  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const next = () => {
      timer = setTimeout(
        () => {
          setShut(true);
          timer = setTimeout(() => {
            setShut(false);
            next();
          }, 150);
        },
        6000 + Math.random() * 4000,
      );
    };
    next();
    return () => clearTimeout(timer);
  }, [active]);
  return shut && active;
}

/**
 * One of the two cats, holding a letter, on a request only the owner can answer. It pops in once,
 * blinks now and then, hops when the owner says yes and shakes its head at a no.
 */
export function AskingButlerCat(props: {
  readonly requestKey: string;
  readonly size: number;
  readonly reaction?: CatReaction;
}) {
  const reduceMotion = useReducedMotion();
  const reaction = props.reaction ?? null;
  const blinking = useBlink(reaction === null && !reduceMotion);
  const cat = butlerCatFor(props.requestKey);
  const mood: ButlerCatMood =
    reaction === "accept" ? "happy" : blinking || reaction === "decline" ? "blink" : "asks";
  const move = reaction === "accept" ? HOP : reaction === "decline" ? SHAKE : POP_IN;
  return (
    <Animated.View key={reaction ?? "asks"} entering={reduceMotion ? undefined : move}>
      <SvgXml xml={drawing(cat, mood)} width={props.size} height={props.size} accessible={false} />
    </Animated.View>
  );
}

function SleepingCat(props: { readonly cat: ButlerCat; readonly size: number }) {
  const reduceMotion = useReducedMotion();
  const [awake, setAwake] = useState(false);
  const doze = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- stops the timer that puts it back to sleep
  useEffect(() => () => clearTimeout(doze.current), []);
  const wake = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAwake(true);
    clearTimeout(doze.current);
    doze.current = setTimeout(() => setAwake(false), 2000);
  };
  return (
    <Pressable onPress={wake} accessible={false} hitSlop={6}>
      <Animated.View
        key={awake ? "awake" : "asleep"}
        entering={awake && !reduceMotion ? STRETCH : undefined}
      >
        <SvgXml
          xml={drawing(props.cat, awake ? "awake" : "asleep")}
          width={props.size}
          height={props.size}
        />
      </Animated.View>
    </Pressable>
  );
}

/**
 * The pair beside home's title, always there: both asleep while nothing needs the owner, and the
 * cat for the first chat that does awake with its letter. A tap wakes a sleeping one.
 */
export function HeaderButlerCats(props: { readonly askingKey: string | null }) {
  const asking = props.askingKey === null ? null : butlerCatFor(props.askingKey);
  return (
    <View className="flex-row items-center" accessible={false}>
      {BUTLER_CATS.map((cat) =>
        cat === asking && props.askingKey !== null ? (
          <AskingButlerCat key={cat} requestKey={props.askingKey} size={34} />
        ) : (
          <SleepingCat key={cat} cat={cat} size={34} />
        ),
      )}
    </View>
  );
}
