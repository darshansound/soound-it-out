
-- profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  consent_accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile select" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email) VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- roles (future admin surface)
CREATE TYPE public.app_role AS ENUM ('admin','moderator','user');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- children
CREATE TABLE public.children (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  avatar text NOT NULL DEFAULT 'fox',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX children_parent_idx ON public.children(parent_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.children TO authenticated;
GRANT ALL ON public.children TO service_role;
ALTER TABLE public.children ENABLE ROW LEVEL SECURITY;
CREATE POLICY "parent manages own children" ON public.children FOR ALL TO authenticated
USING (auth.uid() = parent_id) WITH CHECK (auth.uid() = parent_id);

CREATE OR REPLACE FUNCTION public.owns_child(_child_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.children c WHERE c.id = _child_id AND c.parent_id = auth.uid())
$$;

-- content
CREATE TABLE public.levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position int NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  graphemes text[] NOT NULL DEFAULT '{}'
);
GRANT SELECT ON public.levels TO authenticated;
GRANT ALL ON public.levels TO service_role;
ALTER TABLE public.levels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "levels readable" ON public.levels FOR SELECT TO authenticated USING (true);

CREATE TABLE public.words (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level_id uuid NOT NULL REFERENCES public.levels(id) ON DELETE CASCADE,
  text text NOT NULL,
  phonemes text[] NOT NULL,
  position int NOT NULL,
  UNIQUE (level_id, text)
);
CREATE INDEX words_level_idx ON public.words(level_id);
GRANT SELECT ON public.words TO authenticated;
GRANT ALL ON public.words TO service_role;
ALTER TABLE public.words ENABLE ROW LEVEL SECURITY;
CREATE POLICY "words readable" ON public.words FOR SELECT TO authenticated USING (true);

-- attempts
CREATE TABLE public.attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  word_id uuid NOT NULL REFERENCES public.words(id) ON DELETE CASCADE,
  phoneme text,
  kind text NOT NULL DEFAULT 'phoneme',
  correct boolean NOT NULL,
  duration_ms int,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX attempts_child_idx ON public.attempts(child_id, created_at DESC);
GRANT SELECT, INSERT ON public.attempts TO authenticated;
GRANT ALL ON public.attempts TO service_role;
ALTER TABLE public.attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "attempts of own children select" ON public.attempts FOR SELECT TO authenticated USING (public.owns_child(child_id));
CREATE POLICY "attempts of own children insert" ON public.attempts FOR INSERT TO authenticated WITH CHECK (public.owns_child(child_id));

-- word mastery
CREATE TABLE public.word_mastery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  word_id uuid NOT NULL REFERENCES public.words(id) ON DELETE CASCADE,
  correct_streak int NOT NULL DEFAULT 0,
  total_correct int NOT NULL DEFAULT 0,
  total_errors int NOT NULL DEFAULT 0,
  mastered_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (child_id, word_id)
);
GRANT SELECT, INSERT, UPDATE ON public.word_mastery TO authenticated;
GRANT ALL ON public.word_mastery TO service_role;
ALTER TABLE public.word_mastery ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mastery of own children" ON public.word_mastery FOR ALL TO authenticated
USING (public.owns_child(child_id)) WITH CHECK (public.owns_child(child_id));

-- level progress
CREATE TABLE public.level_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  level_id uuid NOT NULL REFERENCES public.levels(id) ON DELETE CASCADE,
  unlocked boolean NOT NULL DEFAULT false,
  mastered_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (child_id, level_id)
);
GRANT SELECT, INSERT, UPDATE ON public.level_progress TO authenticated;
GRANT ALL ON public.level_progress TO service_role;
ALTER TABLE public.level_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "level progress of own children" ON public.level_progress FOR ALL TO authenticated
USING (public.owns_child(child_id)) WITH CHECK (public.owns_child(child_id));

-- seed content
INSERT INTO public.levels (position, title, description, graphemes) VALUES
 (1, 'Level 1 — s a t p i n', 'First sounds: s, a, t, p, i, n', ARRAY['s','a','t','p','i','n']),
 (2, 'Level 2 — m d g o c k', 'New sounds: m, d, g, o, c, k', ARRAY['m','d','g','o','c','k']),
 (3, 'Level 3 — e u r h b f l', 'New sounds: e, u, r, h, b, f, l', ARRAY['e','u','r','h','b','f','l']),
 (4, 'Level 4 — j v w x y z', 'New sounds: j, v, w, x, y, z', ARRAY['j','v','w','x','y','z']);

INSERT INTO public.words (level_id, text, phonemes, position)
SELECT l.id, w.text, w.phonemes, w.position FROM public.levels l
JOIN (VALUES
 (1,'sat',ARRAY['s','a','t'],1),(1,'pin',ARRAY['p','i','n'],2),(1,'tap',ARRAY['t','a','p'],3),
 (1,'nap',ARRAY['n','a','p'],4),(1,'sit',ARRAY['s','i','t'],5),(1,'tin',ARRAY['t','i','n'],6),
 (1,'pit',ARRAY['p','i','t'],7),(1,'pan',ARRAY['p','a','n'],8),
 (2,'mad',ARRAY['m','a','d'],1),(2,'dog',ARRAY['d','o','g'],2),(2,'cat',ARRAY['c','a','t'],3),
 (2,'kid',ARRAY['k','i','d'],4),(2,'mop',ARRAY['m','o','p'],5),(2,'got',ARRAY['g','o','t'],6),
 (2,'cod',ARRAY['c','o','d'],7),(2,'dig',ARRAY['d','i','g'],8),
 (3,'bed',ARRAY['b','e','d'],1),(3,'hut',ARRAY['h','u','t'],2),(3,'rug',ARRAY['r','u','g'],3),
 (3,'fun',ARRAY['f','u','n'],4),(3,'leg',ARRAY['l','e','g'],5),(3,'hen',ARRAY['h','e','n'],6),
 (3,'bus',ARRAY['b','u','s'],7),(3,'red',ARRAY['r','e','d'],8),
 (4,'jam',ARRAY['j','a','m'],1),(4,'van',ARRAY['v','a','n'],2),(4,'wet',ARRAY['w','e','t'],3),
 (4,'fix',ARRAY['f','i','x'],4),(4,'yes',ARRAY['y','e','s'],5),(4,'zip',ARRAY['z','i','p'],6),
 (4,'box',ARRAY['b','o','x'],7),(4,'jog',ARRAY['j','o','g'],8)
) AS w(lvl, text, phonemes, position) ON l.position = w.lvl;
