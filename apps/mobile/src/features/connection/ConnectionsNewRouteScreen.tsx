import { errorDisplayMessage } from "@t3tools/client-runtime/errors";
import { T, useGT } from "gt-react-native";
import { AppActivityIndicator } from "../../components/ui/AppActivityIndicator";
import { Button } from "../../components/ui/Button";
import { ListRow } from "../../components/ui/ListRow";
import * as Dialog from "../../components/ui/Dialog";
import { ScreenScrollView as ScrollView } from "../../components/ui/ScreenScrollView";
import { useAuth } from "@clerk/expo";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import {
  StackActions,
  useIsFocused,
  useNavigation,
  type StaticScreenProps,
} from "@react-navigation/native";
import type { EnvironmentId } from "@t3tools/contracts";
import { useAtomValue } from "@effect/atom-react";
import { useRef, useState } from "react";
import {
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  type TextInputInstance,
  View,
} from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cn } from "../../lib/cn";
import { useUniwindTheme } from "../../lib/useUniwindTheme";
import { useAppearancePreferences } from "../settings/appearance/AppearancePreferencesProvider";
import { SettingsScreen } from "../settings/components/SettingsScreen";
import { AppText as Text, AppTextInput, type AppTextInputProps } from "../../components/ui/AppText";
import { FrostedCutout } from "../../components/ui/FrostedCutout";
import { buildPairingUrl, extractPairingUrlFromQrPayload, parsePairingUrl } from "./pairing";
import { useRemoteConnections } from "../../state/use-remote-environment-registry";
import { SymbolView } from "../../components/ui/AppSymbol";
import { hasAccountPublicConfig, hasCloudPublicConfig } from "../cloud/publicConfig";
import { CloudEnvironmentRows } from "./CloudEnvironmentRows";
import { autoConnectReport, devAutoConnectAttemptAtom } from "./devAutoConnect";
import { linkedEnvironmentPrefillAtom } from "./linkedEnvironmentPrefill";
import { splitEnvironmentSections } from "./environmentSections";
import { leaveSettingsPage } from "../settings/settings-navigation";
import { workspaceHasColumns } from "../layout/workspace/workspace-selection-store";
import { m } from "../../i18n/messages";
import { isMajordome } from "../../majordome/env";
import {
  connectErrorForOwner,
  MAJORDOME_CODE_REFUSED,
  MAJORDOME_CONNECT,
  MAJORDOME_SERVER,
} from "../../majordome/connectWording";
import { pairingCodeRefused } from "../../majordome/connectionState";
import { serverOfferAtom } from "../../majordome/serverOffer";
import { MAJORDOME_SETTINGS_LABELS } from "../../majordome/settingsRows";

type ConnectionsNewRouteParams = {
  readonly mode?: string;
  readonly pairingUrl?: string;
  readonly autoConnect?: string;
  readonly routeFor?: EnvironmentId;
  /** A linked machine this app chose to pair with; its details come from app state, never the link. */
  readonly linked?: string;
};

export function ConnectionsNewRouteScreen({
  route,
}: StaticScreenProps<ConnectionsNewRouteParams | undefined>) {
  const params = route.params ?? {};
  // Dev-only prefill prevents production links from supplying an attacker-chosen host and token.
  // Majordome fills the form from a link in released builds too: its phone code is such a link.
  // The owner still reads the address and presses Connect; only dev builds pair from a link.
  const routePairingUrl = __DEV__ || isMajordome ? (params.pairingUrl?.trim() ?? "") : "";
  const known = useAtomValue(linkedEnvironmentPrefillAtom);
  const linked = known !== null && known.environmentId === params.linked ? known : null;
  // A new prefill link replaces whatever the form held.
  return (
    <PairingForm
      key={`${routePairingUrl}:${linked?.environmentId ?? ""}`}
      routePairingUrl={routePairingUrl}
      routeFor={params.routeFor ?? linked?.environmentId}
      linked={linked}
    />
  );
}

