import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export type Level = {
  id: string;
  position: number;
  title: string;
  description: string;
  graphemes: string[];
};

export type Word = {
  id: string;
  level_id: string;
  text: string;
  phonemes: string[];
  position: number;
};

export type Child = {
  id: string;
  parent_id: string;
  name: string;
  avatar: string;
  created_at: string;
};

export type Mastery = {
  id: string;
  child_id: string;
  word_id: string;
  correct_streak: number;
  total_correct: number;
  total_errors: number;
  mastered_at: string | null;
};

export type LevelProgress = {
  id: string;
  child_id: string;
  level_id: string;
  unlocked: boolean;
  mastered_at: string | null;
};

export type Attempt = {
  id: string;
  child_id: string;
  word_id: string;
  phoneme: string | null;
  kind: string;
  correct: boolean;
  duration_ms: number | null;
  created_at: string;
};

function unwrap<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return (data ?? []) as T;
}

export const childrenQuery = queryOptions({
  queryKey: ["children"],
  queryFn: async () =>
    unwrap<Child[]>(
      await supabase.from("children").select("*").order("created_at", { ascending: true }),
    ),
});

export const contentQuery = queryOptions({
  queryKey: ["content"],
  queryFn: async () => {
    const levels = unwrap<Level[]>(
      await supabase.from("levels").select("*").order("position", { ascending: true }),
    );
    const words = unwrap<Word[]>(
      await supabase.from("words").select("*").order("position", { ascending: true }),
    );
    return { levels, words };
  },
});

export const childProgressQuery = (childId: string) =>
  queryOptions({
    queryKey: ["progress", childId],
    queryFn: async () => {
      const mastery = unwrap<Mastery[]>(
        await supabase.from("word_mastery").select("*").eq("child_id", childId),
      );
      const levelProgress = unwrap<LevelProgress[]>(
        await supabase.from("level_progress").select("*").eq("child_id", childId),
      );
      const attempts = unwrap<Attempt[]>(
        await supabase
          .from("attempts")
          .select("*")
          .eq("child_id", childId)
          .order("created_at", { ascending: false })
          .limit(500),
      );
      return { mastery, levelProgress, attempts };
    },
  });

export type ChildSticker = {
  id: string;
  child_id: string;
  sticker_id: string;
  earned_at: string;
};

export const childStickersQuery = (childId: string) =>
  queryOptions({
    queryKey: ["stickers", childId],
    queryFn: async () =>
      unwrap<ChildSticker[]>(
        await supabase
          .from("child_stickers")
          .select("*")
          .eq("child_id", childId)
          .order("earned_at", { ascending: false }),
      ),
  });
