import type { ExpoConfig } from "expo/config";

import { BRAND_ASSET_PATHS } from "../../../scripts/lib/brand-assets.ts";

// Upstream's config keeps upstream's identity so merges stay clean; this turns the finished
// config into Majordome's, URL scheme included: with both apps on one phone, a link must open
// the one it was made for.
const UPSTREAM_BUNDLE_ID = "com.t3tools.t3code";
const MAJORDOME_BUNDLE_ID = "io.github.wozacosta.majordome.ios";
const MAJORDOME_APPLE_TEAM_ID = "5RDKJ8PDGZ";
// Majordome's project at expo.dev, which serves the app's over-the-air updates.
const MAJORDOME_EXPO_OWNER = "majordome-app";
const MAJORDOME_EXPO_PROJECT_ID = "6c8fe492-5c82-401f-83e5-f05bec352fa8";
// The Google Play build has its own channel (scripts/majordome-android-apk.sh --play): the app
// reads it from the binary to know it may not sell on the web, which no update can change.
const MAJORDOME_UPDATE_CHANNEL = process.env.MAJORDOME_UPDATE_CHANNEL ?? "production";
// The Android name has no platform in it; the suffix a variant adds (.dev, .preview) stays.
const androidPackage = (iosBundleId: string) => iosBundleId.replace(".ios", "");

// Every variant wears the cloche; upstream's dev and nightly icons are upstream's logo.
const ICONS = [
  [BRAND_ASSET_PATHS.developmentIosIconPng, BRAND_ASSET_PATHS.productionIosIconPng],
  [BRAND_ASSET_PATHS.nightlyIosIconPng, BRAND_ASSET_PATHS.productionIosIconPng],
] as const;

// The launch screen shows the cloche alone: the app icon there is a dark square on white.
const SPLASH = {
  light: "./assets/majordome-splash-light.png",
  dark: "./assets/majordome-splash-dark.png",
};

// Upstream's widgets show a coding agent's activity and plan usage, and its Live Activities
// arrive through upstream's relay, which Majordome does not run. Leaving the plugins out leaves
// the extension target out of the build, as upstream's own Personal Team builds already do.
const UPSTREAM_WIDGET_PLUGINS = ["expo-widgets", "./plugins/withWidgetLogoAsset.cjs"];

function withoutUpstreamWidgets(plugins: ExpoConfig["plugins"]): ExpoConfig["plugins"] {
  return plugins?.filter((plugin) => {
    const name = Array.isArray(plugin) ? plugin[0] : plugin;
    return typeof name !== "string" || !UPSTREAM_WIDGET_PLUGINS.includes(name);
  });
}

function withMajordomeSplash(plugins: ExpoConfig["plugins"]): ExpoConfig["plugins"] {
  return plugins?.map((plugin) => {
    if (!Array.isArray(plugin) || plugin[0] !== "expo-splash-screen") return plugin;
    const options = (plugin[1] ?? {}) as { readonly dark?: object };
    return [
      plugin[0],
      {
        ...options,
        image: SPLASH.light,
        imageWidth: 132,
        dark: { ...options.dark, image: SPLASH.dark },
      },
    ];
  });
}

// Rendered by `vp run icons:export`. Android masks and tints these, so they are the cloche on a
// clear canvas; upstream's are upstream's logo.
const ANDROID_ICON_BACKGROUND = "#14161c";
const ANDROID_ASSETS = [
  ["./assets/android-icon-foreground.png", "./assets/majordome-android-foreground.png"],
  ["./assets/android-icon-mark.png", "./assets/majordome-android-monochrome.png"],
  ["./assets/android-notification-icon.png", "./assets/majordome-android-notification.png"],
] as const;

function withMajordomeAndroidPlugins(plugins: ExpoConfig["plugins"]): ExpoConfig["plugins"] {
  return plugins?.map((plugin) => {
    if (!Array.isArray(plugin)) return plugin;
    const [name, options] = plugin;
    if (name === "expo-splash-screen") {
      return [
        name,
        {
          ...options,
          android: {
            image: "./assets/majordome-android-splash-light.png",
            imageWidth: 288,
            dark: { image: "./assets/majordome-android-splash-dark.png" },
          },
        },
      ];
    }
    if (name === "expo-notifications") return [name, { ...options, color: "#3ddc84" }];
    if (name === "expo-quick-actions") {
      const foregroundImage = options?.androidIcons?.shortcut_icon?.foregroundImage;
      return [
        name,
        {
          ...options,
          androidIcons: {
            shortcut_icon: { foregroundImage, backgroundColor: ANDROID_ICON_BACKGROUND },
          },
        },
      ];
    }
    return plugin;
  });
}

