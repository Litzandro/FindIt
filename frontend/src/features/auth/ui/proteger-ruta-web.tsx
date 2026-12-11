import { Redirect } from 'expo-router';
import type { ComponentType } from 'react';
import { Platform } from 'react-native';
import { SafeAreaView, View } from '@/components/ui/modo-visual';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/features/auth/auth-context';
import { tema } from '@/features/inicio/ui/tema-findit';

export function EsperarSesion() {
  return <SafeAreaView style={{flex:1, backgroundColor:tema.fondo}}>
    <View accessibilityRole="progressbar" accessibilityLabel="Comprobando sesión" style={{padding:24,gap:16}}>
      <Skeleton width="45%" height={32}/>
      <Skeleton height={100} radius={16}/>
      <Skeleton height={100} radius={16}/>
    </View>
  </SafeAreaView>;
}

// Web: una visita directa, una recarga o el botón Atrás no montan la pantalla privada sin sesión.
// Móvil: se conserva el flujo de acceso previo de las pantallas nativas.
export function protegerRutaWeb(Pantalla: ComponentType) {
  function RutaProtegida() {
    const {usuario,cargando}=useAuth();
    if (Platform.OS==='web') {
      if (cargando) return <EsperarSesion/>;
      if (!usuario) return <Redirect href="/"/>;
    }
    return <Pantalla/>;
  }
  RutaProtegida.displayName=`RutaProtegida(${Pantalla.displayName || Pantalla.name || 'Pantalla'})`;
  return RutaProtegida;
}
