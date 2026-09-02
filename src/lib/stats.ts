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

export type DayActivity = {
  /** Short label like "Mon". */
  label: string;
  /** Blend attempts that day (one per completed word). */
  words: number;
  /** Accuracy across all attempts that day, 0-100 (null when no attempts). */
  accuracy: number | null;
  minutes: number;
};

/** Per-day activity for the last 7 days, oldest first. */
export function weeklyActivity(attempts: Attempt[]): DayActivity[] {
  const days: DayActivity[] = [];
  const byKey = new Map<string, Attempt[]>();
  for (const a of attempts) {
    const key = dayKey(a.created_at);
    byKey.set(key, [...(byKey.get(key) ?? []), a]);
  }
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const rows = byKey.get(dayKey(d.toISOString())) ?? [];
    const blends = rows.filter((r) => r.kind === "blend");
    const ms = rows.reduce((sum, r) => sum + (r.duration_ms ?? 0), 0);
    days.push({
      label: d.toLocaleDateString(undefined, { weekday: "short" }),
      words: blends.length,
      accuracy: rows.length ? Math.round((rows.filter((r) => r.correct).length / rows.length) * 100) : null,
      minutes: Math.round(ms / 6000) / 10,
    });
  }
  return days;
}

/** Words mastered in the last 7 days. */
export function wordsLearnedThisWeek(mastery: Mastery[]): number {
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  return mastery.filter((m) => m.mastered_at && Date.parse(m.mastered_at) >= cutoff).length;
}

/** Total recorded practice time in minutes. */
export function practiceMinutes(attempts: Attempt[]): number {
  return Math.round(attempts.reduce((s, a) => s + (a.duration_ms ?? 0), 0) / 6000) / 10;
}

export type WeakSpot = {
  wordId: string;
  text: string;
  errors: number;
};

/** Words with the most recorded mistakes, most-missed first. */
export function weakWords(attempts: Attempt[], wordText: Map<string, string>, limit = 6): WeakSpot[] {
  const errors = new Map<string, number>();
  for (const a of attempts) {
    if (a.correct) continue;
    errors.set(a.word_id, (errors.get(a.word_id) ?? 0) + 1);
  }
  return [...errors.entries()]
    .map(([wordId, count]) => ({ wordId, text: wordText.get(wordId) ?? "?", errors: count }))
    .sort((a, b) => b.errors - a.errors)
    .slice(0, limit);
}

/** One-line plain-English status for the parent dashboard. */
export function childStatus(attempts: Attempt[]): string {
  if (attempts.length === 0) return "Just getting started";
  const latest = Math.max(...attempts.map((a) => Date.parse(a.created_at)));
  const daysSince = (Date.now() - latest) / (24 * 60 * 60 * 1000);
  if (daysSince > 3) return "Hasn't practised in a few days";
  const recent = attempts.slice(0, 50);
  const accuracy = recent.filter((a) => a.correct).length / recent.length;
  if (accuracy >= 0.8) return "On track — great work";
  if (accuracy >= 0.6) return "Practising steadily";
  return "Could use some gentle practice";
}
