-- Pruebas aisladas de permisos y flujo de recuperación; ejecutar con supabase test db.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, pg_catalog;
grant usage on schema extensions to anon, authenticated;
grant execute on all functions in schema extensions to anon, authenticated;
select plan(15);

insert into auth.users(id,email) values
 ('91000000-0000-4000-8000-000000000001','modules-a@example.invalid'),
 ('91000000-0000-4000-8000-000000000002','modules-b@example.invalid'),
 ('91000000-0000-4000-8000-000000000003','modules-c@example.invalid');
insert into public.posts(id,owner_id,type,category_id,place_id,zone_description,title,occurred_on)
values('81000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000001','found','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','Biblioteca','Llaves de prueba',current_date);

set local role authenticated;
set local "request.jwt.claim.sub"='91000000-0000-4000-8000-000000000001';
set local "request.jwt.claims"='{"sub":"91000000-0000-4000-8000-000000000001","role":"authenticated"}';
select throws_ok($$insert into public.claims(post_id,proof) values('81000000-0000-4000-8000-000000000001','Mi propia publicación')$$,'42501',null,'El autor no puede reclamar su propio objeto');

set local "request.jwt.claim.sub"='91000000-0000-4000-8000-000000000002';
set local "request.jwt.claims"='{"sub":"91000000-0000-4000-8000-000000000002","role":"authenticated"}';
select lives_ok($$insert into public.claims(post_id,proof) values('81000000-0000-4000-8000-000000000001','Tiene un llavero rojo')$$,'El interesado puede enviar una solicitud');
select throws_ok($$insert into public.claims(post_id,proof) values('81000000-0000-4000-8000-000000000001','Otra solicitud')$$,'23505',null,'No se duplican solicitudes del mismo usuario');
select is((with datos as (select status from public.claims where post_id='81000000-0000-4000-8000-000000000001') select status from datos),'pending','La solicitud inicia pendiente');
select throws_ok($$select public.claim_action((select id from public.claims where post_id='81000000-0000-4000-8000-000000000001'),'accepted')$$,'P0001',null,'El solicitante no puede aprobar su solicitud');
select is((select status from public.claims where post_id='81000000-0000-4000-8000-000000000001'),'pending','El solicitante no puede aprobarse a sí mismo');

set local "request.jwt.claim.sub"='91000000-0000-4000-8000-000000000001';
set local "request.jwt.claims"='{"sub":"91000000-0000-4000-8000-000000000001","role":"authenticated"}';
select lives_ok($$select public.claim_action((select id from public.claims where post_id='81000000-0000-4000-8000-000000000001'),'accepted')$$,'El autor puede aceptar la solicitud');
select lives_ok($$select public.open_claim_chat((select id from public.claims where post_id='81000000-0000-4000-8000-000000000001'))$$,'El autor abre una conversación con el interesado aceptado');
select lives_ok($$insert into public.messages(conversation_id,body) select id,'Coordinemos la entrega' from public.conversations where post_id='81000000-0000-4000-8000-000000000001'$$,'Un participante puede escribir');

set local "request.jwt.claim.sub"='91000000-0000-4000-8000-000000000002';
set local "request.jwt.claims"='{"sub":"91000000-0000-4000-8000-000000000002","role":"authenticated"}';
select is((select count(*) from public.messages where body='Coordinemos la entrega'),1::bigint,'El otro participante puede leer el mensaje');
select lives_ok($$select public.mark_conversation_read(conversation_id,id) from public.messages where body='Coordinemos la entrega'$$,'El destinatario puede marcar el mensaje leído');
select is((select count(*) from public.conversation_reads),1::bigint,'La marca de lectura se guarda para el destinatario');

set local "request.jwt.claim.sub"='91000000-0000-4000-8000-000000000003';
set local "request.jwt.claims"='{"sub":"91000000-0000-4000-8000-000000000003","role":"authenticated"}';
select is((select count(*) from public.claims where post_id='81000000-0000-4000-8000-000000000001'),0::bigint,'Un tercero no puede leer las pruebas de propiedad');
select is((select count(*) from public.messages where body='Coordinemos la entrega'),0::bigint,'Un tercero no puede leer mensajes ajenos');
select is((select count(*) from public.conversation_reads),0::bigint,'Un tercero no puede consultar marcas de lectura ajenas');
select * from finish();
rollback;
