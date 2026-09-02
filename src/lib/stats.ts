import type { Attempt, Mastery } from "@/lib/queries";

export type Streaks = {
  /** Consecutive days (up to today) with at least one recorded attempt. */
  dayStreak: number;
  /** Words read right now without a single wrong tap. */
  wordStreak: number;
  /** Best ever run of mistake-free words. */
  bestWordStreak: number;
  /** Words completed today. */
  wordsToday: number;
};

function dayKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/** Derive day + word streaks from the child's attempt history. */
export function computeStreaks(attempts: Attempt[]): Streaks {
  const asc = [...attempts].sort((a, b) => a.created_at.localeCompare(b.created_at));

  const days = new Set(asc.map((a) => dayKey(a.created_at)));
  let dayStreak = 0;
  const cursor = new Date();
  if (!days.has(dayKey(cursor.toISOString()))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(dayKey(cursor.toISOString()))) {
    dayStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  let wordStreak = 0;
  let bestWordStreak = 0;
  let clean = true;
  let wordsToday = 0;
  const today = dayKey(new Date().toISOString());
  for (const a of asc) {
    if (!a.correct) clean = false;
    if (a.kind !== "blend") continue;
    if (dayKey(a.created_at) === today) wordsToday += 1;
    wordStreak = clean ? wordStreak + 1 : 0;
    bestWordStreak = Math.max(bestWordStreak, wordStreak);
    clean = true;
  }

  return { dayStreak, wordStreak, bestWordStreak, wordsToday };
}
