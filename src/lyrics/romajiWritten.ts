// "Romaji as written": Spicy Lyrics' Japanese romanization
// (vendor/spicy-lyrics/src/utils/Lyrics/RomanizeJapaneseLine.ts), copied over.
// Spicy Lyrics is AGPL-3.0, see src/vendor/objpack.ts.
//
// The spelling romanized lyric pages use: long vowels as written (kyou,
// toukyou, koohii), particles as said (wa, e, wo), endings kept on their word
// (yonde ita), gaps between words even where the syllables are joined, and a
// capital at the start of the line.
//
// Spicy reads each line with kuromoji itself; here the line's tokens come from
// the same dictionary through electron/readings.cjs (or the Tauri backend), as
// for applyReadings in romanize.ts. Everything after that is Spicy's.
import type { LyricLine } from "./lyrics";
import type { ReadingToken } from "./romanize.ts";
import { kanaToRomaji as KanaToRomaji } from "../vendor/kuroshiro-util.ts";

type Token = {
  surface: string;
  /** Katakana as written, with particles as said. */
  reading: string;
  pos: string;
  posDetail: string;
  /** UTF-16 offset in the line. */
  start: number;
};

const MACRONS: Record<string, string> = { ā: "aa", ī: "ii", ū: "uu", ē: "ee", ō: "oo" };

/** Hepburn, with ー written as the vowel again (コーヒー → koohii). */
const romanize = (kana: string): string =>
  (KanaToRomaji(kana, "hepburn") as string).trim().replace(/[āīūēō]/g, (c) => MACRONS[c] ?? c);

const isKanaChar = (c: string) => c >= "぀" && c <= "ヿ";
const isKanji = (c: string) =>
  (c >= "一" && c <= "鿏") || (c >= "豈" && c <= "﫿") || (c >= "㐀" && c <= "䶿") || c === "々";
const isJapaneseChar = (c: string) => isKanaChar(c) || isKanji(c);
const hasJapanese = (s: string) => [...s].some(isJapaneseChar);
const toKatakana = (s: string) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

/** The particles that aren't said as written. */
const PARTICLES: Record<string, string> = { は: "ワ", へ: "エ", を: "ヲ" };

const known = (value: unknown) => (typeof value === "string" && value !== "" && value !== "*" ? value : undefined);

/** Spicy's tokenize, over the tokens the readings lookup gave. Null when they don't cover the line. */
const tokenize = (text: string, raw: ReadingToken[]): Token[] | null => {
  const tokens = raw.map((t): Token => {
    const surface = t.s;
    const reading = known(t.r);
    return {
      surface,
      reading:
        t.p === "助詞" && PARTICLES[surface]
          ? PARTICLES[surface]
          : !hasJapanese(surface)
            ? surface
            : reading
              ? toKatakana(reading)
              : [...surface].every(isKanaChar)
                ? toKatakana(surface)
                : surface,
      pos: t.p ?? "",
      posDetail: t.d ?? "",
      start: 0,
    };
  });

  // A verb or adjective ending in っ takes the next token in (言っ|て → itte).
  for (let i = 0; i + 1 < tokens.length; i++) {
    const t = tokens[i];
    if ((t.pos === "動詞" || t.pos === "形容詞") && t.surface.length > 1 && /[っッ]$/.test(t.surface)) {
      t.surface += tokens[i + 1].surface;
      t.reading += tokens[i + 1].reading;
      tokens.splice(i-- + 1, 1);
    }
  }

  let at = 0;
  for (const t of tokens) {
    t.start = at;
    at += t.surface.length;
  }
  return tokens.map((t) => t.surface).join("") === text ? tokens : null;
};

const INFLECTING = new Set(["動詞", "形容詞", "助動詞"]);
const VOWEL_KANA: Record<string, string> = { ア: "a", イ: "i", ウ: "u", エ: "e", オ: "o" };

