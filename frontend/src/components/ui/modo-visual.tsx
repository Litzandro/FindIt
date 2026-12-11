import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, View as RNView, Pressable as RNPressable, ScrollView as RNScrollView, type ViewProps, type PressableProps, type ScrollViewProps, type StyleProp, type ViewStyle, type TextStyle, useColorScheme } from 'react-native';
import { SafeAreaView as RNSafeAreaView, type SafeAreaViewProps } from 'react-native-safe-area-context';
import { tema } from '@/features/inicio/ui/tema-findit';

type Modo = { oscuro: boolean; alternar: () => void };
const Contexto = createContext<Modo>({ oscuro: false, alternar: () => undefined });
export function ModoVisualProvider({ children }: { children: ReactNode }) {
  const sistema = useColorScheme();
  const [preferencia, setPreferencia] = useState<boolean | null>(null);
  useEffect(() => { let activo = true; void AsyncStorage.getItem('findit-modo-visual').then(v => { if (activo && v !== null) setPreferencia(v === 'oscuro'); }).catch(() => undefined); return () => { activo = false; }; }, []);
  const oscuro = preferencia ?? sistema === 'dark';
  const velo = useRef(new Animated.Value(0)).current;
  const [colorVelo,setColorVelo] = useState(tema.fondo as string);
  const anterior = useRef(oscuro);
  useEffect(() => {
    if (anterior.current === oscuro) return;
    const previo = anterior.current;
    anterior.current = oscuro;
    if (Platform.OS === 'web') return;
    let activo = true;
    void AccessibilityInfo.isReduceMotionEnabled().catch(()=>false).then(reducir=>{
      if (!activo || reducir) return;
      setColorVelo(adaptarColor(tema.fondo,previo) ?? tema.fondo);
      velo.setValue(.22);
      Animated.timing(velo,{toValue:0,duration:180,useNativeDriver:true}).start();
    });
    return ()=>{activo=false;velo.stopAnimation();velo.setValue(0);};
  },[oscuro,velo]);
  useEffect(()=>{
    if(Platform.OS!=='web'||typeof document==='undefined')return;
    const style=document.createElement('style');
    style.textContent='@media (prefers-reduced-motion: reduce) { * { transition-duration: 0ms !important; } }';
    document.head.appendChild(style);
    return ()=>style.remove();
  },[]);
  function alternar() { setPreferencia(!oscuro); void AsyncStorage.setItem('findit-modo-visual', oscuro ? 'claro' : 'oscuro').catch(() => undefined); }
  return <Contexto.Provider value={{ oscuro, alternar }}>{children}{Platform.OS!=='web'&&<Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill,{backgroundColor:colorVelo,opacity:velo,zIndex:999}]}/>}</Contexto.Provider>;
}
export function useModoVisual() { return useContext(Contexto); }

// Los colores originales continúan en los estilos; esta capa adapta solo la paleta.
const fondos: Record<string, string> = {
  [tema.fondo.toLowerCase()]: '#172321', [tema.panel.toLowerCase()]: '#233431', [tema.borde.toLowerCase()]: '#394C46',
  [tema.verdeClaro.toLowerCase()]: '#244A40', [tema.perdido.toLowerCase()]: '#523C2D', [tema.esqueleto.toLowerCase()]: '#354A43',
  '#f2f0ea': '#2C403A', '#fcedea': '#52332E', '#dbe5e1': '#394C46',
};
const textos: Record<string, string> = {
  [tema.texto.toLowerCase()]: '#F2F6F1', [tema.secundario.toLowerCase()]: '#B3C4BC', [tema.verde.toLowerCase()]: '#70DCC1',
  [tema.verdeOscuro.toLowerCase()]: '#9EEBD4', [tema.terracota.toLowerCase()]: '#F5B38F', [tema.error.toLowerCase()]: '#FFAAA2',
  '#172825': '#F2F6F1', '#596c67': '#B3C4BC', '#697e77': '#B3C4BC', '#929b96': '#B3C4BC', '#075c4c': '#9EEBD4', '#315f52': '#B3C4BC',
};
export function adaptarColor(color: string | undefined, oscuro: boolean, texto = false) {
  if (!oscuro || !color) return color;
  return (texto ? textos : fondos)[color.toLowerCase()] ?? color;
}
export function adaptarEstilo<T extends ViewStyle | TextStyle>(style: StyleProp<T>, oscuro: boolean): StyleProp<T> {
  if (!oscuro && Platform.OS !== 'web') return style;
  const plano = StyleSheet.flatten(style);
  if (!plano) return style;
  const adaptado = { ...plano } as Record<string, unknown>;
  for (const clave of ['backgroundColor','borderColor','borderTopColor','borderBottomColor','borderLeftColor','borderRightColor','color','shadowColor','textDecorationColor']) {
    const valor = adaptado[clave];
    if (typeof valor === 'string') adaptado[clave] = adaptarColor(valor, oscuro, clave === 'color' || clave === 'textDecorationColor');
  }
  if (Platform.OS === 'web' && ['backgroundColor','borderColor','borderTopColor','borderBottomColor','color'].some(k=>typeof adaptado[k]==='string')) {
    adaptado.transitionProperty='background-color, border-color, color';
    adaptado.transitionDuration='180ms';
    adaptado.transitionTimingFunction='ease-in-out';
  }
  return adaptado as T;
}
export function View({ style, ...props }: ViewProps) { const { oscuro } = useModoVisual(); return <RNView {...props} style={adaptarEstilo(style, oscuro)}/>; }
export function SafeAreaView({ style, ...props }: SafeAreaViewProps) { const { oscuro } = useModoVisual(); return <RNSafeAreaView {...props} style={adaptarEstilo(style, oscuro)}/>; }
export function Pressable({ style, ...props }: PressableProps) { const { oscuro } = useModoVisual(); return <RNPressable {...props} style={typeof style === 'function' ? state => adaptarEstilo(style(state), oscuro) : adaptarEstilo(style, oscuro)}/>; }
export function ScrollView({ style, contentContainerStyle, ...props }: ScrollViewProps & { ref?: React.Ref<RNScrollView> }) { const { oscuro } = useModoVisual(); return <RNScrollView {...props} style={adaptarEstilo(style, oscuro)} contentContainerStyle={adaptarEstilo(contentContainerStyle, oscuro)}/>; }
