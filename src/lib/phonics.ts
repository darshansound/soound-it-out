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
  ff: "ff",
  ll: "ll",
  ss: "sss",
  zz: "zz",
  ck: "kuh",
  sh: "shh",
  ch: "chuh",
  th: "thh",
  ng: "ng",
  ai: "ay",
  ee: "ee",
  oa: "oh",
  oo: "oo",
  ay: "ay",
  a_e: "ay",
  i_e: "eye",
  o_e: "oh",
  u_e: "you",
};

/** Recorded clips generated for every phoneme and seeded word. */
const RECORDED_PHONEMES = new Set(Object.keys(PHONEME_SPEECH));
const RECORDED_WORDS = new Set(
  ("sat pin tap nap sit tin pit pan mad dog cat kid mop got cod dig bed hut rug fun leg hen bus red jam van wet fix yes zip box jog " +
    "puff bell hiss buzz duck sock mess hill stop spin snap trip crab flag plum grin " +
    "hand jump nest tent milk belt lamp wind ship chin thin ring shop chop bath king " +
    "cake bike home cube name five rope tune rain feet boat moon play seed coat tail " +
    "sap nip pat sin dim dot map kit fed hug rub lip jet wig yum fox " +
    "off kiss pack fill clip frog sled swim sand camp sink help wish much song fish " +
    "late time note cute wait keep soap day").split(
    " ",
  ),
);

function clipFor(text: string, phoneme: boolean) {
  const key = text.trim().toLowerCase();
  if (phoneme) return RECORDED_PHONEMES.has(key) ? `/audio/phonemes/${key}.mp3` : null;
  return RECORDED_WORDS.has(key) ? `/audio/words/${key}.mp3` : null;
}

const audioCache = new Map<string, HTMLAudioElement>();
let current: HTMLAudioElement | null = null;
/** Bumped on every stop/new playback so stale callbacks are ignored. */
let playToken = 0;
/** Promises awaiting playback; resolved on stop so callers never hang. */
const pending = new Set<() => void>();

function settleAll() {
  for (const resolve of [...pending]) resolve();
  pending.clear();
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

/** Hard-stop anything currently playing (recorded clip or synth voice). */
export function stopSpeech() {
  if (typeof window === "undefined") return;
  playToken += 1;
  if (current) {
    current.pause();
    current.currentTime = 0;
    current = null;
  }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  settleAll();
}

function speakSynth(text: string, opts?: { rate?: number; phoneme?: boolean }): Promise<void> {
  if (!("speechSynthesis" in window)) return Promise.resolve();
  const spoken = opts?.phoneme ? (PHONEME_SPEECH[text] ?? text) : text;
  const utterance = new SpeechSynthesisUtterance(spoken);
  utterance.rate = opts?.rate ?? (opts?.phoneme ? 0.7 : 0.8);
  utterance.pitch = 1.1;
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      pending.delete(finish);
      resolve();
    };
    // Safety net: some browsers never fire onend.
    const guard = setTimeout(finish, 4000);
    pending.add(finish);
    utterance.onend = finish;
    utterance.onerror = finish;
    window.speechSynthesis.speak(utterance);
  });
}

/** Play one sound, cancelling whatever was playing first. Resolves when finished. */
export function speak(text: string, opts?: { rate?: number; phoneme?: boolean }): Promise<void> {
  if (typeof window === "undefined" || !text) return Promise.resolve();
  stopSpeech();
  const token = playToken;
  const src = clipFor(text, opts?.phoneme ?? false);
  if (!src) return speakSynth(text, opts);

  let audio = audioCache.get(src);
  if (!audio) {
    audio = new Audio(src);
    audioCache.set(src, audio);
  }
  current = audio;
  audio.currentTime = 0;
  audio.playbackRate = opts?.rate ?? 1;

  return new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      pending.delete(done);
      audio!.removeEventListener("ended", done);
      audio!.removeEventListener("error", done);
      if (token === playToken) current = null;
      resolve();
    };
    // Safety net: never leave the UI locked if the clip stalls.
    const guard = setTimeout(done, 5000);
    pending.add(done);
    audio!.addEventListener("ended", done);
    audio!.addEventListener("error", done);
    void audio!.play().catch(async () => {
      if (settled) return;
      audio!.removeEventListener("ended", done);
      if (token === playToken) await speakSynth(text, opts);
      done();
    });
  });
}

/** Play sounds back to back with a small gap, never overlapping. */
export async function speakSequence(
  items: { text: string; phoneme?: boolean }[],
  gapMs = 180,
): Promise<void> {
  for (const item of items) {
    const token = playToken + 1;
    await speak(item.text, { phoneme: item.phoneme ?? false });
    if (token !== playToken) return; // interrupted
    await new Promise((r) => setTimeout(r, gapMs));
    if (token !== playToken) return;
  }
}

/** Simple XP economy: correct answers earn points, blends earn more. */
export const XP_PHONEME = 5;
export const XP_WORD = 20;
export const XP_MASTERED = 50;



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
