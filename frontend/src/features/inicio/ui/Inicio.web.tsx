import VistaPreviaFlotante from './VistaPreviaFlotante';
import { Text } from '@/components/ui/inter-text';
import { Pressable, SafeAreaView, ScrollView, View } from '@/components/ui/modo-visual';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';

import BotonTema from '@/components/ui/boton-tema';
import { EsperarSesion } from '@/features/auth/ui/proteger-ruta-web';
import { FotoObjeto } from '@/features/casos/ui/Detalle';
import MarcaFindIt from '@/components/marca-findit';
import { SkeletonObjeto } from '@/components/ui/skeleton';
import { useAuth } from '@/features/auth/auth-context';
import type { ObjetoPublicado } from '@/features/objetos/modelo';
import { usePublicaciones } from '@/features/objetos/publicaciones';
import CatalogoWeb from './Catalogo.web';
import { tema, tipografia } from './tema-findit';

function Marca({ compacto }: { compacto: boolean }) { return <MarcaFindIt ancho={compacto ? 96 : 127} />; }

function Ejemplo({ objeto, onPress }: { objeto: ObjetoPublicado; onPress: () => void }) {
  const encontrado = objeto.tipo === 'encontrado';
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.ejemplo}>
      {objeto.fotoUri ? <FotoObjeto objeto={objeto} pequena tamano={58}/> : <View style={[styles.iconoFondo, { backgroundColor: encontrado ? tema.encontrado : tema.perdido }]}><Text style={styles.icono}>{objeto.icono}</Text></View>}
      <View style={styles.ejemploDatos}>
        <Text style={styles.ejemploTitulo} numberOfLines={1}>{objeto.titulo}</Text>
        <Text style={styles.ejemploLugar} numberOfLines={1}>{objeto.zona} · {objeto.lugar}</Text>
        <View style={[styles.insignia, { backgroundColor: encontrado ? tema.encontrado : tema.perdido }]}>
          <Text style={[styles.insigniaTexto, { color: encontrado ? tema.verdeOscuro : tema.terracota }]}>{encontrado ? 'Encontrado' : 'Perdido'}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function InicioWeb() {
  const { usuario, cargando } = useAuth();
  const { objetos, cargando: cargandoDatos } = usePublicaciones();
  const [preview,setPreview]=useState<ObjetoPublicado|null>(null);
  const cerrarPreview=useCallback(()=>setPreview(null),[]);
  const [verCatalogo, setVerCatalogo] = useState(false);
  const {q} = useLocalSearchParams<{q?:string}>();
  const { width } = useWindowDimensions();
  const horizontal = width >= 850;
  const muyEstrecho = width < 400;

  if (cargando) return <EsperarSesion/>;
  if (usuario || verCatalogo || q !== undefined) return <CatalogoWeb volverInicio={()=>setVerCatalogo(false)}/>;

  return (
    <SafeAreaView style={styles.pantalla}>
      <View style={styles.cabecera}>
        <View style={[styles.cabeceraInterior, !horizontal && styles.cabeceraCompacta]}>
          <Marca compacto={!horizontal} />
          <View style={[styles.navegacion, !horizontal && styles.navegacionCompacta]}>
            <Pressable onPress={()=>router.push({pathname:'/cuenta',params:{modo:'ingresar'}})} accessibilityRole="button" style={StyleSheet.flatten([styles.botonClaro, !horizontal && styles.botonCompacto])}><Text style={styles.botonClaroTexto}>Iniciar sesión</Text></Pressable>
            
            <Pressable onPress={()=>router.push({pathname:'/cuenta',params:{modo:'registrar'}})} accessibilityRole="button" style={StyleSheet.flatten([styles.botonVerde, !horizontal && styles.botonCompacto])}><Text style={styles.botonVerdeTexto}>Registrarme</Text></Pressable>
            
            <BotonTema/>
          </View>
        </View>
      </View>
      <ScrollView style={styles.areaScroll} contentContainerStyle={styles.scroll}>
        <View style={[styles.hero, !horizontal && styles.heroCompacto]}>
          <View style={[styles.heroTexto, horizontal ? styles.bloqueAmplio : styles.bloqueCompacto]}>
            <Text accessibilityRole="header" style={[styles.titulo, !horizontal && styles.tituloCompacto, muyEstrecho && styles.tituloEstrecho]}>Lo que perdiste,{"\n"}alguien lo encontró.</Text>
            <Text style={styles.descripcion}>Publica objetos perdidos o encontrados en tu universidad, centro comercial o comunidad.</Text>
            <View style={styles.cta}>
              <Pressable onPress={()=>router.push({pathname:'/cuenta',params:{modo:'registrar'}})} accessibilityRole="button" style={styles.botonVerde}><Text style={styles.botonVerdeTexto}>Registrarme</Text></Pressable>
              
              <Pressable accessibilityRole="button" onPress={() => setVerCatalogo(true)} style={styles.botonClaro}><Text style={styles.botonClaroTexto}>Ver objetos recientes</Text></Pressable>
            </View>
          </View>
          <View style={[styles.listaEjemplos, horizontal ? styles.bloqueAmplio : styles.bloqueCompacto]}>
            {cargando || cargandoDatos ? Array.from({ length: 3 }, (_, i) => <SkeletonObjeto key={i} compacto />) : objetos.filter(o=>o.estado==='open').slice(0, 3).map((item) => <Ejemplo key={item.id} objeto={item} onPress={() => setPreview(item)} />)}
          </View>
        </View>
        <View style={styles.seccion}>
          <Text accessibilityRole="header" style={styles.seccionTitulo}>Cómo funciona</Text>
          <View style={[styles.pasos, !horizontal && styles.pasosColumna]}>
            {[['1', 'Publica', 'Sube una foto y elige el lugar y la zona exacta.'], ['2', 'Busca', 'Filtra por lugar, tipo y categoría.'], ['3', 'Reclama', 'Envía una solicitud de recuperación y coordina la entrega.']].map(([n, titulo, detalle]) => (
              <View key={n} style={[styles.paso, horizontal ? styles.bloqueAmplio : styles.bloqueCompacto]}>
                <View style={styles.numero}><Text style={styles.numeroTexto}>{n}</Text></View>
                <Text style={styles.pasoTitulo}>{titulo}</Text>
                <Text style={styles.pasoDetalle}>{detalle}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
      <VistaPreviaFlotante objeto={preview} cerrar={cerrarPreview}/>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, width: '100%', minHeight: 0, backgroundColor: tema.fondo },
  cabecera: { borderBottomWidth: 1, borderBottomColor: tema.borde },
  cabeceraInterior: { maxWidth: 1350, width: '100%', alignSelf: 'center', minHeight: 80, paddingHorizontal: 28, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  areaScroll: { flex: 1, width: '100%', minHeight: 0 },
  cabeceraCompacta: { paddingHorizontal: 12, paddingVertical: 10, gap: 8, flexWrap: 'wrap' },
  navegacionCompacta: { gap: 6, flexWrap: 'wrap', flexShrink: 1, justifyContent: 'flex-end' },
  botonCompacto: { paddingHorizontal: 9 },
  bloqueAmplio: { flex: 1 },
  bloqueCompacto: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', width: '100%' },
  navegacion: { flexDirection: 'row', gap: 10 },
  botonClaro: { borderRadius: 11, backgroundColor: tema.fondo, borderWidth: 1, borderColor: tema.borde, minHeight: 44, paddingHorizontal: 18, justifyContent: 'center', alignItems: 'center' },
  botonClaroTexto: { color: tema.texto, fontWeight: '700', fontSize: 14 },
  botonVerde: { backgroundColor: tema.verde, minHeight: 44, paddingHorizontal: 18, justifyContent: 'center', alignItems: 'center', borderRadius: 11 },
  botonVerdeTexto: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  scroll: { flexGrow: 1, maxWidth: 1300, width: '100%', alignSelf: 'center', paddingHorizontal: 28, paddingBottom: 64 },
  hero: { paddingTop: 78, paddingBottom: 88, flexDirection: 'row', alignItems: 'center', gap: 66 },
  heroCompacto: { flexDirection: 'column', alignItems: 'stretch', gap: 40, paddingTop: 56, paddingBottom: 55 },
  heroTexto: { minWidth: 0, gap: 20 },
  titulo: { fontSize: 59, lineHeight: 66, fontWeight: '800', color: tema.texto, letterSpacing: -2.2, fontFamily: tipografia.enfasis },
  tituloCompacto: { fontSize: 39, lineHeight: 46 },
  tituloEstrecho: { fontSize: 33, lineHeight: 40 },
  descripcion: { color: tema.secundario, fontSize: 17, lineHeight: 25, maxWidth: 510 },
  cta: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 7 },
  listaEjemplos: { minWidth: 0, gap: 12 },
  ejemplo: { backgroundColor: tema.panel, borderColor: tema.borde, borderWidth: 1, borderRadius: 14, padding: 10, gap: 14, flexDirection: 'row', alignItems: 'center' },
  iconoFondo: { width: 58, height: 58, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  icono: { fontSize: 27 },
  ejemploDatos: { flex: 1, minWidth: 0, gap: 5 },
  ejemploTitulo: { fontWeight: '800', color: tema.texto, fontSize: 15 },
  ejemploLugar: { color: tema.secundario, fontSize: 12 },
  insignia: { borderRadius: 30, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  insigniaTexto: { fontSize: 10, fontWeight: '700' },
  seccion: { gap: 20, paddingTop: 12 },
  seccionTitulo: { color: tema.texto, fontSize: 27, fontWeight: '800', letterSpacing: -0.6 },
  pasos: { flexDirection: 'row', gap: 15 },
  pasosColumna: { flexDirection: 'column' },
  paso: { minWidth: 0, backgroundColor: tema.panel, borderColor: tema.borde, borderWidth: 1, borderRadius: 14, padding: 21, gap: 10 },
  numero: { width: 28, height: 28, borderRadius: 15, backgroundColor: tema.encontrado, alignItems: 'center', justifyContent: 'center' },
  numeroTexto: { fontWeight: '800', color: tema.verde },
  pasoTitulo: { color: tema.texto, fontWeight: '800', fontSize: 18 },
  pasoDetalle: { color: tema.secundario, fontSize: 14, lineHeight: 21 },
});
