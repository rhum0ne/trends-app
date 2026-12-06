-- Diffusion sur Mastodon et Threads (docs/distribution.md).

alter table public.distributions drop constraint if exists distributions_channel_check;
alter table public.distributions add constraint distributions_channel_check check (channel in ('newsletter', 'bluesky', 'mastodon', 'threads'));

-- Jeton Threads renouvelé (60 jours, rafraîchi automatiquement) : la variable d'environnement ne sert qu'au premier envoi.
-- Lu et écrit par la clé service seulement (RLS sans politique : aucun accès anonyme).
create table public.social_tokens (
  channel text primary key check (channel in ('threads')),
  token text not null,
  expires_at timestamptz,
  refreshed_at timestamptz not null default now()
);
alter table public.social_tokens enable row level security;
