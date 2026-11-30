import type { ImageSourcePropType } from "react-native";

export const CONTEXT_CHIP_ICON_SOURCES = {
  bot: require("../../assets/context-chip-icons/bot.png"),
  "circle-dashed": require("../../assets/context-chip-icons/circle-dashed.png"),
  film: require("../../assets/context-chip-icons/film.png"),
  "git-merge": require("../../assets/context-chip-icons/git-merge.png"),
  "git-pull-request-arrow": require("../../assets/context-chip-icons/git-pull-request-arrow.png"),
  "git-pull-request-closed": require("../../assets/context-chip-icons/git-pull-request-closed.png"),
  "git-pull-request-draft": require("../../assets/context-chip-icons/git-pull-request-draft.png"),
  image: require("../../assets/context-chip-icons/image.png"),
  "message-circle": require("../../assets/context-chip-icons/message-circle.png"),
  "messages-square": require("../../assets/context-chip-icons/messages-square.png"),
  "mouse-pointer-click": require("../../assets/context-chip-icons/mouse-pointer-click.png"),
  server: require("../../assets/context-chip-icons/server.png"),
  skill: require("../../assets/context-chip-icons/skill.png"),
  terminal: require("../../assets/context-chip-icons/terminal.png"),
} as const satisfies Readonly<Record<string, ImageSourcePropType>>;

export const PROVIDER_CHIP_ICONS: Readonly<
  Record<
    string,
    {
      readonly source: ImageSourcePropType;
      readonly tintsIcon: boolean;
      readonly accent?: string;
    }
  >
> = {
  claudeAgent: {
    source: require("../../assets/context-chip-icons/provider-claudeAgent.png"),
    tintsIcon: false,
    accent: "#D97757",
  },
  codex: {
    source: require("../../assets/context-chip-icons/provider-codex.png"),
    tintsIcon: true,
  },
  cursor: {
    source: require("../../assets/context-chip-icons/provider-cursor.png"),
    tintsIcon: true,
  },
  fx: {
    source: require("../../assets/context-chip-icons/provider-fx.png"),
    tintsIcon: true,
  },
  grok: {
    source: require("../../assets/context-chip-icons/provider-grok.png"),
    tintsIcon: true,
  },
  kiro: {
    source: require("../../assets/context-chip-icons/provider-kiro.png"),
    tintsIcon: false,
    accent: "#9046FF",
  },
  muse: {
    source: require("../../assets/context-chip-icons/provider-muse.png"),
    tintsIcon: false,
    accent: "#0081fb",
  },
  opencode: {
    source: require("../../assets/context-chip-icons/provider-opencode.png"),
    tintsIcon: true,
  },
  pi: {
    source: require("../../assets/context-chip-icons/provider-pi.png"),
    tintsIcon: true,
  },
  antigravity: {
    source: require("../../assets/antigravity.png"),
    tintsIcon: false,
    accent: "#5b87bf",
  },
};

export const TOPIC_CHIP_ICON_SOURCES = {
  hash: require("../../assets/context-chip-icons/topic-hash.png"),
  dumbbell: require("../../assets/context-chip-icons/topic-dumbbell.png"),
  footprints: require("../../assets/context-chip-icons/topic-footprints.png"),
  wallet: require("../../assets/context-chip-icons/topic-wallet.png"),
  receipt: require("../../assets/context-chip-icons/topic-receipt.png"),
  bitcoin: require("../../assets/context-chip-icons/topic-bitcoin.png"),
  plane: require("../../assets/context-chip-icons/topic-plane.png"),
  "heart-pulse": require("../../assets/context-chip-icons/topic-heart-pulse.png"),
  "book-open": require("../../assets/context-chip-icons/topic-book-open.png"),
  languages: require("../../assets/context-chip-icons/topic-languages.png"),
  briefcase: require("../../assets/context-chip-icons/topic-briefcase.png"),
  home: require("../../assets/context-chip-icons/topic-home.png"),
  utensils: require("../../assets/context-chip-icons/topic-utensils.png"),
  music: require("../../assets/context-chip-icons/topic-music.png"),
  code: require("../../assets/context-chip-icons/topic-code.png"),
  "pen-line": require("../../assets/context-chip-icons/topic-pen-line.png"),
  users: require("../../assets/context-chip-icons/topic-users.png"),
  leaf: require("../../assets/context-chip-icons/topic-leaf.png"),
  car: require("../../assets/context-chip-icons/topic-car.png"),
  lightbulb: require("../../assets/context-chip-icons/topic-lightbulb.png"),
  shirt: require("../../assets/context-chip-icons/topic-shirt.png"),
  "shopping-bag": require("../../assets/context-chip-icons/topic-shopping-bag.png"),
  film: require("../../assets/context-chip-icons/topic-film.png"),
  camera: require("../../assets/context-chip-icons/topic-camera.png"),
  palette: require("../../assets/context-chip-icons/topic-palette.png"),
  gamepad: require("../../assets/context-chip-icons/topic-gamepad.png"),
  "paw-print": require("../../assets/context-chip-icons/topic-paw-print.png"),
  atom: require("../../assets/context-chip-icons/topic-atom.png"),
  calendar: require("../../assets/context-chip-icons/topic-calendar.png"),
  gift: require("../../assets/context-chip-icons/topic-gift.png"),
  trophy: require("../../assets/context-chip-icons/topic-trophy.png"),
  newspaper: require("../../assets/context-chip-icons/topic-newspaper.png"),
  wrench: require("../../assets/context-chip-icons/topic-wrench.png"),
} as const satisfies Readonly<Record<string, ImageSourcePropType>>;
