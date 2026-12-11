import { createContext, useContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { useAuth } from '@/features/auth/auth-context';
import { getSupabaseClient } from '@/lib/supabase';
import { nombrePublico } from '@/features/objetos/publicaciones';
export type Solicitud = {
  id: string;
  post_id: string;
  claimant_id: string;
  proof: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'evidence_requested' | 'completed';
  decision_note?: string; evidence_path?: string;
  created_at: string;
  nombre: string;
};
export type Conversacion = {
  id: string;
  post_id: string;
  requester_id: string;
  owner_id: string;
  nombre: string;
  titulo: string;
  ultimo?: Mensaje;
  ultimoRecibido?: Mensaje;
  noLeidos: number;
  lecturaOtro?: string;
};
export type Mensaje = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  attachment_path?: string; reply_to?: string;
  created_at: string;
};
export async function iniciarChat(postId: string, ownerId: string, usuario: string) {
  const db = getSupabaseClient();
  const anterior = await db.from('conversations').select('id').eq('post_id', postId).eq('requester_id', usuario).maybeSingle();
  if (anterior.error) throw anterior.error;
  if (anterior.data) return anterior.data.id as string;
  const {
    data,
    error
  } = await db.from('conversations').insert({
    post_id: postId,
    owner_id: ownerId
  }).select('id').single();
  if (error) throw error;
  return data.id as string;
}
export type Aviso = {id:string; kind:string; title:string; body:string; target_id:string; read_at:string|null; created_at:string};
function useDatosCasos() {
  const {
    usuario
  } = useAuth();
  const id = usuario?.id;
  const avisosVistos=useRef<Set<string>|null>(null);
  const [avisos,setAvisos] = useState<Aviso[]>([]);
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [conversaciones, setConversaciones] = useState<Conversacion[]>([]);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const revision = useRef(0);
  const enCurso = useRef(false);
  const pendiente = useRef(false);
  const [datosDe, setDatosDe] = useState<string | undefined>(undefined);
  const recargar = useCallback(async (visible = true) => {
    if (!visible && enCurso.current) { pendiente.current = true; return; }
    const actual = ++revision.current;
    if (!id) {
      enCurso.current = false;
      setDatosDe(undefined);
      setCargando(false);
      return;
    }
    enCurso.current = true;
    if (visible) setCargando(true);
    try {
      const db = getSupabaseClient();
      const [s, c, r, n] = await Promise.all([db.from('claims').select('*').order('created_at',{ascending:false}), db.from('conversations').select('*, posts(title)').order('created_at',{ascending:false}), db.from('conversation_reads').select('*'), db.from('notifications').select('*').order('created_at',{ascending:false}).limit(200)]);
      if (s.error || c.error || r.error || n.error) throw s.error || c.error || r.error || n.error;
      const ms: Mensaje[] = [];
      const counts = new Map<string,number>();
      await Promise.all((c.data ?? []).map(async x=>{
        const since = r.data?.find(z=>z.conversation_id===x.id && z.user_id===id)?.last_read_at ?? '1970-01-01T00:00:00Z';
        const [page,count] = await Promise.all([db.from('messages').select('*').eq('conversation_id',x.id).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(40),db.from('messages').select('id',{head:true,count:'exact'}).eq('conversation_id',x.id).neq('sender_id',id).gt('created_at',since)]);
        if(page.error || count.error) throw page.error || count.error;
        ms.push(...(page.data as Mensaje[]).reverse()); counts.set(x.id,count.count??0);
      }));
      const nombres = new Map<string, string>();
      const ids = [...new Set([...(s.data ?? []).map(x => String(x.claimant_id)), ...(c.data ?? []).map(x => String(x.owner_id === id ? x.requester_id : x.owner_id))])];
      await Promise.all(ids.map(async x => nombres.set(x, await nombrePublico(x))));
      if (actual !== revision.current) return;
      const nuevos=n.data as Aviso[];
      if(Platform.OS==='web'&&typeof Notification!=='undefined'&&Notification.permission==='granted'&&avisosVistos.current&&typeof document!=='undefined'&&document.visibilityState==='hidden'){
        for(const aviso of nuevos)if(!aviso.read_at&&!avisosVistos.current.has(aviso.id)){try{new Notification('FindIt',{body:aviso.title});}catch{/* Algunos navegadores requieren service worker. */}}
      }
      avisosVistos.current=new Set(nuevos.map(x=>x.id));setAvisos(nuevos);
      setSolicitudes((s.data ?? []).map(x => ({
        ...x,
        nombre: nombres.get(x.claimant_id) ?? 'Usuario FindIt'
      })));
      setConversaciones((c.data ?? []).map(x => ({
        ...x,
        nombre: nombres.get(x.owner_id === id ? x.requester_id : x.owner_id) ?? 'Usuario FindIt',
        titulo: x.posts?.title ?? 'Objeto',
        ultimo: ms.filter(y => y.conversation_id === x.id).at(-1),
        ultimoRecibido: ms.filter(y => y.conversation_id === x.id && y.sender_id !== id).at(-1),
        noLeidos: counts.get(x.id) ?? 0,
        lecturaOtro: r.data?.find(z=>z.conversation_id===x.id && z.user_id!==id)?.last_read_at

      })).sort((a, b) => (b.ultimo?.created_at ?? b.created_at).localeCompare(a.ultimo?.created_at ?? a.created_at)));
      setMensajes(ms);
      setError('');
    } catch {
      if (actual === revision.current) setError('No pudimos cargar los datos. Inténtalo nuevamente.');
    } finally {
      if (actual === revision.current) {
        setDatosDe(id);
        setCargando(false);
        enCurso.current = false;
        if (pendiente.current) { pendiente.current = false; void recargar(false); }
      }
    }
  }, [id]);
  useEffect(() => {
    avisosVistos.current=null;setAvisos([]);
    setSolicitudes([]);
    setConversaciones([]);
    setMensajes([]);
    enCurso.current = false;
    void recargar();
    if (!id) return;
    const db = getSupabaseClient();
    const canal = db.channel(`findit-casos-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${id}` }, () => void recargar(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => void recargar(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => void recargar(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'claims' }, () => void recargar(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversation_reads', }, () => void recargar(false))
      .subscribe(estado => { if (estado === 'SUBSCRIBED') void recargar(false); });
    const timer = setInterval(() => void recargar(false), 30000);
    const app = AppState.addEventListener('change', estado => { if (estado === 'active') void recargar(false); });
    const alVolver = () => { if (document.visibilityState === 'visible') void recargar(false); };
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('visibilitychange', alVolver);
    return () => {
      clearInterval(timer);
      app.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') document.removeEventListener('visibilitychange', alVolver);
      void db.removeChannel(canal);
      pendiente.current = false;
      revision.current++;
      enCurso.current = false;
    };
  }, [id, recargar]);
  const marcarLeido = useCallback(async (chat: string, mensaje: string) => {
    const {
      error: fallo
    } = await getSupabaseClient().rpc('mark_conversation_read', {
      chat,
      last_message: mensaje
    });
    if (fallo) throw fallo;
    await recargar(false);
  }, [recargar]);
  return {
    avisos: datosDe===id ? avisos : [],
    solicitudes: datosDe === id ? solicitudes : [],
    conversaciones: datosDe === id ? conversaciones : [],
    mensajes: datosDe === id ? mensajes : [],
    cargando: cargando || datosDe !== id,
    error,
    recargar,
    marcarLeido
  };
}
const CasosContext = createContext<ReturnType<typeof useDatosCasos> | null>(null);
export function CasosProvider({
  children
}: {
  children: ReactNode;
}) {
  const datos = useDatosCasos();
  return <CasosContext.Provider value={datos}>{children}</CasosContext.Provider>;
}
export function useCasos() {
  const datos = useContext(CasosContext);
  if (!datos) throw new Error('useCasos debe utilizarse dentro de CasosProvider.');
  return datos;
}
