import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { avatarEmoji, LEVEL_MASTERY_RATIO } from "@/lib/phonics";
import { childProgressQuery, childrenQuery, contentQuery } from "@/lib/queries";
import { computeStreaks, practiceMinutes, weakWords, weeklyActivity, wordsLearnedThisWeek } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/children/$childId")({
  head: () => ({
    meta: [
      { title: "Child progress — Sound It Out" },
      {
        name: "description",
        content:
          "Level-by-level phonics progress: words mastered, accuracy, tricky sounds and recent activity.",
      },
      { property: "og:title", content: "Child progress — Sound It Out" },
      { property: "og:description", content: "Words mastered, accuracy and tricky sounds." },
    ],
  }),
  component: ChildProgress,
});

function ChildProgress() {
  const { childId } = Route.useParams();
  const { data: children = [] } = useQuery(childrenQuery);
  const { data: content } = useQuery(contentQuery);
  const { data: progress } = useQuery(childProgressQuery(childId));

  const child = children.find((c) => c.id === childId);
  const levels = content?.levels ?? [];
  const words = content?.words ?? [];
  const mastery = progress?.mastery ?? [];
  const levelProgress = progress?.levelProgress ?? [];
  const attempts = progress?.attempts ?? [];

  const masteredIds = new Set(mastery.filter((m) => m.mastered_at).map((m) => m.word_id));
  const totalCorrect = attempts.filter((a) => a.correct).length;
  const accuracy = attempts.length ? Math.round((totalCorrect / attempts.length) * 100) : 0;

  const errorsByPhoneme = new Map<string, number>();
  for (const a of attempts) {
    if (!a.correct && a.phoneme) {
      errorsByPhoneme.set(a.phoneme, (errorsByPhoneme.get(a.phoneme) ?? 0) + 1);
    }
  }
  const trickiest = [...errorsByPhoneme.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const wordById = new Map(words.map((w) => [w.id, w]));
  const wordTextById = new Map(words.map((w) => [w.id, w.text]));
  const streaks = computeStreaks(attempts);
  const week = weeklyActivity(attempts);
  const weekMax = Math.max(1, ...week.map((d) => d.words));
  const trickyWords = weakWords(attempts, wordTextById);

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link to="/dashboard" className="text-sm font-medium text-muted-foreground">
            ← Dashboard
          </Link>
          <Button asChild size="sm" variant="secondary">
            <Link to="/play/$childId" params={{ childId }}>
              Play
            </Link>
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary text-3xl">
            {avatarEmoji(child?.avatar)}
          </span>
          <div>
            <h1 className="text-3xl font-black tracking-tight">{child?.name ?? "Child"}</h1>
            <p className="text-muted-foreground">
              {masteredIds.size} words mastered · {accuracy}% accuracy · {attempts.length} recorded
              attempts
            </p>
          </div>
        </div>

        <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Day streak" value={`🔥 ${streaks.dayStreak}`} hint="days in a row" />
          <StatCard label="Word streak" value={`⚡ ${streaks.wordStreak}`} hint={`best ${streaks.bestWordStreak}`} />
          <StatCard label="This week" value={`📖 ${wordsLearnedThisWeek(mastery)}`} hint="words mastered" />
          <StatCard label="Practice time" value={`⏱️ ${practiceMinutes(attempts)}`} hint="minutes total" />
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">This week</CardTitle>
              <CardDescription>Words practised per day · accuracy underneath</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-2">
                {week.map((d, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <div className="flex h-24 w-full items-end">
                      <div
                        className={`w-full rounded-t-lg ${d.words > 0 ? "bg-primary/80" : "bg-muted"}`}
                        style={{ height: `${d.words > 0 ? Math.max(8, (d.words / weekMax) * 100) : 6}%` }}
                      />
                    </div>
                    <p className="text-xs font-semibold">{d.label}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {d.accuracy == null ? "—" : `${d.accuracy}%`}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Tricky words</CardTitle>
              <CardDescription>Words with the most mistakes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {trickyWords.length === 0 ? (
                <p className="text-sm text-muted-foreground">No mistakes yet — amazing!</p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {trickyWords.map((s) => (
                      <span key={s.wordId} className="rounded-full bg-muted px-3 py-1 text-sm font-bold">
                        {s.text} <span className="text-muted-foreground">×{s.errors}</span>
                      </span>
                    ))}
                  </div>
                  <Button asChild>
                    <Link to="/session/$childId" params={{ childId }} search={{ mode: "tricky" }}>
                      Practise these
                    </Link>
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </section>

        <section className="mt-10 grid gap-4 md:grid-cols-2">
          {levels.map((level) => {
            const levelWords = words.filter((w) => w.level_id === level.id);
            const mastered = levelWords.filter((w) => masteredIds.has(w.id)).length;
            const lp = levelProgress.find((p) => p.level_id === level.id);
            const pct = levelWords.length ? Math.round((mastered / levelWords.length) * 100) : 0;
            return (
              <Card key={level.id}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-lg">
                    <span>{level.title}</span>
                    <span className="text-xs font-medium text-muted-foreground">
                      {lp?.mastered_at ? "Mastered" : lp?.unlocked ? "In progress" : "Locked"}
                    </span>
                  </CardTitle>
                  <CardDescription>{level.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Progress value={pct} />
                  <p className="mt-2 text-sm text-muted-foreground">
                    {mastered} of {levelWords.length} words mastered (needs{" "}
                    {Math.round(LEVEL_MASTERY_RATIO * 100)}% to unlock the next level)
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {levelWords.map((w) => (
                      <span
                        key={w.id}
                        className={`rounded-md px-2 py-1 text-sm font-semibold ${
                          masteredIds.has(w.id)
                            ? "bg-primary/15 text-primary"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {w.text}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </section>

        <section className="mt-10 grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Trickiest sounds</CardTitle>
              <CardDescription>Sounds with the most incorrect taps</CardDescription>
            </CardHeader>
            <CardContent>
              {trickiest.length === 0 ? (
                <p className="text-sm text-muted-foreground">No errors recorded yet.</p>
              ) : (
                <ul className="space-y-2">
                  {trickiest.map(([phoneme, count]) => (
                    <li key={phoneme} className="flex items-center justify-between text-sm">
                      <span className="text-lg font-bold">/{phoneme}/</span>
                      <span className="text-muted-foreground">{count} misses</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent activity</CardTitle>
              <CardDescription>Last 15 attempts</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-1.5 text-sm">
                {attempts.slice(0, 15).map((a) => (
                  <li key={a.id} className="flex items-center justify-between">
                    <span>
                      <span className="font-semibold">{wordById.get(a.word_id)?.text ?? "—"}</span>
                      {a.phoneme ? ` · /${a.phoneme}/` : " · blend"}
                    </span>
                    <span className={a.correct ? "text-primary" : "text-destructive"}>
                      {a.correct ? "correct" : "retry"}
                    </span>
                  </li>
                ))}
                {attempts.length === 0 && (
                  <li className="text-muted-foreground">Nothing yet — start a session.</li>
                )}
              </ul>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}

function StatCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Card>
      <CardContent className="px-4 py-3">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-xl font-black">{value}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}
