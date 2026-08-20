export const MASTERY_STREAK = 3; // correct attempts in a row to master a word
export const LEVEL_MASTERY_RATIO = 0.8; // share of words mastered to master a level

export const AVATARS = [
  { id: "fox", emoji: "🦊", label: "Fox" },
  { id: "bear", emoji: "🐻", label: "Bear" },
  { id: "owl", emoji: "🦉", label: "Owl" },
  { id: "frog", emoji: "🐸", label: "Frog" },
  { id: "cat", emoji: "🐱", label: "Cat" },
  { id: "panda", emoji: "🐼", label: "Panda" },
  { id: "bunny", emoji: "🐰", label: "Bunny" },
  { id: "duck", emoji: "🦆", label: "Duck" },
] as const;

export function avatarEmoji(id: string | null | undefined) {
  return AVATARS.find((a) => a.id === id)?.emoji ?? "🦊";
}

/** Rough letter-sound pronunciations so speech synthesis says /s/ not "ess". */
const PHONEME_SPEECH: Record<string, string> = {
  a: "ah",
  b: "buh",
  c: "kuh",
  d: "duh",
  e: "eh",
  f: "ff",
  g: "guh",
  h: "hh",
  i: "ih",
  j: "juh",
  k: "kuh",
  l: "ll",
  m: "mm",
  n: "nn",
  o: "oh",
  p: "puh",
  r: "rr",
  s: "sss",
  t: "tuh",
  u: "uh",
  v: "vv",
  w: "wuh",
  x: "ks",
  y: "yuh",
  z: "zz",
};

/** Recorded clips generated for every phoneme and seeded word. */
const RECORDED_PHONEMES = new Set(Object.keys(PHONEME_SPEECH));
const RECORDED_WORDS = new Set(
  "sat pin tap nap sit tin pit pan mad dog cat kid mop got cod dig bed hut rug fun leg hen bus red jam van wet fix yes zip box jog".split(
    " ",
  ),
);

const audioCache = new Map<string, HTMLAudioElement>();
let current: HTMLAudioElement | null = null;

function clipFor(text: string, phoneme: boolean) {
  const key = text.trim().toLowerCase();
  if (phoneme) return RECORDED_PHONEMES.has(key) ? `/audio/phonemes/${key}.mp3` : null;
  return RECORDED_WORDS.has(key) ? `/audio/words/${key}.mp3` : null;
}

/** Warm the browser cache for the clips a word needs. */
export function preloadWord(text: string, phonemes: string[]) {
  if (typeof window === "undefined") return;
  for (const src of [clipFor(text, false), ...phonemes.map((p) => clipFor(p, true))]) {
    if (!src || audioCache.has(src)) continue;
    const audio = new Audio(src);
    audio.preload = "auto";
    audioCache.set(src, audio);
  }
}

function speakSynth(text: string, opts?: { rate?: number; phoneme?: boolean }) {
  if (!("speechSynthesis" in window)) return;
  const spoken = opts?.phoneme ? (PHONEME_SPEECH[text] ?? text) : text;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(spoken);
  utterance.rate = opts?.rate ?? (opts?.phoneme ? 0.7 : 0.8);
  utterance.pitch = 1.1;
  window.speechSynthesis.speak(utterance);
}

export function speak(text: string, opts?: { rate?: number; phoneme?: boolean }) {
  if (typeof window === "undefined" || !text) return;
  const src = clipFor(text, opts?.phoneme ?? false);
  if (!src) {
    speakSynth(text, opts);
    return;
  }
  if (current) {
    current.pause();
    current.currentTime = 0;
  }
  let audio = audioCache.get(src);
  if (!audio) {
    audio = new Audio(src);
    audioCache.set(src, audio);
  }
  current = audio;
  audio.currentTime = 0;
  audio.playbackRate = opts?.rate ?? 1;
  void audio.play().catch(() => speakSynth(text, opts));
}


/** Build a small set of tap choices: the target plus distractors from the level. */
export function buildChoices(target: string, pool: string[], count = 3) {
  const others = pool.filter((p) => p !== target);
  const picked: string[] = [];
  while (picked.length < count - 1 && others.length > 0) {
    const i = Math.floor(Math.random() * others.length);
    picked.push(others.splice(i, 1)[0]!);
  }
  const all = [target, ...picked];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j]!, all[i]!];
  }
  return all;
}
