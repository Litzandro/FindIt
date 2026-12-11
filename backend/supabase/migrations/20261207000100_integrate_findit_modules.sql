-- Ampliación de FindIt sin modificar las migraciones anteriores.
alter table public.profiles add column phone text not null default '' check (length(phone)<=40), add column community text not null default '' check(length(community)<=120), add column avatar_url text;
alter table public.posts add column photo_url text;
grant update (phone,community,avatar_url) on public.profiles to authenticated;
grant insert (photo_url), update (photo_url) on public.posts to authenticated;

create table public.claims (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.posts(id) on delete cascade,
 claimant_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 proof text not null check(length(btrim(proof)) between 5 and 1000),
 status text not null default 'pending' check(status in ('pending','accepted','rejected')),
 created_at timestamptz not null default now(), unique(post_id,claimant_id)
);
create table public.conversations (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.posts(id) on delete cascade,
 requester_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 owner_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(), unique(post_id,requester_id), check(requester_id<>owner_id)
);
create table public.messages (
 id uuid primary key default gen_random_uuid(),
 conversation_id uuid not null references public.conversations(id) on delete cascade,
 sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 body text not null check(length(btrim(body)) between 1 and 2000),
 created_at timestamptz not null default now()
);
create unique index claims_one_accepted_per_post on public.claims(post_id) where status='accepted';
create index claims_post_idx on public.claims(post_id);
create index claims_claimant_idx on public.claims(claimant_id);
create index conversations_owner_idx on public.conversations(owner_id);
create index conversations_requester_idx on public.conversations(requester_id);
create index messages_conversation_idx on public.messages(conversation_id,created_at);
alter table public.claims enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
revoke all on public.claims,public.conversations,public.messages from public,anon,authenticated;
grant select on public.claims,public.conversations,public.messages to authenticated;
grant insert(post_id,proof) on public.claims to authenticated;
grant update(status) on public.claims to authenticated;
grant insert(post_id,owner_id) on public.conversations to authenticated;
grant insert(conversation_id,body) on public.messages to authenticated;
create policy claims_read on public.claims for select to authenticated using (claimant_id=auth.uid() or exists(select 1 from public.posts p where p.id=post_id and p.owner_id=auth.uid()));
create policy claims_create on public.claims for insert to authenticated with check(claimant_id=auth.uid() and exists(select 1 from public.posts p where p.id=post_id and p.owner_id<>auth.uid() and p.status='open' and p.type='found'));
create policy claims_decide on public.claims for update to authenticated using(status='pending' and exists(select 1 from public.posts p where p.id=post_id and p.owner_id=auth.uid() and p.status='open')) with check(status in ('accepted','rejected') and exists(select 1 from public.posts p where p.id=post_id and p.owner_id=auth.uid() and p.status='open'));
create policy conversations_read on public.conversations for select to authenticated using(auth.uid() in (owner_id,requester_id));
create policy conversations_create on public.conversations for insert to authenticated with check(requester_id=auth.uid() and exists(select 1 from public.posts p where p.id=post_id and p.owner_id=conversations.owner_id and p.status='open'));
create policy messages_read on public.messages for select to authenticated using(exists(select 1 from public.conversations c where c.id=conversation_id and auth.uid() in (c.owner_id,c.requester_id)));
create policy messages_create on public.messages for insert to authenticated with check(sender_id=auth.uid() and exists(select 1 from public.conversations c where c.id=conversation_id and auth.uid() in (c.owner_id,c.requester_id)));
-- Un propietario puede abrir un chat con un solicitante aceptado; el resto lo inicia el interesado.
create function public.open_claim_chat(claim uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare c public.claims; p public.posts; result uuid;
begin
 select * into c from public.claims where id=claim;
 select * into p from public.posts where id=c.post_id;
 if auth.uid() is null or p.owner_id is distinct from auth.uid() or c.status is distinct from 'accepted' then raise exception 'Solicitud no autorizada'; end if;
 insert into public.conversations(post_id,requester_id,owner_id) values(p.id,c.claimant_id,p.owner_id) on conflict(post_id,requester_id) do update set post_id=excluded.post_id returning id into result;
 return result;
end; $$;
revoke all on function public.open_claim_chat(uuid) from public;
grant execute on function public.open_claim_chat(uuid) to authenticated;
-- Los archivos de objetos y avatares son públicos, como los objetos del catálogo. Solo su dueño puede escribir.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('findit-images','findit-images',true,10485760,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy findit_images_insert on storage.objects for insert to authenticated with check(bucket_id='findit-images' and (storage.foldername(name))[1]=auth.uid()::text);
create policy findit_images_delete on storage.objects for delete to authenticated using(bucket_id='findit-images' and (storage.foldername(name))[1]=auth.uid()::text);

-- El nombre se comparte únicamente si existe una publicación pública o una relación de caso/chat.
create function public.public_display_name(person uuid) returns text language sql stable security definer set search_path = '' as $$
 select coalesce(nullif(p.display_name,''),'Usuario FindIt') from public.profiles p where p.id=person and (
   p.id=auth.uid() or exists(select 1 from public.posts o where o.owner_id=p.id and o.status='open')
   or exists(select 1 from public.conversations c where auth.uid() in (c.owner_id,c.requester_id) and p.id in (c.owner_id,c.requester_id))
   or exists(select 1 from public.claims c join public.posts o on o.id=c.post_id where auth.uid() in (o.owner_id,c.claimant_id) and p.id in (o.owner_id,c.claimant_id))
 );
$$;
revoke all on function public.public_display_name(uuid) from public;
grant execute on function public.public_display_name(uuid) to anon, authenticated;

-- La marca de lectura es privada por usuario y conversación.
create table public.conversation_reads (
 conversation_id uuid not null references public.conversations(id) on delete cascade,
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 last_read_at timestamptz not null,
 primary key(conversation_id,user_id)
);
alter table public.conversation_reads enable row level security;
revoke all on public.conversation_reads from public,anon,authenticated;
grant select on public.conversation_reads to authenticated;
create policy reads_own on public.conversation_reads for select to authenticated using(user_id=auth.uid());
create function public.mark_conversation_read(chat uuid, last_message uuid) returns void language plpgsql security definer set search_path='' as $$
declare momento timestamptz;
begin
 if auth.uid() is null or not exists(select 1 from public.conversations c where c.id=chat and auth.uid() in (c.owner_id,c.requester_id)) then raise exception 'Conversación no autorizada'; end if;
 select created_at into momento from public.messages where id=last_message and conversation_id=chat;
 if momento is null then return; end if;
 insert into public.conversation_reads as lectura(conversation_id,user_id,last_read_at) values(chat,auth.uid(),momento)
 on conflict(conversation_id,user_id) do update set last_read_at=greatest(lectura.last_read_at,excluded.last_read_at);
end; $$;
revoke all on function public.mark_conversation_read(uuid,uuid) from public;
grant execute on function public.mark_conversation_read(uuid,uuid) to authenticated;
