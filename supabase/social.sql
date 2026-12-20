begin;
alter table public.profiles add column if not exists nickname text check(nickname ~ '^[A-Za-z0-9_]{3,20}$'), add column if not exists seen timestamptz;
create unique index if not exists nickname_unique on public.profiles(lower(nickname));
create table if not exists public.links(
 sender uuid references public.profiles on delete cascade, recipient uuid references public.profiles on delete cascade,
 accepted boolean default false, primary key(sender,recipient),check(sender<>recipient));
create unique index if not exists link_pair on public.links(least(sender,recipient),greatest(sender,recipient));
create table if not exists public.games(
 code uuid primary key default gen_random_uuid(), players uuid[] not null,
 rolls int[] not null default '{}',started boolean default false,done boolean default false);
alter table public.links enable row level security;
alter table public.games enable row level security;
revoke all on public.links,public.games from anon,authenticated;
create table if not exists public.chat(
 id bigint generated always as identity primary key,
 game uuid references public.games on delete cascade not null,
 author uuid references public.profiles on delete cascade not null,
 body text not null check(length(body) between 1 and 300),
 sent timestamptz not null default clock_timestamp());
alter table public.chat enable row level security;
revoke all on public.chat from anon,authenticated;
create index if not exists chat_room on public.chat(game,id);
create or replace function public.social(op text,arg text default '',extra text default '') returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare
 me uuid:=auth.uid();
 room games;
 peer uuid;
begin
 if me is null then raise exception 'login'; end if;
 if op='save' then
   if arg is null or extra is null or arg !~ '^[A-Za-z0-9_]{3,20}$' or extra !~ '^[0-7]$' then raise exception 'invalid'; end if;
   update profiles set nickname=arg,avatar=extra where id=me;
 elsif op in ('invite','accept','decline') then
   peer:=arg::uuid;
   if op='invite' then insert into links(sender,recipient) values(me,peer) on conflict do nothing;
   elsif op='accept' then update links set accepted=true where sender=peer and recipient=me;
   else delete from links where sender=peer and recipient=me and not accepted; end if;
 elsif op='create' then
   insert into games(players) values(array[me]) returning * into room;
 elsif op in ('join','start','roll','watch','send') then
   select * into room from games where code=arg::uuid for update;
   if not found then raise exception 'room'; end if;
   if not me=any(room.players) then
    if op<>'join' or room.started or cardinality(room.players)>=4 then raise exception 'room'; end if;
    update games set players=players||me where code=room.code returning * into room;
   end if;
   if op='send' then
    perform 1 from profiles where id=me for update;
    if extra is null or length(trim(extra)) not between 1 and 300 or exists(select 1 from chat where author=me and sent>clock_timestamp()-interval '1 second') then raise exception 'message'; end if;
    insert into chat(game,author,body) values(room.code,me,trim(extra));
   end if;
   if op='start' and me=room.players[1] and cardinality(room.players)>=2 then
    update games set started=true where code=room.code returning * into room;
   elsif op='roll' and room.started and not room.done and me=room.players[1+cardinality(room.rolls)%cardinality(room.players)] then
    update games set rolls=array_append(rolls,1+floor(random()*6)::int),done=cardinality(rolls)+1=3*cardinality(players) where code=room.code returning * into room;
   end if;
 elsif op<>'read' then raise exception 'invalid'; end if;
 update profiles set seen=now() where id=me and (seen is null or seen<now()-interval '10 seconds');
 return jsonb_build_object('me',me,'room',to_jsonb(room),'messages',(select coalesce(jsonb_agg(m order by m.id),'[]') from (select id,author,body from chat where game=room.code order by id desc limit 50)m),
'active',(select coalesce(jsonb_agg(g),'[]') from (select code,players,started from games where me=any(players) and not done order by started desc limit 8)g),
'people',(
 with totals as (
 select code,players[1+(n-1)%cardinality(players)] as player,sum(rolls[n]) points
 from games cross join lateral generate_subscripts(rolls,1) n where done group by 1,2
 ), results as (select *,max(points) over(partition by code) best from totals),
 stats as (select player,count(*) played,count(*) filter(where points=best) wins from results group by player)
 select jsonb_agg(jsonb_build_object('id',p.id,'username',p.username,'name',p.nickname,'avatar',coalesce(p.avatar,'0')::int,
 'online',coalesce(p.seen>now()-interval '35 seconds',false),'played',coalesce(played,0),'wins',coalesce(wins,0),
 'link',case when l.accepted then 'friend' when l.sender=me then 'sent' when l.recipient=me then 'received' end) order by p.username)
 from profiles p left join stats s on s.player=p.id left join links l on
 (l.sender=p.id and l.recipient=me) or (l.recipient=p.id and l.sender=me)
 where p.id=me or p.nickname is not null or l.sender is not null or p.id=any(room.players)));
end;
$$;
revoke all on function public.social(text,text,text) from public,anon;
grant execute on function public.social(text,text,text) to authenticated;
commit;