// One sentence for both uses of the camera: upstream's only names the pairing code.
const CAMERA_USE =
  "Majordome uses the camera to scan a pairing code and to take a photo you add to a chat.";

function withMajordomeCameraUse(plugins: ExpoConfig["plugins"]): ExpoConfig["plugins"] {
  return plugins?.map((plugin) =>
    Array.isArray(plugin) && plugin[0] === "expo-camera"
      ? [plugin[0], { ...plugin[1], cameraPermission: CAMERA_USE }]
      : plugin,
  );
}

const majordomeScheme = (scheme: string) => scheme.replace(/^t3code/, "majordome");

export function withMajordomeIdentity(config: ExpoConfig): ExpoConfig {
  const renamed = JSON.parse(
    [...ICONS, ...ANDROID_ASSETS]
      .reduce(
        (text, [upstream, majordome]) => text.replaceAll(upstream, majordome),
        JSON.stringify(config),
      )
      .replaceAll(UPSTREAM_BUNDLE_ID, MAJORDOME_BUNDLE_ID)
      .replaceAll("T3 Code", "Majordome"),
  ) as ExpoConfig;
  const { eas: _eas, ...extra } = renamed.extra ?? {};
  const { owner: _owner, ...rest } = renamed;
  return {
    ...rest,
    slug: "majordome",
    plugins: [
      ...(withMajordomeAndroidPlugins(
        withMajordomeCameraUse(withoutUpstreamWidgets(withMajordomeSplash(renamed.plugins))),
      ) ?? []),
      "./plugins/withMajordomeAndroidSigning.cjs",
    ],
    ...(renamed.scheme === undefined
      ? {}
      : {
          scheme: Array.isArray(renamed.scheme)
            ? renamed.scheme.map(majordomeScheme)
            : majordomeScheme(renamed.scheme),
        }),
    // The build scripts pin the runtime version to the fingerprint they took before building,
    // which an update must carry to reach that build.
    ...(process.env.MAJORDOME_RUNTIME_VERSION
      ? { runtimeVersion: process.env.MAJORDOME_RUNTIME_VERSION }
      : {}),
    // JavaScript changes reach phones from Majordome's own Expo project without a new build
    // (scripts/majordome-mobile-ship.sh). A local build names its channel in the header.
    updates: {
      ...renamed.updates,
      url: `https://u.expo.dev/${MAJORDOME_EXPO_PROJECT_ID}`,
      requestHeaders: { "expo-channel-name": MAJORDOME_UPDATE_CHANNEL },
    },
    ios: {
      ...renamed.ios,
      // Upstream's Icon Composer projects still draw upstream's logo; the PNG is the cloche.
      icon: renamed.icon,
      appleTeamId: MAJORDOME_APPLE_TEAM_ID,
      // iPhone only: an iPad build is reviewed on iPad too and needs its own screenshots.
      supportsTablet: false,
      // Upstream's domains list upstream's app. Majordome's addresses are under majord.link, whose
      // root names this app (infra/broker), so a server's pairing code opens the app.
      associatedDomains: ["applinks:*.majord.link"],
    },
    android: {
      ...renamed.android,
      ...(renamed.android?.package ? { package: androidPackage(renamed.android.package) } : {}),
      // Android only installs over an app with a lower number; the release script counts up.
      ...(process.env.MAJORDOME_ANDROID_VERSION_CODE
        ? { versionCode: Number(process.env.MAJORDOME_ANDROID_VERSION_CODE) }
        : {}),
      adaptiveIcon: {
        foregroundImage: renamed.android?.adaptiveIcon?.foregroundImage,
        monochromeImage: renamed.android?.adaptiveIcon?.monochromeImage,
        backgroundColor: ANDROID_ICON_BACKGROUND,
      },
      // Upstream's filter opens links to upstream's hosted app. A Majordome address is a
      // person's own server, and opening it in the app needs a signed release to vouch for.
      intentFilters: [],
    },
    owner: MAJORDOME_EXPO_OWNER,
    extra: {
      ...extra,
      eas: { projectId: MAJORDOME_EXPO_PROJECT_ID },
      // Android gets notifications through Google's service, which only a build made with the
      // Firebase project's file has (docs/operations/majordome-push.md). Without it the app
      // builds as before and its Notifications page says it cannot get any.
      majordomePush: { android: renamed.android?.googleServicesFile !== undefined },
    },
  };
}
