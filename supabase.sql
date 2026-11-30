-- 1) Table des membres
create table membres (
  id text primary key default gen_random_uuid()::text,
  prenom text not null,
  nom text not null default '',
  sexe text not null check (sexe in ('M','F','Autre')),
  date_naissance text default '',
  lieu_naissance text default '',
  photo_url text,
  pere_id text references membres(id) on delete set null,
  mere_id text references membres(id) on delete set null,
  conjoint_id text references membres(id) on delete set null,
  created_at timestamptz default now()
);

-- 2) Sécurité : tout le monde lit, seuls les comptes connectés modifient
alter table membres enable row level security;
create policy "lecture publique" on membres for select to anon, authenticated using (true);
create policy "ecriture admin" on membres for all to authenticated using (true) with check (true);
