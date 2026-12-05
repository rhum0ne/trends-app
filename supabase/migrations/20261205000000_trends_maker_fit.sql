-- Pertinence pour un maker (docs/heat.md § Sélection) : note de 0 à 3 donnée par l'analyse, interne, jamais servie.
-- 0 n'est jamais publié ; la tendance du jour est prise parmi les tendances notées 2 ou plus quand il y en a.
-- Les analyses antérieures restent à null (traitées comme 1) jusqu'à leur prochaine analyse.
alter table public.trends add column maker_fit smallint check (maker_fit between 0 and 3);
