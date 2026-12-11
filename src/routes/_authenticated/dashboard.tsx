import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { removalMessage } from "@/lib/parent-safety";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { AVATARS, avatarEmoji } from "@/lib/phonics";
import { childProgressQuery, childrenQuery, contentQuery } from "@/lib/queries";
import { levelStanding } from "@/lib/progress";
import { childStatus, computeStreaks, wordsLearnedThisWeek } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Parent dashboard — Sound It Out" },
      {
        name: "description",
        content: "Manage child profiles and open detailed phonics progress reports.",
      },
      { property: "og:title", content: "Parent dashboard — Sound It Out" },
      { property: "og:description", content: "Manage child profiles and phonics progress." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: children = [], isLoading } = useQuery(childrenQuery);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string>("fox");
  const [childToRemove, setChildToRemove] = useState<{ id: string; name: string } | null>(null);

  const createChild = useMutation({
    mutationFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      const parentId = userData.user?.id;
      if (!parentId) throw new Error("Not signed in");
      const { error } = await supabase
        .from("children")
        .insert({ parent_id: parentId, name: name.trim(), avatar });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      setOpen(false);
      setName("");
      toast.success("Profile added");
      await queryClient.invalidateQueries({ queryKey: ["children"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeChild = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("children").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      setChildToRemove(null);
      await queryClient.invalidateQueries({ queryKey: ["children"] });
    },
    onError: (e: Error) => toast.error(`Could not remove profile: ${e.message}`),
  });

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link to="/" className="text-xl font-black tracking-tight">
            Sound It Out
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="secondary">
              <Link to="/play">Start playing</Link>
            </Button>
            <Button variant="ghost" onClick={signOut}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tight">Your children</h1>
            <p className="mt-1 text-muted-foreground">
              Add a profile for each child, then hand over the device.
            </p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>Add child</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New child profile</DialogTitle>
                <DialogDescription>
                  First name or nickname only — please don&apos;t use a full name.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="child-name">First name</Label>
                  <Input
                    id="child-name"
                    value={name}
                    maxLength={20}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Avatar</Label>
                  <div className="flex flex-wrap gap-2">
                    {AVATARS.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        aria-label={a.label}
                        onClick={() => setAvatar(a.id)}
                        className={`flex h-12 w-12 items-center justify-center rounded-full border-2 text-2xl transition ${
                          avatar === a.id
                            ? "border-primary bg-primary/10"
                            : "border-border bg-card hover:bg-accent"
                        }`}
                      >
                        {a.emoji}
                      </button>
                    ))}
                  </div>
                </div>
                <Button
                  className="w-full"
                  disabled={!name.trim() || createChild.isPending}
                  onClick={() => createChild.mutate()}
                >
                  Create profile
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading && <p className="text-muted-foreground">Loading…</p>}
          {!isLoading && children.length === 0 && (
            <Card className="sm:col-span-2 lg:col-span-3">
              <CardHeader>
                <CardTitle>No profiles yet</CardTitle>
                <CardDescription>
                  Add your first child profile to unlock the play loop.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
          {children.map((child) => (
            <Card key={child.id}>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-2xl">
                    {avatarEmoji(child.avatar)}
                  </span>
                  <CardTitle className="text-xl">{child.name}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <ChildStreaks childId={child.id} />
                <div className="flex flex-wrap gap-2">
                <Button asChild size="sm">
                  <Link to="/children/$childId" params={{ childId: child.id }}>
                    Progress
                  </Link>
                </Button>
                <Button asChild size="sm" variant="secondary">
                  <Link to="/play/$childId" params={{ childId: child.id }}>
                    Play
                  </Link>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => setChildToRemove({ id: child.id, name: child.name })}
                >
                  Remove
                </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <AlertDialog open={childToRemove !== null} onOpenChange={(open) => { if (!open && !removeChild.isPending) setChildToRemove(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {childToRemove?.name}?</AlertDialogTitle>
            <AlertDialogDescription>{childToRemove ? removalMessage(childToRemove.name) : ""}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removeChild.isPending}>Cancel</AlertDialogCancel>
            <Button variant="destructive" disabled={removeChild.isPending} onClick={() => { if (childToRemove) removeChild.mutate(childToRemove.id); }}>
              {removeChild.isPending ? "Removing…" : "Remove profile"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}

function ChildStreaks({ childId }: { childId: string }) {
  const { data: content } = useQuery(contentQuery);
  const { data } = useQuery(childProgressQuery(childId));
  const attempts = data?.attempts ?? [];
  const mastery = data?.mastery ?? [];
  const streaks = computeStreaks(attempts);
  const thisWeek = wordsLearnedThisWeek(mastery);
  const levels = content?.levels ?? [];
  const words = content?.words ?? [];
  const currentLevel = levels.find(
    (l) => !levelStanding(words.filter((w) => w.level_id === l.id), mastery).finished,
  );
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2 text-sm">
        <Metric label="Day streak" value={`🔥 ${streaks.dayStreak}`} />
        <Metric label="Word streak" value={`⚡ ${streaks.wordStreak}`} />
        <Metric label="This week" value={`📖 ${thisWeek}`} />
        <Metric
          label="Current level"
          value={currentLevel ? `🧗 ${currentLevel.position}` : "🎉 Done!"}
        />
      </div>
      <p className="text-xs text-muted-foreground">{childStatus(attempts)}</p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted px-3 py-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-black">{value}</p>
    </div>
  );
}
