import type { ObjetoPublicado } from '@/features/objetos/modelo';
import VistaPreviaFlotante from './VistaPreviaFlotante';
import { Pressable, View } from '@/components/ui/modo-visual';
import { Text, TextInput } from '@/components/ui/inter-text';
import { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useAuth } from '@/features/auth/auth-context';
import { SkeletonObjeto } from '@/components/ui/skeleton';
import { BotonFiltros, PanelFiltros } from './PanelFiltros';
import { useFiltrosPublicaciones } from '@/features/inicio/use-filtros-publicaciones';
import { tema } from './tema-findit';
import { Marco, Boton } from '@/features/casos/ui/Marco';
import { FotoObjeto } from '@/features/casos/ui/Detalle';
import { usePublicaciones } from '@/features/objetos/publicaciones';

export default function CatalogoWeb({volverInicio}:{volverInicio:()=>void}) {
  const { usuario, cargando: cargandoAuth } = useAuth();
  const { cargando: cargandoDatos, error, recargar } = usePublicaciones();
  const cargando = cargandoAuth || cargandoDatos;
  const f=useFiltrosPublicaciones();
  const { busqueda, setBusqueda, resultados } = f;
  const [preview,setPreview]=useState<ObjetoPublicado|null>(null);
  const cerrarPreview=useCallback(()=>setPreview(null),[]);
  const [filtrosVisibles, setFiltrosVisibles] = useState(false);
  const [montado, setMontado] = useState(false);
  const { width } = useWindowDimensions();
  useEffect(() => setMontado(true), []);
  const ancho = montado && width > 0 ? width : 1200;
  const compacto = ancho < 850;
  const espacio = ancho - (usuario && !compacto ? 300 : 0);
  const columnas = espacio >= 1050 ? 3 : espacio >= 680 ? 2 : 1;

  return <Marco titulo="" principal activo="Inicio" privado={false} busqueda={busqueda} onBusqueda={setBusqueda}>
      {!usuario&&<Boton alterno texto="Volver al inicio" onPress={()=>{volverInicio();router.replace('/');}}/>}
      {compacto && <TextInput accessibilityLabel="Buscar objetos" style={styles.buscadorCompacto} placeholder="Buscar mochila, llaves, audífonos..." placeholderTextColor={tema.secundario} value={busqueda} onChangeText={setBusqueda} />}
      <View style={styles.resultados}>
          <View style={styles.tituloFila}>
            <View style={{flex:1,minWidth:0,gap:5}}><Text accessibilityRole="header" style={[styles.titulo,compacto&&{fontSize:22}]}>Objetos recientes</Text>
            {!cargando && <Text style={styles.contador}>{resultados.length} {resultados.length === 1 ? 'objeto' : 'objetos'}</Text>}</View>
            <BotonFiltros f={f} abrir={()=>setFiltrosVisibles(true)}/>
          </View>
          {cargando ? <View style={styles.grilla}>
            {Array.from({ length: 6 }, (_, i) => <View key={i} style={{ width: columnas === 3 ? '31.9%' : columnas === 2 ? '48.5%' : '100%' }}><SkeletonObjeto /></View>)}
          </View> : <View style={styles.grilla}>
            {resultados.map((objeto) => {
              const encontrado = objeto.tipo === 'encontrado';
              return <Pressable accessibilityRole="button" onPress={() => usuario ? router.push({pathname:'/detalle',params:{id:objeto.id}}) : setPreview(objeto)} key={objeto.id} style={[styles.tarjeta, { width: columnas === 3 ? '31.9%' : columnas === 2 ? '48.5%' : '100%' }]}>
                <FotoObjeto objeto={objeto}/>
                <View style={styles.tarjetaDatos}>
                  <Text style={styles.objetoTitulo} numberOfLines={1}>{objeto.titulo}</Text>
                  <Text style={styles.objetoLugar} numberOfLines={1}>{objeto.zona} · {objeto.lugar}</Text>
                  <Text style={styles.objetoFecha}>{objeto.fecha}</Text>
                  <View style={[styles.badge, { backgroundColor: encontrado ? tema.encontrado : tema.perdido }]}>
                    <Text style={[styles.badgeTexto, { color: encontrado ? tema.verdeOscuro : tema.terracota }]}>{encontrado ? 'Encontrado' : 'Perdido'}</Text>
                  </View>
                </View>
              </Pressable>;
            })}
          </View>}
          {!cargando && resultados.length === 0 && <View style={styles.vacio}><Text style={styles.vacioTitulo}>No hay resultados</Text><Text style={styles.vacioTexto}>Prueba con otros filtros.</Text></View>}
          {!!error && <View style={{gap:10}}><Text style={styles.nota}>{error}</Text><Boton texto="Reintentar" onPress={()=>void recargar()}/></View>}
      </View>
      <PanelFiltros f={f} visible={filtrosVisibles} cerrar={()=>setFiltrosVisibles(false)}/>
      <VistaPreviaFlotante objeto={preview} cerrar={cerrarPreview}/>
  </Marco>;
}

const styles = StyleSheet.create({
  buscadorCompacto: { height: 48, paddingHorizontal: 14, backgroundColor: tema.panel, borderColor: tema.borde, borderWidth: 1, borderRadius: 11, color: tema.texto, marginBottom: 14 },
  resultados: { minWidth: 0 },
  tituloFila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 17 },
  titulo: { fontSize: 26, fontWeight: '800', color: tema.texto, letterSpacing: -0.8 },
  contador: { fontSize: 13, color: tema.secundario },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: '1.5%', rowGap: 18 },
  tarjeta: { borderWidth: 1, borderColor: tema.borde, backgroundColor: tema.panel, borderRadius: 14, overflow: 'hidden' },
  tarjetaDatos: { padding: 13, gap: 5 },
  objetoTitulo: { fontSize: 15, fontWeight: '800', color: tema.texto },
  objetoLugar: { fontSize: 12, color: tema.secundario },
  objetoFecha: { fontSize: 11, color: tema.secundario },
  badge: { alignSelf: 'flex-start', borderRadius: 22, paddingVertical: 4, paddingHorizontal: 9, marginTop: 4 },
  badgeTexto: { fontSize: 11, fontWeight: '700' },
  vacio: { padding: 24, alignItems: 'center' },
  vacioTitulo: { fontSize: 18, fontWeight: '800', color: tema.texto },
  vacioTexto: { color: tema.secundario },
  nota: { marginTop: 20, color: tema.secundario, fontSize: 11, lineHeight: 17 },
});
