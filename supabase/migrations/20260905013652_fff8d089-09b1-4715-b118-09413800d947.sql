CREATE TABLE public.child_stickers (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  sticker_id text NOT NULL,
  earned_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (child_id, sticker_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.child_stickers TO authenticated;
GRANT ALL ON public.child_stickers TO service_role;

ALTER TABLE public.child_stickers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "stickers of own children select" ON public.child_stickers
  FOR SELECT TO authenticated USING (public.owns_child(child_id));

CREATE POLICY "stickers of own children insert" ON public.child_stickers
  FOR INSERT TO authenticated WITH CHECK (public.owns_child(child_id));