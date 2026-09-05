import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Mascot } from "@/components/Mascot";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import {
  avatarEmoji,
  buildChoices,
  MASTERY_STREAK,
  preloadWord,
  speak,
  speakSequence,
  stopSpeech,
  XP_MASTERED,
  XP_PHONEME,
  XP_WORD,
} from "@/lib/phonics";
import { levelStanding } from "@/lib/progress";
import {
  childProgressQuery,
  childrenQuery,
  childStickersQuery,
  contentQuery,
  type Mastery,
  type Word,
} from "@/lib/queries";
import { drawSticker, type Sticker } from "@/lib/stickers";


type Mode = "learn" | "review" | "tricky";
type Search = { level?: string | undefined; mode: Mode };

const REVIEW_SESSION_LENGTH = 10;
const TRICKY_SESSION_LENGTH = 10;

export const Route = createFileRoute("/_authenticated/session/$childId")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    level: typeof search["level"] === "string" ? search["level"] : undefined,
    mode: search["mode"] === "review" ? "review" : search["mode"] === "tricky" ? "tricky" : "learn",
  }),
  head: () => ({
    meta: [
      { title: "Sound it out — lesson" },
      {
        name: "description",
        content: "Segment each sound, then blend the whole word. Audio-first phonics practice.",
      },
      { property: "og:title", content: "Sound it out — lesson" },
      { property: "og:description", content: "Segment each sound, then blend the whole word." },
    ],
  }),
  component: Session,
});

type Phase = "segment" | "blend" | "celebrate" | "done";

