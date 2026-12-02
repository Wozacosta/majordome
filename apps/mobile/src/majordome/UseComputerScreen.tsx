import { useAuth, useUser } from "@clerk/expo";
import { StackActions, useNavigation } from "@react-navigation/native";
import { readAccountServers } from "@t3tools/shared/majordomeAccount";
import { useState } from "react";
import { Share } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText as Text } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import { ScreenScrollView as ScrollView } from "../components/ui/ScreenScrollView";
import { hasAccountPublicConfig } from "../features/cloud/publicConfig";
import { SettingsScreen } from "../features/settings/components/SettingsScreen";
import {
  computersAddedSince,
  MAJORDOME_ACCOUNT,
  MAJORDOME_USE_COMPUTER,
  computerSteps,
} from "./connectWording";
import { Step } from "./Step";

// Fixed for a build: whether it has Majordome accounts to sign in to.
const hasAccounts = hasAccountPublicConfig();

/**
 * Getting Majordome on the computer and this phone connected to it: by the account when signed
 * in, by the computer's code otherwise.
 */
export function UseComputerScreen() {
  return hasAccounts ? <WithAccount /> : <Steps account={null} />;
}

/** Rendered only in a build with accounts: the hooks need its provider. */
function WithAccount() {
  const { isSignedIn } = useAuth({ treatPendingAsSignedOut: false });
  const { user } = useUser();
  const listed = () =>
    readAccountServers(user?.unsafeMetadata, { allowThisMachine: __DEV__ }).map(
      (server) => server.environmentId,
    );
  // What the account listed when the steps were opened, such as its server.
  const [before, setBefore] = useState<ReadonlyArray<string> | null>(null);
  if (before === null && user) setBefore(listed());
  if (!isSignedIn || !user) return <Steps account={null} />;
  return (
    <Steps
      account={{
        email: user.primaryEmailAddress?.emailAddress ?? null,
        found: async () => {
          const fresh = await user.reload().catch(() => user);
          return computersAddedSince(
            before ?? [],
            readAccountServers(fresh.unsafeMetadata, { allowThisMachine: __DEV__ }),
          );
        },
      }}
    />
  );
}

function Steps(props: {
  readonly account: {
    readonly email: string | null;
    /** Asks the account again: whether the computer is listed now. */
    readonly found: () => Promise<boolean>;
  } | null;
}) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const steps = computerSteps(props.account);
  const [checking, setChecking] = useState(false);
  const [checkedOnce, setCheckedOnce] = useState(false);
  const scan = () => navigation.dispatch(StackActions.replace("SettingsEnvironmentNew"));
  const check = async () => {
    if (props.account === null) return;
    setChecking(true);
    const found = await props.account.found();
    setChecking(false);
    setCheckedOnce(true);
    // The account page lists the computer with its Connect button.
    if (found) navigation.dispatch(StackActions.replace("SettingsAccount"));
  };
  return (
    <SettingsScreen title={MAJORDOME_USE_COMPUTER.title}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName="gap-7 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 18) + 18 }}
      >
        <Step number={1} text={steps.open}>
          <Text selectable textRole="largeTitle" className="font-t3-bold text-foreground">
            {MAJORDOME_USE_COMPUTER.site}
          </Text>
          <Button
            label={MAJORDOME_USE_COMPUTER.send}
            icon="square.and.arrow.up"
            onPress={() => void Share.share({ message: MAJORDOME_USE_COMPUTER.url })}
          />
        </Step>
        <Step number={2} text={steps.download} />
        <Step number={3} text={steps.last}>
          {steps.byAccount ? (
            <>
              {checkedOnce && !checking ? (
                <Text accessibilityLiveRegion="polite" className="text-foreground">
                  {MAJORDOME_ACCOUNT.stillNoComputer}
                </Text>
              ) : null}
              <Button
                label={checkedOnce ? MAJORDOME_ACCOUNT.checkAgain : MAJORDOME_ACCOUNT.signedIn}
                tone="primary"
                loading={checking}
                onPress={() => void check()}
              />
              <Button
                label={MAJORDOME_ACCOUNT.codeInstead}
                tone="text"
                icon="qrcode.viewfinder"
                onPress={scan}
              />
            </>
          ) : (
            <Button
              label={MAJORDOME_USE_COMPUTER.scan}
              tone="primary"
              icon="qrcode.viewfinder"
              onPress={scan}
            />
          )}
        </Step>
      </ScrollView>
    </SettingsScreen>
  );
}
