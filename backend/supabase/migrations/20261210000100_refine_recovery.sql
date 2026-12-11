-- Refina las transiciones de recuperación sin eliminar registros ni cambiar tablas.
create or replace function public.claim_action(cid uuid, action text, note text default '', evidence text default null) returns void language plpgsql security definer set search_path='' as $$ declare c public.claims; p public.posts; begin
 select * into c from public.claims where id=cid for update; select * into p from public.posts where id=c.post_id for update;
 if auth.uid() is null or not private.claim_member(cid) or p.status<>'open' then raise exception 'Solicitud no disponible'; end if;
 if auth.uid()=p.owner_id and action in ('accepted','rejected','evidence_requested') and c.status in ('pending','evidence_requested') then
 if action='accepted' and exists(select 1 from public.claims where post_id=p.id and id<>cid and status='accepted') then raise exception 'Ya hay otra recuperación aceptada para este objeto'; end if;
 if action='rejected' and length(trim(note))<3 then raise exception 'Indica el motivo'; end if;
 update public.claims set status=action,decision_note=left(note,1000) where id=cid;
 elsif auth.uid()=p.owner_id and action='reopen' and c.status='rejected' then update public.claims set status='pending',decision_note='' where id=cid;
 elsif action='cancelled' and ((auth.uid()=c.claimant_id and c.status in ('pending','evidence_requested','accepted')) or (auth.uid()=p.owner_id and c.status='accepted')) then
 if exists(select 1 from public.deliveries where claim_id=cid and status='agreed' and (owner_confirmed or claimant_confirmed)) then raise exception 'La entrega ya tiene una confirmación; no se puede cancelar'; end if;
 if auth.uid()=p.owner_id and length(trim(note))<3 then raise exception 'Indica el motivo de la cancelación'; end if;
 update public.claims set status='cancelled',decision_note=left(coalesce(note,''),1000) where id=cid;
 delete from private.delivery_codes where delivery_id in(select id from public.deliveries where claim_id=cid);
 update public.deliveries set status='cancelled',agreed=false,updated_at=now() where claim_id=cid and status<>'completed';
 elsif auth.uid()=c.claimant_id and action='resubmit' and c.status in ('evidence_requested','rejected','cancelled','pending') then update public.claims set status='pending',proof=note,evidence_path=coalesce(evidence,evidence_path),decision_note='' where id=cid;
 else raise exception 'Cambio de estado no autorizado'; end if;