/** A lone vowel that holds the sound before it (うるせ|え → urusee). */
const stretches = (token: Token, previous: Token | undefined) => {
  const vowel = VOWEL_KANA[toKatakana(token.surface)];
  if (!vowel || !previous || !hasJapanese(previous.surface)) return false;
  return romanize(previous.reading).slice(-1) === vowel;
};

/** A piece of a Latin word: letters, digits or an apostrophe. */
const LATIN_WORD = /^[\p{Script=Latin}\p{N}'’]+$/u;

/**
 * Conjunctive particles that link two clauses are words of their own (itai
 * kara, iku kedo, ame na node); the ones that make a verb form (te, de, ba,
 * nagara) stay on the verb.
 */
const LINKS_CLAUSES = new Set(["から", "けど", "けれど", "けれども", "が", "のに", "ので", "し", "と", "ものの"]);

/**
 * Endings that stay on the word before: verb and adjective endings (yonde,
 * ita, ikou), て/で, and suffixes (tomodachisan). A copula after a noun stays
 * its own word (suki da).
 */
const attaches = (token: Token, previous: Token | undefined) =>
  (token.pos === "助動詞" && !!previous && INFLECTING.has(previous.pos)) ||
  (token.pos === "助詞" && token.posDetail === "接続助詞" && !LINKS_CLAUSES.has(token.surface)) ||
  token.posDetail === "接尾" ||
  // Latin letters and marks written together are one word (I'm, don't); the
  // dictionary splits them at the apostrophe.
  (!!previous && LATIN_WORD.test(previous.surface) && LATIN_WORD.test(token.surface)) ||
  // A one-kanji noun the dictionary split off the noun after it is part of it
  // (完|全体 → kanzentai).
  (!!previous &&
    previous.pos === "名詞" &&
    previous.posDetail === "一般" &&
    previous.surface.length === 1 &&
    isKanji(previous.surface) &&
    token.pos === "名詞" &&
    [...token.surface].every(isKanji)) ||
  // Casual ん (やってんの, 抜かしてんだ) is said as part of the word before.
  (!!previous && /^[んン]$/.test(token.surface)) ||
  // A ー on its own stretches the sound before it (せー → see).
  (!!previous && /^[ーｰ〜～]+$/.test(token.surface)) ||
  // A hyphen joins the words on either side (ドキ-ドキ → doki-doki).
  (!!previous && /^[-‐‑－]+$/.test(previous.surface)) ||
  stretches(token, previous);

const OPENS = /^[「『（(“‘〈《【]$/;

/**
 * A reading in sounds, the units shared out between kanji: small kana, ー,
 * ン and ッ stay with the kana before them, so a kanji never starts with one
 * (千里眼 → セン|リ|ガン, 一歩 → イッ|ポ).
 */
const morae = (reading: string): string[] => {
  const result: string[] = [];
  for (const c of reading) {
    if (result.length === 0 || !"ャュョァィゥェォヮーンッ".includes(c)) result.push(c);
    else result[result.length - 1] += c;
  }
  return result;
};

/**
 * Shares a reading between characters by mora, the extra mora going to the
 * last (名前 → ナ|マエ); with fewer morae than characters the first ones get
 * them, so nothing sung is left without a reading.
 */
const share = (reading: string, count: number): string[] => {
  const parts = morae(reading);
  const cut = parts.length < count ? Math.round : Math.floor;
  return Array.from({ length: count }, (_, i) =>
    parts.slice(cut((i * parts.length) / count), cut(((i + 1) * parts.length) / count)).join(""),
  );
};

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * One kana reading per character of a word. Kana read as themselves, and each
 * run of kanji takes the reading between them (走り出す → ハシ|リ|ダ|ス); a run
 * of several kanji shares its part by mora.
 */
const charReadings = (surface: string, reading: string): string[] => {
  const runs = surface.match(/[぀-ヿ]+|[^぀-ヿ]+/g) ?? [];
  const pattern = new RegExp(
    `^${runs.map((run) => (isKanaChar(run[0]) ? `(${escapeRegExp(toKatakana(run))})` : "(.+?)")).join("")}$`,
  );
  const match = reading.match(pattern);
  // No clean alignment (an unusual reading): share it over the whole word.
  if (!match) return share(reading, surface.length);
  return runs.flatMap((run, i) => (isKanaChar(run[0]) ? toKatakana(run).split("") : share(match[i + 1], run.length)));
};

const RubyReading = /[(（]([ぁ-ゖァ-ーー]+)[)）]/g;

// Character index -> reading for kanji read by the kana in brackets after them
// (傾(かぶ)けば): the word's kanji and the brackets read nothing, the kana read themselves.
const rubyReadings = (text: string, tokens: Token[]): Map<number, string> => {
  const readings = new Map<number, string>();
  for (const match of text.matchAll(RubyReading)) {
    const open = match.index ?? 0;
    const word = tokens.findLast((t) => t.start + t.surface.length === open);
    if (!word) continue;
    let kanji = 0;
    while (kanji < word.surface.length && isKanji(word.surface[word.surface.length - 1 - kanji])) kanji++;
    if (kanji === 0) continue;
    for (let i = open - kanji; i < open; i++) readings.set(i, "");
    const close = open + match[0].length - 1;
    for (let i = open; i <= close; i++) readings.set(i, i === open || i === close ? "" : toKatakana(text[i]));
  }
  return readings;
};

/** One syllable's romaji, and whether a word ends after it. */
type RomanizedSyllable = { text: string; gapAfter: boolean };

/**
 * Spicy's RomanizeJapaneseLine: one line's syllables romanized with the whole
 * line as context, one entry per syllable. Null when the tokens don't fit.
 */
const romanizeSyllables = (texts: string[], raw: ReadingToken[]): RomanizedSyllable[] | null => {
  const text = texts.join("");
  const owner: number[] = [];
  const startsAt: number[] = [];
  let at = 0;
  texts.forEach((t, index) => {
    startsAt.push(at);
    for (let i = 0; i < t.length; i++) owner.push(index);
    at += t.length;
  });

  const tokens = tokenize(text, raw);
  if (!tokens) return null;
  const ruby = rubyReadings(text, tokens);
  const kana: { piece: string; newWord: boolean }[][] = texts.map(() => []);
  const startsWord = texts.map(() => false);
  let lastReading: string | undefined;

  tokens.forEach((token, tokenIndex) => {
    // Punctuation never starts a word ("Oh yeah, hashiridasu").
    // Nor does the kana after a bracketed reading: it ends the same word (傾(かぶ)けば → kabukeba).
    const previous = tokens[tokenIndex - 1];
    const afterRuby = !!previous && /^[)）]$/.test(previous.surface) && ruby.get(previous.start) === "";
    const newWord =
      tokenIndex > 0 && /[\p{L}\p{N}]/u.test(token.surface) && !afterRuby && !attaches(token, previous);
    if (newWord) {
      const syllable = startsAt.indexOf(token.start);
      if (syllable > 0) startsWord[syllable] = true;
    }

    let readings: string[];
    if (/^々+$/.test(token.surface) && !isKanaChar(token.reading[0] ?? "") && lastReading !== undefined) {
      // A 々 the dictionary didn't read repeats the kanji before it (燦々 → san san).
      readings = token.surface.split("").map(() => lastReading as string);
    } else if (hasJapanese(token.surface)) {
      readings = charReadings(token.surface, token.reading);
    } else {
      readings = token.surface.split("");
    }
    readings = readings.map((r, i) => ruby.get(token.start + i) ?? r);
    lastReading = readings.findLast((r) => r !== "") ?? lastReading;

    const bySyllable = new Map<number, string>();
    readings.forEach((r, i) => {
      const syllable = owner[token.start + i];
      if (syllable === undefined || syllable < 0) return;
      bySyllable.set(syllable, (bySyllable.get(syllable) ?? "") + r);
    });
    let first = true;
    for (const [syllable, piece] of [...bySyllable].sort((a, b) => a[0] - b[0])) {
      if (piece.trim() !== "") kana[syllable].push({ piece, newWord: first && newWord });
      first = false;
    }
  });

  const pieces = kana.flatMap((list, syllable) => list.map((entry) => ({ syllable, ...entry })));
  const romaji: { text: string; newWord: boolean; opens: boolean }[][] = texts.map(() => []);
  let lastVowel = "";
  pieces.forEach(({ syllable, piece, newWord }, k) => {
    let out: string;
    if (piece === "ヲ") out = "wo";
    else if (!/[っッ]$/.test(piece)) out = romanize(piece);
    else {
      // The consonant the stop doubles, from the first sound after it.
      const next = pieces[k + 1] ? romanize(pieces[k + 1].piece) : "";
      const doubled = next.startsWith("ch") ? "t" : /^[a-z]/i.test(next) && !/^[aeioun]/i.test(next) ? next[0] : "";
      out = romanize(piece.replace(/[っッ]+$/, "")) + doubled;
    }
    // A ー in a syllable of its own holds the vowel before it (セ|ー → se|e).
    out = out
      .replace(/^ー+/, (marks) => lastVowel.repeat(marks.length))
      .replace(/[『』]/g, '"')
      .replace(/〜/g, "~");
    const vowel = out.match(/[aeiou](?=[^a-z]*$)/i)?.[0];
    if (vowel) lastVowel = vowel.toLowerCase();
    romaji[syllable].push({ text: out, newWord, opens: OPENS.test(piece.trim()) });
  });

  return romaji.map((list, index) => {
    const kept = list.filter((entry) => entry.text !== "");
    // Inside one syllable (a line that isn't split, say), words still get gaps.
    const joined = kept
      .map((entry, i) => (i > 0 && entry.newWord && !kept[i - 1].opens ? ` ${entry.text}` : entry.text))
      .join("")
      .trim();
    if (joined === "") return { text: "", gapAfter: false };
    // A word ends here when the next syllable that says anything starts one.
    let next = index + 1;
    while (next < texts.length && !startsWord[next] && romaji[next].every((e) => !e.text)) next++;
    const gapAfter = next < texts.length && startsWord[next] && !kept[kept.length - 1]?.opens;
    return { text: joined, gapAfter };
  });
};

const capitalize = (s: string) => s.replace(/[a-z]/, (c) => c.toUpperCase());

/**
 * Japanese lines romanized as written, word timings kept. Lines the tokens
 * don't fit are left as they were, for romanizeLines to do what it can.
 */
export function applyWrittenRomaji(lines: LyricLine[], tokens: ReadingToken[][]): LyricLine[] {
  return lines.map((line, i) => {
    const toks = tokens[i];
    if (!toks?.length || line.gap || !hasJapanese(line.text)) return line;
    // the same text readingTexts asked about: the words run together
    const texts = line.words?.length ? line.words.map((w) => w.text) : [line.text];
    const out = romanizeSyllables(texts, toks);
    if (!out) return line;
    if (!line.words?.length) return { ...line, text: capitalize(out[0].text) };
    let first = true;
    const words = line.words
      .map((w, k) => {
        let text = out[k].text;
        if (text && first) {
          text = capitalize(text);
          first = false;
        }
        return { ...w, text, joinNext: k < out.length - 1 && !out[k].gapAfter, readJoin: true };
      })
      // a syllable that reads as nothing (a っ sung as a stop, a kanji read by the bracketed kana after it)
      .filter((w) => w.text);
    if (!words.length) return line;
    let text = "";
    words.forEach((w, k) => (text += w.text + (k < words.length - 1 && !w.joinNext ? " " : "")));
    return { ...line, text, words };
  });
}
