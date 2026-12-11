-- Collaborative recovery, additive migration. Existing records are retained.
create table public.notifications(id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles on delete cascade, kind text not null, title text not null, body text not null default '', target_id uuid, read_at timestamptz, created_at timestamptz not null default now());
create index notifications_user_idx on public.notifications(user_id,created_at desc);
create table public.saved_posts(user_id uuid default auth.uid() references public.profiles on delete cascade, post_id uuid references public.posts on delete cascade, primary key(user_id,post_id));
create table public.search_alerts(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references public.profiles on delete cascade, query text not null check(length(trim(query)) between 2 and 100), created_at timestamptz default now());
create table public.object_tips(id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts on delete cascade, sender_id uuid not null default auth.uid() references public.profiles on delete cascade, body text not null check(length(trim(body)) between 5 and 1000), created_at timestamptz default now());
create table public.blocked_users(user_id uuid default auth.uid() references public.profiles on delete cascade, blocked_id uuid references public.profiles on delete cascade, primary key(user_id,blocked_id),check(user_id<>blocked_id));
create table public.reports(id uuid primary key default gen_random_uuid(), reporter_id uuid not null default auth.uid() references public.profiles on delete cascade, post_id uuid references public.posts on delete cascade, person_id uuid references public.profiles on delete cascade, reason text not null check(length(trim(reason)) between 5 and 1000), status text not null default 'pending' check(status in ('pending','reviewed','dismissed')), created_at timestamptz default now(),check(num_nonnulls(post_id,person_id)=1));
create table public.claim_events(id uuid primary key default gen_random_uuid(), claim_id uuid not null references public.claims on delete cascade, actor_id uuid references public.profiles on delete set null, status text not null, note text not null default '', created_at timestamptz default now());
alter table public.claims drop constraint claims_status_check;
alter table public.claims add constraint claims_status_check check(status in ('pending','accepted','rejected','cancelled','evidence_requested','completed'));
alter table public.claims add column decision_note text not null default '';
create table public.deliveries(id uuid primary key default gen_random_uuid(), claim_id uuid not null unique references public.claims on delete cascade, place text not null check(length(trim(place)) between 3 and 200), scheduled_at timestamptz not null, proposer_id uuid not null references public.profiles, agreed boolean not null default false, owner_confirmed boolean not null default false, claimant_confirmed boolean not null default false, status text not null default 'proposed' check(status in ('proposed','agreed','cancelled','completed')), updated_at timestamptz default now());
create table private.delivery_codes(delivery_id uuid primary key references public.deliveries on delete cascade, code text not null, attempts int not null default 0, expires_at timestamptz not null default now()+interval '7 days');
create table public.post_links(id uuid primary key default gen_random_uuid(), lost_id uuid not null references public.posts on delete cascade, found_id uuid not null references public.posts on delete cascade, proposer_id uuid not null references public.profiles, status text not null default 'pending' check(status in ('pending','accepted','rejected')), unique(lost_id,found_id));
create unique index post_links_lost_accepted on public.post_links(lost_id) where status='accepted';
create unique index post_links_found_accepted on public.post_links(found_id) where status='accepted';
create table public.user_feedback(claim_id uuid references public.claims on delete cascade, sender_id uuid default auth.uid() references public.profiles on delete cascade, recipient_id uuid not null references public.profiles, primary key(claim_id,sender_id));
create table public.notification_preferences(user_id uuid primary key default auth.uid() references public.profiles on delete cascade, matches boolean not null default true, alerts boolean not null default true, messages boolean not null default true);
alter table public.posts add column extra_photos text[] not null default '{}' check(cardinality(extra_photos)<=4);
grant insert(extra_photos), update(extra_photos) on public.posts to authenticated;
alter table public.messages add column attachment_path text, add column reply_to uuid references public.messages on delete set null;
grant insert(attachment_path,reply_to) on public.messages to authenticated;
alter table public.claims add column evidence_path text;
grant insert(evidence_path) on public.claims to authenticated;
alter table public.object_tips add column attachment_path text;
-- Policy helpers, no direct access to private schema.
create function private.blocked(a uuid,b uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.blocked_users where (user_id=a and blocked_id=b) or (user_id=b and blocked_id=a)) $$;
create function private.claim_member(cid uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.claims c join public.posts p on p.id=c.post_id where c.id=cid and auth.uid() in (p.owner_id,c.claimant_id)) $$;
create function private.chat_member(cid uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.conversations c where c.id=cid and auth.uid() in(c.owner_id,c.requester_id)) $$;
create function private.link_member(l uuid,f uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.posts where id in(l,f) and owner_id=auth.uid()) $$;
do $$ declare t text; begin foreach t in array array['notifications','saved_posts','search_alerts','object_tips','blocked_users','reports','claim_events','deliveries','post_links','user_feedback','notification_preferences'] loop execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from public,anon,authenticated',t); execute format('grant select on public.%I to authenticated',t); end loop; end $$;
create policy notifications_own on public.notifications for select to authenticated using(user_id=auth.uid());
create policy notifications_read on public.notifications for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant update(read_at) on public.notifications to authenticated;
create policy saved_own on public.saved_posts for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant insert(post_id),delete on public.saved_posts to authenticated;
create policy alerts_own on public.search_alerts for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant insert(query),delete on public.search_alerts to authenticated;
create policy tips_read on public.object_tips for select to authenticated using(sender_id=auth.uid() or exists(select 1 from public.posts where id=post_id and owner_id=auth.uid()));
create policy tips_create on public.object_tips for insert to authenticated with check(sender_id=auth.uid() and exists(select 1 from public.posts p where p.id=post_id and p.owner_id<>auth.uid() and p.status='open' and not private.blocked(p.owner_id,auth.uid())));
grant insert(post_id,body,attachment_path) on public.object_tips to authenticated;
create policy blocked_own on public.blocked_users for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant insert(blocked_id),delete on public.blocked_users to authenticated;
create policy reports_own on public.reports for select to authenticated using(reporter_id=auth.uid());
create policy reports_create on public.reports for insert to authenticated with check(reporter_id=auth.uid());
grant insert(post_id,person_id,reason) on public.reports to authenticated;
create policy events_member on public.claim_events for select to authenticated using(private.claim_member(claim_id));
create policy deliveries_member on public.deliveries for select to authenticated using(private.claim_member(claim_id));
create policy links_member on public.post_links for select to authenticated using(private.link_member(lost_id,found_id));
create policy feedback_member on public.user_feedback for select to authenticated using(sender_id=auth.uid() or recipient_id=auth.uid());
create policy preferences_own on public.notification_preferences for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant insert(user_id,matches,alerts,messages),update(matches,alerts,messages) on public.notification_preferences to authenticated;
-- Preserve access to closed cases for participants, without making them public.
create policy posts_participant on public.posts for select to authenticated using(exists(select 1 from public.conversations c where c.post_id=posts.id and auth.uid() in(c.owner_id,c.requester_id)) or exists(select 1 from public.claims c where c.post_id=posts.id and c.claimant_id=auth.uid()));
-- Avoid recursive posts/claims policies by replacing claims read with a definer helper.
drop policy claims_read on public.claims;
create policy claims_read on public.claims for select to authenticated using(private.claim_member(id));
drop policy claims_decide on public.claims;
revoke update(status) on public.claims from authenticated;
-- Enforce blocking, closed-chat and attachment integrity at the server.
drop policy messages_create on public.messages;
create policy messages_create on public.messages for insert to authenticated with check(sender_id=auth.uid() and exists(select 1 from public.conversations c join public.posts p on p.id=c.post_id where c.id=conversation_id and auth.uid() in(c.owner_id,c.requester_id) and p.status='open' and not private.blocked(c.owner_id,c.requester_id)));
create function private.validate_message() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if new.reply_to is not null and not exists(select 1 from public.messages m where m.id=new.reply_to and m.conversation_id=new.conversation_id) then raise exception 'Respuesta inválida'; end if;
 if new.attachment_path is not null and split_part(new.attachment_path,'/',1)<>new.sender_id::text then raise exception 'Adjunto inválido'; end if;
 if (select count(*) from public.messages where sender_id=new.sender_id and created_at>now()-interval '1 minute')>=30 then raise exception 'Demasiados mensajes'; end if; return new; end $$;
