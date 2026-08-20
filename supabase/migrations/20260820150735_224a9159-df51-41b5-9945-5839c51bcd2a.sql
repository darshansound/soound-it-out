
DO $$
DECLARE lid uuid;
BEGIN
IF NOT EXISTS (SELECT 1 FROM public.levels WHERE position = 5) THEN
  INSERT INTO public.levels (position, title, description, graphemes)
  VALUES (5, 'Level 5 — ff ll ss zz ck', 'Double letters: ff, ll, ss, zz, ck', ARRAY['ff','ll','ss','zz','ck','p','u','b','e','h','i','d','o','m','s'])
  RETURNING id INTO lid;
  INSERT INTO public.words (level_id, text, phonemes, position) VALUES
    (lid,'puff',ARRAY['p','u','ff'],1),
    (lid,'bell',ARRAY['b','e','ll'],2),
    (lid,'hiss',ARRAY['h','i','ss'],3),
    (lid,'buzz',ARRAY['b','u','zz'],4),
    (lid,'duck',ARRAY['d','u','ck'],5),
    (lid,'sock',ARRAY['s','o','ck'],6),
    (lid,'mess',ARRAY['m','e','ss'],7),
    (lid,'hill',ARRAY['h','i','ll'],8);
END IF;

IF NOT EXISTS (SELECT 1 FROM public.levels WHERE position = 6) THEN
  INSERT INTO public.levels (position, title, description, graphemes)
  VALUES (6, 'Level 6 — starting blends', 'Blends at the start: st, sp, sn, tr, cr, fl, pl, gr', ARRAY['s','t','o','p','i','n','a','r','c','b','f','l','g','u','m'])
  RETURNING id INTO lid;
  INSERT INTO public.words (level_id, text, phonemes, position) VALUES
    (lid,'stop',ARRAY['s','t','o','p'],1),
    (lid,'spin',ARRAY['s','p','i','n'],2),
    (lid,'snap',ARRAY['s','n','a','p'],3),
    (lid,'trip',ARRAY['t','r','i','p'],4),
    (lid,'crab',ARRAY['c','r','a','b'],5),
    (lid,'flag',ARRAY['f','l','a','g'],6),
    (lid,'plum',ARRAY['p','l','u','m'],7),
    (lid,'grin',ARRAY['g','r','i','n'],8);
END IF;

IF NOT EXISTS (SELECT 1 FROM public.levels WHERE position = 7) THEN
  INSERT INTO public.levels (position, title, description, graphemes)
  VALUES (7, 'Level 7 — ending blends', 'Blends at the end: nd, mp, st, nt, lt, lk', ARRAY['h','a','n','d','j','u','m','p','e','s','t','i','l','k','b','w'])
  RETURNING id INTO lid;
  INSERT INTO public.words (level_id, text, phonemes, position) VALUES
    (lid,'hand',ARRAY['h','a','n','d'],1),
    (lid,'jump',ARRAY['j','u','m','p'],2),
    (lid,'nest',ARRAY['n','e','s','t'],3),
    (lid,'tent',ARRAY['t','e','n','t'],4),
    (lid,'milk',ARRAY['m','i','l','k'],5),
    (lid,'belt',ARRAY['b','e','l','t'],6),
    (lid,'lamp',ARRAY['l','a','m','p'],7),
    (lid,'wind',ARRAY['w','i','n','d'],8);
END IF;

IF NOT EXISTS (SELECT 1 FROM public.levels WHERE position = 8) THEN
  INSERT INTO public.levels (position, title, description, graphemes)
  VALUES (8, 'Level 8 — sh ch th ng', 'Two letters, one sound: sh, ch, th, ng', ARRAY['sh','ch','th','ng','i','p','n','r','o','a','b','k'])
  RETURNING id INTO lid;
  INSERT INTO public.words (level_id, text, phonemes, position) VALUES
    (lid,'ship',ARRAY['sh','i','p'],1),
    (lid,'chin',ARRAY['ch','i','n'],2),
    (lid,'thin',ARRAY['th','i','n'],3),
    (lid,'ring',ARRAY['r','i','ng'],4),
    (lid,'shop',ARRAY['sh','o','p'],5),
    (lid,'chop',ARRAY['ch','o','p'],6),
    (lid,'bath',ARRAY['b','a','th'],7),
    (lid,'king',ARRAY['k','i','ng'],8);
END IF;

IF NOT EXISTS (SELECT 1 FROM public.levels WHERE position = 9) THEN
  INSERT INTO public.levels (position, title, description, graphemes)
  VALUES (9, 'Level 9 — magic e', 'Long vowels with silent e: a_e, i_e, o_e, u_e', ARRAY['a_e','i_e','o_e','u_e','c','k','b','h','m','n','r','p','t','f','v'])
  RETURNING id INTO lid;
  INSERT INTO public.words (level_id, text, phonemes, position) VALUES
    (lid,'cake',ARRAY['c','a_e','k'],1),
    (lid,'bike',ARRAY['b','i_e','k'],2),
    (lid,'home',ARRAY['h','o_e','m'],3),
    (lid,'cube',ARRAY['c','u_e','b'],4),
    (lid,'name',ARRAY['n','a_e','m'],5),
    (lid,'five',ARRAY['f','i_e','v'],6),
    (lid,'rope',ARRAY['r','o_e','p'],7),
    (lid,'tune',ARRAY['t','u_e','n'],8);
END IF;

IF NOT EXISTS (SELECT 1 FROM public.levels WHERE position = 10) THEN
  INSERT INTO public.levels (position, title, description, graphemes)
  VALUES (10, 'Level 10 — vowel teams', 'Vowel teams: ai, ee, oa, oo, ay', ARRAY['ai','ee','oa','oo','ay','r','n','f','t','b','m','p','l','s','d','c'])
  RETURNING id INTO lid;
  INSERT INTO public.words (level_id, text, phonemes, position) VALUES
    (lid,'rain',ARRAY['r','ai','n'],1),
    (lid,'feet',ARRAY['f','ee','t'],2),
    (lid,'boat',ARRAY['b','oa','t'],3),
    (lid,'moon',ARRAY['m','oo','n'],4),
    (lid,'play',ARRAY['p','l','ay'],5),
    (lid,'seed',ARRAY['s','ee','d'],6),
    (lid,'coat',ARRAY['c','oa','t'],7),
    (lid,'tail',ARRAY['t','ai','l'],8);
END IF;
END $$;
