import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef } from "react";

import { Mascot, type MascotPose } from "@/components/Mascot";
import { supabase } from "@/integrations/supabase/client";
import { avatarEmoji } from "@/lib/phonics";
import { levelStanding } from "@/lib/progress";
import {
  childProgressQuery,
  childrenQuery,
  childStickersQuery,
  contentQuery,
} from "@/lib/queries";
import { STICKERS } from "@/lib/stickers";
import { computeStreaks } from "@/lib/stats";


export const Route = createFileRoute("/_authenticated/play/$childId")({
  head: () => ({
    meta: [
      { title: "Learning path — Sound It Out" },
      {
        name: "description",
        content: "Follow the phonics path: unlock levels, master words and review what you know.",
      },
      { property: "og:title", content: "Learning path — Sound It Out" },
      { property: "og:description", content: "Unlock levels and review mastered words." },
    ],
  }),
  component: LearningPath,
});

function LearningPath() {
  const { childId } = Route.useParams();
  const queryClient = useQueryClient();
  const { data: children = [] } = useQuery(childrenQuery);
  const { data: content } = useQuery(contentQuery);
  const { data: progress } = useQuery(childProgressQuery(childId));
  const { data: stickers = [] } = useQuery(childStickersQuery(childId));


  const child = children.find((c) => c.id === childId);
  const levels = content?.levels ?? [];
  const words = content?.words ?? [];
  const mastery = progress?.mastery ?? [];
  const levelProgress = progress?.levelProgress ?? [];
  const attempts = progress?.attempts ?? [];

  const masteredIds = useMemo(
    () => new Set(mastery.filter((m) => m.mastered_at).map((m) => m.word_id)),
    [mastery],
  );
  const xp = useMemo(() => attempts.filter((a) => a.correct).length * 5, [attempts]);
  const masteredTotal = masteredIds.size;
  const streaks = useMemo(() => computeStreaks(attempts), [attempts]);
  const stickerCount = stickers.length;

  const mascot: { pose: MascotPose; says: string } =
    streaks.dayStreak >= 2
      ? { pose: "cheer", says: `${streaks.dayStreak} days in a row — amazing!` }
      : masteredTotal >= 1
        ? { pose: "star", says: `You have mastered ${masteredTotal} words. Let's do more!` }
        : { pose: "wave", says: "Hi, I'm Ellie! Let's sound out some words." };


  const nodes = levels.map((level, index) => {
    const levelWords = words.filter((w) => w.level_id === level.id);
    const standing = levelStanding(levelWords, mastery);
    const row = levelProgress.find((p) => p.level_id === level.id);
    const previousLevel = levels[index - 1];
    const previousStanding = previousLevel
      ? levelStanding(
          words.filter((w) => w.level_id === previousLevel.id),
          mastery,
        )
      : null;
    // Never re-lock: level 1, a stored unlock, a finished predecessor, or any
    // practice already done on this level all keep it open.
    const unlocked =
      level.position === 1 ||
      Boolean(row?.unlocked) ||
      Boolean(previousStanding?.canAdvance) ||
      standing.practised > 0;

    return {
      level,
      unlocked,
      unlockedInDb: Boolean(row?.unlocked),
      finished: standing.finished || Boolean(row?.mastered_at),
      complete: standing.complete,
      canAdvance: standing.canAdvance,
      mastered: standing.mastered,
      practised: standing.practised,
      total: standing.total,
    };
  });

  // Write-through: persist any unlock the path is showing, so the stored state
  // always matches the screen (and never regresses on the next visit).
  const syncedRef = useRef<string>("");
  useEffect(() => {
    const missing = nodes.filter((n) => n.unlocked && !n.unlockedInDb);
    const key = missing.map((n) => n.level.id).join(",");
    if (missing.length === 0 || syncedRef.current === key) return;
    syncedRef.current = key;

    void (async () => {
      await supabase.from("level_progress").upsert(
        missing.map((n) => ({
          child_id: childId,
          level_id: n.level.id,
          unlocked: true,
          ...(n.complete ? { mastered_at: new Date().toISOString() } : {}),
          updated_at: new Date().toISOString(),
        })),
        { onConflict: "child_id,level_id" },
      );
      await queryClient.invalidateQueries({ queryKey: ["progress", childId] });
    })();
  }, [nodes, childId, queryClient]);


  return (
    <main className="min-h-screen bg-secondary pb-20">
      <header className="sticky top-0 z-10 border-b border-border/50 bg-secondary/90 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 px-4 py-3">
          <Link
            to="/play"
            aria-label="Switch profile"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-card text-2xl shadow-sm"
          >
            {avatarEmoji(child?.avatar)}
          </Link>
          <div className="flex items-center gap-2">
            <Stat icon="⭐" value={`${xp} XP`} />
            <Stat icon="🏅" value={`${masteredTotal} mastered`} />
            <Stat icon="🔥" value={`${streaks.dayStreak}d`} />
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/stickers/$childId"
              params={{ childId }}
              className="rounded-full bg-card px-3 py-2 text-xs font-bold shadow-sm"
              aria-label="Sticker book"
            >
              🎟️ {stickerCount}
            </Link>
            <Link
              to="/dashboard"
              className="rounded-full bg-card px-3 py-2 text-xs font-bold text-muted-foreground shadow-sm"
            >
              Grown-ups
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-xl px-4 pt-8">
        <h1 className="text-center text-3xl font-black tracking-tight">
          {child ? `${child.name}'s path` : "Learning path"}
        </h1>

        <div className="mt-4 flex justify-center">
          <Mascot pose={mascot.pose} says={mascot.says} size={92} />
        </div>



        <div className="mt-10 flex flex-col items-center gap-8">
          {nodes.map((node, i) => {
            const offset = [0, 64, 0, -64][i % 4] ?? 0;
            const ratio = node.total ? node.mastered / node.total : 0;
            const stars = node.complete ? 3 : ratio >= 0.66 ? 2 : ratio >= 0.33 ? 1 : 0;
            return (
              <div
                key={node.level.id}
                className="flex w-full flex-col items-center"
                style={{ transform: `translateX(${offset}px)` }}
              >
                {node.unlocked ? (
                  <Link
                    to="/session/$childId"
                    params={{ childId }}
                    search={{ level: node.level.id, mode: "learn" as const }}
                    className={`group relative flex h-24 w-24 items-center justify-center rounded-full text-3xl font-black shadow-[0_6px_0_0_oklch(0.5_0.18_27)] transition active:translate-y-1 active:shadow-[0_2px_0_0_oklch(0.5_0.18_27)] ${
                      node.finished
                        ? "bg-accent text-accent-foreground shadow-[0_6px_0_0_oklch(0.78_0.09_180)]"
                        : "bg-primary text-primary-foreground"
                    }`}
                    aria-label={`${node.level.title}${node.finished ? " completed" : ""} — ${stars} of 3 stars — start`}
                  >
                    {node.complete ? "👑" : node.finished ? "✓" : node.level.position}
                  </Link>
                ) : (
                  <div
                    className="flex h-24 w-24 items-center justify-center rounded-full bg-card/70 text-3xl text-muted-foreground shadow-inner"
                    aria-label={`${node.level.title} locked`}
                  >
                    🔒
                  </div>
                )}

                {node.unlocked && (
                  <div className="mt-2 flex gap-1" aria-hidden="true">
                    {[0, 1, 2].map((s) => (
                      <span
                        key={s}
                        className={`text-lg leading-none transition ${
                          s < stars ? "scale-110 opacity-100" : "opacity-25 grayscale"
                        }`}
                      >
                        ⭐
                      </span>
                    ))}
                  </div>
                )}

                <p className="mt-2 text-center text-sm font-bold">{node.level.title}</p>
                <p className="text-xs font-semibold text-muted-foreground">
                  {node.complete
                    ? "👑 All words mastered"
                    : node.finished
                      ? `Completed · ${node.mastered}/${node.total} mastered`
                      : `${node.practised}/${node.total} read · ${node.mastered}/${node.total} mastered`}
                </p>

              </div>
            );
          })}

        </div>

        <div className="mt-12 rounded-3xl bg-card p-6 text-center shadow-sm">
          <p className="text-4xl">🔁</p>
          <h2 className="mt-2 text-xl font-black">Word review</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {masteredTotal > 0
              ? `Practise the ${masteredTotal} word${masteredTotal === 1 ? "" : "s"} already mastered so they stay sharp.`
              : "Master a few words first, then come back to review them."}
          </p>
          {masteredTotal > 0 && (
            <Link
              to="/session/$childId"
              params={{ childId }}
              search={{ mode: "review" as const }}
              className="mt-4 inline-block rounded-full bg-accent px-8 py-3 text-lg font-black text-accent-foreground shadow-[0_4px_0_0_oklch(0.78_0.09_180)] transition active:translate-y-1 active:shadow-none"
            >
              Start review
            </Link>
          )}
        </div>

        <Link
          to="/stickers/$childId"
          params={{ childId }}
          className="mt-6 flex items-center justify-between rounded-3xl bg-card p-6 shadow-sm"
        >
          <span>
            <span className="block text-xl font-black">🎟️ Sticker book</span>
            <span className="block text-sm text-muted-foreground">
              {stickerCount} of {STICKERS.length} stickers collected
            </span>
          </span>
          <span className="text-3xl" aria-hidden>
            →
          </span>
        </Link>

      </div>
    </main>
  );
}

function Stat({ icon, value }: { icon: string; value: string }) {
  return (
    <span className="flex items-center gap-1 rounded-full bg-card px-3 py-2 text-sm font-black shadow-sm">
      <span aria-hidden>{icon}</span>
      {value}
    </span>
  );
}
