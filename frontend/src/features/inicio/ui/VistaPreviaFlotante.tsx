import { Modal, Platform, StyleSheet, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { View, Pressable, ScrollView, SafeAreaView } from '@/components/ui/modo-visual';
import { Text } from '@/components/ui/inter-text';
import { Boton, ui } from '@/features/casos/ui/Marco';
import { FotoObjeto, Insignia } from '@/features/casos/ui/Detalle';
import { tema } from './tema-findit';
import type { ObjetoPublicado } from '@/features/objetos/modelo';

export default function VistaPreviaFlotante({objeto,cerrar}:{objeto:ObjetoPublicado|null;cerrar:()=>void}) {
  const {width}=useWindowDimensions();
  const compacto=width<600 || Platform.OS!=='web';
  if(!objeto)return null;
  const cuenta=(modo:'ingresar'|'registrar')=>{const id=objeto.id;cerrar();router.push({pathname:'/cuenta',params:{modo,objeto:id}});};
  return <Modal transparent visible animationType="fade" onRequestClose={cerrar} statusBarTranslucent>
    <SafeAreaView style={[s.capa,compacto&&s.capaCompacta]}>
      <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={cerrar}/>
      <View accessibilityViewIsModal style={[s.panel,compacto&&s.panelCompacto]}>
        <View style={s.cabecera}>
          <View style={{flex:1,gap:2}}><Text style={ui.negrita}>Vista previa</Text><Text style={ui.muted}>Publicación pública</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Cerrar vista previa" onPress={cerrar} style={ui.redondo}><Text style={{fontSize:24,color:tema.texto,lineHeight:28}}>×</Text></Pressable>
        </View>
        <ScrollView style={{flexShrink:1,minHeight:0}} contentContainerStyle={s.contenido}>
          <FotoObjeto objeto={objeto}/><Insignia objeto={objeto}/>
          <Text accessibilityRole="header" style={[ui.titulo,{fontSize:23}]}>{objeto.titulo}</Text>
          <Text style={ui.muted}>{objeto.categoria} · {objeto.lugar}</Text>
          <Text style={ui.muted}>{objeto.fecha}</Text>
          <View style={s.aviso}><Text style={ui.negrita}>¿Reconoces este objeto?</Text><Text style={ui.muted}>Inicia sesión para ver todos los detalles, contactar con el autor o solicitar la recuperación.</Text></View>
        </ScrollView>
        <View style={[s.acciones,!compacto&&{flexDirection:'row'}]}><View style={!compacto?{flex:1}:undefined}><Boton texto="Iniciar sesión" onPress={()=>cuenta('ingresar')}/></View><View style={!compacto?{flex:1}:undefined}><Boton alterno texto="Crear cuenta" onPress={()=>cuenta('registrar')}/></View></View>
      </View>
    </SafeAreaView>
  </Modal>;
}
const s=StyleSheet.create({
  capa:{flex:1,backgroundColor:'rgba(8,24,21,0.58)',justifyContent:'center',alignItems:'center',padding:20},
  capaCompacta:{justifyContent:'flex-end',padding:10},
  panel:{width:'100%',maxWidth:490,maxHeight:'92%',borderRadius:24,backgroundColor:tema.panel,borderColor:tema.borde,borderWidth:1,overflow:'hidden',elevation:12,shadowColor:'#000',shadowOffset:{width:0,height:14},shadowOpacity:.22,shadowRadius:28},
  panelCompacto:{maxHeight:'94%',borderRadius:24},
  cabecera:{flexDirection:'row',alignItems:'center',paddingHorizontal:20,paddingVertical:14,borderBottomWidth:1,borderColor:tema.borde},
  contenido:{padding:20,gap:10},
  aviso:{padding:14,backgroundColor:tema.fondo,borderRadius:12,gap:6},
  acciones:{padding:16,borderTopWidth:1,borderColor:tema.borde,gap:9}
});
