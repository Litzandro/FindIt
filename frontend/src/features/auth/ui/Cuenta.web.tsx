import BotonTema from '@/components/ui/boton-tema';
import { Pressable, ScrollView, View, SafeAreaView } from '@/components/ui/modo-visual';
import { Text } from '@/components/ui/inter-text';
import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions } from 'react-native';

import { FormularioCuenta } from './FormularioCuenta';
import { useCuenta } from '@/features/auth/use-cuenta';
import { tema, tipografia } from '@/features/inicio/ui/tema-findit';
import MarcaFindIt from '@/components/marca-findit';

export default function CuentaWeb() {
  const cuenta = useCuenta();
  const { width } = useWindowDimensions();
  const dosColumnas = width >= 760;
  return (
    <SafeAreaView style={styles.pantalla}>
      <View style={styles.flex}>
        <View style={[styles.distribucion, !dosColumnas && styles.distribucionCompacta]}>
          {dosColumnas && (
            <View style={styles.panelIzquierdo}>
              <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={styles.volverMarca}>
                <MarcaFindIt sobreTeal ancho={136} />
              </Pressable>
              <View style={styles.panelLema}>
                <Text style={styles.lema}>{cuenta.usuario ? 'Cada objeto tiene una historia.' : cuenta.modo === 'registrar' ? 'Únete y ayuda a que cada objeto vuelva a casa.' : 'Entra y encuentra lo que se perdió.'}</Text>
              </View>
            </View>
          )}
          <ScrollView style={[styles.panelDerecho, !dosColumnas && styles.panelCompacto]} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scroll, !dosColumnas && styles.scrollCompacto]}>
            <View style={styles.cabeceraFormulario}>
              {!dosColumnas && <Pressable accessibilityRole="button" accessibilityLabel="Volver al inicio" onPress={() => router.replace('/')}><MarcaFindIt ancho={120} /></Pressable>}
              <View style={{marginLeft:'auto'}}><BotonTema/></View>
            </View>
            <View style={styles.formulario}><FormularioCuenta cuenta={cuenta} /></View>
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, width: '100%', minHeight: 0, backgroundColor: tema.fondo },
  flex: { flex: 1, minHeight: 0 },
  distribucion: { flex: 1, flexDirection: 'row', minHeight: 0 },
  distribucionCompacta: { flexDirection: 'column' },
  panelIzquierdo: { flex: 0.42, backgroundColor: tema.verde, padding: 34, justifyContent: 'space-between', minWidth: 300 },
  volverMarca: { alignSelf: 'flex-start', paddingVertical: 8 },
  marcaBlanca: { color: tema.panel, fontWeight: '800', fontSize: 24, letterSpacing: -0.9, fontFamily: tipografia.enfasis },
  marcaNaranja: { color: '#F6B48F' },
  panelLema: { paddingBottom: 42, maxWidth: 470 },
  lema: { color: tema.panel, fontWeight: '800', fontSize: 35, lineHeight: 41, letterSpacing: -1.3, fontFamily: tipografia.enfasis },
  panelDerecho: { flex: 0.58, minHeight: 0, minWidth: 0 },
  panelCompacto: { flex: 1, width: '100%' },
  scrollCompacto: { justifyContent: 'flex-start', paddingTop: 16, paddingBottom: 40, gap: 24, paddingHorizontal: 22 },
  scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 30, paddingVertical: 32, gap:24 },
  cabeceraFormulario:{width:'100%',maxWidth:440,flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexShrink:0},
  formulario: { flexShrink: 0, maxWidth: 440, width: '100%' },
  marca: { fontWeight: '800', fontSize: 26, marginBottom: 25 },
});
