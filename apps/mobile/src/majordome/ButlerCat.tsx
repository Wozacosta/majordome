import {
  BUTLER_CATS,
  type ButlerCat,
  type ButlerCatMood,
  butlerCatFor,
  butlerCatSvg,
} from "@t3tools/shared/majordomeButlerCats";
import { View } from "react-native";
import { SvgXml } from "react-native-svg";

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

/** One of the two cats, holding a letter: shown on a request only the owner can answer. */
export function AskingButlerCat(props: { readonly requestKey: string; readonly size: number }) {
  return (
    <SvgXml
      xml={drawing(butlerCatFor(props.requestKey), "asks")}
      width={props.size}
      height={props.size}
      accessible={false}
    />
  );
}

/** Both cats asleep: shown where there is nothing to do yet. */
export function AsleepButlerCats(props: { readonly size?: number }) {
  const size = props.size ?? 64;
  return (
    <View className="flex-row justify-center gap-1" accessible={false}>
      {BUTLER_CATS.map((cat) => (
        <SvgXml key={cat} xml={drawing(cat, "asleep")} width={size} height={size} />
      ))}
    </View>
  );
}
