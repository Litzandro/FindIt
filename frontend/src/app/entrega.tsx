import { protegerRutaWeb } from '@/features/auth/ui/proteger-ruta-web';
import { useCallback,useEffect,useState } from 'react';
import { useLocalSearchParams,router } from 'expo-router';
import { View } from '@/components/ui/modo-visual';
import { Text,TextInput } from '@/components/ui/inter-text';
import IconoFindIt from '@/components/ui/icono-findit';
import { tema } from '@/features/inicio/ui/tema-findit';
import { useAuth } from '@/features/auth/auth-context';
import { useCasos } from '@/features/casos/use-casos';
import { usePublicaciones } from '@/features/objetos/publicaciones';
import { Boton,Carga,Marco,ui } from '@/features/casos/ui/Marco';
import { rpc,errorTexto } from '@/features/casos/colaboracion';
import SelectorEntrega,{formularioVacio,leerLugar,lugarEntrega,momentoEntrega,partesEntrega,validoEntrega,zonaEntrega} from '@/features/casos/ui/SelectorEntrega';
import { getSupabaseClient } from '@/lib/supabase';
type Entrega={id:string;place:string;scheduled_at:string;proposer_id:string;status:string;owner_confirmed:boolean;claimant_confirmed:boolean};
const estadoTexto:Record<string,string>={proposed:'Pendiente de aceptación',agreed:'Encuentro acordado',cancelled:'Encuentro cancelado',completed:'Objeto recuperado'};
function Entrega(){
 const {id}=useLocalSearchParams<{id:string}>();const {usuario}=useAuth();const {solicitudes,recargar,cargando:cargandoCasos}=useCasos();const {objetos,recargar:recargarObjetos}=usePublicaciones();
 const s=solicitudes.find(x=>x.id===id);const objeto=objetos.find(o=>o.id===s?.post_id);const dueno=!!s&&s.claimant_id!==usuario?.id;
 const [d,setD]=useState<Entrega|null>(null);const [cargando,setCargando]=useState(true);const [fallo,setFallo]=useState('');const [form,setForm]=useState(formularioVacio);const [editando,setEditando]=useState(false);const [codigo,setCodigo]=useState('');const [secreto,setSecreto]=useState('');const [aviso,setAviso]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [confirmar,setConfirmar]=useState('');
 const cargar=useCallback(async()=>{if(!usuario||!id){setCargando(false);return;}const r=await getSupabaseClient().from('deliveries').select('*').eq('claim_id',id).maybeSingle();if(r.error)setFallo(r.error.message);else{setD(r.data);setFallo('');}setCargando(false);},[id,usuario]);
 useEffect(()=>{setCargando(true);setEditando(false);setForm(formularioVacio());setConfirmar('');setSecreto('');setCodigo('');setD(null);void cargar();if(!usuario||!id)return;const db=getSupabaseClient();const canal=db.channel('entrega-'+id).on('postgres_changes',{event:'*',schema:'public',table:'deliveries',filter:`claim_id=eq.${id}`},()=>void cargar()).subscribe();const t=setInterval(()=>void cargar(),10000);return()=>{clearInterval(t);void db.removeChannel(canal);};},[id,usuario,cargar]);
 useEffect(()=>{setSecreto('');setCodigo('');setConfirmar('');},[d?.status,d?.scheduled_at,d?.place,d?.proposer_id]);
 const activa=s?.status==='accepted';const iniciada=d?.status==='agreed'&&(d.owner_confirmed||d.claimant_confirmed);const finalizada=d?.status==='completed'||s?.status==='completed';const pendiente=d?.status==='proposed';const acordada=d?.status==='agreed';const propuestaMia=d?.proposer_id===usuario?.id;
 function editar(){setError('');setAviso('');setConfirmar('');setForm(d?{...leerLugar(d.place),...partesEntrega(new Date(d.scheduled_at))}:formularioVacio());setEditando(true);}
 async function accion(action:string){if(busy||!id)return;setBusy(true);setError('');setAviso('');try{
  if(action==='propose'&&!validoEntrega(form))throw new Error('Completa el lugar, punto de encuentro y una fecha y hora futuras.');
  const r=await rpc('delivery_action',{cid:id,action,location:action==='propose'?lugarEntrega(form):d?.place??'',meeting:action==='propose'?momentoEntrega(form.fecha,form.hora,form.minuto).toISOString():d?.scheduled_at??null,supplied_code:codigo});
  if(action==='code'){if(!r)throw new Error('El código ya no está disponible. Puedes confirmar manualmente cuando recibas el objeto.');setSecreto(String(r));}
  else if(r==='invalid_code'){setError('Código incorrecto, vencido o bloqueado.');}
  else{setSecreto('');setCodigo('');setConfirmar('');setEditando(false);setAviso(action==='propose'?'Propuesta enviada. La otra persona debe aceptarla.':action==='agree'?'Encuentro confirmado por ambas personas.':action==='cancel'?'Encuentro cancelado. La solicitud continúa aceptada.':action==='confirm'?'Tu confirmación se guardó.':'Actualización guardada.');}
  await cargar();await recargar(false);await recargarObjetos();
 }catch(e){setError(errorTexto(e));}finally{setBusy(false);}}
 const mostrarForm=activa&&!iniciada&&!finalizada&&(!d||editando);
 return <Marco titulo="Coordinar entrega" volver="/mis-casos" activo="Mis casos"><View style={{width:'100%',maxWidth:760,alignSelf:'center',gap:16}}>
  {cargando||cargandoCasos?<Carga/>:fallo?<View style={ui.tarjeta}><Text style={ui.error}>{fallo}</Text><Boton texto="Reintentar" onPress={()=>void cargar()}/></View>:!s?<Text style={ui.muted}>Solicitud no disponible.</Text>:<>
   <View style={ui.tarjeta}><View style={ui.fila}><IconoFindIt nombre="bag" color={tema.verde} tamano={26}/><View style={{flex:1,gap:4}}><Text style={ui.negrita}>{objeto?.titulo||'Recuperación de objeto'}</Text><Text style={ui.muted}>{dueno?'Tú encontraste el objeto · coordina su devolución':'Tú solicitaste el objeto · coordina su recepción'}</Text></View></View><View style={{flexDirection:'row',gap:6}}>{['Propuesta','Acuerdo','Entrega'].map((x,i)=><View key={x} style={{flex:1,gap:5}}><View style={{height:4,borderRadius:4,backgroundColor:(i===0?!!d&&d.status!=='cancelled':i===1?acordada||finalizada:finalizada)?tema.verde:tema.borde}}/><Text style={[ui.muted,{fontSize:11}]}>{x}</Text></View>)}</View></View>
   {d&&<View style={ui.tarjeta}><View style={ui.fila}><IconoFindIt nombre="calendar" color={tema.verde}/><Text style={ui.negrita}>{estadoTexto[d.status]??d.status}</Text></View><Text style={ui.etiqueta}>Punto de encuentro</Text><Text style={ui.muted}>{d.place}</Text><Text style={ui.etiqueta}>Fecha y hora</Text><Text style={ui.muted}>{new Date(d.scheduled_at).toLocaleString('es-HN',{timeZone:zonaEntrega,dateStyle:'long',timeStyle:'short'})} · Honduras</Text>
   {pendiente&&<Text style={ui.muted}>{propuestaMia?'Enviaste esta propuesta. Espera la respuesta de la otra persona.':'La otra persona propuso este encuentro. Puedes aceptarlo o sugerir otro.'}</Text>}
   {activa&&pendiente&&!propuestaMia&&!editando&&<Boton texto="Aceptar encuentro" disabled={busy||Date.parse(d.scheduled_at)<=Date.now()} onPress={()=>void accion('agree')}/>}
   {pendiente&&Date.parse(d.scheduled_at)<=Date.now()&&<Text style={ui.error}>La fecha propuesta ya pasó. Propongan otro encuentro.</Text>}
   {(acordada||finalizada)&&<><Text style={ui.muted}>{finalizada?'Ambas personas confirmaron la devolución. El caso quedó cerrado.':'Cuando se encuentren y se entregue el objeto, cada persona debe confirmarlo.'}</Text><Text style={ui.negrita}>Quien encontró: {d.owner_confirmed?'Confirmó la entrega':'Pendiente'}</Text><Text style={ui.negrita}>Quien recibe: {d.claimant_confirmed?'Confirmó la recepción':'Pendiente'}</Text></>}
   {activa&&acordada&&!editando&&<>
    {!dueno&&!d.owner_confirmed&&<><Boton alterno texto="Mostrar código de entrega" disabled={busy} onPress={()=>void accion('code')}/>{!!secreto&&<View style={{backgroundColor:tema.verdeClaro,padding:14,borderRadius:12,alignItems:'center',gap:4}}><Text style={[ui.titulo,{letterSpacing:5}]}>{secreto}</Text><Text style={ui.muted}>Compártelo únicamente al recibir el objeto.</Text></View>}</>}
    {dueno&&!d.owner_confirmed&&<View style={{gap:6}}><Text style={ui.etiqueta}>Código de entrega (opcional)</Text><TextInput accessibilityLabel="Código de entrega" style={ui.entrada} placeholder="6 dígitos" keyboardType="number-pad" maxLength={6} value={codigo} onChangeText={v=>setCodigo(v.replace(/\D/g,''))}/><Text style={ui.muted}>Pídeselo a la persona cuando reciba el objeto. También puedes confirmar manualmente.</Text></View>}
    {!(dueno?d.owner_confirmed:d.claimant_confirmed)&&<><Boton texto={confirmar==='confirm'?'Sí, confirmar':dueno?'Confirmar que entregué':'Confirmar que recibí'} disabled={busy||(dueno&&!!codigo&&codigo.length!==6)} onPress={()=>confirmar==='confirm'?void accion('confirm'):setConfirmar('confirm')}/>{confirmar==='confirm'&&<Boton alterno texto="Todavía no" onPress={()=>setConfirmar('')}/>}</>}
   </>}
   {activa&&!iniciada&&!finalizada&&!editando&&<><Boton alterno texto={d.status==='cancelled'?'Proponer nuevo encuentro':pendiente&&propuestaMia?'Editar propuesta':'Proponer otro horario o lugar'} disabled={busy} onPress={editar}/>{(acordada||pendiente)&&<Boton alterno texto={confirmar==='cancel'?'Sí, cancelar encuentro':'Cancelar encuentro'} disabled={busy} onPress={()=>confirmar==='cancel'?void accion('cancel'):setConfirmar('cancel')}/>}</>}
   {confirmar==='cancel'&&<Text style={ui.muted}>Esto cancela el encuentro, no la solicitud de recuperación. Pueden acordar otro más adelante.</Text>}
   </View>}
   {mostrarForm&&<View style={ui.tarjeta}><Text style={ui.negrita}>{d?'Modificar propuesta':'Proponer encuentro'}</Text><Text style={ui.muted}>{d?'Si envías cambios, la otra persona deberá aceptar de nuevo el encuentro.':'Selecciona un lugar público, una fecha y una hora. La otra persona recibirá una notificación.'}</Text><SelectorEntrega form={form} onChange={setForm}/><Boton texto={busy?'Enviando…':d?'Enviar nueva propuesta':'Enviar propuesta'} disabled={busy||!validoEntrega(form)} onPress={()=>void accion('propose')}/>{editando&&<Boton alterno texto="Descartar cambios" disabled={busy} onPress={()=>setEditando(false)}/>}</View>}
   {!activa&&!finalizada&&<Text style={ui.muted}>La solicitud ya no está aceptada. No se pueden realizar cambios en la entrega.</Text>}
   {!!error&&<Text accessibilityRole="alert" style={ui.error}>{error}</Text>}{!!aviso&&<Text accessibilityRole="alert" style={ui.muted}>{aviso}</Text>}
   <View style={[ui.tarjeta,{backgroundColor:tema.verdeClaro}]}><Text style={ui.negrita}>Entrega segura</Text><Text style={ui.muted}>Elijan un punto público y concurrido. No compartas el código antes de recibir el objeto. Solo confirma después de la entrega real.</Text></View>
   <Boton alterno texto="Volver a mis casos" onPress={()=>router.replace({pathname:'/mis-casos',params:{tab:'Entregas',post:s.post_id}})}/>
  </>}
 </View></Marco>;
}
export default protegerRutaWeb(Entrega);
