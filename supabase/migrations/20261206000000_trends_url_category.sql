-- Adresse des tendances : /trends/{url_category}/{slug} (docs/pages.md § Adresses).
-- `url_category` est la catégorie au moment de la première publication, figée comme le slug : si une nouvelle
-- analyse change `category`, l'affichage suit mais l'adresse ne bouge plus. Le pipeline n'a rien à fournir :
-- le déclencheur la remplit à l'insertion et la garde telle quelle à chaque mise à jour.

alter table public.trends add column url_category text;
update public.trends set url_category = category where url_category is null;
alter table public.trends
  alter column url_category set not null,
  add constraint trends_url_category_check
    check (url_category in ('gaming','tech','ai','entertainment','sport','culture','business','design','lifestyle','food','music','other'));

create or replace function public.trends_freeze_url_category() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.url_category := coalesce(new.url_category, new.category);
  else
    new.url_category := old.url_category;
  end if;
  return new;
end;
$$;

create trigger trends_freeze_url_category
  before insert or update on public.trends
  for each row execute function public.trends_freeze_url_category();

-- Pages de catégorie : tendances d'une catégorie par date
create index trends_url_category_idx on public.trends (url_category, last_seen desc);
