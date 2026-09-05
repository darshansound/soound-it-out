# Ellie the Elephant + Surprise Sticker Rewards

Make the app feel like a game with a friendly mascot and a collectible sticker reward each time a level is finished.

## The mascot

Ellie, a cheerful little elephant with a soft grey-blue body and a warm orange scarf (a quiet nod to Longhorns and Otto the Orange). Drawn as a set of illustrated poses so she can react:

- Waving hello
- Cheering with arms up
- Thinking / encouraging (after a wrong answer)
- Holding a star (level finished)

Where she appears (kept out of the way during exercises):

- Learning path: Ellie stands beside the next level to play, with a short speech bubble ("Let's sound out some words!", "You're on a 3-day streak!").
- Level start: a quick wave as the lesson opens.
- Word mastered / level complete: cheering pose in the celebration screen.
- Empty states and the child's home screen.

## Sticker rewards

When a child finishes a level, a mystery box appears. They tap it, it bursts open, and a random sticker they don't own yet pops out with a little bounce and sparkle.

- 30 stickers total: animals, space, food, weather, sport, plus a few rarer "shiny" ones.
- Duplicate protection: unearned stickers are drawn first; once all are collected, extra finishes give a shiny star instead.
- A Sticker Book page (reached from the path) shows every sticker earned, with empty grey slots for the ones still to collect — the pull to keep going.
- Stickers are saved per child, so each child has their own collection.

## Extras that add fun for little cost

- Confetti burst and a happy chime on level completion.
- The mascot's speech bubble reflects real progress (streak days, words mastered).

## Technical notes

- New images: mascot poses generated as transparent PNGs in `src/assets/`; stickers as a single generated sprite set or individual small PNGs, referenced from a `src/lib/stickers.ts` catalogue (id, name, emoji fallback, rarity).
- New table `child_stickers` (child_id, sticker_id, earned_at, unique per child+sticker) with GRANTs and RLS scoped through the existing `owns_child()` helper, matching the other child tables.
- Sticker award happens in the session's `done` phase for `learn` mode when `levelStanding(...).finished` first becomes true; the drawn sticker is inserted client-side and the progress query invalidated.
- New route `src/routes/_authenticated/stickers.$childId.tsx` for the sticker book, linked from the learning path header.
- Mascot rendered by a small `Mascot` component (pose prop + optional speech bubble) used on the path, session celebration, and child home.
- No changes to phonics logic, audio, or unlock rules.
