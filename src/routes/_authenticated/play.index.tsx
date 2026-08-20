import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { avatarEmoji } from "@/lib/phonics";
import { childrenQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/play/")({
  head: () => ({
    meta: [
      { title: "Who's playing? — Sound It Out" },
      { name: "description", content: "Pick a child profile to start a sounding-out session." },
      { property: "og:title", content: "Who's playing? — Sound It Out" },
      { property: "og:description", content: "Pick a child profile to start practising." },
    ],
  }),
  component: PickProfile,
});

function PickProfile() {
  const { data: children = [], isLoading } = useQuery(childrenQuery);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-secondary px-4 py-12">
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Who&apos;s playing?</h1>
      <div className="mt-10 flex flex-wrap justify-center gap-6">
        {isLoading && <p className="text-muted-foreground">Loading…</p>}
        {!isLoading && children.length === 0 && (
          <div className="text-center">
            <p className="text-muted-foreground">No child profiles yet.</p>
            <Button asChild className="mt-4">
              <Link to="/dashboard">Add one</Link>
            </Button>
          </div>
        )}
        {children.map((child) => (
          <Link
            key={child.id}
            to="/play/$childId"
            params={{ childId: child.id }}
            className="flex w-36 flex-col items-center gap-3 rounded-3xl bg-card p-6 shadow-sm transition hover:scale-105 hover:shadow-md"
          >
            <span className="flex h-24 w-24 items-center justify-center rounded-full bg-accent text-5xl">
              {avatarEmoji(child.avatar)}
            </span>
            <span className="text-lg font-bold">{child.name}</span>
          </Link>
        ))}
      </div>
      <Button asChild variant="ghost" className="mt-12">
        <Link to="/dashboard">Grown-ups: back to dashboard</Link>
      </Button>
    </main>
  );
}
