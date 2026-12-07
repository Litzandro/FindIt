import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getSupabaseClient } from '@/lib/supabase';
import { useAuth } from '@/features/auth/auth-context';
import {
  validarPublicacion,
  type EntradaPublicacion,
  type ObjetoPublicado,
} from './modelo';

type PublicacionesContexto = {
  objetos: ObjetoPublicado[];
  agregarPublicacion: (entrada: EntradaPublicacion) => Promise<void>;
};

const PublicacionesContext = createContext<PublicacionesContexto | undefined>(undefined);

// Separamos las partes de la fecha para evitar desplazamientos por zona horaria.
function fechaParaMostrar(fechaSuceso: string): string {
  const [anio, mes, dia] = fechaSuceso.split('-');
  return `${dia}/${mes}/${anio}`;
}

function iconoDeCategoria(categoria: string): string {
  switch (categoria) {
    case 'Llaves': return '🔑';
    case 'Bolsos y mochilas': return '🎒';
    case 'Electrónicos': return '🔌';
    default: return '📦';
  }
}

const campos = 'id,type,title,description,occurred_on,zone_description,categories(name),places(name),zones(name)';
type Fila = {
  id: string; type: string; title: string; description: string;
  occurred_on: string; zone_description: string | null;
  categories: { name: string } | null; places: { name: string } | null;
  zones: { name: string } | null;
};
function convertir(fila: Fila): ObjetoPublicado {
  const categoria = fila.categories?.name ?? 'Otros';
  return { id: fila.id, titulo: fila.title,
    tipo: fila.type === 'lost' ? 'perdido' : 'encontrado',
    categoria, lugar: fila.places?.name ?? '',
    zona: fila.zone_description ?? fila.zones?.name ?? '',
    fechaSuceso: fila.occurred_on, fecha: fechaParaMostrar(fila.occurred_on),
    descripcion: fila.description, icono: iconoDeCategoria(categoria), esEjemplo: false };
}

export function PublicacionesProvider({ children }: { children: ReactNode }) {
  const { usuario, cargando } = useAuth();
  const [objetos, setObjetos] = useState<ObjetoPublicado[]>([]);
  const usuarioId = usuario?.id;
  useEffect(() => {
    if (cargando) return;
    let activo = true;
    setObjetos([]);
    async function cargar() {
      try {
        const { data, error } = await getSupabaseClient().from('posts')
          .select(campos).eq('status', 'open').order('created_at', { ascending: false });
        if (error) throw error;
        if (activo) setObjetos((data as unknown as Fila[]).map(convertir));
      } catch (error) { console.error('Error al cargar publicaciones:', error); }
    }
    void cargar();
    return () => { activo = false; };
  }, [usuarioId, cargando]);

  async function agregarPublicacion(entrada: EntradaPublicacion): Promise<void> {
    if (Object.keys(validarPublicacion(entrada)).length > 0) {
      throw new Error('Revisa los campos de la publicación.');
    }
    if (entrada.fotoUri) throw new Error('Por ahora publica sin foto. El almacenamiento se habilitará en la siguiente etapa.');
    const supabase = getSupabaseClient();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) throw new Error('Inicia sesión antes de publicar.');
    const [categoria, lugar] = await Promise.all([
      supabase.from('categories').select('id').eq('name', entrada.categoria).single(),
      supabase.from('places').select('id').eq('name', entrada.lugar).single(),
    ]);
    if (categoria.error || lugar.error || !categoria.data || !lugar.data) {
      throw new Error('No se encontró la categoría o el lugar en la base de datos.');
    }
    const { data, error } = await supabase.from('posts').insert({
      type: entrada.tipo === 'perdido' ? 'lost' : 'found',
      title: entrada.titulo.trim(), description: entrada.descripcion.trim(),
      category_id: categoria.data.id, place_id: lugar.data.id,
      zone_description: entrada.zona.trim(), occurred_on: entrada.fechaSuceso,
    }).select(campos).single();
    if (error) throw new Error(error.message);
    const nuevo = convertir(data as unknown as Fila);
    setObjetos(actuales => [nuevo, ...actuales.filter(o => o.id !== nuevo.id)]);
  }

  return (
    <PublicacionesContext.Provider value={{ objetos, agregarPublicacion }}>
      {children}
    </PublicacionesContext.Provider>
  );
}

export function usePublicaciones(): PublicacionesContexto {
  const contexto = useContext(PublicacionesContext);
  if (contexto === undefined) {
    throw new Error('usePublicaciones debe usarse dentro de PublicacionesProvider.');
  }
  return contexto;
}

