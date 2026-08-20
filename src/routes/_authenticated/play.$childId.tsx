import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import {
  avatarEmoji,
  buildChoices,
  LEVEL_MASTERY_RATIO,
  MASTERY_STREAK,
  preloadWord,
  speak,
} from "@/lib/phonics";

import { childProgressQuery, childrenQuery, contentQuery, type Word } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/play/$childId")({
  head: () => ({
    meta: [
      { title: "Sound it out — play" },
      {
        name: "description",
        content: "Segment each sound, then blend the whole word. Audio-first phonics practice.",
      },
      { property: "og:title", content: "Sound it out — play" },
      { property: "og:description", content: "Segment each sound, then blend the whole word." },
    ],
  }),
  component: PlayLoop,
});

type Phase = "segment" | "blend" | "celebrate";

function PlayLoop() {
  const { childId } = Route.useParams();
  const queryClient = useQueryClient();

  const { data: children = [] } = useQuery(childrenQuery);
  const { data: content } = useQuery(contentQuery);
  const { data: progress, isLoading } = useQuery(childProgressQuery(childId));

  const child = children.find((c) => c.id === childId);
  const levels = content?.levels ?? [];
  const words = content?.words ?? [];

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("segment");
  const [step, setStep] = useState(0);
  const [hint, setHint] = useState(false);
  const [erroredThisWord, setErroredThisWord] = useState(false);
  const [justMastered, setJustMastered] = useState(false);
  const [levelUp, setLevelUp] = useState(false);
  const startedAt = useRef<number>(Date.now());

  const mastery = progress?.mastery ?? [];
  const levelProgress = progress?.levelProgress ?? [];

  const masteredWordIds = useMemo(
    () => new Set(mastery.filter((m) => m.mastered_at).map((m) => m.word_id)),
    [mastery],
  );

  // Highest unlocked level (level 1 is always available).
  const activeLevel = useMemo(() => {
    if (levels.length === 0) return null;
    const unlocked = levels.filter(
      (l) => l.position === 1 || levelProgress.some((p) => p.level_id === l.id && p.unlocked),
    );
    const notMastered = unlocked.filter(
      (l) => !levelProgress.some((p) => p.level_id === l.id && p.mastered_at),
    );
    return notMastered[0] ?? unlocked[unlocked.length - 1] ?? levels[0]!;
  }, [levels, levelProgress]);

  const levelWords = useMemo(
    () => words.filter((w) => w.level_id === activeLevel?.id),
    [words, activeLevel],
  );

  const queue = useMemo(() => {
    const pending = levelWords.filter((w) => !masteredWordIds.has(w.id));
    return pending.length > 0 ? pending : levelWords;
  }, [levelWords, masteredWordIds]);

  const word: Word | undefined = queue[index % Math.max(queue.length, 1)];

  // Make sure level 1 is unlocked in the database.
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

  useEffect(() => {
    startedAt.current = Date.now();
    if (!word) return;
    preloadWord(word.text, word.phonemes);
    if (phase === "segment") speak(word.phonemes[step] ?? "", { phoneme: true });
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
      const existing = mastery.find((m) => m.word_id === word.id);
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
      setJustMastered(mastered && !existing?.mastered_at);

      // Level mastery check
      const masteredNow = new Set(masteredWordIds);
      if (mastered) masteredNow.add(word.id);
      const ratio = levelWords.length ? masteredNow.size / levelWords.length : 0;
      const levelRow = levelProgress.find((p) => p.level_id === activeLevel.id);
      if (ratio >= LEVEL_MASTERY_RATIO && !levelRow?.mastered_at) {
        await supabase.from("level_progress").upsert(
          {
            child_id: childId,
            level_id: activeLevel.id,
            unlocked: true,
            mastered_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "child_id,level_id" },
        );
        const next = levels.find((l) => l.position === activeLevel.position + 1);
        if (next) {
          await supabase
            .from("level_progress")
            .upsert(
              { child_id: childId, level_id: next.id, unlocked: true },
              { onConflict: "child_id,level_id" },
            );
          setLevelUp(true);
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
    ],
  );

  function handlePhoneme(choice: string) {
    if (!word) return;
    const target = word.phonemes[step];
    const correct = choice === target;
    void record({ phoneme: target ?? null, kind: "phoneme", correct });
    if (!correct) {
      setHint(true);
      setErroredThisWord(true);
      speak(target ?? "", { phoneme: true });
      return;
    }
    setHint(false);
    speak(choice, { phoneme: true });
    if (step + 1 >= word.phonemes.length) {
      setPhase("blend");
      setStep(0);
    } else {
      setStep(step + 1);
    }
  }

  function handleBlend() {
    if (!word) return;
    void record({ phoneme: null, kind: "blend", correct: true });
    speak(word.text);
    void finishWord(erroredThisWord);
    setPhase("celebrate");
  }

  function nextWord() {
    setPhase("segment");
    setStep(0);
    setHint(false);
    setErroredThisWord(false);
    setJustMastered(false);
    setLevelUp(false);
    setIndex((i) => i + 1);
  }

  const choices = useMemo(
    () =>
      word && phase === "segment"
        ? buildChoices(word.phonemes[step] ?? "", activeLevel?.graphemes ?? [])
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [word?.id, step, phase, activeLevel?.id],
  );

  if (isLoading || !word || !activeLevel) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-secondary">
        <p className="text-muted-foreground">Getting ready…</p>
      </main>
    );
  }

  const masteredCount = levelWords.filter((w) => masteredWordIds.has(w.id)).length;

  return (
    <main className="flex min-h-screen flex-col bg-secondary">
      <header className="flex items-center justify-between px-4 py-4">
        <Link
          to="/play"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-card text-xl"
          aria-label="Back to profiles"
        >
          ←
        </Link>
        <div className="flex-1 px-6">
          <p className="text-center text-sm font-semibold text-muted-foreground">
            {activeLevel.title} · {masteredCount}/{levelWords.length} mastered
          </p>
          <Progress
            className="mt-2"
            value={levelWords.length ? (masteredCount / levelWords.length) * 100 : 0}
          />
        </div>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-card text-2xl">
          {avatarEmoji(child?.avatar)}
        </span>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-4 pb-16">
        {phase !== "celebrate" && (
          <div className="flex gap-3">
            {word.phonemes.map((p, i) => (
              <button
                key={`${word.id}-${i}`}
                onClick={() => speak(p, { phoneme: true })}
                className={`flex h-24 w-24 items-center justify-center rounded-3xl text-5xl font-black transition sm:h-28 sm:w-28 ${
                  phase === "blend" || i < step
                    ? "bg-primary text-primary-foreground"
                    : i === step
                      ? "bg-card ring-4 ring-primary"
                      : "bg-card/60 text-muted-foreground"
                }`}
              >
                {phase === "blend" || i <= step ? p : "?"}
              </button>
            ))}
          </div>
        )}

        {phase === "segment" && (
          <>
            <button
              onClick={() => speak(word.phonemes[step] ?? "", { phoneme: true })}
              className="mt-10 text-lg font-bold text-muted-foreground"
            >
              🔊 Tap the sound you hear
            </button>
            {hint && (
              <p className="mt-2 text-base font-semibold text-primary">
                Nearly! Listen again — it&apos;s /{word.phonemes[step]}/
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-4">
              {choices.map((c) => (
                <button
                  key={c}
                  onClick={() => handlePhoneme(c)}
                  className="h-24 w-24 rounded-3xl bg-card text-4xl font-black shadow-sm transition hover:scale-105 active:scale-95 sm:h-28 sm:w-28"
                >
                  {c}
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
              onClick={handleBlend}
              className="mt-6 rounded-full bg-primary px-12 py-6 text-4xl font-black text-primary-foreground shadow-md transition hover:scale-105 active:scale-95"
            >
              {word.text}
            </button>
          </>
        )}

        {phase === "celebrate" && (
          <div className="text-center">
            <p className="text-7xl">{levelUp ? "🏆" : justMastered ? "🌟" : "🎉"}</p>
            <p className="mt-4 text-4xl font-black">{word.text}</p>
            <p className="mt-2 text-lg font-semibold text-muted-foreground">
              {levelUp
                ? "New level unlocked!"
                : justMastered
                  ? "Word mastered!"
                  : "Great sounding out!"}
            </p>
            <Button size="lg" className="mt-8 h-16 rounded-full px-12 text-xl" onClick={nextWord}>
              Next word
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}
