-- REQ-013 / curriculum catalogue -- generated from lib/curriculum.ts
-- Safe to run more than once: every row is an upsert by slug.

insert into public.subjects (slug, name, blurb, color) values
  ('government', 'Government', 'Constitutions, federalism, institutions, elections and the foreign-policy map.', '#7c5cff'),
  ('literature', 'Literature in English', 'Drama, poetry, prose, literary devices and the African oral tradition.', '#d94f70'),
  ('geography', 'Geography', 'Map work, landforms, climate, population and the geography of Nigeria.', '#1f9d8b'),
  ('commerce', 'Commerce', 'Trade, business units, finance, insurance and the marketing mix.', '#b7791f'),
  ('accounting', 'Financial Accounting', 'Double entry, final accounts, partnerships, cost and public-sector accounts.', '#4b7bec'),
  ('agric', 'Agricultural Science', 'Soil, crops, livestock, farm economics and extension practice.', '#5a9e3a'),
  ('crs', 'Christian Religious Studies', 'Old and New Testament themes, Christian ethics and African religious context.', '#8e6bbf'),
  ('civic', 'Civic Education', 'Citizenship, rights, democracy, national values and public health.', '#e07a2f')
on conflict (slug) do update set
  name = excluded.name, blurb = excluded.blurb, color = excluded.color;

insert into public.topics (slug, subject_slug, name, blurb) values
  ('gov-constitution', 'government', 'Constitution & Constitutionalism', 'Rigid and flexible constitutions, amendments, supremacy.'),
  ('gov-federalism', 'government', 'Federalism & Local Government', 'Division of powers, state creation, revenue allocation.'),
  ('gov-institutions', 'government', 'Institutions of Government', 'Legislature, executive, judiciary, separation of powers.'),
  ('gov-elections', 'government', 'Elections & Political Parties', 'INEC, voting systems, party systems, pressure groups.'),
  ('gov-foreign-policy', 'government', 'Foreign Policy & International Organisations', 'ECOWAS, AU, the UN and Nigeria''s Africa-centred doctrine.'),
  ('lit-drama', 'literature', 'Drama', 'Tragedy, comedy, soliloquy, chorus and stagecraft.'),
  ('lit-poetry', 'literature', 'Poetry', 'Metre, rhyme, imagery, tone and the closed reading.'),
  ('lit-prose', 'literature', 'Prose', 'Narrative voice, plot, character, setting and theme.'),
  ('lit-devices', 'literature', 'Literary Devices', 'Metaphor, irony, metonymy, alliteration and effect.'),
  ('lit-african', 'literature', 'African Literature & Oral Tradition', 'Folktales, praise poetry, proverbs and the African stage.'),
  ('geo-mapwork', 'geography', 'Map Work & Scale', 'Scale, gradient, contours, bearings and cross-sections.'),
  ('geo-physical', 'geography', 'Physical Geography', 'Plate tectonics, weathering, rivers, coasts and landforms.'),
  ('geo-climate', 'geography', 'Climate & Vegetation', 'Latitude, pressure belts, winds and Nigerian seasons.'),
  ('geo-population', 'geography', 'Population & Settlement', 'Pyramids, migration, density, urbanisation and land use.'),
  ('geo-economic', 'geography', 'Economic & Regional Geography', 'Agriculture, minerals, industry, trade and resources.'),
  ('com-trade', 'commerce', 'Trade & Distribution', 'Home and foreign trade, wholesalers, retailers, channels.'),
  ('com-business', 'commerce', 'Business Units', 'Sole proprietorship, partnership, companies and cooperatives.'),
  ('com-finance', 'commerce', 'Business Finance', 'Capital, working capital, cash books and credit.'),
  ('com-insurance', 'commerce', 'Insurance & Risk', 'Indemnity, insurable interest, marine, fire and life.'),
  ('com-marketing', 'commerce', 'Marketing', 'The four Ps, segmentation, branding and consumer choice.'),
  ('acc-double-entry', 'accounting', 'Double Entry & Ledgers', 'Debits, credits, the accounting equation and the trial balance.'),
  ('acc-final-accounts', 'accounting', 'Final Accounts', 'Trading, profit and loss, depreciation and the balance sheet.'),
  ('acc-partnership', 'accounting', 'Partnership Accounts', 'Appropriation, capital and current accounts, admission.'),
  ('acc-cost', 'accounting', 'Cost & Management Accounting', 'Prime cost, overheads, break-even and marginal costing.'),
  ('acc-public', 'accounting', 'Public Sector Accounting', 'Fund accounting, budgets, recurrent and capital expenditure.'),
  ('agr-soil', 'agric', 'Soil Science', 'Texture, pH, humus, erosion and soil conservation.'),
  ('agr-crops', 'agric', 'Crop Production', 'Germination, spacing, rotation, pests and harvesting.'),
  ('agr-livestock', 'agric', 'Livestock Production', 'Ruminant digestion, breeding, health and housing.'),
  ('agr-economics', 'agric', 'Farm Economics', 'Records, costs, revenue, diminishing returns and marketing.'),
  ('agr-extension', 'agric', 'Extension & Rural Development', 'Demonstration, diffusion, cooperatives and rural credit.'),
  ('crs-old-testament', 'crs', 'Old Testament', 'Covenant, law, prophets, kings and the exile.'),
  ('crs-new-testament', 'crs', 'New Testament', 'The Gospels, parables, passion, Pentecost and Paul.'),
  ('crs-ethics', 'crs', 'Christian Ethics', 'Love, forgiveness, stewardship, work and justice.'),
  ('crs-african-tradition', 'crs', 'African Traditional Religion', 'Supreme Being, ancestors, libation, divination and marriage.'),
  ('crs-church', 'crs', 'Church History & Mission', 'Pentecost, martyrdom, councils, missions and growth.'),
  ('civ-citizenship', 'civic', 'Citizenship', 'Birth, registration, naturalisation and civic duties.'),
  ('civ-rights', 'civic', 'Human Rights & Rule of Law', 'Fundamental rights, limitations, UDHR and remedies.'),
  ('civ-democracy', 'civic', 'Democracy & Governance', 'Elections, separation of powers, accountability.'),
  ('civ-values', 'civic', 'National Values & Integrity', 'Honesty, discipline, patriotism and social responsibility.'),
  ('civ-health', 'civic', 'Public Health & Safety', 'HIV/AIDS, malaria, drug abuse, first aid and road safety.')
on conflict (slug) do update set
  subject_slug = excluded.subject_slug, name = excluded.name, blurb = excluded.blurb;