function PairingForm({
  routePairingUrl,
  routeFor,
  linked,
}: {
  readonly routePairingUrl: string;
  readonly routeFor: EnvironmentId | undefined;
  readonly linked: { readonly label: string; readonly host: string | null } | null;
}) {
  const gt = useGT();
  const { connectionPairingUrl, onChangeConnectionPairingUrl, onConnectPress } =
    useRemoteConnections();
  const navigation = useNavigation();
  const serverOffer = useAtomValue(serverOfferAtom);
  const insets = useSafeAreaInsets();
  const [initialPairing] = useState(() => parsePairingUrl(routePairingUrl || connectionPairingUrl));
  const [hostInput, setHostInput] = useState(linked?.host ?? initialPairing.host);
  const [codeInput, setCodeInput] = useState(initialPairing.code);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // The user's own edit or submit dismisses the dev auto-connect report.
  const [ownAttempt, setOwnAttempt] = useState(false);
  const autoConnect = autoConnectReport(
    useAtomValue(devAutoConnectAttemptAtom),
    routePairingUrl,
    ownAttempt,
  );
  const connecting = isSubmitting || autoConnect.connecting;
  const rawConnectionError = submitError ?? autoConnect.error;
  const pairingConnectionError =
    isMajordome && rawConnectionError !== null
      ? connectErrorForOwner(rawConnectionError)
      : rawConnectionError;
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const screenFocused = useIsFocused();
  const [scannerLocked, setScannerLocked] = useState(false);
  // A good scan parks the camera so it can't re-read the code over later edits.
  const [scanComplete, setScanComplete] = useState(false);

  const headerIconColor = useUniwindTheme()["--color-icon"];
  const codeInputRef = useRef<TextInputInstance>(null);

  const connectDisabled = connecting || hostInput.trim().length === 0;
  // A code scanned outside the app arrives as a link: the owner only has to say yes, so the
  // camera and the fields stay away until they ask for them.
  const [confirmingLink, setConfirmingLink] = useState(
    isMajordome && initialPairing.host !== "" && initialPairing.code !== "",
  );

  const clearError = () => {
    setSubmitError(null);
    setOwnAttempt(true);
  };

  const handleHostChange = (value: string) => {
    const pairing = parsePairingUrl(value);
    if (pairing.code) {
      setHostInput(pairing.host);
      setCodeInput(pairing.code);
    } else {
      setHostInput(value);
    }
    clearError();
  };

  const handleCodeChange = (value: string) => {
    setCodeInput(value);
    clearError();
  };

  const handleScanPress = async () => {
    const permission = await requestCameraPermission();
    if (permission.granted) {
      setScanComplete(false);
      return;
    }
    if (permission.canAskAgain) return;
    Dialog.alert(
      isMajordome ? MAJORDOME_CONNECT.cameraDeniedTitle : gt("Camera access needed"),
      isMajordome
        ? MAJORDOME_CONNECT.cameraDenied
        : gt("Camera access was denied for this app. Open Settings to enable it."),
      [
        { text: gt("Cancel"), style: "cancel" },
        { text: gt("Open Settings"), onPress: () => void Linking.openSettings() },
      ],
    );
  };

  const handleQrScan = ({ data }: { readonly data: string }) => {
    if (scannerLocked) {
      return;
    }

    setScannerLocked(true);

    const rejectScan = (error: unknown) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Dialog.alert(
        isMajordome ? MAJORDOME_CONNECT.wrongCodeTitle : gt("Invalid QR code"),
        isMajordome
          ? MAJORDOME_CONNECT.wrongCode
          : error instanceof Error
            ? (errorDisplayMessage(error, m) ?? error.message)
            : gt("Scanned QR code was not recognized."),
      );
      setTimeout(() => {
        setScannerLocked(false);
      }, 600);
    };

    let scanned: { pairingUrl: string; host: string; code: string };
    try {
      const pairingUrl = extractPairingUrlFromQrPayload(data);
      scanned = { pairingUrl, ...parsePairingUrl(pairingUrl) };
    } catch (error) {
      rejectScan(error);
      return;
    }
    const { pairingUrl, host, code } = scanned;
    // Any QR code parses as an address; only one carrying a code is Majordome's.
    if (isMajordome && (host === "" || code === "")) {
      rejectScan(null);
      return;
    }
    setHostInput(host);
    setCodeInput(code);
    onChangeConnectionPairingUrl(pairingUrl);
    setScanComplete(true);
    setScannerLocked(false);
    // The owner scanned their own computer's code: nothing is left for them to confirm.
    if (isMajordome) void handleSubmit(buildPairingUrl(host, code));
  };

  const handleSubmit = async (scannedPairingUrl?: string) => {
    const pairingUrl = scannedPairingUrl ?? buildPairingUrl(hostInput, codeInput);
    setOwnAttempt(true);
    setSubmitError(null);
    setIsSubmitting(true);
    onChangeConnectionPairingUrl(pairingUrl);
    const outcome = await onConnectPress(pairingUrl, routeFor);
    setIsSubmitting(false);
    setSubmitError(
      isMajordome && pairingCodeRefused(outcome.failure)
        ? m(MAJORDOME_CODE_REFUSED)
        : outcome.error,
    );
    void Haptics.notificationAsync(
      outcome.ok
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Error,
    );
    if (outcome.ok) {
      // Replacing with Home would nest it inside any sheet below; return to the opener.
      if (!navigation.canGoBack()) {
        navigation.dispatch(StackActions.replace("Home"));
      } else {
        // Added from the Settings list, the new environment shows on Environments.
        leaveSettingsPage(navigation, workspaceHasColumns(), "SettingsEnvironments");
      }
    }
  };

  return (
    <SettingsScreen
      title={
        isMajordome
          ? MAJORDOME_SETTINGS_LABELS.SettingsEnvironmentNew
          : linked
            ? gt("Connect to {environment}", { environment: linked.label })
            : gt("Add environment")
      }
      actions={[
        {
          accessibilityLabel: connecting
            ? gt("Connecting", { $context: "connection status" })
            : isMajordome
              ? MAJORDOME_CONNECT.confirmButton
              : gt("Add environment"),
          loading: connecting,
          icon: "checkmark",
          tintColor: headerIconColor,
          disabled: connectDisabled,
          onPress: () => {
            void handleSubmit();
          },
        },
      ]}
    >
      <ScrollView
        nestedScrollEnabled
        contentInsetAdjustmentBehavior="automatic"
        // The fields sit under the scan card, where the keyboard would cover them.
        automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 4,
          paddingBottom: Math.max(insets.bottom, 18) + 18,
        }}
      >
        {confirmingLink ? (
          <View className="gap-4 px-1 pt-2">
            <View className="gap-2 rounded-[26px] border-continuous bg-grouped-card p-5">
              <Text className="text-sm text-foreground-muted">
                {MAJORDOME_CONNECT.confirmHeading}
              </Text>
              <Text selectable className="text-xl font-t3-bold text-foreground">
                {hostInput.replace(/^https?:\/\//, "")}
              </Text>
              <Text
                accessibilityLiveRegion="polite"
                className={cn(
                  "text-sm leading-normal",
                  pairingConnectionError ? "text-danger-foreground" : "text-foreground-muted",
                )}
              >
                {pairingConnectionError ?? MAJORDOME_CONNECT.confirmHelp}
              </Text>
            </View>
            <Button
              label={MAJORDOME_CONNECT.confirmButton}
              fullWidth
              tone="primary"
              loading={connecting}
              onPress={() => {
                void handleSubmit();
              }}
            />
            <Button
              label={MAJORDOME_CONNECT.confirmOther}
              tone="text"
              fullWidth
              disabled={connecting}
              onPress={() => setConfirmingLink(false)}
            />
          </View>
        ) : (
          <View collapsable={false} className="gap-6.5">
            {isMajordome && hasAccountPublicConfig() ? (
              <View className="overflow-hidden rounded-[26px] border-continuous">
                <ListRow
                  label={MAJORDOME_CONNECT.accountLabel}
                  description={MAJORDOME_CONNECT.accountDescription}
                  onPress={() => navigation.navigate("SettingsAccount")}
                />
              </View>
            ) : null}
            <PairingScanCard
              cameraActive={
                cameraPermission?.granted === true && screenFocused && !scanComplete && !connecting
              }
              connecting={connecting}
              onScan={handleQrScan}
              onScanPress={() => {
                void handleScanPress();
              }}
            />

            <View collapsable={false} className="gap-2">
              <Text className="px-4 text-sm font-t3-medium text-foreground-muted">
                {isMajordome ? MAJORDOME_CONNECT.typeItHeading : <T>Or enter it</T>}
              </Text>
              <View
                collapsable={false}
                className={cn(
                  "overflow-hidden rounded-[26px] border-continuous border bg-grouped-card",
                  pairingConnectionError ? "border-danger-foreground" : "border-transparent",
                )}
              >
                <PairingInputRow
                  label={gt("Address")}
                  keyboardType="url"
                  textContentType="URL"
                  placeholder={
                    isMajordome ? MAJORDOME_CONNECT.addressPlaceholder : "192.168.1.100:3773"
                  }
                  returnKeyType="next"
                  submitBehavior="submit"
                  value={hostInput}
                  onChangeText={handleHostChange}
                  onSubmitEditing={() => codeInputRef.current?.focus()}
                />
                <View className="ml-4 border-t border-border-subtle" />
                <PairingInputRow
                  ref={codeInputRef}
                  label={gt("Code", { $context: "pairing code field" })}
                  placeholder={isMajordome ? MAJORDOME_CONNECT.codePlaceholder : gt("Pairing code")}
                  returnKeyType="go"
                  value={codeInput}
                  onChangeText={handleCodeChange}
                  onSubmitEditing={() => {
                    if (!connectDisabled) void handleSubmit();
                  }}
                />
              </View>
              <Text
                accessibilityLiveRegion="polite"
                className={cn(
                  "px-4 text-sm leading-normal",
                  pairingConnectionError ? "text-danger-foreground" : "text-foreground-muted",
                )}
              >
                {pairingConnectionError ??
                  (isMajordome
                    ? routePairingUrl !== ""
                      ? MAJORDOME_CONNECT.fromLinkHelp
                      : MAJORDOME_CONNECT.typeItHelp
                    : linked
                      ? gt(
                          "Create a pairing code on {environment}, in its Settings → Sharing & access or with `t3 auth pairing create`, and enter it here.",
                          { environment: linked.label },
                        )
                      : gt(
                          "For machines on your local network or tailnet. The machine keeps its own provider credentials.",
                        ))}
              </Text>
              {/* The tick in the header is easy to miss; typed in full, the way on is a button. */}
              {isMajordome && hostInput.trim() !== "" && codeInput.trim() !== "" ? (
                <Button
                  label={MAJORDOME_CONNECT.confirmButton}
                  fullWidth
                  tone="primary"
                  loading={connecting}
                  onPress={() => {
                    void handleSubmit();
                  }}
                />
              ) : null}
            </View>

            {isMajordome ? (
              <View className="overflow-hidden rounded-[26px] border-continuous">
                <ListRow
                  label={
                    serverOffer === null ? MAJORDOME_CONNECT.hostedLabel : MAJORDOME_SERVER.getLabel
                  }
                  description={
                    serverOffer === null
                      ? MAJORDOME_CONNECT.hostedDescription
                      : MAJORDOME_SERVER.getDescription
                  }
                  onPress={() =>
                    navigation.navigate(
                      serverOffer === null ? "SettingsAccount" : "SettingsHostedSignup",
                    )
                  }
                />
              </View>
            ) : null}

            {hasCloudPublicConfig() ? <T3ConnectSection /> : null}
          </View>
        )}
      </ScrollView>
    </SettingsScreen>
  );
}

