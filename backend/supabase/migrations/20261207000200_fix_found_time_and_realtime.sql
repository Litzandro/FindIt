-- El momento real de un hallazgo solo puede conocerse al registrarlo.
-- Las publicaciones antiguas conservan su fecha histórica; no inventamos horas.
alter table public.posts add column occurred_at timestamptz;
comment on column public.posts.occurred_at is 'Momento automático del registro de un hallazgo; nulo en publicaciones históricas y pérdidas.';

create function private.lock_found_time() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.type = 'found' then
      new.occurred_at := clock_timestamp();
      new.occurred_on := (new.occurred_at at time zone 'America/Tegucigalpa')::date;
    else
      new.occurred_at := null;
    end if;
  elsif old.type = 'found' or new.type = 'found' then
    if new.type is distinct from old.type or new.occurred_on is distinct from old.occurred_on or new.occurred_at is distinct from old.occurred_at then
      raise exception 'El tipo, la fecha y la hora de un hallazgo no se pueden modificar.';
    end if;
  else
    new.occurred_at := null;
  end if;
  return new;
end;
$$;
revoke all on function private.lock_found_time() from public, anon, authenticated;
create trigger posts_lock_found_time before insert or update on public.posts
for each row execute function private.lock_found_time();

-- Realtime respeta las políticas RLS existentes. El polling sigue como respaldo.
do $$
declare tabla text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime' and not puballtables) then
    foreach tabla in array array['messages','conversations','conversation_reads','claims'] loop
      if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=tabla) then
        execute format('alter publication supabase_realtime add table public.%I', tabla);
      end if;
    end loop;
  end if;
end;
$$;
