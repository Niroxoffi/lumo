begin;
create table public.profiles(
 id uuid primary key references auth.users on delete cascade,
 username text not null unique check(username ~ '^[A-Za-z0-9_]{3,20}$'),
 avatar text,
 created_at timestamptz not null default now()
);
create unique index profiles_lower on public.profiles(lower(username));
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select, update(username) on public.profiles to authenticated;
create policy read_profiles on public.profiles for select to authenticated using(true);
create policy edit_self on public.profiles for update to authenticated using(auth.uid()=id) with check(auth.uid()=id);
create function public.new_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,username) values(new.id,new.raw_user_meta_data->>'username');
 return new;
end;
$$;
revoke execute on function public.new_profile() from public,anon,authenticated;
create trigger profile_created after insert on auth.users for each row execute function public.new_profile();
commit;