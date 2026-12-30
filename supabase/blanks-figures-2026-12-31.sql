-- Image-label annotation blank (kind: blanks, figure diagram mode).
-- Stem starts with [[figure:digestive]]; BlankView.tsx renders the built-in
-- digestive-system SVG and turns the number of hotspots into drag/drop slots.
-- Hotspot order is 1 liver, 2 stomach, 3 pancreas, 4 small intestine.
-- Safe to re-run: conflict on (subject_slug, year, qnum) skips the row.

insert into public.questions (subject_slug, topic_slug, year, qnum, stem, options, answer, explanation, kind, steps, difficulty) values
('biology','systems',2025,951,$q$[[figure:digestive]] Label the organs of the human digestive system shown in the diagram.$q$,$q$[{"text":"Stomach","label":"A"},{"text":"Small intestine","label":"B"},{"text":"Liver","label":"C"},{"text":"Pancreas","label":"D"}]$q$::jsonb,'C,A,D,B',$q$The liver sits on the body's right (viewer's left) and produces bile. The stomach is the J-shaped sac on the body's left that churns food with acid. The pancreas lies behind the stomach and releases digestive enzymes into the small intestine. The coiled tube framed by the large intestine is the small intestine, where most digestion and absorption happen.$q$,'blanks',null,2)
on conflict (subject_slug, year, qnum) do nothing;
