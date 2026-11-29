import { AI_ACCOUNT_DISCLAIMER, GEMINI_RISK, MAJORDOME_TERMS_URL } from "@t3tools/shared/majordome";
import { Linking } from "react-native";

import { AppText as Text } from "../components/ui/AppText";
import * as Dialog from "../components/ui/Dialog";

function openTerms() {
  void Linking.openURL(MAJORDOME_TERMS_URL).catch(() => undefined);
}

function TermsLink() {
  return (
    <Text accessibilityRole="link" className="text-primary-text underline" onPress={openTerms}>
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

/** Under Gemini: one line, with the whole warning behind Learn more. */
export function GeminiRiskNote() {
  return (
    <Text textRole="footnote" className="px-5 pb-4 text-warning-foreground">
      {GEMINI_RISK.label}{" "}
      <Text
        accessibilityRole="button"
        className="text-primary-text underline"
        onPress={() =>
          Dialog.alert(GEMINI_RISK.title, GEMINI_RISK.body, [
            { text: "Terms", onPress: openTerms },
            { text: "OK", style: "cancel" },
          ])
        }
      >
        Learn more
      </Text>
    </Text>
  );
}
