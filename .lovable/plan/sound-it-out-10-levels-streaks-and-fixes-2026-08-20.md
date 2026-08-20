# Sound It Out — 10 levels, streaks, and fixes

## 1. The 10 levels (proposed)

Classic synthetic-phonics order (Letters & Sounds style). Each level = 8–10 words, unlocks the next at 80% mastery (3 clean reads per word).

| # | Focus | Sounds / patterns | Example words |
|---|---|---|---|
| 1 | First sounds | s a t p i n | sat, pin, tap, nap, sit, tin, pit, pan |
| 2 | Next consonants | m d g o c k | mad, dog, cat, kid, mop, got, cod, dig |
| 3 | Short vowels e/u | e u r h b f l | bed, hut, rug, fun, leg, hen, bus, red |
| 4 | Last single letters | j v w x y z | jam, van, wet, fix, yes, zip, box, jog |
| 5 | Double letters | ff ll ss zz ck | puff, bell, hiss, buzz, duck, sock, mess, hill |
| 6 | Consonant blends (start) | sp st sn tr cr fl | stop, spin, snap, trip, crab, flag, plum, grin |
| 7 | Consonant blends (end) | nd mp st nt lt | hand, jump, nest, tent, milk, belt, lamp, wind |
| 8 | Consonant digraphs | sh ch th ng | ship, chin, thin, ring, shop, chop, bath, king |
| 9 | Long vowels (magic e) | a_e i_e o_e u_e | cake, bike, home, cube, name, five, rope, tune |
| 10 | Vowel teams | ai ee oa oo ay | rain, feet, boat, moon, play, seed, coat, tail |

Every new grapheme in levels 5–10 gets its own recorded phoneme clip (sh, ch, th, ng, ai, ee, oa, oo, ay, a_e…), plus word clips for all new words, generated the same way as the current audio.

## 2. Fixes and changes

**Level 2 won't unlock** — the session decides unlock from cached progress that can be stale mid-session. Change to recompute mastery counts straight from the database right after each word is saved, then unlock the next level from that fresh count. Also re-check unlock on the path screen so a completed level never gets stuck.

**"Words" chip is unclear** — relabel to "🏅 12 mastered" and add a tooltip/caption. XP chip stays.

**Remove the answer giveaway** — during segmenting, the tiles above no longer reveal the current letter. Solved sounds stay visible, the current slot shows a listening dot (🔊 pulse), upcoming slots stay blank. The child hears the sound and picks from the choices without seeing it.

**Streaks**
- Day streak: consecutive days with at least one completed word.
- Word streak: current and best run of words read with no mistakes.
- Both shown on the child path header (🔥) and broken out per child on the parent dashboard.

**Background** — revert to the earlier warm/cream palette, drop the bright blue.

## 3. Technical notes

- Migration adds levels 5–10 with their words and graphemes (literal INSERTs), keeping existing IDs untouched.
- Streaks computed from the existing `attempts` and `word_mastery` rows; a small `daily_activity` view/derivation, no new tracking needed.
- Unlock logic moved into one helper that reads counts via a single query, used by both the session and the path screen.
- Audio generated with the existing TTS pipeline into `public/audio/phonemes` and `public/audio/words`, with speech-synthesis fallback intact.
