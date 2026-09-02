# Parent Dashboard, Practice Depth & Smarter Review

Three feature areas, then hosting. Payments stay deferred until after this lands.

## 1. More practice per level

- **Expand every level from 8 to 12 words** (40 new words across the 10 levels), matched to each level's existing grapheme set:
  - L1–L4: new CVC words using only that level's letters
  - L5: more double-letter words (ff/ll/ss/zz/ck)
  - L6/L7: more starting/ending blends
  - L8: more sh/ch/th/ng words
  - L9: more magic-e words, L10: more vowel-team words
- Generate a recorded word audio clip for every new word (same AI TTS + ffmpeg trim/normalize pipeline as before), so lessons stay audio-first.
- **Repeat-level practice:** tapping a finished level starts a practice session that prioritizes words not yet mastered, then least-recently-read words — instead of always replaying all words in fixed order.
- **Tricky-words practice:** a new session mode that pulls the words and phonemes the child has missed most (from their attempt history).

## 2. Smarter, bigger review mode

- Review picks from mastered words **prioritized by spaced repetition**: least-recently reviewed first, words with past mistakes boosted.
- Session length grows from 6 to **10 words**.
- Add an end-of-review recap (words reviewed, accuracy, XP earned) and keep review counting toward streaks.

## 3. Parent dashboard upgrade

- **At-a-glance summary cards** per child on the main dashboard: day streak, word streak, words learned this week, current level, and a one-line plain-English status ("On track", "Needs a little practice").
- **Weekly activity** on the child progress page: words learned and accuracy per day for the last 7 days, plus total practice time.
- **Weak spots panel**: top missed sounds and words with a "Practise these" button that launches a tricky-words session for that child.
- Keep existing level-by-level cards, trickiest sounds, and recent activity.

## 4. Custom domain (hosting)

Your site is already hosted and live at **sound-it-out.lovable.app** — that hosting is included, nothing more to set up there. To use your own domain (e.g. sounditout.com):

1. Tell me the domain name you want (or buy one via **Project Settings → Domains → Buy new domain**).
2. I'll run the domain connection flow, which stages an in-chat card walking you through DNS — automatic for Lovable-bought domains, guided record setup for domains you own elsewhere.
3. Once DNS verifies (up to 72h, usually minutes), SSL is provisioned automatically and I'll republish so the domain serves the app.

## Later (not in this plan)

- Payment gateway (Stripe/Paddle subscriptions) — after the learning loop is polished.
- iOS app via Capacitor wrap — after the web MVP is stable.

## Technical details

- New words added via a database migration with literal `INSERT`s (level-matched, with positions after the existing 8 words per level).
- Audio: `gpt-4o-mini-tts` word clips, trimmed and loudness-normalized, saved under `public/audio/words/` and verified served with 200s.
- Repeat/tricky/review selection reads `word_mastery` and `attempts` (already tracked); no schema changes needed for selection logic.
- Session route gains `mode: "tricky"`; review mode queue building changes to spaced-repetition ordering (sort by last attempt date ascending, error-weighted).
- Dashboard widgets are computed client-side from the existing `childProgressQuery` data (attempts, mastery) — new helpers in `src/lib/stats.ts` for weekly buckets and weak-spot ranking.
- All new queries stay under the existing parent-child RLS policies; no new tables required.
