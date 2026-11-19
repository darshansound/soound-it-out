import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/world")({
  head: () => ({
    meta: [
      { title: "World Map Adventure — Sound It Out" },
      { name: "description", content: "Spin the globe and explore countries, flags, hellos and fun facts in a kid-friendly world map game." },
      { property: "og:title", content: "World Map Adventure — Sound It Out" },
      { property: "og:description", content: "A kid-friendly interactive globe to learn countries and flags." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WorldPage,
});

function WorldPage() {
  return (
    <div className="fixed inset-0 bg-background">
      <iframe src="/world/index.html" title="World Map Adventure" className="h-full w-full border-0" allow="autoplay; fullscreen" />
      <Link to="/" className="absolute left-3 top-20 rounded-full bg-card px-4 py-2 text-sm font-bold text-foreground shadow">← Home</Link>
    </div>
  );
}
