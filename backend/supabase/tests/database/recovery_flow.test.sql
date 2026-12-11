begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, pg_catalog;
grant usage on schema extensions to authenticated;
grant execute on all functions in schema extensions to authenticated;
select plan(14);
insert into auth.users(id,email) values
 ('94000000-0000-4000-8000-000000000001','recovery-a@example.invalid'),
 ('94000000-0000-4000-8000-000000000002','recovery-b@example.invalid'),
 ('94000000-0000-4000-8000-000000000003','recovery-c@example.invalid');
insert into public.posts(id,owner_id,type,category_id,place_id,zone_description,title,occurred_on) values
 ('84000000-0000-4000-8000-000000000001','94000000-0000-4000-8000-000000000001','found','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','Biblioteca','Llaves de prueba',current_date);
insert into public.claims(id,post_id,claimant_id,proof) values
 ('74000000-0000-4000-8000-000000000001','84000000-0000-4000-8000-000000000001','94000000-0000-4000-8000-000000000002','Llavero rojo'),
 ('74000000-0000-4000-8000-000000000002','84000000-0000-4000-8000-000000000001','94000000-0000-4000-8000-000000000003','Dos llaves');
set local role authenticated;
set local "request.jwt.claim.sub"='94000000-0000-4000-8000-000000000001';
set local "request.jwt.claims"='{"sub":"94000000-0000-4000-8000-000000000001","role":"authenticated"}';
select lives_ok($$select public.claim_action('74000000-0000-4000-8000-000000000001','accepted')$$,'El autor acepta una solicitud');
select throws_ok($$select public.claim_action('74000000-0000-4000-8000-000000000002','accepted')$$,'P0001',null,'No se pueden aceptar dos solicitudes');
select throws_ok($$select public.delivery_action('74000000-0000-4000-8000-000000000001','propose','Biblioteca',now()-interval '1 day')$$,'P0001',null,'Rechaza fechas pasadas');
select lives_ok($$select public.delivery_action('74000000-0000-4000-8000-000000000001','propose','Universidad · Entrada',now()+interval '1 day')$$,'Puede proponer una entrega');
select throws_ok($$select public.delivery_action('74000000-0000-4000-8000-000000000001','agree')$$,'P0001',null,'No puede aceptar su propia propuesta');
select lives_ok($$select public.delivery_action('74000000-0000-4000-8000-000000000001','propose','Universidad · Biblioteca',now()+interval '2 days')$$,'Puede editar propuesta');
set local "request.jwt.claim.sub"='94000000-0000-4000-8000-000000000002';
set local "request.jwt.claims"='{"sub":"94000000-0000-4000-8000-000000000002","role":"authenticated"}';
select throws_ok($$select public.delivery_action('74000000-0000-4000-8000-000000000001','agree','Universidad · Entrada',now()+interval '1 day')$$,'P0001',null,'No acepta una propuesta desactualizada');
select lives_ok($$select public.delivery_action('74000000-0000-4000-8000-000000000001','agree')$$,'La otra parte acepta');
select lives_ok($$select public.delivery_action('74000000-0000-4000-8000-000000000001','confirm')$$,'El receptor confirma');
select throws_ok($$select public.delivery_action('74000000-0000-4000-8000-000000000001','propose','Universidad · Biblioteca',now()+interval '3 days')$$,'P0001',null,'No permite reprogramar tras una confirmación');
select throws_ok($$select public.delivery_action('74000000-0000-4000-8000-000000000001','cancel')$$,'P0001',null,'No permite cancelar el encuentro tras una confirmación');
set local "request.jwt.claim.sub"='94000000-0000-4000-8000-000000000001';
set local "request.jwt.claims"='{"sub":"94000000-0000-4000-8000-000000000001","role":"authenticated"}';
select throws_ok($$select public.claim_action('74000000-0000-4000-8000-000000000001','cancelled','No proceder')$$,'P0001',null,'No permite cancelar recuperación tras una confirmación');
select lives_ok($$select public.delivery_action('74000000-0000-4000-8000-000000000001','confirm')$$,'Quien entrega confirma');
select is((select status from public.posts where id='84000000-0000-4000-8000-000000000001'),'resolved','El objeto queda recuperado');
select * from finish();
rollback;
