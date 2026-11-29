/**
 * The two butler cats, drawn after the owner's own: a cream one with a green bowtie and a ginger
 * one with a red bowtie. Plain SVG text so web (as an image) and the phone (react-native-svg)
 * draw the same picture.
 */
export type ButlerCat = "cream" | "ginger";
/**
 * `asks` holds a letter, wide-eyed; `blink` and `happy` are the same cat blinking or pleased;
 * `asleep` dozes with its bowtie askew; `awake` is a sleeper woken by a tap.
 */
export type ButlerCatMood = "asks" | "blink" | "happy" | "asleep" | "awake";

interface Face {
  readonly eyes: "open" | "closed" | "happy";
  readonly brows: boolean;
  readonly mouth: "o" | "smile";
}

const FACES: Readonly<Record<ButlerCatMood, Face>> = {
  asks: { eyes: "open", brows: true, mouth: "o" },
  blink: { eyes: "closed", brows: true, mouth: "o" },
  happy: { eyes: "happy", brows: false, mouth: "smile" },
  asleep: { eyes: "closed", brows: false, mouth: "smile" },
  awake: { eyes: "open", brows: false, mouth: "smile" },
};

export const BUTLER_CATS: ReadonlyArray<ButlerCat> = ["cream", "ginger"];

interface Coat {
  readonly fur: string;
  readonly stripe: string;
  readonly iris: string;
  readonly tie: string;
  readonly blaze: boolean;
}

const COATS: Readonly<Record<ButlerCat, Coat>> = {
  cream: { fur: "#f3cda5", stripe: "#e2a96f", iris: "#d9a332", tie: "#2fbf6f", blaze: true },
  ginger: { fur: "#e88a3c", stripe: "#c96a22", iris: "#d3c64e", tie: "#c8453b", blaze: false },
};

const WHITE = "#fffaf2";
const PAPER = "#fbf8f2";
const SUIT = "#14161c";
const PUPIL = "#2a1f19";
const MUTED = "#5d5f66";

function head(coat: Coat, face: Face): string {
  const { fur } = coat;
  let svg = `<path d="M12 46C8 32 9 18 18 12C24 8 38 19 46 28Z" fill="${fur}"/><path d="M88 46C92 32 91 18 82 12C76 8 62 19 54 28Z" fill="${fur}"/>`;
  svg += `<path d="M17 40C16 31 18 23 22 20C26 19 32 25 36 30Z" fill="#f6aaa6"/><path d="M83 40C84 31 82 23 78 20C74 19 68 25 64 30Z" fill="#f6aaa6"/>`;
  svg += `<ellipse cx="50" cy="60" rx="45" ry="36" fill="${fur}"/>`;
  svg += coat.blaze
    ? `<path d="M50 34C44 34 42 48 39 60C28 63 26 84 43 90C47 91.5 53 91.5 57 90C74 84 72 63 61 60C58 48 56 34 50 34Z" fill="${WHITE}"/>`
    : `<path d="M40 30L42 37M50 27V35M60 30L58 37" stroke="${coat.stripe}" stroke-width="5.5" stroke-linecap="round" fill="none"/><ellipse cx="50" cy="83" rx="18" ry="10" fill="${WHITE}"/>`;
  svg += `<ellipse cx="18" cy="74" rx="8" ry="5" fill="#ff8f8f" opacity=".45"/><ellipse cx="82" cy="74" rx="8" ry="5" fill="#ff8f8f" opacity=".45"/>`;
  for (const x of [30, 70]) {
    if (face.eyes === "closed") {
      svg += `<path d="M${x - 8} 61Q${x} 68 ${x + 8} 61" stroke="${PUPIL}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
    } else if (face.eyes === "happy") {
      svg += `<path d="M${x - 8} 64Q${x} 53 ${x + 8} 64" stroke="${PUPIL}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
    } else {
      svg += `<ellipse cx="${x}" cy="61" rx="12" ry="12.5" fill="${coat.iris}"/>`;
      svg += `<ellipse cx="${x}" cy="62" rx="7.4" ry="8.8" fill="${PUPIL}"/>`;
      svg += `<circle cx="${x + 3.8}" cy="57" r="4.3" fill="#fff"/><circle cx="${x - 4.2}" cy="66.5" r="2" fill="#fff"/>`;
    }
    if (face.brows) {
      svg += `<path d="M${x - 9} 44Q${x} 39 ${x + 9} 44" stroke="${PUPIL}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    }
  }
  svg += `<path d="M46.5 72Q50 70 53.5 72Q52 75.5 50 75.5Q48 75.5 46.5 72Z" fill="#ef8f98"/>`;
  svg +=
    face.mouth === "o"
      ? `<ellipse cx="50" cy="81" rx="3.4" ry="3.8" fill="${PUPIL}"/>`
      : `<path d="M44 77.5Q47 81.5 50 77.5Q53 81.5 56 77.5" stroke="${PUPIL}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  return svg;
}

function bowtie(color: string, tilt: number): string {
  return `<g transform="rotate(${tilt} 50 86)"><path d="M50 86C42 77 32 74 29 78C26 82 26 90 29 94C32 98 42 95 50 86Z M50 86C58 77 68 74 71 78C74 82 74 90 71 94C68 98 58 95 50 86Z" fill="${color}"/><circle cx="50" cy="86" r="6.5" fill="${color}"/></g>`;
}

const LETTER = `<circle cx="88" cy="90" r="16" fill="${PAPER}" stroke="#14161c1a" stroke-width="1.2"/><g transform="translate(88 91) rotate(-8) scale(.68)"><rect x="-14" y="-10" width="28" height="19" rx="4" fill="#fff" stroke="${MUTED}" stroke-width="2.5"/><path d="M-14 -8L0 2L14 -8" stroke="${MUTED}" stroke-width="3" fill="none" stroke-linejoin="round"/><circle cy="4" r="4" fill="#c8453b"/></g>`;
const SNORE = `<path d="M80 12H92L80 26H92" stroke="${PAPER}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M80 12H92L80 26H92" stroke="${MUTED}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

/** One cat as a round sticker: bringing a request, or asleep with nothing to do. */
export function butlerCatSvg(cat: ButlerCat, mood: ButlerCatMood): string {
  const coat = COATS[cat];
  const clip = `butler-${cat}-${mood}`;
  const tilt = mood === "asleep" ? (cat === "cream" ? -22 : 18) : 0;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -2 112 112">` +
    `<defs><clipPath id="${clip}"><circle cx="50" cy="56" r="52"/></clipPath></defs>` +
    `<circle cx="50" cy="56" r="52" fill="${PAPER}"/>` +
    `<g clip-path="url(#${clip})">` +
    `<path d="M2 116Q4 82 30 79L50 101L70 79Q96 82 98 116Z" fill="${SUIT}"/><path d="M30 79L50 101L70 79Z" fill="${WHITE}"/>` +
    `<g transform="translate(9 4) scale(.82)">${head(coat, FACES[mood])}</g>${bowtie(coat.tie, tilt)}</g>` +
    (mood === "asleep" ? SNORE : mood === "awake" ? "" : LETTER) +
    `</svg>`
  );
}

/** Which cat brings a request: the same one every time for the same request, both over many. */
export function butlerCatFor(key: string): ButlerCat {
  let sum = 0;
  for (let index = 0; index < key.length; index += 1) sum += key.charCodeAt(index);
  return BUTLER_CATS[sum % BUTLER_CATS.length]!;
}
