import VistaPreviaFlotante from './VistaPreviaFlotante';
import BotonTema from '@/components/ui/boton-tema';
import { Pressable, View, SafeAreaView, ScrollView } from '@/components/ui/modo-visual';
import { Text, TextInput } from '@/components/ui/inter-text';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet } from 'react-native';

import { useAuth } from '@/features/auth/auth-context';
import { useCallback, useState } from 'react';
import { BotonFiltros, PanelFiltros } from './PanelFiltros';
import { useFiltrosPublicaciones } from '@/features/inicio/use-filtros-publicaciones';
import { usePublicaciones } from '@/features/objetos/publicaciones';
import type { ObjetoPublicado } from '@/features/objetos/modelo';
import { SkeletonObjeto } from '@/components/ui/skeleton';
import { tema } from './tema-findit';
import MarcaFindIt from '@/components/marca-findit';
import { Marco, Boton } from '@/features/casos/ui/Marco';
import { FotoObjeto } from '@/features/casos/ui/Detalle';

function Marca() { return <MarcaFindIt ancho={118} />; }

function Tarjeta({ item, onPreview }: { item: ObjetoPublicado; onPreview?: (objeto:ObjetoPublicado)=>void }) {
  const { usuario } = useAuth();
  const encontrado = item.tipo === 'encontrado';
  return (
    <Pressable accessibilityRole="button" onPress={()=>usuario ? router.push({pathname:'/detalle',params:{id:item.id}}) : onPreview?.(item)} style={styles.tarjeta}>
      <FotoObjeto objeto={item} pequena/>
      <View style={styles.tarjetaContenido}>
        <Text style={styles.tarjetaTitulo} numberOfLines={1}>{item.titulo}</Text>
        <Text style={styles.tarjetaSubtitulo} numberOfLines={2}>{item.zona} · {item.lugar}</Text>
        <View style={[styles.etiqueta, { backgroundColor: encontrado ? tema.encontrado : tema.perdido }]}>
          <Text style={[styles.etiquetaTexto, { color: encontrado ? tema.verdeOscuro : tema.terracota }]}>{encontrado ? 'Encontrado' : 'Perdido'}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function InicioMovil() {
  const { usuario, cargando } = useAuth();
  const { objetos, cargando: cargandoDatos, error, recargar } = usePublicaciones();
  const f=useFiltrosPublicaciones();
  const { busqueda, setBusqueda, resultados } = f;
  const [preview,setPreview]=useState<ObjetoPublicado|null>(null);
  const cerrarPreview=useCallback(()=>setPreview(null),[]);
  const [extra,setExtra]=useState(false);
  const [verCatalogo,setVerCatalogo]=useState(false);
  const {q}=useLocalSearchParams<{q?:string}>();
  if (cargando) return <SafeAreaView style={styles.pantalla}>
    <View style={styles.cabecera}><Marca /></View>
    <View style={styles.cargando}><SkeletonObjeto compacto /><SkeletonObjeto compacto /><SkeletonObjeto compacto /></View>
  </SafeAreaView>;

  if (!usuario && !verCatalogo && q===undefined) return (
    <SafeAreaView style={styles.pantalla}>
      <ScrollView contentContainerStyle={styles.invitado}>
        <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}><Marca /><BotonTema/></View>
        <Text accessibilityRole="header" style={styles.titulo}>Lo que perdiste,{"\n"}alguien lo encontró.</Text>
        <Text style={styles.descripcion}>Publica objetos perdidos o encontrados en tu universidad, centro comercial o comunidad.</Text>
        <View style={styles.botonesInvitado}>
          <Pressable onPress={()=>router.push({pathname:'/cuenta',params:{modo:'registrar'}})} accessibilityRole="button" style={styles.botonVerde}><Text style={styles.botonVerdeTexto}>Registrarme</Text></Pressable>
          
          <Pressable onPress={()=>router.push({pathname:'/cuenta',params:{modo:'ingresar'}})} accessibilityRole="button" style={styles.botonClaro}><Text style={styles.botonClaroTexto}>Iniciar sesión</Text></Pressable>
          
        </View>
        <View style={styles.listaEjemplos}>{cargandoDatos ? <><SkeletonObjeto compacto/><SkeletonObjeto compacto/></> : objetos.filter(o=>o.estado==='open').slice(0, 2).map((item) => <Tarjeta key={item.id} item={item} onPreview={setPreview}/>)}</View>
        <Pressable accessibilityRole="button" onPress={()=>setVerCatalogo(true)} style={styles.catalogoEnlace}><Text style={styles.catalogoEnlaceTexto}>Ver objetos recientes</Text></Pressable>
      </ScrollView>
      <VistaPreviaFlotante objeto={preview} cerrar={cerrarPreview}/>
    </SafeAreaView>
  );


  return (
    <Marco titulo="" principal activo="Inicio" privado={false}>
        {!usuario&&<Boton alterno texto="Volver al inicio" onPress={()=>{setVerCatalogo(false);if(q!==undefined)router.replace('/');}}/>}
        <TextInput
          accessibilityLabel="Buscar objetos" style={styles.buscador}
          placeholder="Buscar mochila, llaves, audífonos..." placeholderTextColor={tema.secundario}
          value={busqueda} onChangeText={setBusqueda} returnKeyType="search" onSubmitEditing={f.registrarBusqueda}
        />
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
          <Text accessibilityRole="header" style={{fontSize:20,fontWeight:'800',color:tema.texto,flexShrink:1}}>Objetos recientes</Text>
          <BotonFiltros f={f} abrir={()=>setExtra(true)}/>
        </View>
        {!cargandoDatos&&<Text style={{color:tema.secundario,fontSize:12}}>{resultados.length} {resultados.length===1?'objeto':'objetos'}</Text>}
        <PanelFiltros f={f} visible={extra} cerrar={()=>setExtra(false)}/>
        {cargandoDatos ? Array.from({length:3},(_,i)=><SkeletonObjeto compacto key={i}/>) : resultados.map((item) => <Tarjeta key={item.id} item={item} onPreview={setPreview}/>)}
        {!cargandoDatos && !error && resultados.length === 0 && <Text style={styles.vacio}>No encontramos objetos con esos filtros.</Text>}
        {!!error && <><Text style={styles.nota}>{error}</Text><Boton texto="Reintentar" onPress={()=>void recargar()}/></>}
        <VistaPreviaFlotante objeto={preview} cerrar={cerrarPreview}/>
    </Marco>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tema.fondo },
  invitado: { flexGrow: 1, paddingHorizontal: 21, paddingTop: 29, paddingBottom: 42 },
  titulo: { color: tema.texto, fontWeight: '800', fontSize: 39, lineHeight: 44, letterSpacing: -1.2, marginTop: 35 },
  descripcion: { color: tema.secundario, fontSize: 15, lineHeight: 23, marginTop: 19 },
  botonesInvitado: { marginTop: 27, gap: 12 },
  botonVerde: { minHeight: 52, backgroundColor: tema.verde, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  botonVerdeTexto: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  botonClaro: { minHeight: 52, borderColor: tema.borde, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  botonClaroTexto: { color: tema.texto, fontWeight: '700', fontSize: 14 },
  listaEjemplos: { marginTop: 28, gap: 12 },
  catalogoEnlace: {alignSelf:'center',padding:12,marginTop:8},
  catalogoEnlaceTexto:{color:tema.verde,fontSize:14,fontWeight:'700'},
  cabecera: { minHeight: 77, paddingHorizontal: 21, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  buscador: { minHeight: 53, borderRadius: 12, borderColor: tema.borde, borderWidth: 1, backgroundColor: tema.panel, paddingHorizontal: 15, color: tema.texto, fontSize: 14 },
  tarjeta: { backgroundColor: tema.panel, borderWidth: 1, borderColor: tema.borde, borderRadius: 16, padding: 10, flexDirection: 'row', gap: 12, alignItems: 'center' },
  tarjetaContenido: { flex: 1, minWidth:0, gap: 4 },
  tarjetaTitulo: { fontWeight: '800', color: tema.texto, fontSize: 15 },
  tarjetaSubtitulo: { color: tema.secundario, fontSize: 12 },
  etiqueta: { alignSelf: 'flex-start', borderRadius: 30, paddingHorizontal: 9, paddingVertical: 3 },
  etiquetaTexto: { fontSize: 11, fontWeight: '700' },
  vacio: { textAlign: 'center', color: tema.secundario, paddingVertical: 30 },
  nota: { fontSize: 11, lineHeight: 16, textAlign: 'center', color: tema.secundario, marginTop: 12 },
  cargando: { padding: 20, gap: 12 },
});