// Majordome's caption says where the code is, over three lines.
const SCAN_CARD_HEIGHT = isMajordome ? 276 : 250;
const SCAN_RETICLE_SIZE = 150;
const SCAN_RETICLE_TOP = 36;
const SCAN_RETICLE_RADIUS = 28;

function PairingScanCard(props: {
  readonly cameraActive: boolean;
  /** A code was read or typed and the computer has not answered yet. */
  readonly connecting: boolean;
  readonly onScan: (result: { readonly data: string }) => void;
  readonly onScanPress: () => void;
}) {
  const gt = useGT();
  const light = useAppearancePreferences().themeAppearance === "light";
  const idle = !props.cameraActive && !props.connecting;
  return (
    <Pressable
      accessibilityRole={idle ? "button" : undefined}
      accessibilityLabel={idle ? gt("Scan QR code") : undefined}
      disabled={!idle}
      onPress={props.onScanPress}
      className={cn(
        "overflow-hidden rounded-[26px] border-continuous",
        light ? "bg-white" : "bg-black",
      )}
      style={{ height: SCAN_CARD_HEIGHT }}
    >
      <Svg accessibilityElementsHidden height="100%" style={StyleSheet.absoluteFill} width="100%">
        <Defs>
          <RadialGradient id="pairing-scan-backdrop" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={light ? "#f4f4f5" : "#2e2e2e"} />
            <Stop offset="100%" stopColor={light ? "#d9d9dc" : "#0e0e0e"} />
          </RadialGradient>
        </Defs>
        <Rect fill="url(#pairing-scan-backdrop)" height="100%" width="100%" />
      </Svg>

      {props.cameraActive ? (
        <>
          <CameraView
            active
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onBarcodeScanned={props.onScan}
            style={StyleSheet.absoluteFill}
          />
          <FrostedCutout
            cutoutTop={SCAN_RETICLE_TOP}
            cutoutWidth={SCAN_RETICLE_SIZE}
            cutoutHeight={SCAN_RETICLE_SIZE}
            cutoutRadius={SCAN_RETICLE_RADIUS}
            appearance={light ? "light" : "dark"}
          />
        </>
      ) : null}

      <View
        pointerEvents="none"
        className="absolute inset-x-0 items-center gap-3.5"
        style={{ top: SCAN_RETICLE_TOP }}
      >
        <View
          className={cn(
            "items-center justify-center gap-2 border-continuous border-[3px]",
            light ? "border-black/70" : "border-white/80",
          )}
          style={{
            borderRadius: SCAN_RETICLE_RADIUS,
            height: SCAN_RETICLE_SIZE,
            width: SCAN_RETICLE_SIZE,
          }}
        >
          {props.connecting ? (
            <>
              <AppActivityIndicator color={light ? "#00000099" : "#ffffffb3"} />
              <Text
                accessibilityLiveRegion="polite"
                className={cn(
                  "px-2 text-center font-t3-medium text-sm",
                  light ? "text-black/70" : "text-white/80",
                )}
              >
                {isMajordome
                  ? MAJORDOME_CONNECT.connecting
                  : gt("Connecting", { $context: "connection status" })}
              </Text>
            </>
          ) : props.cameraActive ? null : (
            <>
              <SymbolView
                name="qrcode.viewfinder"
                size={44}
                tintColorClassName={light ? "accent-black/60" : "accent-white/70"}
                type="monochrome"
                weight="light"
              />
              <Text
                className={cn("font-t3-medium text-sm", light ? "text-black/70" : "text-white/80")}
              >
                <T>Tap to scan</T>
              </Text>
            </>
          )}
        </View>
        <Text
          className={cn(
            "text-center text-sm",
            isMajordome && "px-5",
            light ? "text-black/70" : "text-white/80",
          )}
        >
          {isMajordome
            ? MAJORDOME_CONNECT.scanCaption
            : gt("Scan the code from {command} or desktop Connections settings", {
                command: "t3 pair",
              })}
        </Text>
      </View>
    </Pressable>
  );
}

