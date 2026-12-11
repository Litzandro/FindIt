import { StyleSheet } from 'react-native';
import { Pressable, useModoVisual } from './modo-visual';
import IconoFindIt from './icono-findit';
import { tema } from '@/features/inicio/ui/tema-findit';

/** Control compartido: la geometría y los iconos son iguales en todas las vistas. */
export default function BotonTema({ tamano = 42 }: { tamano?: number }) {
  const { oscuro, alternar } = useModoVisual();
  return <Pressable accessibilityRole="button" accessibilityLabel={oscuro ? 'Activar modo claro' : 'Activar modo oscuro'} onPress={alternar} style={({pressed})=>[s.boton,{width:tamano,height:tamano,borderRadius:tamano/2},pressed&&{opacity:.72}]}>
    <IconoFindIt nombre={oscuro?'sun':'moon'} tamano={20}/>
  </Pressable>;
}
const s=StyleSheet.create({boton:{flexShrink:0,borderWidth:1,borderColor:tema.borde,backgroundColor:tema.panel,justifyContent:'center',alignItems:'center'}});