create trigger validate_message before insert on public.messages for each row execute function private.validate_message();
create function private.guard_claim() returns trigger language plpgsql security definer set search_path='' as $$ begin if new.status not in ('cancelled','rejected') and private.blocked(new.claimant_id,(select owner_id from public.posts where id=new.post_id)) then raise exception 'Solicitud no disponible'; end if; if new.evidence_path is not null and split_part(new.evidence_path,'/',1)<>new.claimant_id::text then raise exception 'Evidencia inválida'; end if; return new; end $$;
create trigger guard_claim before insert or update on public.claims for each row execute function private.guard_claim();
create function private.guard_tip() returns trigger language plpgsql set search_path='' as $$ begin if new.attachment_path is not null and split_part(new.attachment_path,'/',1)<>new.sender_id::text then raise exception 'Adjunto inválido'; end if; return new; end $$;
create trigger guard_tip before insert on public.object_tips for each row execute function private.guard_tip();
create function private.guard_chat() returns trigger language plpgsql security definer set search_path='' as $$ begin if private.blocked(new.owner_id,new.requester_id) then raise exception 'Conversación no disponible'; end if; return new; end $$;
create trigger guard_chat before insert on public.conversations for each row execute function private.guard_chat();
create policy reads_participant on public.conversation_reads for select to authenticated using(private.chat_member(conversation_id));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('findit-private','findit-private',false,10485760,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy private_upload on storage.objects for insert to authenticated with check(bucket_id='findit-private' and split_part(name,'/',1)=auth.uid()::text);
create policy private_download on storage.objects for select to authenticated using(bucket_id='findit-private' and (split_part(name,'/',1)=auth.uid()::text or exists(select 1 from public.messages m where m.attachment_path=name and private.chat_member(m.conversation_id)) or exists(select 1 from public.claims c where c.evidence_path=name and private.claim_member(c.id)) or exists(select 1 from public.object_tips t where t.attachment_path=name)));
create policy private_delete on storage.objects for delete to authenticated using(bucket_id='findit-private' and split_part(name,'/',1)=auth.uid()::text);
create function private.notify(u uuid,k text,t text,b text,target uuid) returns void language plpgsql security definer set search_path='' as $$ begin if u is not null and not exists(select 1 from public.notification_preferences p where p.user_id=u and ((k='match' and not p.matches) or (k='alert' and not p.alerts) or (k='message' and not p.messages))) then insert into public.notifications(user_id,kind,title,body,target_id) values(u,k,t,b,target); end if; end $$;
create function private.claim_notice() returns trigger language plpgsql security definer set search_path='' as $$ declare o uuid; begin select owner_id into o from public.posts where id=new.post_id; insert into public.claim_events(claim_id,actor_id,status,note) values(new.id,auth.uid(),new.status,new.decision_note); perform private.notify(case when auth.uid()=o then new.claimant_id else o end,'claim','Solicitud de recuperación',new.status,new.id); return new; end $$;
create trigger claim_notice after insert or update of status,proof on public.claims for each row execute function private.claim_notice();
create function private.message_notice() returns trigger language plpgsql security definer set search_path='' as $$ declare c public.conversations; begin select * into c from public.conversations where id=new.conversation_id; perform private.notify(case when new.sender_id=c.owner_id then c.requester_id else c.owner_id end,'message','Nuevo mensaje',left(new.body,120),c.id); return new; end $$;
create trigger message_notice after insert on public.messages for each row execute function private.message_notice();
create function private.tip_notice() returns trigger language plpgsql security definer set search_path='' as $$ begin perform private.notify((select owner_id from public.posts where id=new.post_id),'tip','Nueva información','Alguien aportó información sobre tu objeto.',new.post_id); return new; end $$;
create trigger tip_notice after insert on public.object_tips for each row execute function private.tip_notice();
create function public.claim_action(cid uuid, action text, note text default '', evidence text default null) returns void language plpgsql security definer set search_path='' as $$ declare c public.claims; p public.posts; begin
 select * into c from public.claims where id=cid for update; select * into p from public.posts where id=c.post_id for update;
 if auth.uid() is null or not private.claim_member(cid) or p.status<>'open' then raise exception 'Solicitud no disponible'; end if;
 if auth.uid()=p.owner_id and action in ('accepted','rejected','evidence_requested') and c.status in ('pending','evidence_requested') then
 if action='rejected' and length(trim(note))<3 then raise exception 'Indica el motivo'; end if;
 update public.claims set status=action,decision_note=left(note,1000) where id=cid;
 elsif auth.uid()=p.owner_id and action='reopen' and c.status='rejected' then update public.claims set status='pending',decision_note='' where id=cid;
 elsif auth.uid()=c.claimant_id and action='cancelled' and c.status in ('pending','evidence_requested','accepted') then update public.claims set status='cancelled' where id=cid; update public.deliveries set status='cancelled' where claim_id=cid and status<>'completed';
 elsif auth.uid()=c.claimant_id and action='resubmit' and c.status in ('evidence_requested','rejected','cancelled','pending') then update public.claims set status='pending',proof=note,evidence_path=coalesce(evidence,evidence_path),decision_note='' where id=cid;
 else raise exception 'Cambio de estado no autorizado'; end if;
end $$;
create function public.delivery_action(cid uuid, action text, location text default '', meeting timestamptz default null, supplied_code text default '') returns text language plpgsql security definer set search_path='' as $$ declare c public.claims; p public.posts; d public.deliveries; other uuid; secret private.delivery_codes; begin
 select * into c from public.claims where id=cid for update; select * into p from public.posts where id=c.post_id for update;
 if auth.uid() is null or not private.claim_member(cid) or c.status<>'accepted' or p.status<>'open' or private.blocked(p.owner_id,c.claimant_id) then raise exception 'Entrega no disponible'; end if;
 other:=case when auth.uid()=p.owner_id then c.claimant_id else p.owner_id end;
 select * into d from public.deliveries where claim_id=cid for update;
 if action='propose' then
 if meeting is null or meeting<=now() then raise exception 'Elige una fecha futura'; end if;
 insert into public.deliveries(claim_id,place,scheduled_at,proposer_id) values(cid,location,meeting,auth.uid()) on conflict(claim_id) do update set place=excluded.place,scheduled_at=excluded.scheduled_at,proposer_id=excluded.proposer_id,agreed=false,owner_confirmed=false,claimant_confirmed=false,status='proposed',updated_at=now() returning * into d;
 delete from private.delivery_codes where delivery_id=d.id;
 elsif d.id is null then raise exception 'Programa primero una entrega';
 elsif action='agree' and d.status='proposed' and d.proposer_id<>auth.uid() then update public.deliveries set agreed=true,status='agreed' where id=d.id;
 insert into private.delivery_codes(delivery_id,code,expires_at) values(d.id,lpad((floor(random()*1000000))::int::text,6,'0'),greatest(d.scheduled_at,now())+interval '7 days') on conflict(delivery_id) do nothing;
 elsif action='cancel' and d.status in ('proposed','agreed') then update public.deliveries set status='cancelled',agreed=false where id=d.id; delete from private.delivery_codes where delivery_id=d.id;
 elsif action='code' and auth.uid()=c.claimant_id and d.status='agreed' then select * into secret from private.delivery_codes where delivery_id=d.id; if secret.expires_at<now() then return null; end if; return secret.code;
 elsif action='confirm' and d.status='agreed' then
 if auth.uid()=p.owner_id then
 select * into secret from private.delivery_codes where delivery_id=d.id for update;
 if supplied_code<>'' then if secret.code is distinct from supplied_code or secret.attempts>=5 or secret.expires_at<now() then update private.delivery_codes set attempts=attempts+1 where delivery_id=d.id; return 'invalid_code'; end if; end if;
 update public.deliveries set owner_confirmed=true where id=d.id returning * into d;
 else update public.deliveries set claimant_confirmed=true where id=d.id returning * into d; end if;
 if d.owner_confirmed and d.claimant_confirmed then
 update public.deliveries set status='completed' where id=d.id; update public.claims set status='completed' where id=cid; update public.posts set status='resolved' where id=p.id; update public.posts set status='resolved' where id in(select lost_id from public.post_links where found_id=p.id and status='accepted' and exists(select 1 from public.posts lost where lost.id=lost_id and lost.owner_id=c.claimant_id)); delete from private.delivery_codes where delivery_id=d.id;
 end if;
 else raise exception 'Acción no disponible'; end if;
 perform private.notify(other,'delivery','Actualización de entrega',action,cid); return 'ok'; end $$;
-- Direct closure cannot bypass a live accepted claim; recovery without another user remains possible.
create function private.guard_close() returns trigger language plpgsql security definer set search_path='' as $$ begin if old.status='open' and new.status<>'open' and exists(select 1 from public.claims where post_id=old.id and status='accepted') then raise exception 'Completa o cancela la entrega antes de cerrar'; end if; return new; end $$;
create trigger guard_close before update of status on public.posts for each row execute function private.guard_close();
create function public.link_action(p_lost uuid,p_found uuid,action text) returns void language plpgsql security definer set search_path='' as $$ declare l public.posts; f public.posts; x public.post_links; begin select * into l from public.posts where id=p_lost; select * into f from public.posts where id=p_found; if auth.uid() is null or l.type is distinct from 'lost' or f.type is distinct from 'found' or l.status<>'open' or f.status<>'open' or l.owner_id=f.owner_id or not private.link_member(p_lost,p_found) or private.blocked(l.owner_id,f.owner_id) then raise exception 'Vínculo inválido'; end if; if action='propose' then insert into public.post_links(lost_id,found_id,proposer_id) values(p_lost,p_found,auth.uid()) on conflict(lost_id,found_id) do nothing; elsif action in ('accepted','rejected') then update public.post_links set status=action where lost_id=p_lost and found_id=p_found and status='pending' and proposer_id<>auth.uid(); if not exists(select 1 from public.post_links where lost_id=p_lost and found_id=p_found and status=action and proposer_id<>auth.uid()) then raise exception 'Vínculo no disponible'; end if; else raise exception 'Acción inválida'; end if; perform private.notify(case when auth.uid()=l.owner_id then f.owner_id else l.owner_id end,'link','Vínculo de publicaciones',action,case when auth.uid()=l.owner_id then p_found else p_lost end); end $$;
create function public.thank_user(cid uuid) returns void language plpgsql security definer set search_path='' as $$ declare c public.claims; o uuid; begin select * into c from public.claims where id=cid; select owner_id into o from public.posts where id=c.post_id; if not private.claim_member(cid) or c.status<>'completed' then raise exception 'Caso no completado'; end if; insert into public.user_feedback(claim_id,sender_id,recipient_id) values(cid,auth.uid(),case when auth.uid()=o then c.claimant_id else o end) on conflict do nothing; end $$;
create function public.community_profile(person uuid) returns jsonb language sql stable security definer set search_path='' as $$ select jsonb_build_object('name',p.display_name,'avatar',p.avatar_url,'since',p.created_at,'verified',u.email_confirmed_at is not null,'posts',(select count(*) from public.posts where owner_id=person),'recoveries',(select count(*) from public.claims c join public.posts o on o.id=c.post_id where c.status='completed' and person in(c.claimant_id,o.owner_id)),'thanks',(select count(*) from public.user_feedback where recipient_id=person)) from public.profiles p join auth.users u on u.id=p.id where p.id=person and auth.uid() is not null and public.public_display_name(person) is not null $$;
create function public.match_score(a public.posts,b public.posts) returns integer language sql immutable set search_path='' as $$ select (case when a.category_id=b.category_id then 25 else 0 end)+(case when a.place_id=b.place_id then 20 else 0 end)+(case when lower(coalesce(a.zone_description,''))=lower(coalesce(b.zone_description,'')) and coalesce(a.zone_description,'')<>'' then 15 else 0 end)+(case when abs(a.occurred_on-b.occurred_on)<=7 then 10 else 0 end)+(case when to_tsvector('simple',a.title) @@ plainto_tsquery('simple',b.title) or to_tsvector('simple',b.title) @@ plainto_tsquery('simple',a.title) then 30 when exists(select 1 from unnest(regexp_split_to_array(lower(a.title),'\W+')) w where length(w)>2 and w=any(regexp_split_to_array(lower(b.title),'\W+'))) then 15 else 0 end) $$;
create function private.post_notice() returns trigger language plpgsql security definer set search_path='' as $$ declare r record; begin for r in select p.id,p.owner_id,public.match_score(p,new) score from public.posts p where p.status='open' and p.type<>new.type and p.owner_id<>new.owner_id and p.category_id=new.category_id and not private.blocked(p.owner_id,new.owner_id) loop if r.score>=65 then perform private.notify(r.owner_id,'match','Posible coincidencia',new.title,new.id); perform private.notify(new.owner_id,'match','Posible coincidencia',r.score::text||'% de similitud',r.id); end if; end loop; for r in select distinct a.user_id from public.search_alerts a where a.user_id<>new.owner_id and position(lower(a.query) in lower(new.title||' '||new.description))>0 and not private.blocked(a.user_id,new.owner_id) loop perform private.notify(r.user_id,'alert','Alerta de búsqueda',new.title,new.id); end loop; return new; end $$;
create trigger post_notice after insert on public.posts for each row execute function private.post_notice();
-- Read notifications when the associated chat is read.
create function private.read_message_notices() returns trigger language plpgsql security definer set search_path='' as $$ begin update public.notifications set read_at=now() where user_id=new.user_id and kind='message' and target_id=new.conversation_id and created_at<=new.last_read_at+interval '1 second' and read_at is null; return new; end $$;
create trigger read_message_notices after insert or update on public.conversation_reads for each row execute function private.read_message_notices();
revoke all on function public.claim_action(uuid,text,text,text), public.delivery_action(uuid,text,text,timestamptz,text), public.link_action(uuid,uuid,text), public.thank_user(uuid), public.community_profile(uuid), public.match_score(public.posts,public.posts) from public,anon;
grant execute on function public.claim_action(uuid,text,text,text), public.delivery_action(uuid,text,text,timestamptz,text), public.link_action(uuid,uuid,text), public.thank_user(uuid), public.community_profile(uuid) to authenticated;
do $$ declare t text; begin if exists(select 1 from pg_publication where pubname='supabase_realtime' and not puballtables) then foreach t in array array['notifications','deliveries','post_links','object_tips','posts'] loop if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then execute format('alter publication supabase_realtime add table public.%I',t); end if; end loop; end if; end $$;

insert into public.categories(code,name) values ('documents','Documentos'),('clothing','Ropa y accesorios'),('bottles','Botellas y termos') on conflict(code) do nothing;
insert into public.places(code,name) values ('park','Parque'),('transport','Transporte público'),('other','Otros lugares') on conflict(code) do nothing;
-- Private realtime typing channels (membership is checked server-side).
create policy typing_read on realtime.messages for select to authenticated using (extension='broadcast' and exists(select 1 from public.conversations c where ('typing-'||c.id::text)=realtime.topic() and auth.uid() in(c.owner_id,c.requester_id) and not private.blocked(c.owner_id,c.requester_id)));
create policy typing_write on realtime.messages for insert to authenticated with check (extension='broadcast' and exists(select 1 from public.conversations c where ('typing-'||c.id::text)=realtime.topic() and auth.uid() in(c.owner_id,c.requester_id) and not private.blocked(c.owner_id,c.requester_id)));
create policy moderator_read on public.reports for select to authenticated using((auth.jwt()->'app_metadata'->>'findit_moderator')='true');
create policy moderator_update on public.reports for update to authenticated using((auth.jwt()->'app_metadata'->>'findit_moderator')='true') with check((auth.jwt()->'app_metadata'->>'findit_moderator')='true');
grant update(status) on public.reports to authenticated;
-- Allow preference upsert without transferring ownership (RLS enforces the same user).
grant update(user_id) on public.notification_preferences to authenticated;
-- An active recovery cannot disappear by deleting the publication.
create function private.guard_post_delete() returns trigger language plpgsql security definer set search_path='' as $$ begin if exists(select 1 from public.claims where post_id=old.id and status='accepted') then raise exception 'Cancela la recuperación antes de eliminar'; end if; return old; end $$;
create trigger guard_post_delete before delete on public.posts for each row execute function private.guard_post_delete();
-- Seed notifications for existing claims without inventing read receipts.
insert into public.notifications(user_id,kind,title,body,target_id,created_at,read_at)
select p.owner_id,'claim','Solicitud anterior',c.status,c.id,c.created_at,now() from public.claims c join public.posts p on p.id=c.post_id;
insert into public.notifications(user_id,kind,title,body,target_id,created_at,read_at)
select c.claimant_id,'claim','Solicitud anterior',c.status,c.id,c.created_at,now() from public.claims c;
