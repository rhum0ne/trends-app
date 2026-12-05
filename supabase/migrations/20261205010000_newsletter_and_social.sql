-- Diffusion quotidienne (docs/distribution.md) : newsletter à double confirmation et publication sur Bluesky.

-- Abonnés à la newsletter : email laissé volontairement, confirmé par un lien (CLAUDE.md § 9).
-- `token` : jeton aléatoire des liens de confirmation et de désinscription (jamais l'identifiant).
create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  token text not null unique,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  confirm_sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index subscribers_active_idx on public.subscribers (confirmed_at) where unsubscribed_at is null;

-- Une diffusion par jour et par canal au plus : la ligne est le verrou (clé primaire) et la trace.
create table public.distributions (
  day date not null,
  channel text not null check (channel in ('newsletter', 'bluesky')),
  status text not null default 'running' check (status in ('running', 'ok', 'failed')),
  detail jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  primary key (day, channel)
);

alter table public.subscribers enable row level security;
alter table public.distributions enable row level security;