function T3ConnectSection() {
  const gt = useGT();
  const { isLoaded, isSignedIn } = useAuth({ treatPendingAsSignedOut: false });
  const navigation = useNavigation();
  const { connectedEnvironments, onSetEnvironmentEnabled, onRemoveEnvironmentPress } =
    useRemoteConnections();
  const { connectedCloudEnvironments } = splitEnvironmentSections({
    connectedEnvironments,
    cloudEnvironments: null,
  });

  return (
    <View collapsable={false} className="gap-2">
      <Text className="px-4 text-sm font-t3-medium text-foreground-muted">
        <T>Or use the managed relay</T>
      </Text>
      {isSignedIn ? (
        <CloudEnvironmentRows
          connectedCloudEnvironments={connectedCloudEnvironments}
          onSetEnvironmentEnabled={onSetEnvironmentEnabled}
          onRemoveEnvironment={onRemoveEnvironmentPress}
          showHeader={false}
        />
      ) : (
        <ListRow
          label={gt("Sign in to {product}", { product: "T3 Connect" })}
          description={gt("Reach your machines from anywhere, no network setup.")}
          disabled={!isLoaded}
          onPress={() => navigation.navigate("SettingsAuth")}
        />
      )}
    </View>
  );
}

function PairingInputRow({
  label,
  ...inputProps
}: Omit<AppTextInputProps, "accessibilityLabel" | "className" | "autoComplete" | "spellCheck"> & {
  readonly label: string;
}) {
  return (
    <View collapsable={false} className="min-h-[48px] flex-row items-center gap-3 px-4">
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="w-20 text-base leading-[23px] text-foreground-muted"
      >
        {label}
      </Text>
      <AppTextInput
        {...inputProps}
        accessibilityLabel={label}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect={false}
        spellCheck={false}
        textAlignVertical="center"
        className="min-h-[48px] flex-1 self-stretch rounded-none border-0 bg-transparent p-0 text-base leading-[23px]"
      />
    </View>
  );
}
