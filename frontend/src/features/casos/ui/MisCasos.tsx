import { Pressable, View } from '@/components/ui/modo-visual';
import { Text } from '@/components/ui/inter-text';
import { useAuth } from '@/features/auth/auth-context';
import { usePublicaciones } from '@/features/objetos/publicaciones';
import { getSupabaseClient } from '@/lib/supabase';
import { tema } from '@/features/inicio/ui/tema-findit';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Boton, Carga, Marco, ui, useAncho } from './Marco';
import { FotoObjeto, Insignia } from './Detalle';
import { AccionesSolicitud } from './Colaboracion';
import { estados,similitud } from '../colaboracion';
import { useCasos, type Solicitud } from '../use-casos';
export default function MisCasos() {
  const {
    usuario
  } = useAuth();
  const {
    objetos,
    cargando: publicando,
    error: fallo,
    recargar: recargarObjetos
  } = usePublicaciones();
  const {
    solicitudes,
    cargando,
    error,
    recargar
  } = useCasos();
  const ancho = useAncho();
  const {
    tab: tabInicial, post: postInicial
  } = useLocalSearchParams<{
    tab?: string; post?: string;
  }>();
  const [tab, setTab] = useState(tabInicial === 'Solicitudes' || tabInicial === 'Cerrados' || tabInicial==='Entregas' || tabInicial==='Coincidencias' ? tabInicial : 'Activos');
  useEffect(() => {
    if (tabInicial === 'Solicitudes' || tabInicial === 'Cerrados' || tabInicial==='Entregas' || tabInicial==='Coincidencias') setTab(tabInicial);
  }, [tabInicial]);
  const [direccion,setDireccion]=useState('Todas');
  const [aviso, setAviso] = useState('');
  const [filtro, setFiltro] = useState(postInicial??'');
  useEffect(()=>{setFiltro(postInicial??'');setDireccion('Todas');},[postInicial,tabInicial]);
  const propios = objetos.filter(o => o.ownerId === usuario?.id);
  const visibles = propios.filter(o => (tab!=='Coincidencias'||!filtro||o.id===filtro)&&(tab !== 'Cerrados' ? o.estado === 'open' : o.estado !== 'open')); 
  async function chat(s: Solicitud) {
    try {
      const {
        data,
        error: e
      } = await getSupabaseClient().rpc('open_claim_chat', {
        claim: s.id
      });
      if (e) throw e;
      await recargar(false);
      router.push({
        pathname: '/mensajes',
        params: {
          id: data
        }
      });
    } catch {
      setAviso('No se pudo abrir el chat.');
    }
  }
  return <Marco titulo="Mis casos" principal activo="Mis casos">
    <View style={{
      flexDirection: 'row',
      gap: 8,
      flexWrap: 'wrap'
    }}>{['Activos', 'Solicitudes', 'Coincidencias', 'Entregas', 'Cerrados'].map(t => <Pressable key={t} onPress={() => {
      setTab(t);
      setFiltro('');
    }} style={{
      borderRadius: 25,
      paddingHorizontal: 18,
      paddingVertical: 11,
      backgroundColor: tab === t ? tema.verde : tema.panel,
      borderWidth: 1,
      borderColor: tema.borde
    }}>
      <Text style={{
        fontWeight: '700',
        color: tab === t ? '#fff' : tema.texto
      }}>{t}</Text>
    </Pressable>)}</View>
    {!!aviso && <Text style={ui.error}>{aviso}</Text>}
    {cargando || publicando ? <Carga /> : error || fallo ? <>
      <Text style={ui.error}>{error || fallo}</Text>
      <Boton texto="Reintentar" onPress={() => {
        void recargar();
        void recargarObjetos();
      }} />
    </> : tab === 'Solicitudes' || tab==='Entregas' ? <View style={{
      gap: 12
    }}>
      <View style={{flexDirection:'row',gap:8,flexWrap:'wrap'}}>{['Todas','Recibidas','Enviadas'].map(x=><Boton key={x} texto={x} alterno={direccion!==x} onPress={()=>setDireccion(x)}/>)}</View>
      {filtro && <Boton alterno texto="Ver todas las solicitudes" onPress={() => setFiltro('')} />}
      {solicitudes.filter(s => (!filtro || s.post_id === filtro) && (tab!=='Entregas'||['accepted','completed'].includes(s.status)) && (direccion==='Todas'||(direccion==='Enviadas'?s.claimant_id===usuario?.id:s.claimant_id!==usuario?.id))).map(s => {
        const objeto = objetos.find(o => o.id === s.post_id);
        const dueno = objeto?.ownerId === usuario?.id;
        return <View key={s.id} style={ui.tarjeta}>
          <Text style={ui.negrita}>{objeto?.titulo || 'Objeto cerrado'}</Text>
          <Text style={ui.muted}>{dueno ? s.nombre : 'Tu solicitud'} · {estados[s.status]??s.status}</Text>
          <Text style={{
            color: tema.texto
          }}>{s.proof}</Text>
          <AccionesSolicitud s={s} dueno={dueno} recargar={()=>recargar(false)} cerrado={objeto?.estado!=='open'} otraAceptada={solicitudes.some(x=>x.post_id===s.post_id&&x.id!==s.id&&x.status==='accepted')}/>
          {dueno && s.status === 'accepted' && <Boton texto="Enviar mensaje" onPress={() => void chat(s)} />}
        </View>;
      })}
      {!solicitudes.filter(s => (!filtro || s.post_id === filtro) && (tab!=='Entregas'||['accepted','completed'].includes(s.status)) && (direccion==='Todas'||(direccion==='Enviadas'?s.claimant_id===usuario?.id:s.claimant_id!==usuario?.id))).length && <Text style={ui.muted}>No hay solicitudes para mostrar.</Text>}
    </View> : <View style={{
      flexDirection: ancho ? 'row' : 'column',
      flexWrap: 'wrap',
      gap: 14
    }}>
      {visibles.map(o => {
        const recibidas = solicitudes.filter(s => s.post_id === o.id && s.status === 'pending').length;
        const coincidencias = objetos.filter(x => x.ownerId !== usuario?.id && x.estado === 'open' && x.tipo !== o.tipo && similitud(o,x)>=65);
        return <View key={o.id} style={[ui.tarjeta, {
          width: ancho ? '48%' : '100%',
          flexDirection: 'row',
          alignItems: 'flex-start'
        }]}>
          <Pressable onPress={() => router.push({
            pathname: '/detalle',
            params: {
              id: o.id
            }
          })}>
            <FotoObjeto objeto={o} pequena />
          </Pressable>
          <View style={{
            flex: 1,
            gap: 6
          }}>
            <Pressable onPress={() => router.push({
              pathname: '/detalle',
              params: {
                id: o.id
              }
            })}>
              <Text style={ui.negrita}>{o.titulo}</Text>
              <Text style={ui.muted}>{o.zona} · {o.lugar}</Text>
            </Pressable>
            <Insignia objeto={o} />
            {o.estado === 'open' ? <>
              <Text style={ui.muted}>{recibidas} solicitudes · {coincidencias.length} coincidencias</Text>
              {o.tipo === 'encontrado' && tab!=='Coincidencias' ? <Boton texto="Revisar solicitudes" onPress={() => {
                setFiltro(o.id);
                setTab('Solicitudes');
              }} /> : coincidencias.map(x => <Boton key={x.id} texto={`${similitud(o,x)}% · ${x.titulo}`} onPress={() => router.push({
                pathname: '/detalle',
                params: {
                  id: x.id, vincular:o.id
                }
              })} />)}
            </> : <Text style={ui.muted}>Caso cerrado</Text>}
          </View>
        </View>;
      })}
      {!visibles.length && <Text style={ui.muted}>No tienes casos {tab.toLowerCase()}.</Text>}
    </View>}
  </Marco>;
}
