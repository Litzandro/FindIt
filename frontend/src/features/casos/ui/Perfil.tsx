import { Pressable, View } from '@/components/ui/modo-visual';
import { useModoVisual } from '@/components/ui/modo-visual';
import { Text, TextInput } from '@/components/ui/inter-text';
import { useAuth } from '@/features/auth/auth-context';
import { usePublicaciones } from '@/features/objetos/publicaciones';
import { subirImagen } from '@/features/objetos/imagenes';
import { getSupabaseClient } from '@/lib/supabase';
import { tema } from '@/features/inicio/ui/tema-findit';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Image } from 'react-native';
import { Boton, Carga, Marco, ui, useAncho } from './Marco';
import { useCasos } from '../use-casos';
function Avatar({
  nombre,
  foto
}: {
  nombre: string;
  foto?: string | null;
}) {
  return <View style={[ui.avatar, {
    width: 90,
    height: 90,
    borderRadius: 45,
    overflow: 'hidden'
  }]}>{foto ? <Image source={{
    uri: foto
  }} style={{
    width: '100%',
    height: '100%'
  }} /> : <Text style={[ui.avatarTexto, {
    fontSize: 38
  }]}>{nombre.trim()[0]?.toUpperCase() || 'F'}</Text>}</View>;
}
export default function Perfil() {
  const {
    oscuro,
    alternar
  } = useModoVisual();
  const {
    usuario,
    perfil,
    cargandoPerfil,
    errorPerfil,
    cerrarSesion
  } = useAuth();
  const {
    objetos,
    cargando
  } = usePublicaciones();
  const {
    solicitudes,
    cargando: cargandoCasos,
    error
  } = useCasos();
  const ancho = useAncho();
  const [aviso, setAviso] = useState('');
  const propios = objetos.filter(o => o.ownerId === usuario?.id);
  return <Marco titulo="Mi perfil" volver="/">{cargando || cargandoPerfil || cargandoCasos ? <Carga /> : <View style={ancho ? ui.dosColumnas : {
    gap: 16
  }}>
    <View style={[{
      ...(ancho ? { flex: 1, minWidth: 0 } : { width: '100%' }),
      alignItems: 'center',
      gap: 10
    }, ancho && ui.tarjeta]}>
      <Avatar nombre={perfil?.display_name || usuario?.email || 'F'} foto={perfil?.avatar_url} />
      <Text style={[ui.titulo, { textAlign: 'center' }]}>{perfil?.display_name || 'Tu nombre'}</Text>
      <Text style={[ui.muted, { textAlign: 'center' }]}>{usuario?.email}</Text>
      <View style={{
        flexDirection: 'row',
        gap: 8,
        width: '100%'
      }}>{[[propios.length, 'Publicados'], [propios.filter(o => o.estado === 'resolved').length, 'Recuperados'], [solicitudes.filter(s => s.claimant_id === usuario?.id).length, 'Solicitudes']].map(([n, t]) => <View key={t} style={[ui.tarjeta, {
        flex: 1,
        minWidth: 0,
        padding: 10,
        alignItems: 'center'
      }]}>
        <Text style={{
          color: tema.verde,
          fontSize: 25,
          fontWeight: '800'
        }}>{n}</Text>
        <Text style={[ui.muted, {
          fontSize: 11,
          textAlign: 'center'
        }]}>{t}</Text>
      </View>)}</View>
    </View>
    <View style={{
      ...(ancho ? { flex: 2, minWidth: 0 } : { width: '100%' }),
      gap: 12
    }}>
      <View style={ui.tarjeta}>
        {(['Editar perfil', 'Notificaciones', 'Ayuda', 'Configuración'] as const).map((t, i) => <Pressable key={t} style={{
          paddingVertical: 12,
          flexDirection: 'row',
          justifyContent: 'space-between'
        }} onPress={() => router.push((['/editar-perfil', '/notificaciones', '/ayuda', '/configuracion'] as const)[i])}>
          <Text style={ui.negrita}>{t}</Text>
          <Text style={ui.muted}>›</Text>
        </Pressable>)}
        <Pressable accessibilityRole="switch" accessibilityState={{
          checked: oscuro
        }} onPress={alternar} style={{
          paddingVertical: 12,
          flexDirection: 'row',
          justifyContent: 'space-between'
        }}>
          <Text style={ui.negrita}>Modo oscuro</Text>
          <Text style={ui.muted}>{oscuro ? '●' : '○'}</Text>
        </Pressable>
      </View>
      <Boton texto="Cerrar sesión" alterno onPress={() => void cerrarSesion().then(() => router.replace('/')).catch(() => setAviso('No se pudo cerrar sesión.'))} />
      {!!(aviso || error || errorPerfil) && <Text style={ui.error}>{aviso || error || errorPerfil}</Text>}
    </View>
  </View>}</Marco>;
}
export function EditarPerfil() {
  const {
    usuario,
    perfil,
    cargandoPerfil,
    recargarPerfil
  } = useAuth();
  const ancho = useAncho();
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [comunidad, setComunidad] = useState('');
  const [foto, setFoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  useEffect(() => {
    setNombre(perfil?.display_name || '');
    setCorreo(usuario?.email || '');
    setTelefono(perfil?.phone || '');
    setComunidad(perfil?.community || '');
    setFoto(null);
  }, [perfil, usuario?.email]);
  async function elegir() {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: .7,
        base64: true
      });
      if (!r.canceled) setFoto(r.assets[0]);
    } catch {
      setError('No se pudo abrir la galería.');
    }
  }
  async function guardar() {
    if (!usuario || ocupado) return;
    setError('');
    setAviso('');
    if (nombre.trim().length < 2 || !correo.includes('@')) {
      setError('Escribe un nombre y correo válidos.');
      return;
    }
    setOcupado(true);
    try {
      const db = getSupabaseClient();
      const imagen = foto?.base64 ? await subirImagen(usuario.id, foto.base64, 'image/jpeg') : undefined;
      const {
        error: e
      } = await db.from('profiles').update({
        display_name: nombre.trim(),
        phone: telefono.trim(),
        community: comunidad.trim(),
        ...(imagen ? {
          avatar_url: imagen.url
        } : {})
      }).eq('id', usuario.id);
      if (e) {
        if (imagen) await db.storage.from('findit-images').remove([imagen.ruta]);
        throw e;
      }
      if (correo.trim() !== usuario.email) {
        const {
          error: f
        } = await db.auth.updateUser({
          email: correo.trim()
        });
        if (f) throw f;
        setAviso('Confirma el cambio de correo desde el mensaje que te envía Supabase.');
      } else {
        router.replace('/mi-perfil');
      }
      recargarPerfil();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron guardar los cambios.');
    } finally {
      setOcupado(false);
    }
  }
  const campo = (t: string, v: string, f: (s: string) => void, opciones: {
    secreto?: boolean;
    max?: number;
    placeholder?: string;
  } = {}) => <View style={{
    ...(ancho ? { flex: 1, minWidth: 0 } : { width: '100%' }),
    gap: 6
  }}>
      <Text style={ui.etiqueta}>{t}</Text>
      <TextInput style={ui.entrada} value={v} onChangeText={f} secureTextEntry={opciones.secreto} maxLength={opciones.max} placeholder={opciones.placeholder || t} autoCapitalize={opciones.secreto ? 'none' : 'sentences'} />
    </View>;
  const botones = <>
    <Boton texto={ocupado ? 'Guardando…' : 'Guardar cambios'} disabled={ocupado} onPress={() => void guardar()} />
    <Boton texto="Cancelar" alterno onPress={() => router.replace('/mi-perfil')} />
  </>;
  return <Marco titulo="Editar perfil" volver="/mi-perfil" pie={!ancho && !cargandoPerfil ? botones : undefined}>{cargandoPerfil ? <Carga /> : <View style={[{
    gap: 16,
    maxWidth: 850,
    width: '100%'
  }, ancho && ui.tarjeta]}>
    <View style={ui.fila}>
      <Avatar nombre={nombre} foto={foto?.uri || perfil?.avatar_url} />
      <Boton texto="Cambiar foto" alterno onPress={() => void elegir()} />
    </View>
    <View style={ancho ? ui.dosColumnas : {
      gap: 12
    }}>
      {campo('Nombre completo', nombre, setNombre, {
        max: 80
      })}
      {campo('Correo electrónico', correo, setCorreo)}
    </View>
    <View style={ancho ? ui.dosColumnas : {
      gap: 12
    }}>
      {campo('Teléfono', telefono, setTelefono, {
        max: 40,
        placeholder: 'Opcional'
      })}
      {campo('Universidad o comunidad', comunidad, setComunidad, {
        max: 120,
        placeholder: 'Opcional'
      })}
    </View>
    {!!error && <Text style={ui.error}>{error}</Text>}
    {!!aviso && <Text style={ui.muted}>{aviso}</Text>}
    {ancho && <View style={ui.fila}>{botones}</View>}
  </View>}</Marco>;
}
