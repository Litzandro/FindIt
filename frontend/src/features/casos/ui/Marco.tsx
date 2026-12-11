import BotonTema from '@/components/ui/boton-tema';
import IconoFindIt, { type NombreIcono } from '@/components/ui/icono-findit';
import { useCasos } from '../use-casos';
import { Pressable, View, ScrollView, SafeAreaView } from '@/components/ui/modo-visual';
import { useModoVisual } from '@/components/ui/modo-visual';
import { Text, TextInput } from '@/components/ui/inter-text';
import MarcaFindIt from '@/components/marca-findit';
import { tema } from '@/features/inicio/ui/tema-findit';
import { useAuth } from '@/features/auth/auth-context';
import { router, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions } from 'react-native';
import { Skeleton } from '@/components/ui/skeleton';
const enlaces: {
  titulo: string;
  icono: NombreIcono;
  ruta: Href;
}[] = [{
  titulo: 'Inicio',
  icono: 'home',
  ruta: '/'
}, {
  titulo: 'Mis casos',
  icono: 'clipboard',
  ruta: '/mis-casos'
}, {
  titulo: 'Mensajes',
  icono: 'message',
  ruta: '/mensajes'
}, {
  titulo: 'Notificaciones',
  icono: 'bell',
  ruta: '/notificaciones'
}];
function Contador({ total }: { total: number }) {
  if (!total) return null;
  return <View style={ui.contador}><Text style={ui.contadorTexto}>{total > 99 ? '99+' : total}</Text></View>;
}
export function Boton({
  texto,
  onPress,
  alterno = false,
  disabled = false
}: {
  texto: string;
  onPress: () => void;
  alterno?: boolean;
  disabled?: boolean;
}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[ui.boton, alterno && ui.alterno, disabled && {
    opacity: .55
  }]}>
    <Text style={[ui.botonTexto, alterno && {
      color: tema.texto
    }]}>{texto}</Text>
  </Pressable>;
}
export function Carga({
  grande = false
}: {
  grande?: boolean;
}) {
  return <View accessibilityRole="progressbar" accessibilityLabel="Cargando" style={{
    gap: 14
  }}>
    {grande && <Skeleton height={220} radius={18} />}
    <Skeleton width="60%" height={24} />
    {Array.from({
      length: 4
    }, (_, i) => <Skeleton key={i} height={60} radius={12} />)}
  </View>;
}
export function useAncho() {
  const {
    width
  } = useWindowDimensions();
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);
  return Platform.OS === 'web' && (!montado || width >= 850);
}
export function Marco({
  titulo,
  children,
  principal = false,
  activo,
  volver = '/',
  pie,
  scroll = true,
  privado = true,
  busqueda: busquedaExterna,
  onBusqueda
}: {
  titulo: string;
  children: ReactNode;
  principal?: boolean;
  activo?: string;
  volver?: Href;
  pie?: ReactNode;
  scroll?: boolean;
  privado?: boolean;
  busqueda?: string;
  onBusqueda?: (v: string) => void;
}) {
  const ancho = useAncho();
  const {
    oscuro,
    alternar
  } = useModoVisual();
  const {
    usuario,
    perfil,
    cargando,
    cerrarSesion
  } = useAuth();
  const [menu, setMenu] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const {
    conversaciones, avisos
  } = useCasos();
  const noLeidos = conversaciones.reduce((n, c) => n + c.noLeidos, 0);
  const sinLeer = avisos.filter(n=>!n.read_at).length;
  const avatar = (perfil?.display_name || usuario?.email || 'F').trim()[0]?.toUpperCase();
  const ir = (ruta: Href) => {
    setMenu(false);
    router.push(ruta);
  };
  const nav = (e: typeof enlaces[number]) => <Pressable key={e.titulo} accessibilityRole="button" onPress={() => ir(e.ruta)} style={[ui.nav, ui.navLateral, ui.fila, activo === e.titulo && ui.activo]}>
    <IconoFindIt nombre={e.icono} color={activo === e.titulo ? tema.verde : tema.texto} tamano={20}/>
    <Text numberOfLines={1} style={[ui.navTexto, {flex:1}, activo === e.titulo && {
      color: tema.verde
    }]}>
      {e.titulo}
    </Text>
    {(e.titulo === 'Mensajes' || e.titulo === 'Notificaciones') && <Contador total={e.titulo==='Notificaciones'?sinLeer:noLeidos} />}
  </Pressable>;
  const contenido = cargando ? <Carga /> : privado && !usuario ? <View style={{
    gap: 18
  }}>
    <Text style={ui.titulo}>Inicia sesión para continuar</Text>
    <Boton texto="Iniciar sesión" onPress={() => ir('/cuenta')} />
  </View> : children;
  return <SafeAreaView style={ui.pantalla}>
    <View style={{
      flex: 1,
      flexDirection: ancho ? 'row' : 'column'
    }}>
      {ancho && !!usuario && <View style={ui.lateral}>
        <Pressable accessibilityLabel="Inicio" onPress={() => ir('/')} style={ui.marcaLateral}>
          <MarcaFindIt ancho={110} />
        </Pressable>
        <Boton texto="+ Publicar objeto" onPress={() => ir('/publicar')} />
        {enlaces.map(nav)}
        <View style={{
          flex: 1
        }} />
        <Pressable onPress={() => ir('/configuracion')} style={[ui.nav,ui.navLateral]}>
          <View style={ui.fila}><IconoFindIt nombre="settings"/><Text style={ui.navTexto}>Configuración</Text></View>
        </Pressable>
      </View>}
      <View style={{
        flex: 1,
        minHeight: 0,
        minWidth: 0
      }}>
        <View style={[ui.cabecera, ancho && ui.cabeceraWeb]}>
          {ancho ? <TextInput style={[ui.entrada, {
            width: 390,
            maxWidth: '65%',
            minHeight: 38
          }]} value={busquedaExterna ?? busqueda} onChangeText={onBusqueda ?? setBusqueda} placeholder="Buscar mochila, llaves, audífonos..." placeholderTextColor={tema.secundario} onSubmitEditing={() => router.push({
            pathname: '/',
            params: {
              q: busquedaExterna ?? busqueda
            }
          })} /> : principal ? <MarcaFindIt ancho={usuario?110:90} /> : <>
            <Pressable accessibilityLabel="Volver" onPress={() => router.replace(volver)} style={ui.redondo}>
              <IconoFindIt nombre="chevron-left" tamano={22}/>
            </Pressable>
            <Text style={[ui.titulo, {
              flex: 1,
              fontSize: 24
            }]}>{titulo}</Text>
          </>}
          {!usuario ? <View style={ui.fila}>
            {ancho&&<Pressable accessibilityLabel="Volver al inicio" onPress={() => ir('/')}><MarcaFindIt ancho={85}/></Pressable>}
            <BotonTema/>
            <Boton texto="Iniciar sesión" onPress={() => ir({pathname:'/cuenta',params:{modo:'ingresar'}})}/>
          </View> : ancho || principal ? <View style={ui.fila}>
            <BotonTema/>
            <Pressable accessibilityLabel="Notificaciones" onPress={() => ir('/notificaciones')} style={ui.redondo}>
              <IconoFindIt nombre="bell"/>
              {sinLeer > 0 && <View style={ui.contadorFlotante}><Contador total={sinLeer} /></View>}
            </Pressable>
            <Pressable accessibilityLabel="Menú de perfil" onPress={() => usuario ? setMenu(!menu) : ir('/cuenta')} style={ui.avatar}>
              <Text style={ui.avatarTexto}>{avatar}</Text>
            </Pressable>
          </View> : <MarcaFindIt ancho={85} />}
        </View>
        {menu && <View style={ui.menu}>
          <Text style={ui.negrita}>{perfil?.display_name || 'Tu nombre'}</Text>
          <Text style={ui.muted}>{usuario?.email}</Text>
          {([{
            titulo: 'Mi perfil',
            ruta: '/mi-perfil'
          }, {
            titulo: 'Mis casos',
            ruta: '/mis-casos'
          }, {
            titulo: 'Mensajes',
            ruta: '/mensajes'
          }, {
            titulo: 'Notificaciones',
            ruta: '/notificaciones'
          }, {
            titulo: 'Guardados y alertas',
            ruta: '/guardados'
          }, {
            titulo: 'Configuración',
            ruta: '/configuracion'
          }, {
            titulo: 'Ayuda',
            ruta: '/ayuda'
          }] as {
            titulo: string;
            ruta: Href;
          }[]).map(x => <Pressable key={x.titulo} style={ui.nav} onPress={() => ir(x.ruta)}>
            <View style={[ui.fila, { justifyContent: 'space-between' }]}><Text style={ui.negrita}>{x.titulo}</Text>{(x.titulo === 'Mensajes' || x.titulo === 'Notificaciones') && <Contador total={x.titulo==='Notificaciones'?sinLeer:noLeidos} />}</View>
          </Pressable>)}
          <Pressable style={ui.nav} accessibilityRole="switch" accessibilityState={{
            checked: oscuro
          }} onPress={alternar}>
            <Text style={ui.negrita}>Modo oscuro  {oscuro ? "●" : "○"}</Text>
          </Pressable>
          <Pressable style={ui.nav} onPress={() => {
            void cerrarSesion().then(() => router.replace('/')).catch(() => setMenu(false));
          }}>
            <Text style={{
              color: tema.error
            }}>Cerrar sesión</Text>
          </Pressable>
        </View>}
        {scroll ? <ScrollView style={{
          flex: 1,
          minHeight: 0,
          width: '100%'
        }} keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.contenido, ancho && ui.contenidoWeb]}>
          {!!titulo && (ancho || principal) && <Text accessibilityRole="header" style={ui.titulo}>{titulo}</Text>}
          {contenido}
        </ScrollView> : <View style={[ui.contenido, ancho && ui.contenidoWeb, {
          flex: 1,
          minHeight: 0
        }]}>
          {!!titulo && (ancho || principal) && <Text style={ui.titulo}>{titulo}</Text>}
          {contenido}
        </View>}
        {(!privado || usuario) && pie && <View style={{
          padding: 18,
          gap: 8
        }}>{pie}</View>}
        {!ancho && principal && usuario && <View style={ui.inferior}>
          {enlaces.slice(0, 2).map(e => <Pressable key={e.titulo} style={ui.tab} onPress={() => ir(e.ruta)}>
            <IconoFindIt nombre={e.icono} color={activo === e.titulo ? tema.verde : tema.secundario} tamano={22}/>
            <Text style={{
              fontSize: 11,
              color: tema.texto
            }}>{e.titulo}</Text>
          </Pressable>)}
          <Boton texto="+ Publicar" onPress={() => ir('/publicar')} />
          <Pressable style={ui.tab} onPress={() => ir('/mensajes')}>
            <View><IconoFindIt nombre="message" color={activo === 'Mensajes' ? tema.verde : tema.secundario} tamano={22}/>{noLeidos > 0 && <View style={ui.contadorFlotante}><Contador total={noLeidos} /></View>}</View>
            <Text style={{
              fontSize: 11,
              color: tema.texto
            }}>Mensajes</Text>
          </Pressable>
        </View>}
      </View>
    </View>
  </SafeAreaView>;
}
export const ui = StyleSheet.create({
  pantalla: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    backgroundColor: tema.fondo
  },
  lateral: {
    width: 246,
    flexShrink: 0,
    backgroundColor: tema.panel,
    borderRightWidth: 1,
    borderColor: tema.borde,
    padding: 16,
    gap: 12
  },
  marcaLateral: {height:60,justifyContent:'center',alignItems:'flex-start',paddingHorizontal:12,flexShrink:0},
  navLateral: {height:48,justifyContent:'flex-start',alignItems:'center',flexDirection:'row',flexShrink:0},
  nav: {
    padding: 12,
    borderRadius: 10
  },
  navTexto: {
    color: tema.texto,
    fontSize: 14,
    fontWeight: '600'
  },
  activo: {
    backgroundColor: tema.encontrado
  },
  cabecera: {
    paddingHorizontal: 20,
    minHeight: 74,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
    justifyContent: 'space-between'
  },
  cabeceraWeb: {
    backgroundColor: tema.panel,
    borderBottomWidth: 1,
    borderColor: tema.borde,
    minHeight: 70,
    paddingHorizontal: 32
  },
  contenido: {
    width: '100%',
    padding: 20,
    gap: 16
  },
  contenidoWeb: {
    padding: 34,
    maxWidth: 1500,
    width: '100%',
    alignSelf: 'center'
  },
  titulo: {
    fontSize: 27,
    fontWeight: '800',
    color: tema.texto,
    letterSpacing: -.5
  },
  negrita: {
    fontSize: 15,
    fontWeight: '700',
    color: tema.texto
  },
  muted: {
    color: tema.secundario,
    fontSize: 13,
    lineHeight: 19
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  tarjeta: {
    backgroundColor: tema.panel,
    borderWidth: 1,
    borderColor: tema.borde,
    borderRadius: 16,
    padding: 16,
    gap: 12
  },
  entrada: {
    backgroundColor: tema.panel,
    borderColor: tema.borde,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 48,
    color: tema.texto,
    fontSize: 14
  },
  boton: {
    backgroundColor: tema.verde,
    borderRadius: 11,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  alterno: {
    backgroundColor: tema.fondo,
    borderWidth: 1,
    borderColor: tema.borde
  },
  botonTexto: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center'
  },
  redondo: {
    width: 42,
    height: 42,
    flexShrink: 0,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: tema.borde,
    backgroundColor: tema.panel,
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 20,
    backgroundColor: tema.verde,
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarTexto: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 17
  },
  menu: {
    position: 'absolute',
    top: 70,
    right: 18,
    zIndex: 30,
    elevation: 8,
    backgroundColor: tema.panel,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: tema.borde,
    padding: 14,
    width: 235,
    gap: 4
  },
  inferior: {
    backgroundColor: tema.panel,
    borderTopWidth: 1,
    borderColor: tema.borde,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
    flexShrink: 0
  },
  tab: {
    alignItems: 'center',
    flex: 1,
    gap: 2
  },
  error: {
    color: tema.error,
    fontSize: 13
  },
  etiqueta: {
    fontSize: 13,
    fontWeight: '700',
    color: tema.texto
  },
  dosColumnas: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24
  },
  contador: { backgroundColor: tema.terracota, borderRadius: 12, minWidth: 19, minHeight: 19, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  contadorTexto: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  contadorFlotante: { position: 'absolute', top: -6, right: -8, zIndex: 3 },
  badge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start'
  },
  badgeTexto: {
    fontSize: 12,
    fontWeight: '700'
  }
});
