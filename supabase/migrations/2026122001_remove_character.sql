-- Le projet regroupe les profils dans le document JSON de lumo_state.
begin;
update public.lumo_state as s set data=jsonb_set(data,'{users}',coalesce((
 select jsonb_object_agg(k, v - 'look' - 'avatar' - 'outfit')
 from jsonb_each(s.data->'users') as u(k,v)
),'{}'::jsonb)),version=version+1
where jsonb_typeof(data->'users')='object' and exists(
 select 1 from jsonb_each(s.data->'users') as u(k,v) where v ?| array['look','avatar','outfit']
);
commit;
