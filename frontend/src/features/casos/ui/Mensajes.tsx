import IconoFindIt from '@/components/ui/icono-findit';
import { FotoObjeto } from './Detalle';
import { Pressable, ScrollView, View } from '@/components/ui/modo-visual';
import { Text, TextInput } from '@/components/ui/inter-text';
import { useAuth } from '@/features/auth/auth-context';
import { getSupabaseClient } from '@/lib/supabase';
import { tema } from '@/features/inicio/ui/tema-findit';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, KeyboardAvoidingView, Platform, StyleSheet, type ScrollView as ScrollViewNativo } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ImagenPrivada } from './Colaboracion';
import { elegirImagen,errorTexto } from '../colaboracion';
import { usePublicaciones } from '@/features/objetos/publicaciones';
import { Boton, Carga, Marco, ui, useAncho } from './Marco';
import { useCasos, type Conversacion, type Mensaje } from '../use-casos';
function Avatar({
  nombre
}: {
  nombre: string;
}) {
  return <View style={[ui.avatar, {
    width: 44,
    height: 44,
    borderRadius: 24
  }]}>
    <Text style={ui.avatarTexto}>{nombre[0]?.toUpperCase()}</Text>
  </View>;
}
function Chat({
  conversacion,
  mensajes,
  recargar
}: {
  conversacion: Conversacion;
  mensajes: Mensaje[];
  recargar: () => Promise<void>;
}) {
  const {
    usuario
  } = useAuth();
  const {
    marcarLeido, solicitudes
  } = useCasos();
  const enfocado = useIsFocused();
  const [visible, setVisible] = useState(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  useEffect(() => {
    const estado = AppState.addEventListener('change', valor => setVisible(valor === 'active'));
    const actualizar = () => setVisible(document.visibilityState === 'visible' && document.hasFocus());
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      actualizar();
      document.addEventListener('visibilitychange', actualizar);
      window.addEventListener('focus', actualizar);
      window.addEventListener('blur', actualizar);
    }
    return () => {
      estado.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', actualizar);
        window.removeEventListener('focus', actualizar);
        window.removeEventListener('blur', actualizar);
      }
    };
  }, []);
  const ultimoLeido = useRef('');
  const ultimo = mensajes.at(-1);
  useEffect(() => {
    if (enfocado && visible && conversacion.noLeidos && ultimo && ultimoLeido.current !== ultimo.id) {
      ultimoLeido.current = ultimo.id;
      void marcarLeido(conversacion.id, ultimo.id).catch(() => {
        ultimoLeido.current = '';
      });
    }
  }, [conversacion.id, conversacion.noLeidos, ultimo, marcarLeido, enfocado, visible]);
  const [texto, setTexto] = useState('');
  const [adjunto,setAdjunto]=useState('');const [respuesta,setRespuesta]=useState<Mensaje|null>(null);const [anteriores,setAnteriores]=useState<Mensaje[]>([]);const [agotado,setAgotado]=useState(false);const [escribiendo,setEscribiendo]=useState(false);const [draftReady,setDraftReady]=useState(false);
  const typing=useRef<ReturnType<ReturnType<typeof getSupabaseClient>['channel']>|null>(null);
  const timerTyping=useRef<ReturnType<typeof setTimeout>|null>(null);
  const clave=`findit-chat-${usuario?.id}-${conversacion.id}`;
  const {objetos}=usePublicaciones();const objeto=objetos.find(o=>o.id===conversacion.post_id);
  const otraPersona=usuario?.id===conversacion.owner_id?conversacion.requester_id:conversacion.owner_id;
  const solicitud=solicitudes.find(s=>s.post_id===conversacion.post_id&&s.claimant_id===conversacion.requester_id&&['accepted','completed'].includes(s.status));
  useEffect(()=>{let activo=true;void AsyncStorage.getItem(clave).then(v=>{if(activo)setTexto(v??'');}).catch(()=>undefined).finally(()=>{if(activo)setDraftReady(true);});return()=>{activo=false;};},[clave]);
  useEffect(()=>{if(draftReady)void AsyncStorage.setItem(clave,texto).catch(()=>undefined);},[clave,texto,draftReady]);
  useEffect(()=>{const db=getSupabaseClient();const ch=db.channel(`typing-${conversacion.id}`,{config:{private:true}}).on('broadcast',{event:'typing'},({payload})=>{if(payload.user!==usuario?.id){setEscribiendo(true);if(timerTyping.current)clearTimeout(timerTyping.current);timerTyping.current=setTimeout(()=>setEscribiendo(false),3000);}}).subscribe();typing.current=ch;return()=>{if(timerTyping.current)clearTimeout(timerTyping.current);void db.removeChannel(ch);typing.current=null;};},[conversacion.id,usuario?.id]);
  function escribir(v:string){setTexto(v);if(v.trim())void typing.current?.send({type:'broadcast',event:'typing',payload:{user:usuario?.id}});}
  async function cargarAnteriores(){
    const primero=anteriores[0]??mensajes[0];if(!primero||cargandoAntes)return;
    setCargandoAntes(true);
    try{const r=await getSupabaseClient().from('messages').select('*').eq('conversation_id',conversacion.id).lt('created_at',primero.created_at).order('created_at',{ascending:false}).limit(40);
      if(r.error)throw r.error;
      if(r.data.length){restaurar.current={...medida.current};setAnteriores(old=>[...(r.data as Mensaje[]).reverse(),...old]);}
      setAgotado(r.data.length<40);
    }catch(e){setError(errorTexto(e));}finally{setCargandoAntes(false);}
  }
  const lista=[...anteriores,...mensajes].filter((m,i,a)=>a.findIndex(x=>x.id===m.id)===i);

  const [error, setError] = useState('');
  const [subiendo,setSubiendo]=useState(false);
  const [rapidos,setRapidos]=useState(false);
  const [cargandoAntes,setCargandoAntes]=useState(false);
  const cercaFinal=useRef(true);
  const medida=useRef({alto:0,y:0});
  const restaurar=useRef<{alto:number;y:number}|null>(null);
  async function adjuntar(){if(!usuario||subiendo)return;setSubiendo(true);setError('');try{const foto=await elegirImagen(usuario.id);if(foto)setAdjunto(foto.ruta);}catch(e){setError(errorTexto(e));}finally{setSubiendo(false);}}
  const [enviando, setEnviando] = useState(false);
  const scroll = useRef<ScrollViewNativo>(null);
  async function enviar() {
    if ((!texto.trim()&&!adjunto) || enviando || subiendo || objeto?.estado!=='open') return;
    setEnviando(true);
    setError('');
    try {
      const {
        error: e
      } = await getSupabaseClient().from('messages').insert({
        conversation_id: conversacion.id,
        body: texto.trim()||'Imagen adjunta', attachment_path:adjunto||null, reply_to:respuesta?.id??null
      });
      if (e) throw e;
      setTexto('');setAdjunto('');setRespuesta(null);setRapidos(false);cercaFinal.current=true;
      await recargar();
    } catch(e) {
      setError(errorTexto(e));
    } finally {
      setEnviando(false);
    }
  }
  const abierto=objeto?.estado==='open';
  const fecha=(v:string)=>new Date(v).toLocaleDateString('es-HN',{day:'numeric',month:'long',year:'numeric'});
  const hora=(v:string)=>new Date(v).toLocaleTimeString('es-HN',{hour:'2-digit',minute:'2-digit'});
  const dia=(v:string)=>new Date(v).toDateString();
  return <KeyboardAvoidingView style={{flex:1,minHeight:0}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <View style={chat.panel}>
      <View style={chat.cabecera}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Ver perfil de ${conversacion.nombre}`} onPress={()=>router.push({pathname:'/perfil-publico',params:{id:otraPersona}})} style={chat.persona}>
          <Avatar nombre={conversacion.nombre}/><View style={{flex:1,minWidth:0,gap:3}}><Text numberOfLines={1} style={chat.nombre}>{conversacion.nombre}</Text><Text style={chat.detalle}>Ver perfil ›</Text></View>
        </Pressable>
        {solicitud&&<Pressable accessibilityRole="button" accessibilityLabel="Coordinar entrega" onPress={()=>router.push({pathname:'/entrega',params:{id:solicitud.id}})} style={chat.entrega}><IconoFindIt nombre="calendar" color={tema.verde} tamano={19}/><Text style={chat.entregaTexto}>Entrega</Text></Pressable>}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Ver publicación asociada" onPress={()=>router.push({pathname:'/detalle',params:{id:conversacion.post_id}})} style={chat.objeto}>
        {objeto?<View style={chat.foto}><FotoObjeto objeto={objeto} pequena tamano={44}/></View>:<View style={chat.foto}><IconoFindIt nombre="bag" color={tema.verde} tamano={22}/></View>}
        <View style={{flex:1,minWidth:0,gap:3}}><Text style={chat.detalle}>Publicación asociada</Text><Text numberOfLines={1} style={ui.negrita}>{conversacion.titulo}</Text></View>
        <Text style={{fontSize:23,color:tema.secundario}}>›</Text>
      </Pressable>
      <ScrollView ref={scroll} style={chat.historial} keyboardShouldPersistTaps="handled" scrollEventThrottle={32} onScroll={e=>{const {contentOffset,contentSize,layoutMeasurement}=e.nativeEvent;medida.current={alto:contentSize.height,y:contentOffset.y};cercaFinal.current=contentSize.height-layoutMeasurement.height-contentOffset.y<100;}} contentContainerStyle={chat.mensajes} onContentSizeChange={(_,alto)=>{if(restaurar.current){const previo=restaurar.current;restaurar.current=null;scroll.current?.scrollTo({y:Math.max(0,previo.y+alto-previo.alto),animated:false});}else if(cercaFinal.current)scroll.current?.scrollToEnd({animated:false});medida.current.alto=alto;}}>
        {!agotado&&(mensajes.length>=40||anteriores.length>0)&&<Pressable accessibilityRole="button" disabled={cargandoAntes} style={chat.cargar} onPress={()=>void cargarAnteriores()}><Text style={chat.entregaTexto}>{cargandoAntes?'Cargando…':'Ver mensajes anteriores'}</Text></Pressable>}
        {!lista.length&&<View style={chat.vacio}><View style={chat.vacioIcono}><IconoFindIt nombre="message" color={tema.verde} tamano={30}/></View><Text style={chat.vacioTitulo}>Empieza la conversación</Text><Text style={chat.vacioTexto}>Pregunta por el objeto o acuerda cómo recuperarlo. No compartas datos personales innecesarios.</Text></View>}
        {lista.map((m,i)=>{const mio=m.sender_id===usuario?.id;const nuevoDia=i===0||dia(lista[i-1].created_at)!==dia(m.created_at);const cit=lista.find(x=>x.id===m.reply_to);return <View key={m.id} style={{gap:8}}>
          {nuevoDia&&<View style={chat.separador}><Text style={chat.fecha}>{dia(m.created_at)===new Date().toDateString()?'Hoy':fecha(m.created_at)}</Text></View>}
          <View style={[chat.linea,mio&&{justifyContent:'flex-end'}]}>
            {mio&&abierto&&<Pressable accessibilityRole="button" accessibilityLabel="Responder mensaje" onPress={()=>setRespuesta(m)} style={chat.reply}><IconoFindIt nombre="reply" color={tema.secundario} tamano={16}/></Pressable>}
            <View style={[chat.burbuja,mio?chat.enviado:chat.recibido]}>
              {!!m.reply_to&&<View style={[chat.cita,mio&&{borderLeftColor:'#BCE6D9',backgroundColor:'rgba(255,255,255,.12)'}]}><Text numberOfLines={2} style={{fontSize:12,color:mio?'#FFFFFF':tema.secundario}}>{cit?.body??'Mensaje anterior'}</Text></View>}
              {m.body!=='Imagen adjunta'||!m.attachment_path?<Text selectable style={{color:mio?'#FFFFFF':tema.texto,fontSize:14,lineHeight:20}}>{m.body}</Text>:null}
              {!!m.attachment_path&&<ImagenPrivada ruta={m.attachment_path}/>}
              <Text style={[chat.hora,{color:mio?'#D8F1E9':tema.secundario}]}>{hora(m.created_at)}{mio?(conversacion.lecturaOtro&&conversacion.lecturaOtro>=m.created_at?'  ✓✓':'  ✓'):''}</Text>
            </View>
            {!mio&&abierto&&<Pressable accessibilityRole="button" accessibilityLabel="Responder mensaje" onPress={()=>setRespuesta(m)} style={chat.reply}><IconoFindIt nombre="reply" color={tema.secundario} tamano={16}/></Pressable>}
          </View>
        </View>;})}
      </ScrollView>
      {!!error&&<View style={{paddingHorizontal:14,paddingVertical:5}}><Text style={ui.error}>{error}</Text></View>}
      {abierto?<View style={chat.compositor}>
        {escribiendo&&<Text style={chat.detalle}>{conversacion.nombre} está escribiendo…</Text>}
        {respuesta&&<View style={chat.resumen}><View style={{flex:1,minWidth:0}}><Text style={chat.entregaTexto}>Respondiendo a un mensaje</Text><Text numberOfLines={1} style={ui.muted}>{respuesta.body}</Text></View><Pressable accessibilityLabel="Quitar respuesta" onPress={()=>setRespuesta(null)} style={chat.reply}><IconoFindIt nombre="close"/></Pressable></View>}
        {!!adjunto&&<View style={chat.resumen}><View style={{width:116}}><ImagenPrivada ruta={adjunto} compacta/></View><Text style={[ui.muted,{flex:1}]}>Foto privada adjunta</Text><Pressable accessibilityLabel="Quitar adjunto" onPress={()=>setAdjunto('')} style={chat.reply}><IconoFindIt nombre="close"/></Pressable></View>}
        {(rapidos||!lista.length)&&<ScrollView horizontal style={{flexGrow:0}} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:6}}>{['¿Puedes describir el objeto?','¿Coordinamos la entrega?'].map(t=><Pressable accessibilityRole="button" key={t} style={chat.chip} onPress={()=>{escribir(t);setRapidos(false);}}><Text style={chat.detalle}>{t}</Text></Pressable>)}</ScrollView>}
        <View style={chat.entradaFila}>
          <Pressable accessibilityRole="button" accessibilityLabel="Adjuntar foto privada" disabled={subiendo} onPress={()=>void adjuntar()} style={[chat.iconoBoton,subiendo&&{opacity:.5}]}><IconoFindIt nombre="paperclip" color={tema.verde} tamano={21}/></Pressable>
          <TextInput accessibilityLabel="Escribe un mensaje" placeholder="Escribe un mensaje…" placeholderTextColor={tema.secundario} style={chat.entrada} value={texto} onChangeText={escribir} maxLength={2000} multiline onKeyPress={e=>{if(Platform.OS==='web'&&e.nativeEvent.key==='Enter'&&!(e.nativeEvent as {shiftKey?:boolean}).shiftKey){e.preventDefault();void enviar();}}}/>
          <Pressable accessibilityRole="button" accessibilityLabel="Enviar mensaje" disabled={enviando||subiendo||(!texto.trim()&&!adjunto)} onPress={()=>void enviar()} style={[chat.enviar,(enviando||subiendo||(!texto.trim()&&!adjunto))&&{opacity:.5}]}><IconoFindIt nombre="send" color="#FFFFFF" tamano={21}/></Pressable>
        </View>
        {subiendo?<Text style={chat.detalle}>Subiendo foto privada…</Text>:lista.length>0&&<Pressable accessibilityRole="button" onPress={()=>setRapidos(!rapidos)}><Text style={chat.atajos}>{rapidos?'Ocultar respuestas rápidas':'Respuestas rápidas'}</Text></Pressable>}
      </View>:<View style={chat.compositor}><Text style={ui.muted}>Conversación disponible como historial.</Text></View>}
    </View>
  </KeyboardAvoidingView>;
}
const chat=StyleSheet.create({
  panel:{flex:1,minHeight:0,backgroundColor:tema.panel,borderWidth:1,borderColor:tema.borde,borderRadius:18,overflow:'hidden'},
  cabecera:{flexDirection:'row',alignItems:'center',gap:12,padding:12,borderBottomWidth:1,borderColor:tema.borde},
  persona:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:10},nombre:{color:tema.texto,fontWeight:'700',fontSize:15},detalle:{color:tema.secundario,fontSize:12,lineHeight:17},
  entrega:{flexDirection:'row',alignItems:'center',gap:6,borderRadius:10,backgroundColor:tema.verdeClaro,paddingHorizontal:10,minHeight:38},entregaTexto:{color:tema.verde,fontWeight:'700',fontSize:12},
  objeto:{marginHorizontal:12,marginVertical:10,padding:8,borderWidth:1,borderColor:tema.borde,borderRadius:12,backgroundColor:tema.fondo,flexDirection:'row',alignItems:'center',gap:10},foto:{width:44,height:44,overflow:'hidden',borderRadius:8,backgroundColor:tema.verdeClaro,alignItems:'center',justifyContent:'center'},
  historial:{flex:1,minHeight:0,backgroundColor:tema.fondo},mensajes:{padding:12,gap:8,flexGrow:1},cargar:{alignSelf:'center',padding:8},
  vacio:{flex:1,minHeight:130,alignItems:'center',justifyContent:'center',gap:8,padding:16},vacioIcono:{width:58,height:58,borderRadius:29,backgroundColor:tema.verdeClaro,alignItems:'center',justifyContent:'center'},vacioTitulo:{fontSize:16,fontWeight:'700',color:tema.texto,textAlign:'center'},vacioTexto:{fontSize:12,lineHeight:18,color:tema.secundario,textAlign:'center',maxWidth:290},
  separador:{alignItems:'center',marginVertical:6},fecha:{fontSize:11,fontWeight:'600',color:tema.secundario,backgroundColor:tema.panel,borderRadius:12,paddingHorizontal:12,paddingVertical:5},linea:{flexDirection:'row',alignItems:'center',gap:4},
  burbuja:{maxWidth:'82%',flexShrink:1,borderRadius:15,paddingHorizontal:11,paddingVertical:8,gap:5,borderWidth:1},enviado:{backgroundColor:tema.verde,borderColor:tema.verde,borderBottomRightRadius:4},recibido:{backgroundColor:tema.panel,borderColor:tema.borde,borderBottomLeftRadius:4},cita:{borderLeftWidth:3,borderLeftColor:tema.verde,backgroundColor:tema.fondo,padding:7,borderRadius:5},hora:{fontSize:10,textAlign:'right'},reply:{width:32,height:34,alignItems:'center',justifyContent:'center'},
  compositor:{padding:10,gap:7,borderTopWidth:1,borderColor:tema.borde,backgroundColor:tema.panel},resumen:{flexDirection:'row',alignItems:'center',gap:8,padding:8,borderRadius:10,backgroundColor:tema.fondo},chip:{borderRadius:15,borderWidth:1,borderColor:tema.borde,paddingVertical:5,paddingHorizontal:10,backgroundColor:tema.fondo},entradaFila:{flexDirection:'row',alignItems:'flex-end',gap:7},iconoBoton:{height:42,width:38,alignItems:'center',justifyContent:'center'},entrada:{flex:1,minHeight:42,maxHeight:110,paddingHorizontal:12,paddingVertical:10,borderRadius:18,borderWidth:1,borderColor:tema.borde,color:tema.texto,backgroundColor:tema.fondo,fontSize:14,textAlignVertical:'center'},enviar:{height:43,width:43,borderRadius:15,alignItems:'center',justifyContent:'center',backgroundColor:tema.verde},atajos:{fontSize:11,color:tema.verde,textAlign:'center',fontWeight:'600'}
});

export default function Mensajes({
  soloChat = false
}: {
  soloChat?: boolean;
}) {
  const {
    id
  } = useLocalSearchParams<{
    id?: string;
  }>();
  const ancho = useAncho();
  const {
    conversaciones,
    mensajes,
    cargando,
    error,
    recargar
  } = useCasos();
  const [buscar,setBuscar]=useState('');
  const [seleccion, setSeleccion] = useState(id || '');
  useEffect(() => {
    setSeleccion(id || '');
  }, [id]);
  const actual = conversaciones.find(c => c.id === seleccion);
  const visibles=conversaciones.filter(c=>`${c.nombre} ${c.titulo}`.toLowerCase().includes(buscar.trim().toLowerCase()));
  const verChat = soloChat || !ancho && !!seleccion;
  return <Marco titulo={verChat && !ancho ? 'Chat' : 'Mensajes'} principal={!verChat || ancho} activo="Mensajes" volver="/mensajes" scroll={false}>{cargando ? <Carga /> : error ? <>
    <Text style={ui.error}>{error}</Text>
    <Boton texto="Reintentar" onPress={() => void recargar()} />
  </> : <View style={{
    flex: 1,
    flexDirection: ancho ? 'row' : 'column',
    gap: 16,
    minHeight: 0
  }}>
    {(!verChat || ancho) && <ScrollView style={{
      flex: ancho ? 0.38 : 1,
      minHeight: 0,
      minWidth: 0
    }} contentContainerStyle={{
      gap: 10
    }}>
      <TextInput style={ui.entrada} value={buscar} onChangeText={setBuscar} placeholder="Buscar conversación" accessibilityLabel="Buscar conversación" placeholderTextColor={tema.secundario}/>
      {visibles.map(c => <Pressable key={c.id} style={[ui.tarjeta, ui.fila, actual?.id === c.id && {
        borderColor: tema.verde
      }]} onPress={() => {
        if (ancho) setSeleccion(c.id); else router.push({
          pathname: '/chat',
          params: {
            id: c.id
          }
        });
      }}>
        <Avatar nombre={c.nombre} />
        <View style={{
          flex: 1,
          gap: 3
        }}>
          <Text style={ui.negrita}>{c.nombre}</Text>
          <Text style={ui.muted} numberOfLines={1}>{c.titulo}</Text>
          <Text style={{
            color: tema.texto,
            fontSize: 13
          }} numberOfLines={1}>{c.ultimo?.body || 'Nueva conversación'}</Text>
        </View>
        <Text style={ui.muted}>{c.ultimo ? new Date(c.ultimo.created_at).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        }) : ''}</Text>
        {c.noLeidos > 0 && <Text style={{
          color: tema.terracota,
          fontWeight: '800'
        }}>{c.noLeidos > 99 ? '99+' : c.noLeidos}</Text>}
      </Pressable>)}
      {!visibles.length&&<View style={estado.lista}><IconoFindIt nombre={buscar.trim()?'search':'message'} color={tema.verde} tamano={28}/><Text style={estado.titulo}>{buscar.trim()?'Sin resultados':'Aún no hay conversaciones'}</Text><Text style={estado.descripcion}>{buscar.trim()?'Prueba con otro nombre u objeto.':'Contacta con alguien desde una publicación para empezar.'}</Text>{buscar.trim()?<Boton alterno texto="Limpiar búsqueda" onPress={()=>setBuscar('')}/>:<Boton alterno texto="Explorar objetos" onPress={()=>router.push('/')}/>}</View>}
    </ScrollView>}
    {(ancho || verChat) && <View style={[{
      flex: ancho ? .62 : 1,
      minWidth: 0,
      minHeight: 0
    }, ancho && {backgroundColor:tema.panel,borderRadius:18}]}>{actual ? <Chat key={actual.id} conversacion={actual} mensajes={mensajes.filter(m => m.conversation_id === actual.id)} recargar={() => recargar(false)} /> : <View style={estado.panel}>
      <View style={estado.icono}><IconoFindIt nombre="message" color={tema.verde} tamano={45}/></View>
      <Text accessibilityRole="header" style={estado.tituloGrande}>{conversaciones.length?'Tus conversaciones':'Empieza una conversación'}</Text>
      <Text style={estado.descripcion}>{conversaciones.length?'Selecciona una conversación de la lista para ver los mensajes y coordinar la recuperación de tu objeto.':'Cuando contactes a otra persona desde una publicación, tus mensajes aparecerán aquí.'}</Text>
      <View style={estado.privado}><IconoFindIt nombre="message" color={tema.secundario} tamano={16}/><Text style={estado.nota}>Los mensajes se comparten solo con los participantes.</Text></View>
      {!conversaciones.length&&<Boton texto="Explorar objetos" onPress={()=>router.push('/')}/>}
      {!ancho&&conversaciones.length>0&&<Boton alterno texto="Volver a mensajes" onPress={()=>router.replace('/mensajes')}/>}
    </View>}</View>}
  </View>}</Marco>;
}

const estado=StyleSheet.create({
  panel:{flex:1,minHeight:200,borderRadius:18,borderWidth:1,borderColor:tema.borde,backgroundColor:tema.panel,alignItems:'center',justifyContent:'center',padding:24,gap:14},
  icono:{width:92,height:92,borderRadius:46,backgroundColor:tema.verdeClaro,alignItems:'center',justifyContent:'center',marginBottom:6},
  tituloGrande:{fontSize:22,fontWeight:'800',color:tema.texto,textAlign:'center'},
  titulo:{fontSize:15,fontWeight:'700',color:tema.texto,textAlign:'center'},
  descripcion:{fontSize:14,lineHeight:21,color:tema.secundario,textAlign:'center',maxWidth:340},
  privado:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,paddingTop:12,flexWrap:'wrap'},
  nota:{fontSize:11,lineHeight:17,color:tema.secundario,textAlign:'center'},
  lista:{borderRadius:16,borderWidth:1,borderColor:tema.borde,backgroundColor:tema.panel,alignItems:'center',padding:18,gap:9}
});