function Session() {
  const { childId } = Route.useParams();
  const { level: levelId, mode } = Route.useSearch();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: children = [] } = useQuery(childrenQuery);
  const { data: content } = useQuery(contentQuery);
  const { data: progress, isLoading } = useQuery(childProgressQuery(childId));
  const { data: stickers = [] } = useQuery(childStickersQuery(childId));


  const child = children.find((c) => c.id === childId);
  const levels = content?.levels ?? [];
  const words = content?.words ?? [];
  const mastery = progress?.mastery ?? [];
  const levelProgress = progress?.levelProgress ?? [];
  const attempts = progress?.attempts ?? [];

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("segment");
  const [step, setStep] = useState(0);
  const [hint, setHint] = useState(false);
  const [wrongChoice, setWrongChoice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [erroredThisWord, setErroredThisWord] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [justMastered, setJustMastered] = useState(false);
  const [levelUp, setLevelUp] = useState(false);
  const [xp, setXp] = useState(0);
  const [combo, setCombo] = useState(0);
  const [answers, setAnswers] = useState({ correct: 0, total: 0 });
  const startedAt = useRef<number>(Date.now());
  const [reward, setReward] = useState<Sticker | null>(null);
  const [boxOpen, setBoxOpen] = useState(false);
  const awardedRef = useRef(false);


  // Latest attempt per word (attempts arrive newest-first).
  const lastReadAt = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of attempts) if (!map.has(a.word_id)) map.set(a.word_id, a.created_at);
    return map;
  }, [attempts]);

  const masteredWordIds = useMemo(
    () => new Set(mastery.filter((m) => m.mastered_at).map((m) => m.word_id)),
    [mastery],
  );

  const activeLevel = useMemo(() => {
    if (levels.length === 0) return null;
    if (levelId) return levels.find((l) => l.id === levelId) ?? levels[0]!;
    return levels[0]!;
  }, [levels, levelId]);

  const levelWords = useMemo(
    () => words.filter((w) => w.level_id === activeLevel?.id),
    [words, activeLevel],
  );

  // The lesson list is built ONCE per session and then frozen: rebuilding it as
  // progress saves come in would reshuffle the remaining words mid-lesson.
  const [queue, setQueue] = useState<Word[]>([]);
  const queueKey = useRef<string | null>(null);
  useEffect(() => {
    const key = `${mode}:${activeLevel?.id ?? ""}`;
    if (queueKey.current === key && queue.length > 0) return;
    if (mode === "review") {
      const reviewable = words.filter((w) => masteredWordIds.has(w.id));
      if (reviewable.length === 0) return;
      queueKey.current = key;
      setQueue(bySpacedRepetition(reviewable, mastery, lastReadAt).slice(0, REVIEW_SESSION_LENGTH));
      setIndex(0);
      return;
    }
    if (mode === "tricky") {
      const tricky = byMostMissed(words, attempts, TRICKY_SESSION_LENGTH);
      if (tricky.length === 0) return;
      queueKey.current = key;
      setQueue(tricky);
      setIndex(0);
      return;
    }
    if (levelWords.length === 0) return;
    queueKey.current = key;
    if (levelStanding(levelWords, mastery).finished) {
      // Repeat practice on a finished level: unmastered words first, then the
      // words read least recently.
      setQueue(byPracticePriority(levelWords, mastery, lastReadAt));
    } else {
      // First pass: every word of the level, in order, exactly once.
      setQueue([...levelWords].sort((a, b) => a.position - b.position));
    }
    setIndex(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, activeLevel?.id, levelWords, words, masteredWordIds.size]);

  const word: Word | undefined = queue[index];


  // Ensure level 1 is unlocked in the database.
  useEffect(() => {
    const first = levels.find((l) => l.position === 1);
    if (!first || levelProgress.some((p) => p.level_id === first.id)) return;
    void supabase
      .from("level_progress")
      .upsert(
        { child_id: childId, level_id: first.id, unlocked: true },
        { onConflict: "child_id,level_id" },
      )
      .then(() => queryClient.invalidateQueries({ queryKey: ["progress", childId] }));
  }, [levels, levelProgress, childId, queryClient]);

  useEffect(() => stopSpeech, []);

  // Surprise sticker: one per level finished, handed out at the end of a lesson.
  useEffect(() => {
    if (phase !== "done" || mode !== "learn" || awardedRef.current) return;
    if (levels.length === 0 || words.length === 0) return;
    const finishedLevels = levels.filter(
      (l) => levelStanding(words.filter((w) => w.level_id === l.id), mastery).finished,
    ).length;
    if (finishedLevels <= stickers.length) return;
    const picked = drawSticker(new Set(stickers.map((s) => s.sticker_id)));
    if (!picked) return;
    awardedRef.current = true;
    setReward(picked);
    void (async () => {
      await supabase
        .from("child_stickers")
        .insert({ child_id: childId, sticker_id: picked.id });
      await queryClient.invalidateQueries({ queryKey: ["stickers", childId] });
    })();
  }, [phase, mode, levels, words, mastery, stickers, childId, queryClient]);


  // Speak the current target sound when the word or step changes.
  useEffect(() => {
    startedAt.current = Date.now();
    if (!word || phase !== "segment") return;
    preloadWord(word.text, word.phonemes);
    const id = setTimeout(() => void speak(word.phonemes[step] ?? "", { phoneme: true }), 120);
    return () => clearTimeout(id);
  }, [word, step, phase]);

  const record = useCallback(
    async (payload: { phoneme: string | null; kind: string; correct: boolean }) => {
      if (!word) return;
      await supabase.from("attempts").insert({
        child_id: childId,
        word_id: word.id,
        phoneme: payload.phoneme,
        kind: payload.kind,
        correct: payload.correct,
        duration_ms: Date.now() - startedAt.current,
      });
    },
    [childId, word],
  );

  const finishWord = useCallback(
    async (hadError: boolean) => {
      if (!word || !activeLevel) return;
      // Read the live row instead of trusting the cache, which lags mid-session.
      const { data: existingRow } = await supabase
        .from("word_mastery")
        .select("*")
        .eq("child_id", childId)
        .eq("word_id", word.id)
        .maybeSingle();
      const existing = existingRow ?? mastery.find((m) => m.word_id === word.id);
      const streak = hadError ? 0 : (existing?.correct_streak ?? 0) + 1;
      const mastered = streak >= MASTERY_STREAK;
      await supabase.from("word_mastery").upsert(
        {
          child_id: childId,
          word_id: word.id,
          correct_streak: streak,
          total_correct: (existing?.total_correct ?? 0) + 1,
          total_errors: (existing?.total_errors ?? 0) + (hadError ? 1 : 0),
          mastered_at: mastered
            ? (existing?.mastered_at ?? new Date().toISOString())
            : (existing?.mastered_at ?? null),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "child_id,word_id" },
      );
      const newlyMastered = mastered && !existing?.mastered_at;
      setJustMastered(newlyMastered);
      if (newlyMastered) setXp((x) => x + XP_MASTERED);

      if (mode === "learn") {
        // Recompute from the database so unlocking never depends on stale state.
        const { data: rows } = await supabase
          .from("word_mastery")
          .select("*")
          .eq("child_id", childId);
        const standing = levelStanding(levelWords, (rows ?? []) as Mastery[]);
        const next = levels.find((l) => l.position === activeLevel.position + 1);
        if (standing.canAdvance) {
          await supabase.from("level_progress").upsert(
            {
              child_id: childId,
              level_id: activeLevel.id,
              unlocked: true,
              ...(standing.complete ? { mastered_at: new Date().toISOString() } : {}),
              updated_at: new Date().toISOString(),
            },
            { onConflict: "child_id,level_id" },
          );
          if (next) {
            const alreadyOpen = levelProgress.some((p) => p.level_id === next.id && p.unlocked);
            await supabase
              .from("level_progress")
              .upsert(
                { child_id: childId, level_id: next.id, unlocked: true },
                { onConflict: "child_id,level_id" },
              );
            if (!alreadyOpen) setLevelUp(true);
          }
        }
      }
      await queryClient.invalidateQueries({ queryKey: ["progress", childId] });
    },
    [
      word,
      activeLevel,
      mastery,
      masteredWordIds,
      levelWords,
      levelProgress,
      levels,
      childId,
      queryClient,
      mode,
    ],
  );

  async function handlePhoneme(choice: string) {
    if (!word || busy) return;
    const target = word.phonemes[step];
    const correct = choice === target;
    setBusy(true);
    setWrongChoice(null);
    try {
      void record({ phoneme: target ?? null, kind: "phoneme", correct });
      setAnswers((a) => ({ correct: a.correct + (correct ? 1 : 0), total: a.total + 1 }));
      if (!correct) {
        // Keep the wrong tile marked until the next tap so the mistake is visible.
        setWrongChoice(choice);
        setHint(true);
        setErroredThisWord(true);
        setMistakes((m) => m + 1);
        setCombo(0);
        await speak(target ?? "", { phoneme: true });
        return;
      }
      setHint(false);
      setXp((x) => x + XP_PHONEME);
      setCombo((c) => c + 1);
      await speak(choice, { phoneme: true });
      if (step + 1 >= word.phonemes.length) {
        setPhase("blend");
        setStep(0);
      } else {
        setStep(step + 1);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleBlend() {
    if (!word || busy) return;
    setBusy(true);
    try {
      await record({ phoneme: null, kind: "blend", correct: true });
      setAnswers((a) => ({ correct: a.correct + 1, total: a.total + 1 }));
      setXp((x) => x + XP_WORD);
      await finishWord(erroredThisWord);
      setPhase("celebrate");
      await speakSequence([
        ...word.phonemes.map((p) => ({ text: p, phoneme: true })),
        { text: word.text },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function nextWord() {
    stopSpeech();
    setBusy(false);
    setWrongChoice(null);
    if (index + 1 >= queue.length) {
      setPhase("done");
      return;
    }
    setPhase("segment");
    setStep(0);
    setHint(false);
    setErroredThisWord(false);
    setMistakes(0);
    setJustMastered(false);
    setLevelUp(false);
    setIndex((i) => i + 1);
  }

  const choices = useMemo(
    () =>
      word && phase === "segment"
        ? buildChoices(
            word.phonemes[step] ?? "",
            activeLevel?.graphemes ?? [],
            Math.min(4, Math.max(3, (activeLevel?.graphemes.length ?? 3) - 1)),
          )
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [word?.id, step, phase, activeLevel?.id],
  );

  if (isLoading || !activeLevel || (queue.length === 0 && mode === "learn" && levelWords.length > 0)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-secondary">
        <p className="text-muted-foreground">Getting ready…</p>
      </main>
    );
  }

  if (queue.length === 0) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-secondary px-6 text-center">
        <p className="text-6xl">🎈</p>
        <p className="text-xl font-black">Nothing to practise here yet.</p>
        <Link
          to="/play/$childId"
          params={{ childId }}
          className="rounded-full bg-primary px-8 py-4 text-lg font-black text-primary-foreground"
        >
          Back to the path
        </Link>
      </main>
    );
  }

  const sessionProgress = ((index + (phase === "celebrate" || phase === "done" ? 1 : 0)) /
    queue.length) *
    100;

  return (
    <main className="flex min-h-screen flex-col bg-secondary">
      <header className="flex items-center gap-3 px-4 py-4">
        <Link
          to="/play/$childId"
          params={{ childId }}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-card text-xl shadow-sm"
          aria-label="Back to the path"
          onClick={() => stopSpeech()}
        >
          ✕
        </Link>
        <Progress className="h-4 flex-1" value={sessionProgress} />
        <span className="flex items-center gap-1 rounded-full bg-card px-3 py-2 text-sm font-black shadow-sm">
          ⭐ {xp}
        </span>
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-card text-2xl shadow-sm">
          {avatarEmoji(child?.avatar)}
        </span>
      </header>

      <p className="text-center text-xs font-bold tracking-wide text-muted-foreground uppercase">
        {mode === "review" ? "Word review" : mode === "tricky" ? "Tricky words" : activeLevel.title} · word {Math.min(index + 1, queue.length)}/
        {queue.length}
        {combo >= 3 && <span className="ml-2 text-primary">🔥 {combo} in a row!</span>}
      </p>

      <div className="flex flex-1 flex-col items-center justify-center px-4 pb-16">
        {word && phase !== "done" && (
          <>
            {phase !== "celebrate" && (
              <div className="flex gap-3">
                {word.phonemes.map((p, i) => (
                  <button
                    key={`${word.id}-${i}`}
                    onClick={() => void speak(phase === "blend" || i <= step ? p : "", { phoneme: true })}
                    className={`flex h-24 w-24 items-center justify-center rounded-3xl text-5xl font-black transition sm:h-28 sm:w-28 ${
                      phase === "blend" || i < step
                        ? "bg-primary text-primary-foreground shadow-[0_5px_0_0_oklch(0.5_0.18_27)]"
                        : i === step
                          ? "animate-pulse bg-card ring-4 ring-primary"
                          : "bg-card/60 text-muted-foreground"
                    }`}
                  >
                    {phase === "blend" || i < step ? p : i === step ? "🔊" : "?"}
                  </button>
                ))}
              </div>
            )}

            {phase === "segment" && (
              <>
                <button
                  onClick={() => void speak(word.phonemes[step] ?? "", { phoneme: true })}
                  className="mt-10 rounded-full bg-card px-6 py-3 text-lg font-bold text-muted-foreground shadow-sm"
                >
                  🔊 Tap the sound you hear
                </button>
                {hint && (
                  <p className="mt-3 flex items-center gap-2 rounded-full bg-destructive/10 px-4 py-2 text-base font-black text-destructive">
                    <span aria-hidden>❌</span> Not that one — listen again and try the sound /
                    {word.phonemes[step]}/
                  </p>
                )}
                {mistakes > 0 && (
                  <p className="mt-2 text-xs font-bold text-muted-foreground">
                    {mistakes} {mistakes === 1 ? "try" : "tries"} used on this word
                  </p>
                )}
                <div className="mt-6 flex flex-wrap justify-center gap-4">
                  {choices.map((c) => (
                    <button
                      key={c}
                      disabled={busy}
                      onClick={() => void handlePhoneme(c)}
                      className={`relative h-24 w-24 rounded-3xl text-4xl font-black transition active:translate-y-1 sm:h-28 sm:w-28 ${
                        wrongChoice === c
                          ? "bg-destructive text-primary-foreground ring-4 ring-destructive/40"
                          : "bg-card shadow-[0_5px_0_0_oklch(0.88_0.02_90)] hover:-translate-y-0.5"
                      }`}
                    >
                      {c}
                      {wrongChoice === c && (
                        <span className="absolute -top-2 -right-2 text-2xl" aria-hidden>
                          ❌
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}

            {phase === "blend" && (
              <>
                <p className="mt-10 text-lg font-bold text-muted-foreground">
                  Now blend them together!
                </p>
                <button
                  onClick={() => void handleBlend()}
                  className="mt-6 rounded-full bg-primary px-12 py-6 text-4xl font-black text-primary-foreground shadow-[0_6px_0_0_oklch(0.5_0.18_27)] transition active:translate-y-1 active:shadow-[0_2px_0_0_oklch(0.5_0.18_27)]"
                >
                  {word.text}
                </button>
              </>
            )}

            {phase === "celebrate" && (
              <div className="flex flex-col items-center text-center">
                <Mascot pose={levelUp || justMastered ? "cheer" : "star"} size={110} bounce />
                <p className="mt-2 text-6xl">{levelUp ? "🏆" : justMastered ? "🌟" : "🎉"}</p>
                <p className="mt-4 text-5xl font-black">{word.text}</p>
                <p className="mt-2 text-lg font-semibold text-muted-foreground">
                  {levelUp
                    ? "New level unlocked!"
                    : justMastered
                      ? "Word mastered!"
                      : "Great sounding out!"}
                </p>
                <button
                  className="mt-8 rounded-full bg-primary px-12 py-5 text-xl font-black text-primary-foreground shadow-[0_6px_0_0_oklch(0.5_0.18_27)] transition active:translate-y-1 active:shadow-[0_2px_0_0_oklch(0.5_0.18_27)]"
                  onClick={nextWord}
                >
                  Next word
                </button>
              </div>
            )}
          </>
        )}

        {phase === "done" && (
          <div className="flex flex-col items-center text-center">
            <Mascot pose="cheer" size={110} />
            <p className="mt-2 text-6xl">🎊</p>
            <h1 className="mt-4 text-3xl font-black">Lesson complete!</h1>
            <p className="mt-2 text-lg font-semibold text-muted-foreground">
              {xp} XP earned · {queue.length} words {mode === "review" ? "reviewed" : "practised"}
              {answers.total > 0 && ` · ${Math.round((answers.correct / answers.total) * 100)}% accuracy`}
            </p>

            {reward && (
              <div className="mt-8 w-full max-w-xs rounded-3xl bg-card p-6 shadow-sm">
                {boxOpen ? (
                  <>
                    <p className="animate-bounce text-7xl" aria-hidden>
                      {reward.emoji}
                    </p>
                    <p className="mt-3 text-xl font-black">{reward.name}</p>
                    <p className="text-sm font-semibold text-muted-foreground">
                      New sticker added to your book!
                    </p>
                    <Link
                      to="/stickers/$childId"
                      params={{ childId }}
                      className="mt-4 inline-block rounded-full bg-accent px-6 py-3 text-base font-black text-accent-foreground shadow-[0_4px_0_0_oklch(0.78_0.09_180)]"
                    >
                      See my sticker book
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="text-lg font-black">A surprise sticker!</p>
                    <button
                      onClick={() => setBoxOpen(true)}
                      className="mt-3 text-7xl transition hover:scale-110 active:scale-95"
                      aria-label="Open the mystery box"
                    >
                      🎁
                    </button>
                    <p className="mt-2 text-sm font-semibold text-muted-foreground">
                      Tap the box to open it
                    </p>
                  </>
                )}
              </div>
            )}

            <div className="mt-8 flex flex-col gap-3">

              <button
                onClick={() =>
                  navigate({ to: "/play/$childId", params: { childId } })
                }
                className="rounded-full bg-primary px-12 py-5 text-xl font-black text-primary-foreground shadow-[0_6px_0_0_oklch(0.5_0.18_27)] transition active:translate-y-1"
              >
                Back to the path
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

/**
 * Effective "last practised" timestamp: never-read words sort oldest, and each
 * past mistake pushes the word a day older so it comes back sooner.
 */
function effectiveLastRead(w: Word, mastery: Mastery[], lastReadAt: Map<string, string>): number {
  const base = lastReadAt.has(w.id) ? Date.parse(lastReadAt.get(w.id)!) : 0;
  const errors = mastery.find((m) => m.word_id === w.id)?.total_errors ?? 0;
  return base - errors * 24 * 60 * 60 * 1000;
}

/** Spaced repetition: least-recently practised (and most-missed) words first. */
function bySpacedRepetition(words: Word[], mastery: Mastery[], lastReadAt: Map<string, string>): Word[] {
  return [...words].sort(
    (a, b) => effectiveLastRead(a, mastery, lastReadAt) - effectiveLastRead(b, mastery, lastReadAt),
  );
}

/** Repeat practice on a finished level: unmastered words first, then stale ones. */
function byPracticePriority(words: Word[], mastery: Mastery[], lastReadAt: Map<string, string>): Word[] {
  const mastered = new Set(mastery.filter((m) => m.mastered_at).map((m) => m.word_id));
  const byStale = (a: Word, b: Word) =>
    effectiveLastRead(a, mastery, lastReadAt) - effectiveLastRead(b, mastery, lastReadAt);
  return [
    ...words.filter((w) => !mastered.has(w.id)).sort(byStale),
    ...words.filter((w) => mastered.has(w.id)).sort(byStale),
  ];
}

/** Words with the most recorded mistakes, most-missed first. */
function byMostMissed(words: Word[], attempts: { word_id: string; correct: boolean }[], limit: number): Word[] {
  const errors = new Map<string, number>();
  for (const a of attempts) {
    if (!a.correct) errors.set(a.word_id, (errors.get(a.word_id) ?? 0) + 1);
  }
  return words
    .filter((w) => (errors.get(w.id) ?? 0) > 0)
    .sort((a, b) => (errors.get(b.id) ?? 0) - (errors.get(a.id) ?? 0))
    .slice(0, limit);
}
