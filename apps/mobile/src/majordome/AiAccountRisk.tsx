import { AI_ACCOUNT_DISCLAIMER, GEMINI_RISK, MAJORDOME_TERMS_URL } from "@t3tools/shared/majordome";
import { Linking, View } from "react-native";

import { AppText as Text } from "../components/ui/AppText";

function TermsLink() {
  return (
    <Text
      accessibilityRole="link"
      className="text-primary-text underline"
      onPress={() => void Linking.openURL(MAJORDOME_TERMS_URL).catch(() => undefined)}
    >
      Terms
    </Text>
  );
}

/** Under a list of AIs: each runs on the owner's own account, at the owner's risk. */
export function AiAccountDisclaimer() {
  return (
    <Text textRole="footnote" className="px-2 text-foreground-muted">
      {AI_ACCOUNT_DISCLAIMER} <TermsLink />
    </Text>
  );
}

/** Under Gemini: the whole warning before it is signed in, one line after. */
export function GeminiRiskNote(props: { readonly signedIn: boolean }) {
  if (props.signedIn) {
    return (
      <Text textRole="footnote" className="px-5 pb-4 text-warning-foreground">
        {GEMINI_RISK.short} <TermsLink />
      </Text>
    );
  }
  return (
    <View className="gap-1 px-5 pb-4">
      <Text textRole="footnote" className="font-t3-bold text-warning-foreground">
        {GEMINI_RISK.title}
      </Text>
      <Text textRole="footnote" className="text-warning-foreground">
        {GEMINI_RISK.body} <TermsLink />
      </Text>
    </View>
  );
}
