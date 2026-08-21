# Fix level completion, word shuffling mid-lesson, and unlocking

I checked the live progress data for the child profile. It shows the real cause behind all three issues:

- Level 1: 7 of 8 words read, 1 mastered — the level was never fully covered.
- Level 2: only 4 of 8 words read, and no unlock record was ever saved for it.
- No level has a saved "completed" record, even though Level 1 looks finished on screen.

## What's actually going wrong

**The lesson list rebuilds itself mid-lesson.** The word queue is sorted by "least practised first", and it recalculates every time progress is saved (after every word). So after word 1 is saved, the list reorders and the next slot now points at a different word. That's why your daughter saw words she hadn't been asked, why some words never appeared, and why a level ends "finished" with only half its words read.

**Unlocking depends on that incomplete coverage.** Because half the words were never read, Level 2 never reached the bar to open Level 3.

**Unlock state is only guessed on screen, not saved.** Level 2 was playable, but no unlock record exists in the database, so what the child sees and what's stored can disagree between visits.

**Completed levels keep showing a partial ring** because "complete" is measured by a stricter mastery bar (3 clean reads per word) than the bar used to finish a level.

## The fix

1. **Freeze the lesson list when the lesson starts.** Build the word order once at session start and never rebuild it while playing. Progress saves no longer shuffle the remaining words. Every word in the level is presented exactly once per lesson.

2. **Make finishing a level mean covering it.** A level is finished when every word in it has been read correctly at least once in the lesson. That saves an unlock record for the current level and for the next level, immediately.

3. **Save unlock state instead of guessing it.** On opening the path, any level whose predecessor is finished gets a real unlock record written once, so locks never differ between the screen and the stored data. A one-time repair also backfills the records already missing (Level 2 for the current profile).

4. **Show a clear completed state.** A finished level shows a solid node with a check, and a crown once every word is fully mastered (3 clean reads). No partial ring on a finished level; the ring only appears while a level is in progress.

5. **Verify end to end** by playing a full level in the browser and confirming the next level unlocks and stays unlocked after returning to the path.

## Technical notes

- `session.$childId.tsx`: queue moves into a ref/state initialised once (keyed by level + mode) instead of a `useMemo` that depends on `mastery`; word index advances against that frozen list.
- `progress.ts`: `canAdvance` = all level words practised OR mastery ratio ≥ 0.8; `complete` stays the strict mastery bar; add a `finished` flag for the UI's done state.
- `play.$childId.tsx`: replace the derived-unlock display with a write-through effect that upserts missing `level_progress` rows, and render node states from `finished` / `complete`.
