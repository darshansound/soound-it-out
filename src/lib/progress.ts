import { LEVEL_MASTERY_RATIO } from "@/lib/phonics";
import type { Mastery, Word } from "@/lib/queries";

export type LevelStanding = {
  total: number;
  mastered: number;
  practised: number;
  /** Enough to open the next level. */
  canAdvance: boolean;
  /** Level is done — every word read, or 80% mastered. */
  finished: boolean;
  /** Every word fully mastered — earns the crown. */
  complete: boolean;
};

/**
 * A level is finished (and opens the next one) when every word in it has been
 * read correctly at least once, or when 80% of its words are fully mastered.
 * The crown needs every word mastered (3 clean reads each).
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
  const finished = total > 0 && (practised >= total || ratio >= LEVEL_MASTERY_RATIO);
  return {
    total,
    mastered,
    practised,
    finished,
    complete: total > 0 && mastered >= total,
    canAdvance: finished,
  };
}

