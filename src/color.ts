/**
 * A color from a repo's name. Any change here changes the color of every
 * repo, and people on different versions would no longer see the same one.
 */

/**
 * Lightness and chroma in OKLCH, the same for every repo, so each hue looks
 * as strong as the others.
 */
const LIGHTNESS = 0.72;
const CHROMA = 0.135;

/** Where the hash starts, which decides how names spread over the hues. */
const SEED = 870157543n;

/** `#rrggbb` for a name, whose hash picks the hue. Case doesn't matter. */
export function colorFromName(name: string): string {
  return color(name, SEED, CHROMA);
}

/** The color a name had before 0.3.0. */
export function formerColorFromName(name: string): string {
  return color(name, 0n, 0.12);
}

function color(name: string, seed: bigint, chroma: number): string {
  return oklchToHex(LIGHTNESS, chroma, Number(hash(name.toLowerCase(), seed) % 360n));
}

function hash(text: string, seed: bigint): bigint {
  const u64 = (n: bigint) => BigInt.asUintN(64, n);
  // FNV-1a.
  let h = 0xcbf29ce484222325n ^ seed;
  for (const byte of new TextEncoder().encode(text)) {
    h = u64((h ^ BigInt(byte)) * 0x100000001b3n);
  }
  // FNV's low bits barely change between short names, so mix them all in
  // (splitmix64's finish), or similar names would get similar hues.
  h = u64((h ^ (h >> 30n)) * 0xbf58476d1ce4e5b9n);
  h = u64((h ^ (h >> 27n)) * 0x94d049bb133111ebn);
  return h ^ (h >> 31n);
}

/**
 * OKLCH to sRGB. A color outside what the screen can show loses chroma until
 * it fits, keeping its hue and lightness.
 */
function oklchToHex(lightness: number, chroma: number, hue: number): string {
  const radians = hue * (Math.PI / 180);
  for (; ; chroma -= 0.005) {
    const linear = oklabToLinear(
      lightness,
      chroma * Math.cos(radians),
      chroma * Math.sin(radians),
    );
    if (chroma <= 0 || linear.every((c) => c >= 0 && c <= 1)) {
      const channel = (c: number) =>
        Math.round(gamma(Math.min(Math.max(c, 0), 1)) * 255)
          .toString(16)
          .padStart(2, '0');
      return `#${linear.map(channel).join('')}`;
    }
  }
}

function oklabToLinear(l: number, a: number, b: number): number[] {
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

/** Linear light to sRGB's encoding. */
function gamma(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
}
