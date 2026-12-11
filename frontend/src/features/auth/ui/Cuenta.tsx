import BotonTema from '@/components/ui/boton-tema';
import IconoFindIt from '@/components/ui/icono-findit';
import { Pressable, ScrollView, View, SafeAreaView } from '@/components/ui/modo-visual';
import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';

import { FormularioCuenta } from './FormularioCuenta';
import { useCuenta } from '@/features/auth/use-cuenta';
import { tema } from '@/features/inicio/ui/tema-findit';
import MarcaFindIt from '@/components/marca-findit';

export default function CuentaMovil() {
  const cuenta = useCuenta();
  return (
    <SafeAreaView style={styles.pantalla}>
      <KeyboardAvoidingView style={styles.expandir} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.cabecera}>
            <Pressable accessibilityRole="button" accessibilityLabel="Volver al inicio" onPress={() => router.replace('/')} style={styles.volver}><IconoFindIt nombre="chevron-left" tamano={22}/></Pressable>
            <MarcaFindIt ancho={105} />
            <BotonTema/>
          </View>
          <View style={styles.formulario}><FormularioCuenta cuenta={cuenta} /></View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tema.fondo },
  expandir: { flex: 1 },
  scroll: { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 45, flexGrow: 1 },
  cabecera: { minHeight: 65, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  volver: { width: 44, height: 44, borderRadius: 24, borderWidth: 1, borderColor: tema.borde, backgroundColor: tema.panel, alignItems: 'center', justifyContent: 'center' },
  formulario: { paddingTop: 36, width: '100%', maxWidth: 460, alignSelf: 'center' },
});
