import { LEVEL_MASTERY_RATIO } from "@/lib/phonics";
import type { Mastery, Word } from "@/lib/queries";

export type LevelStanding = {
  total: number;
  mastered: number;
  practised: number;
  /** Enough to open the next level. */
  canAdvance: boolean;
  /** Fully mastered — earns the crown. */
  complete: boolean;
};

/**
 * A level opens the next one when the child has read at least 80% of its words
 * correctly once, or when 80% of its words are fully mastered. The stricter
 * mastery bar still decides the crown.
 */
export function levelStanding(levelWords: Word[], mastery: Mastery[]): LevelStanding {
  const total = levelWords.length;
  const byWord = new Map(mastery.map((m) => [m.word_id, m]));
  let mastered = 0;
  let practised = 0;
  for (const w of levelWords) {
    const row = byWord.get(w.id);
    if (!row) continue;
    if (row.mastered_at) mastered += 1;
    if (row.total_correct > 0 || row.mastered_at) practised += 1;
  }
  const ratio = total ? mastered / total : 0;
  const practisedRatio = total ? practised / total : 0;
  const complete = total > 0 && ratio >= LEVEL_MASTERY_RATIO;
  return {
    total,
    mastered,
    practised,
    complete,
    canAdvance: total > 0 && (complete || practisedRatio >= LEVEL_MASTERY_RATIO),
  };
}
