import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/features/auth/auth-context';
import { getSupabaseClient } from '@/lib/supabase';
import { subirImagen } from './imagenes';
import { fechaHoraHallazgo, validarPublicacion, type EntradaPublicacion, type ObjetoPublicado } from './modelo';

type PublicacionesContexto = {
  objetos: ObjetoPublicado[]; cargando: boolean; error: string; recargar: () => Promise<void>;
  agregarPublicacion: (entrada: EntradaPublicacion, editar?:string) => Promise<string>;
  cambiarEstado: (id: string, estado: 'resolved' | 'archived' | 'open') => Promise<void>;
};
const PublicacionesContext = createContext<PublicacionesContexto | undefined>(undefined);
export async function nombrePublico(id: string): Promise<string> {
  const { data } = await getSupabaseClient().rpc('public_display_name', { person: id });
  return typeof data === 'string' ? data : 'Usuario FindIt';
}
export function PublicacionesProvider({ children }: { children: ReactNode }) {
  const { usuario, cargando: cargandoAuth } = useAuth();
  const id = usuario?.id;
  const [objetos, setObjetos] = useState<ObjetoPublicado[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const revision = useRef(0);
  const enCurso = useRef(false);
  const [datosDe, setDatosDe] = useState<string | undefined>(undefined);
  const recargar = useCallback(async (visible = true) => {
    if (!visible && enCurso.current) return;
    enCurso.current = true;
    const actual = ++revision.current;
    if (visible) setCargando(true);
    setError('');
    try {
      const { data, error: fallo } = await getSupabaseClient().from('posts').select('*, categories(name), places(name), zones(name)').order('created_at', { ascending: false });
      if (fallo) throw fallo;
      const nombres = new Map<string, string>();
      await Promise.all([...new Set((data ?? []).map(p => String(p.owner_id)))].map(async autor => { nombres.set(autor, await nombrePublico(autor)); }));
      const resultado: ObjetoPublicado[] = (data ?? []).map(p => ({
        id: p.id, titulo: p.title, tipo: p.type === 'found' ? 'encontrado' : 'perdido', categoria: p.categories?.name ?? 'Otros', lugar: p.places?.name ?? '', zona: p.zones?.name ?? p.zone_description ?? '', fechaSuceso: p.occurred_on, horaSuceso: p.occurred_at ? fechaHoraHallazgo(new Date(p.occurred_at)) : undefined, fecha: String(p.occurred_on).split('-').reverse().join('/'), descripcion: p.description, fotoUri: p.photo_url ?? undefined, fotos:p.extra_photos??[], icono: '♙', esEjemplo: false, ownerId: p.owner_id, autor: nombres.get(p.owner_id), estado: p.status,
      }));
      if (actual === revision.current) setObjetos(resultado);
    } catch (e) { if (actual === revision.current) setError(e instanceof Error ? e.message : 'No se pudieron cargar las publicaciones.'); }
    finally { if (actual === revision.current) { setDatosDe(id); setCargando(false); enCurso.current = false; } }
  }, [id]);
  useEffect(() => {
    setObjetos([]); enCurso.current = false;
    if (cargandoAuth) return;
    void recargar();
    const timer = setInterval(() => void recargar(false), 15000);
    return () => { clearInterval(timer); revision.current++; enCurso.current = false; };
  }, [id, cargandoAuth, recargar]);
  async function agregarPublicacion(entrada: EntradaPublicacion, editar?:string) {
    if (!id) throw new Error('Inicia sesión para publicar.');
    if (Object.keys(validarPublicacion(entrada)).length) throw new Error('Revisa los campos.');
    const supabase = getSupabaseClient();
    const [categoria,lugar] = await Promise.all([supabase.from('categories').select('id').eq('name',entrada.categoria).single(),supabase.from('places').select('id').eq('name',entrada.lugar).single()]);
    if (categoria.error || lugar.error) throw new Error('No se encontró el catálogo de lugares o categorías.');
    const nuevas=await Promise.all((entrada.fotosNuevas??[]).map(f=>subirImagen(id,f.base64,f.mime)));
    const foto = entrada.fotoBase64 ? await subirImagen(id, entrada.fotoBase64, entrada.fotoMime) : undefined;
    const valores={title:entrada.titulo.trim(),type:entrada.tipo==='encontrado'?'found':'lost',category_id:categoria.data.id,place_id:lugar.data.id,zone_description:entrada.zona.trim(),zone_id:null,description:entrada.descripcion.trim(),...(entrada.tipo==='perdido'?{occurred_on:entrada.fechaSuceso}:{}),photo_url:foto?.url??(editar?entrada.fotoUri??null:null),extra_photos:[...(entrada.fotos??[]),...nuevas.map(x=>x.url)]};
    const {data,error:fallo}=await (editar?supabase.from('posts').update(valores).eq('id',editar).eq('status','open'):supabase.from('posts').insert(valores)).select('id').single();
    if(fallo){await supabase.storage.from('findit-images').remove([...nuevas.map(x=>x.ruta),...(foto?[foto.ruta]:[])]);throw fallo;}
    await recargar(); return data.id as string;
  }

  async function cambiarEstado(idObjeto: string, estado: 'resolved' | 'archived' | 'open') {
    const { error: fallo } = await getSupabaseClient().from('posts').update({ status: estado }).eq('id', idObjeto).select('id').single();
    if (fallo) throw fallo;
    await recargar();
  }
  return <PublicacionesContext.Provider value={{ objetos: datosDe === id ? objetos : [], cargando: cargando || datosDe !== id, error, recargar, agregarPublicacion, cambiarEstado }}>{children}</PublicacionesContext.Provider>;
}
export function usePublicaciones() {
  const contexto = useContext(PublicacionesContext);
  if (!contexto) throw new Error('usePublicaciones debe usarse dentro de PublicacionesProvider.');
  return contexto;
}
