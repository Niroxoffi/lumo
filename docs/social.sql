create table if not exists public.lumo_state(id int primary key, version bigint not null, data jsonb not null);
alter table public.lumo_state enable row level security;
revoke all on public.lumo_state from anon, authenticated;
grant select,update on public.lumo_state to service_role;
insert into public.lumo_state values(1,0,'{"users":{},"rooms":{}}') on conflict do nothing;
-- Variables serveur : SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY. Le mode dev sans base utilise la mémoire du processus.