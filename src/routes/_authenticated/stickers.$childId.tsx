import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { Mascot } from "@/components/Mascot";
import { childrenQuery, childStickersQuery } from "@/lib/queries";
import { STICKERS } from "@/lib/stickers";

export const Route = createFileRoute("/_authenticated/stickers/$childId")({
  head: () => ({
    meta: [
      { title: "Sticker book — Sound It Out" },
      {
        name: "description",
        content: "Every sticker earned by finishing phonics levels, and the ones still to collect.",
      },
      { property: "og:title", content: "Sticker book — Sound It Out" },
      { property: "og:description", content: "Collect a surprise sticker for every level finished." },
    ],
  }),
  component: StickerBook,
});

function StickerBook() {
  const { childId } = Route.useParams();
  const { data: children = [] } = useQuery(childrenQuery);
  const { data: stickers = [] } = useQuery(childStickersQuery(childId));

  const child = children.find((c) => c.id === childId);
  const owned = new Set(stickers.map((s) => s.sticker_id));

  return (
    <main className="min-h-screen bg-secondary pb-20">
      <header className="sticky top-0 z-10 border-b border-border/50 bg-secondary/90 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <Link
            to="/play/$childId"
            params={{ childId }}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-card text-xl shadow-sm"
            aria-label="Back to the path"
          >
            ←
          </Link>
          <span className="rounded-full bg-card px-3 py-2 text-sm font-black shadow-sm">
            {owned.size}/{STICKERS.length} collected
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-xl px-4 pt-8">
        <h1 className="text-center text-3xl font-black tracking-tight">
          {child ? `${child.name}'s sticker book` : "Sticker book"}
        </h1>
        <div className="mt-4 flex justify-center">
          <Mascot
            pose={owned.size > 0 ? "cheer" : "wave"}
            size={88}
            says={
              owned.size === 0
                ? "Finish a level to win your first sticker!"
                : owned.size === STICKERS.length
                  ? "Wow! You collected them all!"
                  : `${STICKERS.length - owned.size} more to find!`
            }
          />
        </div>

        <div className="mt-8 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {STICKERS.map((sticker) => {
            const has = owned.has(sticker.id);
            return (
              <div
                key={sticker.id}
                className={`flex aspect-square flex-col items-center justify-center rounded-2xl p-2 text-center ${
                  has
                    ? `bg-card shadow-sm ${sticker.shiny ? "ring-2 ring-primary" : ""}`
                    : "bg-card/40"
                }`}
                title={has ? sticker.name : "Not collected yet"}
              >
                <span className={`text-3xl ${has ? "" : "opacity-20 grayscale"}`} aria-hidden>
                  {has ? sticker.emoji : "❔"}
                </span>
                <span className="mt-1 text-[10px] leading-tight font-bold text-muted-foreground">
                  {has ? sticker.name : "???"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
