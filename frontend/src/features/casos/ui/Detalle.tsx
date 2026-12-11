import IconoFindIt from '@/components/ui/icono-findit';
import { Skeleton } from '@/components/ui/skeleton';
import { View,Pressable } from '@/components/ui/modo-visual';
import { Text, TextInput } from '@/components/ui/inter-text';
import { useAuth } from '@/features/auth/auth-context';
import { usePublicaciones } from '@/features/objetos/publicaciones';
import type { ObjetoPublicado } from '@/features/objetos/modelo';
import { tema } from '@/features/inicio/ui/tema-findit';
import { getSupabaseClient } from '@/lib/supabase';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image } from 'react-native';
import { Boton, Carga, Marco, ui, useAncho } from './Marco';
import InteraccionObjeto from './InteraccionObjeto';
import { Adjuntar } from './Colaboracion';
import { iniciarChat, useCasos } from '../use-casos';
export function Insignia({
  objeto
}: {
  objeto: ObjetoPublicado;
}) {
  const cerrado = objeto.estado !== 'open';
  const encontrado = objeto.tipo === 'encontrado' || cerrado;
  return <View style={[ui.badge, {
    backgroundColor: encontrado ? tema.encontrado : tema.perdido
  }]}>
    <Text style={[ui.badgeTexto, {
      color: encontrado ? tema.verdeOscuro : tema.terracota
    }]}>{cerrado ? objeto.estado === 'resolved' ? 'Recuperado' : 'Cerrado' : encontrado ? 'Encontrado' : 'Perdido'}</Text>
  </View>;
}
export function FotoObjeto({
  objeto,
  pequena = false,
  tamano = 72
}: {
  objeto: ObjetoPublicado;
  pequena?: boolean;
  tamano?: number;
}) {
  const [cargandoFoto, setCargandoFoto] = useState(!!objeto.fotoUri);
  const [fallo, setFallo] = useState(false);
  useEffect(() => { setCargandoFoto(!!objeto.fotoUri); setFallo(false); }, [objeto.fotoUri]);
  return (
    <View style={{ height: pequena ? tamano : undefined, aspectRatio: pequena ? 1 : 1.65, borderRadius: pequena ? 12 : 18, overflow: 'hidden', backgroundColor: objeto.tipo === 'encontrado' ? tema.encontrado : tema.perdido, alignItems: 'center', justifyContent: 'center' }}>
      {objeto.fotoUri && !fallo ? <>
        <Image source={{ uri: objeto.fotoUri }} resizeMode="cover" style={{ width: '100%', height: '100%' }} onLoadEnd={() => setCargandoFoto(false)} onError={() => { setFallo(true); setCargandoFoto(false); }} />
        {cargandoFoto && <Skeleton height={pequena ? tamano : 400} radius={12} style={{ position: 'absolute', top: 0, left: 0, right: 0 }} />}
      </> : <IconoFindIt nombre="bag" tamano={pequena ? Math.min(32,tamano*.55) : 72} color={objeto.tipo === 'encontrado' ? tema.verdeOscuro : tema.terracota} />}
    </View>
  );
}