end $$;
create or replace function public.delivery_action(cid uuid, action text, location text default '', meeting timestamptz default null, supplied_code text default '') returns text language plpgsql security definer set search_path='' as $$ declare c public.claims; p public.posts; d public.deliveries; other uuid; secret private.delivery_codes; begin
 select * into c from public.claims where id=cid for update; select * into p from public.posts where id=c.post_id for update;
 if auth.uid() is null or not private.claim_member(cid) or c.status<>'accepted' or p.status<>'open' or private.blocked(p.owner_id,c.claimant_id) then raise exception 'Entrega no disponible'; end if;
 other:=case when auth.uid()=p.owner_id then c.claimant_id else p.owner_id end;
 select * into d from public.deliveries where claim_id=cid for update;
 if action in ('agree','cancel','confirm','code') and meeting is not null and (d.scheduled_at is distinct from meeting or d.place is distinct from location) then raise exception 'La propuesta cambió. Revisa el nuevo encuentro antes de continuar'; end if;
 if action='propose' then
 if d.status='agreed' and (d.owner_confirmed or d.claimant_confirmed) then raise exception 'La entrega ya tiene una confirmación; no puede reprogramarse'; end if;
 if length(trim(coalesce(location,''))) not between 3 and 200 then raise exception 'Indica un punto de encuentro válido'; end if;
 if meeting is null or meeting<=now() then raise exception 'Elige una fecha futura'; end if;
 insert into public.deliveries(claim_id,place,scheduled_at,proposer_id) values(cid,location,meeting,auth.uid()) on conflict(claim_id) do update set place=excluded.place,scheduled_at=excluded.scheduled_at,proposer_id=excluded.proposer_id,agreed=false,owner_confirmed=false,claimant_confirmed=false,status='proposed',updated_at=now() returning * into d;
 delete from private.delivery_codes where delivery_id=d.id;
 elsif d.id is null then raise exception 'Programa primero una entrega';
 elsif action='agree' and d.status='proposed' and d.proposer_id<>auth.uid() then
 if d.scheduled_at<=now() then raise exception 'El encuentro ya pasó; propón otro horario'; end if;
 update public.deliveries set agreed=true,status='agreed',updated_at=now() where id=d.id;
 insert into private.delivery_codes(delivery_id,code,expires_at) values(d.id,lpad((floor(random()*1000000))::int::text,6,'0'),greatest(d.scheduled_at,now())+interval '7 days') on conflict(delivery_id) do nothing;
 elsif action='cancel' and d.status in ('proposed','agreed') then
 if d.owner_confirmed or d.claimant_confirmed then raise exception 'La entrega ya tiene una confirmación; no puede cancelarse'; end if;
 update public.deliveries set status='cancelled',agreed=false,updated_at=now() where id=d.id; delete from private.delivery_codes where delivery_id=d.id;
 elsif action='code' and auth.uid()=c.claimant_id and d.status='agreed' then select * into secret from private.delivery_codes where delivery_id=d.id; if secret.expires_at<now() then return null; end if; return secret.code;
 elsif action='confirm' and d.status='agreed' then
 if auth.uid()=p.owner_id then
 if d.owner_confirmed then return 'ok'; end if;
 select * into secret from private.delivery_codes where delivery_id=d.id for update;
 if supplied_code<>'' then if secret.code is distinct from supplied_code or secret.attempts>=5 or secret.expires_at<now() then update private.delivery_codes set attempts=attempts+1 where delivery_id=d.id; return 'invalid_code'; end if; end if;
 update public.deliveries set owner_confirmed=true where id=d.id returning * into d;
 else if d.claimant_confirmed then return 'ok'; end if; update public.deliveries set claimant_confirmed=true where id=d.id returning * into d; end if;
 if d.owner_confirmed and d.claimant_confirmed then
 update public.deliveries set status='completed' where id=d.id; update public.claims set status='completed' where id=cid; update public.posts set status='resolved' where id=p.id; update public.posts set status='resolved' where id in(select lost_id from public.post_links where found_id=p.id and status='accepted' and exists(select 1 from public.posts lost where lost.id=lost_id and lost.owner_id=c.claimant_id)); delete from private.delivery_codes where delivery_id=d.id;
 end if;
 else raise exception 'Acción no disponible'; end if;
 perform private.notify(other,'delivery','Actualización de entrega',case action when 'propose' then 'Tienes una nueva propuesta de encuentro.' when 'agree' then 'La otra persona aceptó el encuentro.' when 'cancel' then 'El encuentro fue cancelado.' when 'confirm' then case when d.owner_confirmed and d.claimant_confirmed then 'Ambas personas confirmaron la recuperación.' else 'La otra persona confirmó la entrega. Revisa el estado.' end else 'Revisa la entrega.' end,cid); return 'ok'; end $$;

-- Un objeto perdido vinculado tampoco se debe cerrar antes de la devolución acordada.
create or replace function private.guard_close() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.status='open' and new.status<>'open' and (
  exists(select 1 from public.claims where post_id=old.id and status='accepted')
  or exists(select 1 from public.post_links l join public.claims c on c.post_id=l.found_id
   where l.lost_id=old.id and l.status='accepted' and c.claimant_id=old.owner_id and c.status='accepted')
 ) then raise exception 'Completa o cancela la recuperación antes de cerrar'; end if;
 return new;
end $$;
