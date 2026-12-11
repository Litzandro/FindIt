import { protegerRutaWeb } from '@/features/auth/ui/proteger-ruta-web';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet } from 'react-native';
import { SafeAreaView, ScrollView, View, Pressable } from '@/components/ui/modo-visual';
import { Text } from '@/components/ui/inter-text';
import MarcaFindIt from '@/components/marca-findit';
import IconoFindIt from '@/components/ui/icono-findit';
import BotonTema from '@/components/ui/boton-tema';
import { useAuth } from '@/features/auth/auth-context';
import { usePublicaciones } from '@/features/objetos/publicaciones';
import { tema } from '@/features/inicio/ui/tema-findit';
import { FotoObjeto, Insignia } from '@/features/casos/ui/Detalle';
import { Boton, Carga, ui } from '@/features/casos/ui/Marco';

function VistaPrevia() {
  const { id } = useLocalSearchParams<{id?:string}>();
  const { usuario, cargando: cargandoAuth } = useAuth();
  const { objetos, cargando, error, recargar } = usePublicaciones();
  const objeto = objetos.find(o => o.id === id && o.estado === 'open');
  if (!cargandoAuth && usuario && id) return <Redirect href={{pathname:'/detalle',params:{id}}}/>;
  const cuenta = (modo:'ingresar'|'registrar') => router.push({pathname:'/cuenta',params:{modo,...(id?{objeto:id}:{})}});
  return <SafeAreaView style={styles.pantalla}>
    <View style={styles.cabecera}><Pressable accessibilityLabel="Inicio" onPress={()=>router.replace('/')}><MarcaFindIt ancho={110}/></Pressable><BotonTema/></View>
    <ScrollView contentContainerStyle={styles.scroll}>
      <Pressable accessibilityRole="button" onPress={()=>router.replace('/')} style={styles.volver}><IconoFindIt nombre="chevron-left" tamano={20}/><Text style={ui.negrita}>Volver al inicio</Text></Pressable>
      <Text style={ui.muted}>Vista previa pública</Text>
      {cargandoAuth || cargando ? <Carga grande/> : error ? <><Text style={ui.error}>{error}</Text><Boton texto="Reintentar" onPress={()=>void recargar()}/></> : !objeto ? <Text style={ui.muted}>Esta publicación ya no está disponible.</Text> : <View style={ui.tarjeta}>
        <FotoObjeto objeto={objeto}/>
        <Insignia objeto={objeto}/>
        <Text style={ui.titulo}>{objeto.titulo}</Text>
        <Text style={ui.muted}>{objeto.categoria} · {objeto.lugar}</Text>
        <Text style={ui.muted}>{objeto.fecha}</Text>
        <View style={styles.aviso}><Text style={ui.negrita}>¿Reconoces este objeto?</Text><Text style={ui.muted}>Inicia sesión para consultar el detalle completo, contactar con el autor o enviar una solicitud.</Text><Boton texto="Iniciar sesión" onPress={()=>cuenta('ingresar')}/><Boton alterno texto="Crear cuenta" onPress={()=>cuenta('registrar')}/></View>
      </View>}
    </ScrollView>
  </SafeAreaView>;
}
const styles=StyleSheet.create({pantalla:{flex:1,backgroundColor:tema.fondo},cabecera:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:24,paddingVertical:14,backgroundColor:tema.panel,borderBottomWidth:1,borderColor:tema.borde},scroll:{width:'100%',maxWidth:580,alignSelf:'center',padding:20,gap:14},volver:{flexDirection:'row',alignItems:'center',gap:6,alignSelf:'flex-start'},aviso:{backgroundColor:tema.fondo,borderWidth:1,borderColor:tema.borde,borderRadius:14,padding:16,gap:12}});

export default protegerRutaWeb(VistaPrevia);
