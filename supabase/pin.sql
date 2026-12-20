begin;
create table if not exists public.pin_limits (
 bucket text primary key,
 attempts integer not null,
 expires timestamptz not null
);
alter table public.pin_limits enable row level security;
revoke all on public.pin_limits from public,anon,authenticated;
create or replace function public.pin_attempt(bucket_id text, max_count integer, clear_count boolean default false)
returns boolean language plpgsql security definer set search_path='' as $$
declare used integer;
begin
 if clear_count then
   delete from public.pin_limits where bucket=bucket_id;
   return true;
 end if;
 delete from public.pin_limits where expires <= now();
 insert into public.pin_limits(bucket,attempts,expires)
 values(bucket_id,1,now()+interval '15 minutes')
 on conflict(bucket) do update set attempts=public.pin_limits.attempts+1
 returning attempts into used;
 return used<=max_count;
end;
$$;
revoke all on function public.pin_attempt(text,integer,boolean) from public,anon,authenticated;
do $$ begin
 if exists(select from pg_roles where rolname='service_role') then
   grant execute on function public.pin_attempt(text,integer,boolean) to service_role;
 end if;
end $$;
commit;
