import { CATEGORIAS as CATEGORIAS_BASE, LUGARES as LUGARES_BASE, type FiltroTipo } from '@/features/objetos/modelo';
import { usePublicaciones } from '@/features/objetos/publicaciones';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/features/auth/auth-context';
import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';

export const LUGARES = ['Todos los lugares', ...LUGARES_BASE];
export const CATEGORIAS = ['Todas las categorías', ...CATEGORIAS_BASE];

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** Estado y reglas de filtrado compartidos entre las interfaces web y nativa. */
export function useFiltrosPublicaciones() {
  const { objetos } = usePublicaciones();
  const {q} = useLocalSearchParams<{q?:string}>();
  const [busqueda, setBusqueda] = useState(q || '');
  useEffect(()=>{ if(q!==undefined) setBusqueda(q); },[q]);
  const [tipo, setTipo] = useState<FiltroTipo>('todos');
  const [lugar, setLugar] = useState(LUGARES[0]);
  const [categoria, setCategoria] = useState(CATEGORIAS[0]);

  const [desde,setDesde]=useState('');const [hasta,setHasta]=useState('');const [orden,setOrden]=useState('Recientes');
  const {usuario}=useAuth();const [historial,setHistorial]=useState<string[]>([]);const clave=`findit-search-${usuario?.id??'guest'}`;
  useEffect(()=>{let activo=true;void AsyncStorage.getItem(clave).then(v=>{if(activo)setHistorial(v?JSON.parse(v):[]);}).catch(()=>undefined);return()=>{activo=false;};},[clave]);
  function registrarBusqueda(){const q=busqueda.trim();if(!q)return;const nuevo=[q,...historial.filter(x=>x!==q)].slice(0,8);setHistorial(nuevo);void AsyncStorage.setItem(clave,JSON.stringify(nuevo)).catch(()=>undefined);}
  const termino = normalizar(busqueda);
  const resultados = objetos.filter((objeto) => {
    if (objeto.estado !== 'open') return false;
    const contenido = normalizar(`${objeto.titulo} ${objeto.categoria} ${objeto.lugar} ${objeto.zona} ${objeto.descripcion}`);
    return contenido.includes(termino)
      && (tipo === 'todos' || objeto.tipo === tipo)
      && (lugar === LUGARES[0] || objeto.lugar === lugar)
      && (categoria === CATEGORIAS[0] || objeto.categoria === categoria) && (!desde||objeto.fechaSuceso>=desde) && (!hasta||objeto.fechaSuceso<=hasta);
  }).sort((a,b)=>orden==='Antiguos'?a.fechaSuceso.localeCompare(b.fechaSuceso):orden==='Relevancia'&&termino?Number(normalizar(b.titulo).includes(termino))-Number(normalizar(a.titulo).includes(termino))||b.fechaSuceso.localeCompare(a.fechaSuceso):b.fechaSuceso.localeCompare(a.fechaSuceso));

  function limpiarFiltros(): void {
    setBusqueda('');
    setTipo('todos');
    setLugar(LUGARES[0]);
    setCategoria(CATEGORIAS[0]);setDesde('');setHasta('');setOrden('Recientes');
  }

  return { objetos, busqueda, setBusqueda, tipo, setTipo, lugar, setLugar, categoria, setCategoria, resultados, limpiarFiltros,desde,setDesde,hasta,setHasta,orden,setOrden,historial,registrarBusqueda };
}