function DetallePrivado({
  reclamar = false
}: {
  reclamar?: boolean;
}) {
  const {
    id, vincular
  } = useLocalSearchParams<{
    id: string; vincular?:string;
  }>();
  const {
    objetos,
    cargando,
    error: fallo,
    recargar,
    cambiarEstado
  } = usePublicaciones();
  const {
    usuario
  } = useAuth();
  const { recargar: recargarCasos,solicitudes,cargando:cargandoCasos } = useCasos();
  const ancho = useAncho();
  const objeto = objetos.find(x => x.id === id);
  const [prueba, setPrueba] = useState('');
  const [evidencia,setEvidencia]=useState('');
  const [confirmar,setConfirmar]=useState('');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const propio = !!usuario && objeto?.ownerId === usuario.id;
  const recibidas=solicitudes.filter(s=>s.post_id===objeto?.id);
  const [vinculados,setVinculados]=useState<string[]>([]);
  const [cargandoVinculos,setCargandoVinculos]=useState(false);
  useEffect(()=>{
    if(!propio||objeto?.tipo!=='perdido'||!id){setVinculados([]);setCargandoVinculos(false);return;}
    let activo=true;setVinculados([]);setCargandoVinculos(true);
    const db=getSupabaseClient();
    async function cargar(){const r=await db.from('post_links').select('found_id').eq('lost_id',id).eq('status','accepted');if(activo){if(!r.error)setVinculados((r.data??[]).map(x=>x.found_id));setCargandoVinculos(false);}}
    void cargar();const canal=db.channel('detalle-vinculos-'+id).on('postgres_changes',{event:'*',schema:'public',table:'post_links',filter:`lost_id=eq.${id}`},()=>void cargar()).subscribe();const t=setInterval(()=>void cargar(),10000);
    return()=>{activo=false;clearInterval(t);void db.removeChannel(canal);};
  },[propio,objeto?.tipo,id]);
  const aceptadas=solicitudes.filter(s=>s.status==='accepted'&&(s.post_id===objeto?.id||(propio&&objeto?.tipo==='perdido'&&s.claimant_id===usuario?.id&&vinculados.includes(s.post_id))));
  const completada=solicitudes.find(s=>s.status==='completed'&&(s.post_id===objeto?.id||(propio&&objeto?.tipo==='perdido'&&s.claimant_id===usuario?.id&&vinculados.includes(s.post_id))));
  const pendientes=recibidas.filter(s=>['pending','evidence_requested'].includes(s.status));
  const miSolicitud=recibidas.find(s=>s.claimant_id===usuario?.id);
  const [gestion,setGestion]=useState(false);
  useEffect(()=>{setConfirmar('');setGestion(false);},[id]);
  const irSolicitudes=()=>router.push({pathname:'/mis-casos',params:{tab:'Solicitudes',post:objeto?.id??''}});
  async function accion(tipo: 'reclamar' | 'chat' | 'resolver' | 'archivar') {
    if (!objeto || ocupado) return;
    if (!usuario) {
      router.push('/cuenta');
      return;
    }
    setOcupado(true);
    setError('');
    try {
      if (tipo === 'reclamar') {
        if (prueba.trim().length < 5) throw new Error('Describe algo que solo el dueño sabría (mínimo 5 caracteres).');
        const {
          error: e
        } = await getSupabaseClient().from('claims').insert({
          post_id: objeto.id,
          proof: prueba.trim(), evidence_path:evidencia||null
        });
        if (e) throw new Error(e.code === '23505' ? 'Ya enviaste una solicitud para este objeto.' : e.message);
        await recargarCasos(false);
        router.replace({ pathname: '/mis-casos', params: { tab: 'Solicitudes',post:objeto.id } });
      } else if (tipo === 'chat') {
        if (!objeto.ownerId) return;
        const chat = await iniciarChat(objeto.id, objeto.ownerId, usuario.id);
        await recargarCasos(false);
        router.push({
          pathname: '/mensajes',
          params: {
            id: chat
          }
        });
      } else {
        if(confirmar!==tipo){setConfirmar(tipo);return;}
        await cambiarEstado(objeto.id, tipo === 'resolver' ? 'resolved' : 'archived');
        router.replace({ pathname: '/mis-casos', params: { tab: 'Cerrados' } });
      }
    } catch (e) {
      setError(typeof e==='object'&&e!==null&&'message' in e?String(e.message):'No se pudo completar la acción.');
    } finally {
      setOcupado(false);
    }
  }
  const acciones = objeto && objeto.estado === 'open' && (!reclamar || !propio && objeto.tipo === 'encontrado') ? reclamar ? <Boton texto={ocupado ? 'Enviando…' : 'Enviar solicitud'} disabled={ocupado} onPress={() => void accion('reclamar')} /> : propio ? <View style={{gap:12}}>
    <View style={[ui.tarjeta,{backgroundColor:tema.verdeClaro}]}><Text style={ui.negrita}>Tu publicación · {aceptadas.length?'Recuperación en curso':objeto.tipo==='encontrado'?'Esperando al propietario':'Buscando tu objeto'}</Text><Text style={ui.muted}>{aceptadas.length?(objeto.tipo==='encontrado'?'Ya aceptaste una solicitud. Coordina la devolución y confirma la entrega con la otra persona.':'Aceptaron tu solicitud en el objeto encontrado relacionado. Coordina la recepción y confirma cuando lo recibas.'):objeto.tipo==='encontrado'?'Revisa las solicitudes y verifica que la persona sea la dueña antes de aceptar.':'Revisa las pistas y coincidencias. Si encuentras una publicación relacionada, vincúlala y reclama el objeto encontrado.'}</Text>
    {objeto.tipo==='encontrado'&&<><Text style={ui.negrita}>{pendientes.length} por revisar · {aceptadas.length} aceptadas</Text>{aceptadas.length===1&&<Boton texto="Coordinar entrega" onPress={()=>router.push({pathname:'/entrega',params:{id:aceptadas[0].id}})}/>}<Boton texto={aceptadas.length?'Ver solicitudes y seguimiento':'Revisar solicitudes'} alterno={aceptadas.length===1} disabled={cargandoCasos} onPress={irSolicitudes}/></>}
    {objeto.tipo==='perdido'&&(aceptadas.length===1?<Boton texto="Coordinar entrega" onPress={()=>router.push({pathname:'/entrega',params:{id:aceptadas[0].id}})}/>:<Boton texto="Buscar coincidencias" disabled={cargandoVinculos} onPress={()=>router.push({pathname:'/mis-casos',params:{tab:'Coincidencias',post:objeto.id}})}/>)}
    </View>
    <Pressable accessibilityRole="button" accessibilityState={{expanded:gestion}} onPress={()=>{setGestion(!gestion);setConfirmar('');}} style={[ui.fila,{borderTopWidth:1,borderColor:tema.borde,paddingVertical:12}]}><Text style={[ui.negrita,{flex:1}]}>Gestionar mi publicación</Text><IconoFindIt nombre="chevron-down" color={tema.secundario}/></Pressable>
    {gestion&&<View style={{gap:8}}><Boton alterno texto="Editar publicación" onPress={()=>router.push({pathname:'/publicar',params:{editar:objeto.id}})}/>{aceptadas.length?<Text style={ui.muted}>No puedes cerrar este caso manualmente mientras haya una solicitud aceptada. Completa la entrega o cancela la recuperación desde Solicitudes.</Text>:<><Text style={ui.muted}>Usa estas acciones solo si no hay una entrega en curso. Recuperado significa que el objeto volvió a su dueño; archivar lo retira sin registrar una recuperación.</Text><Boton alterno texto={confirmar==='resolver'?'Sí, marcar como recuperado':'Marcar recuperado por mi cuenta'} disabled={ocupado||cargandoCasos||cargandoVinculos} onPress={()=>void accion('resolver')}/><Boton alterno texto={confirmar==='archivar'?'Sí, archivar':'Archivar sin recuperar'} disabled={ocupado||cargandoCasos||cargandoVinculos} onPress={()=>void accion('archivar')}/>{!!confirmar&&<Boton alterno texto="Cancelar" onPress={()=>setConfirmar('')}/>}</>}</View>}
  </View> : <View style={{gap:8}}>
    {objeto.tipo==='encontrado'?(miSolicitud?<><Text style={ui.muted}>{miSolicitud.status==='accepted'?'Tu solicitud fue aceptada. Ya puedes coordinar la entrega.': 'Ya tienes una solicitud para este objeto. Consulta su estado y las acciones disponibles.'}</Text><Boton texto={miSolicitud.status==='accepted'?'Coordinar entrega':'Ver mi solicitud'} onPress={()=>miSolicitud.status==='accepted'?router.push({pathname:'/entrega',params:{id:miSolicitud.id}}):irSolicitudes()}/></>:<><Text style={ui.muted}>Si es tuyo, presenta una prueba de propiedad para que el autor pueda verificarla.</Text><Boton texto="Reclamar este objeto" disabled={cargandoCasos} onPress={()=>router.push({pathname:'/reclamar',params:{id:objeto.id}})}/></>):<><Text style={ui.muted}>Si lo encontraste, publica el hallazgo y propón un vínculo con esta pérdida.</Text><Boton texto="Encontré este objeto" onPress={()=>router.push({pathname:'/publicar',params:{perdido:objeto.id}})}/></>}
    <Boton texto="Enviar mensaje" alterno disabled={ocupado} onPress={()=>void accion('chat')}/>
  </View> : objeto?.estado==='resolved'&&completada&&!reclamar?<Boton texto="Ver entrega completada" onPress={()=>router.push({pathname:'/entrega',params:{id:completada.id}})}/>:null;
  return <Marco titulo={reclamar ? 'Reclamar' : ancho ? 'Detalle del objeto' : 'Detalle'} privado activo="Inicio" volver={reclamar ? {
    pathname: '/detalle',
    params: {
      id
    }
  } : '/'} pie={undefined}>
    {cargando ? <Carga grande /> : fallo ? <>
      <Text style={ui.error}>{fallo}</Text>
      <Boton texto="Reintentar" onPress={() => void recargar()} />
    </> : !objeto ? <Text style={ui.muted}>Este objeto ya no está disponible.</Text> : reclamar && (propio || objeto.tipo !== 'encontrado' || objeto.estado !== 'open') ? <Text style={ui.muted}>Este objeto no admite solicitudes de recuperación.</Text> : <View style={ancho ? ui.dosColumnas : {
      gap: 12
    }}>
      <View style={{
        ...(ancho ? { flex: 1, minWidth: 0 } : { width: '100%' }),
        gap: 12
      }}>
        <FotoObjeto objeto={objeto} />
        {(!ancho || reclamar) && <>
          <Text style={ui.titulo}>{objeto.titulo}</Text>
          <Insignia objeto={objeto} />
          {reclamar && <Text style={ui.muted}>{objeto.zona} · {objeto.fecha} · Zona aproximada</Text>}
        </>}
      </View>
      <View style={[{
        ...(ancho ? { flex: 1, minWidth: 0 } : { width: '100%' }),
        gap: 12
      }, ancho && ui.tarjeta]}>
        {reclamar ? <>
          {ancho && <Text style={ui.negrita}>Reclamar este objeto</Text>}
          <Text style={ui.etiqueta}>Describe algo que solo el dueño sabría</Text>
          <TextInput multiline maxLength={1000} value={prueba} onChangeText={setPrueba} style={[ui.entrada, {
            minHeight: 112,
            textAlignVertical: 'top'
          }]} />
          <Adjuntar ruta={evidencia} onChange={setEvidencia}/>
          {ancho && <Text style={ui.muted}>Quien lo publicó revisará tu solicitud antes de coordinar la entrega.</Text>}
        </> : <>
          {ancho && <>
            <Text style={ui.titulo}>{objeto.titulo}</Text>
            <Insignia objeto={objeto} />
          </>}
          {[['Lugar', objeto.lugar], ['Zona', objeto.zona], [objeto.horaSuceso ? 'Fecha y hora' : 'Fecha', objeto.horaSuceso || objeto.fecha], ['Publicado por', objeto.autor || 'Usuario FindIt']].map(([k, v]) => <View key={k} style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: 10,
            borderBottomWidth: 1,
            borderColor: tema.borde,
            paddingVertical: 11
          }}>
            <Text style={ui.muted}>{k}</Text>
            <Text style={[ui.negrita, {
              fontSize: 13,
              flexShrink: 1,
              textAlign: 'right'
            }]}>{v}</Text>
          </View>)}
          <Text style={{
            color: tema.texto,
            lineHeight: 23
          }}>{objeto.descripcion || 'Sin descripción adicional.'}</Text>
          {objeto.fotos?.map(url=><Image key={url} source={{uri:url}} resizeMode="contain" style={{width:'100%',height:180,borderRadius:12}}/>)}

        </>}
        {!!error && <Text style={ui.error}>{error}</Text>}
        <View style={{gap:8}}>{acciones}</View>
        {!reclamar&&<InteraccionObjeto key={objeto.id} objeto={objeto} vincular={vincular}/>}
      </View>
    </View>}
  </Marco>;
}

// No montar el detalle interactivo hasta resolver la sesión.
export default function Detalle({ reclamar = false }: { reclamar?: boolean }) {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { usuario, cargando } = useAuth();
  if (cargando) return <View style={{flex:1, padding:24, backgroundColor:tema.fondo}}><Carga grande /></View>;
  if (!usuario) return id ? <Redirect href={{pathname:'/vista-previa',params:{id}}}/> : <Redirect href={{pathname:'/cuenta',params:{modo:'ingresar'}}}/>;
  return <DetallePrivado reclamar={reclamar}/>;
}
