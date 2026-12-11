import { Modal, Platform, StyleSheet, useWindowDimensions } from 'react-native';
import { Pressable, SafeAreaView, ScrollView, View } from '@/components/ui/modo-visual';
import { Text } from '@/components/ui/inter-text';
import IconoFindIt from '@/components/ui/icono-findit';
import { Boton } from '@/features/casos/ui/Marco';
import { useAuth } from '@/features/auth/auth-context';
import { CATEGORIAS, LUGARES, type useFiltrosPublicaciones } from '../use-filtros-publicaciones';
import { FiltrosExtra } from './FiltrosExtra';
import { tema } from './tema-findit';

type Filtros = ReturnType<typeof useFiltrosPublicaciones>;
function cantidad(f: Filtros) {
  return Number(f.tipo!=='todos')+Number(f.lugar!==LUGARES[0])+Number(f.categoria!==CATEGORIAS[0])+Number(!!(f.desde||f.hasta))+Number(f.orden!=='Recientes');
}
export function BotonFiltros({f,abrir}:{f:Filtros;abrir:()=>void}) {
  const n=cantidad(f);
  return <Pressable accessibilityRole="button" accessibilityLabel={`Abrir filtros${n?`, ${n} activos`:''}`} onPress={abrir} style={[s.abrir,n>0&&s.activo]}>
    <IconoFindIt nombre="filter" color={n?tema.verdeOscuro:tema.texto} tamano={17}/><Text style={[s.texto,n>0&&s.textoActivo]}>Filtros</Text>{n>0&&<View style={s.contador}><Text style={s.contadorTexto}>{n}</Text></View>}
  </Pressable>;
}
function Opcion({texto,activa,elegir}:{texto:string;activa:boolean;elegir:()=>void}) {
  return <Pressable accessibilityRole="button" accessibilityState={{selected:activa}} onPress={elegir} style={[s.opcion,activa&&s.activo]}><Text style={[s.texto,activa&&s.textoActivo]}>{texto}</Text></Pressable>;
}
export function PanelFiltros({f,visible,cerrar}:{f:Filtros;visible:boolean;cerrar:()=>void}) {
  const {width}=useWindowDimensions();
  const lateral=Platform.OS==='web'&&width>=850;
  const {usuario}=useAuth();
  if(!visible)return null;
  return <Modal transparent visible animationType="fade" onRequestClose={cerrar} statusBarTranslucent>
    <SafeAreaView style={[s.capa,lateral?s.capaWeb:s.capaMovil]}>
      <Pressable accessibilityLabel="Cerrar filtros" style={StyleSheet.absoluteFill} onPress={cerrar}/>
      <View accessibilityViewIsModal style={[s.panel,lateral?s.panelWeb:s.panelMovil]}>
        <View style={s.cabecera}>
          <View style={{flex:1,minWidth:0,gap:4}}><Text accessibilityRole="header" style={s.titulo}>Filtros</Text><Text style={s.secundario}>Encuentra el objeto que buscas.</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Cerrar filtros" onPress={cerrar} style={s.cerrar}><IconoFindIt nombre="close" tamano={19}/></Pressable>
        </View>
        <ScrollView style={{flex:1,minHeight:0}} keyboardShouldPersistTaps="handled" contentContainerStyle={s.contenido}>
          <Text style={s.etiqueta}>Tipo</Text><View style={s.opciones}>
            <Opcion texto="Todos" activa={f.tipo==='todos'} elegir={()=>f.setTipo('todos')}/><Opcion texto="Perdidos" activa={f.tipo==='perdido'} elegir={()=>f.setTipo('perdido')}/><Opcion texto="Encontrados" activa={f.tipo==='encontrado'} elegir={()=>f.setTipo('encontrado')}/>
          </View>
          <Text style={s.etiqueta}>Lugar</Text><View style={s.opciones}>{LUGARES.map(x=><Opcion key={x} texto={x} activa={f.lugar===x} elegir={()=>f.setLugar(x)}/>)}</View>
          <Text style={s.etiqueta}>Categoría</Text><View style={s.opciones}>{CATEGORIAS.map(x=><Opcion key={x} texto={x} activa={f.categoria===x} elegir={()=>f.setCategoria(x)}/>)}</View>
          <View style={s.divisor}/><FiltrosExtra f={f}/>
          {!!usuario&&<Boton alterno texto="Guardar búsqueda en historial" onPress={f.registrarBusqueda}/>}
        </ScrollView>
        <View style={s.pie}>
          <Pressable accessibilityRole="button" onPress={f.limpiarFiltros} style={s.limpiar}><Text style={s.textoActivo}>Limpiar filtros</Text></Pressable>
          <View style={{flex:1,minWidth:0}}><Boton texto={`Ver resultados (${f.resultados.length})`} onPress={cerrar}/></View>
        </View>
      </View>
    </SafeAreaView>
  </Modal>;
}
const s=StyleSheet.create({
  abrir:{flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:13,minHeight:40,borderWidth:1,borderColor:tema.borde,borderRadius:11,backgroundColor:tema.panel,flexShrink:0},
  contador:{minWidth:20,height:20,paddingHorizontal:4,borderRadius:10,backgroundColor:tema.verde,alignItems:'center',justifyContent:'center'},contadorTexto:{color:'#FFFFFF',fontSize:11,fontWeight:'800'},
  capa:{flex:1,backgroundColor:'rgba(8,24,21,0.48)'},capaWeb:{alignItems:'flex-end',justifyContent:'center'},capaMovil:{justifyContent:'flex-end',paddingHorizontal:8,paddingBottom:8},
  panel:{backgroundColor:tema.panel,borderWidth:1,borderColor:tema.borde,overflow:'hidden',elevation:12,shadowColor:'#000',shadowOffset:{width:0,height:8},shadowOpacity:.2,shadowRadius:20},
  panelWeb:{width:410,maxWidth:'100%',height:'100%',borderTopLeftRadius:20,borderBottomLeftRadius:20},panelMovil:{width:'100%',height:'85%',borderRadius:22},
  cabecera:{padding:18,flexDirection:'row',alignItems:'center',gap:12,borderBottomWidth:1,borderColor:tema.borde},titulo:{fontSize:22,fontWeight:'800',color:tema.texto},secundario:{fontSize:13,color:tema.secundario},cerrar:{width:40,height:40,borderRadius:20,borderWidth:1,borderColor:tema.borde,alignItems:'center',justifyContent:'center'},
  contenido:{padding:18,gap:12},etiqueta:{fontSize:14,fontWeight:'800',color:tema.texto,marginTop:4},opciones:{flexDirection:'row',flexWrap:'wrap',gap:7},opcion:{minHeight:38,paddingHorizontal:11,paddingVertical:9,borderRadius:10,borderWidth:1,borderColor:tema.borde,justifyContent:'center'},activo:{backgroundColor:tema.verdeClaro,borderColor:tema.verde},texto:{fontSize:13,color:tema.texto,fontWeight:'600'},textoActivo:{fontSize:13,color:tema.verdeOscuro,fontWeight:'800'},divisor:{height:1,backgroundColor:tema.borde,marginVertical:4},pie:{padding:14,borderTopWidth:1,borderColor:tema.borde,flexDirection:'row',alignItems:'center',gap:10},limpiar:{paddingVertical:12,paddingHorizontal:4},
});
