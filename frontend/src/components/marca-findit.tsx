import { useModoVisual } from './ui/modo-visual';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View } from 'react-native';

type MarcaFindItProps = { sobreTeal?: boolean; ancho?: number };
export default function MarcaFindIt({ sobreTeal = false, ancho = 112 }: MarcaFindItProps) {
  const { oscuro } = useModoVisual();
  const alternativo = sobreTeal || oscuro;
  const opacidad = useRef(new Animated.Value(alternativo ? 1 : 0)).current;
  useEffect(() => {
    let vigente = true;
    void AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then(reducir => {
      if (!vigente) return;
      if (reducir) opacidad.setValue(alternativo ? 1 : 0);
      else Animated.timing(opacidad, { toValue: alternativo ? 1 : 0, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }).start();
    });
    return () => { vigente = false; opacidad.stopAnimation(); };
  }, [alternativo, opacidad]);
  // Ambas variantes usan exactamente la misma silueta, tamaño y área visible.
  const alto = ancho * 370 / 876;
  const estilo = { width: ancho, height: alto };
  return <View accessible accessibilityLabel="Logotipo de FindIt" style={{ ...estilo, flexShrink: 0 }}>
    <Animated.Image accessible={false} source={require('../../assets/images/findit-logo-unificado-claro.png')} resizeMode="contain" style={[estilo, { position: 'absolute', opacity: opacidad.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}/>
    <Animated.Image accessible={false} source={require('../../assets/images/findit-logo-unificado-oscuro.png')} resizeMode="contain" style={[estilo, { position: 'absolute', opacity: opacidad }]}/>
  </View>;
}
