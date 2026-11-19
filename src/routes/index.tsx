import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sound It Out — structured phonics practice for ages 4–7" },
      {
        name: "description",
        content:
          "A structured-literacy phonics app for ages 4–7. Children segment and blend real words; parents get level-by-level progress, accuracy and tricky-sound reports.",
      },
      { property: "og:title", content: "Sound It Out — phonics practice for ages 4–7" },
      {
        property: "og:description",
        content:
          "Segment, blend, master. Audio-first phonics for young readers with a parent progress dashboard.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const STEPS = [
  {
    emoji: "🔊",
    title: "Hear the sound",
    body: "Every prompt is spoken aloud. Almost no reading required to play.",
  },
  {
    emoji: "👆",
    title: "Sound it out",
    body: "The child taps each phoneme in order — s · a · t — with a gentle hint on a miss.",
  },
  {
    emoji: "🗣️",
    title: "Blend the word",
    body: "Sounds join into the whole word. Three clean runs and the word is mastered.",
  },
  {
    emoji: "📈",
    title: "Parents see the truth",
    body: "Per-attempt data becomes real progress: accuracy, mastery and tricky sounds.",
  },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <span className="text-2xl font-black tracking-tight">Sound It Out</span>
        <Link
          to="/auth"
          className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition hover:opacity-90"
        >
          Parent sign in
        </Link>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pt-10 pb-20">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="text-sm font-bold tracking-widest text-primary uppercase">
                Ages 4–7 · Structured literacy
              </p>
              <h1 className="mt-4 text-5xl leading-[1.05] font-black tracking-tight sm:text-6xl">
                Every word,
                <br />
                one sound at a time.
              </h1>
              <p className="mt-6 max-w-lg text-lg text-muted-foreground">
                Sound It Out teaches early reading the way it actually works: segment each phoneme,
                blend the word, master it, unlock the next level. Mistakes get a hint, never a fail
                screen.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/auth"
                  className="rounded-full bg-primary px-8 py-4 text-lg font-bold text-primary-foreground shadow-md transition hover:scale-105"
                >
                  Create a parent account
                </Link>
                <Link
                  to="/play"
                  className="rounded-full border-2 border-border px-8 py-4 text-lg font-bold transition hover:bg-accent"
                >
                  I&apos;m already signed in
                </Link>
              </div>
            </div>

            <div className="rounded-[2rem] bg-secondary p-8 shadow-sm">
              <p className="text-center text-sm font-bold text-muted-foreground">
                Level 1 — s a t p i n
              </p>
              <div className="mt-6 flex justify-center gap-3">
                {["s", "a", "t"].map((p, i) => (
                  <span
                    key={p}
                    className={`flex h-24 w-24 items-center justify-center rounded-3xl text-5xl font-black ${
                      i < 2 ? "bg-primary text-primary-foreground" : "bg-card ring-4 ring-primary"
                    }`}
                  >
                    {p}
                  </span>
                ))}
              </div>
              <p className="mt-8 text-center text-lg font-bold">Now blend them together!</p>
              <p className="mt-3 text-center text-5xl font-black text-primary">sat</p>
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-card py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-3xl font-black tracking-tight">How the loop works</h2>
            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s) => (
                <div key={s.title}>
                  <span className="text-4xl">{s.emoji}</span>
                  <h3 className="mt-3 text-xl font-black">{s.title}</h3>
                  <p className="mt-2 text-muted-foreground">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20">
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <h2 className="text-3xl font-black tracking-tight">Built for how kids actually use</h2>
              <ul className="mt-6 space-y-3 text-muted-foreground">
                <li>• No child logins, no child email, no advertising.</li>
                <li>• A first name and an avatar is all we ever store about a child.</li>
                <li>• Parents hold the account and can delete a profile at any time.</li>
                <li>• Consent is captured before any child profile can be created.</li>
              </ul>
            </div>
            <div>
              <h2 className="text-3xl font-black tracking-tight">Mastery, not badges</h2>
              <ul className="mt-6 space-y-3 text-muted-foreground">
                <li>• A word is mastered after 3 clean runs with no error in between.</li>
                <li>• A level unlocks the next one when 80% of its words are mastered.</li>
                <li>• Mastered levels stay replayable for confidence practice.</li>
                <li>• Every tap is logged, so the dashboard shows learning, not screen time.</li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        <Link to="/world" className="font-semibold hover:text-foreground">World Map</Link>
        <span className="px-2">·</span>
        <Link to="/contact" className="font-semibold hover:text-foreground">
          Contact us
        </Link>
        <span className="px-2">·</span>
        <Link to="/privacy" className="font-semibold hover:text-foreground">
          Privacy
        </Link>
        <span className="px-2">·</span>
        <Link to="/terms" className="font-semibold hover:text-foreground">
          Terms
        </Link>
        <span className="px-2">·</span>
        <span>Sound It Out — phonics practice for young readers.</span>
      </footer>

    </div>
  );
}
