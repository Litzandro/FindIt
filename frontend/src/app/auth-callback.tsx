import { Text, TextInput } from '@/components/ui/inter-text';
import { View } from '@/components/ui/modo-visual';
import { Boton, Carga, Marco, ui } from '@/features/casos/ui/Marco';
import { intercambiarCodigo } from '@/features/auth/enlaces';
import { getSupabaseClient } from '@/lib/supabase';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

export default function AuthCallback() {
  const { code, recovery, error_description } = useLocalSearchParams<{ code?: string; recovery?: string; error_description?: string }>();
  const [listo, setListo] = useState(false);
  const [error, setError] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [guardando, setGuardando] = useState(false);
  useEffect(() => {
    let activo = true;
    if (!code) { setError(error_description || 'El enlace no es válido o ha expirado.'); return; }
    void intercambiarCodigo(code).then(() => { if (!activo) return; if (recovery === '1') setListo(true); else router.replace('/'); }).catch(() => { if (activo) setError('No se pudo validar el enlace. Solicita uno nuevo y ábrelo en el mismo dispositivo.'); });
    return () => { activo = false; };
  }, [code, recovery, error_description]);
  async function guardar() {
    if (guardando) return;
    if (nueva.length < 8 || nueva !== confirmacion) { setError('Usa al menos 8 caracteres y confirma la contraseña.'); return; }
    setGuardando(true); setError('');
    try { const { error: fallo } = await getSupabaseClient().auth.updateUser({ password: nueva }); if (fallo) throw fallo; router.replace('/'); }
    catch { setError('No se pudo cambiar la contraseña.'); }
    finally { setGuardando(false); }
  }
  return <Marco titulo={recovery === '1' ? 'Nueva contraseña' : 'Verificando cuenta'} privado={false} volver="/cuenta">
    {!listo && !error ? <Carga /> : <View style={[ui.tarjeta,{maxWidth:480}]}>
      {!!error && <Text style={ui.error}>{error}</Text>}
      {listo ? <><Text style={ui.etiqueta}>Nueva contraseña</Text><TextInput secureTextEntry style={ui.entrada} value={nueva} onChangeText={setNueva}/><Text style={ui.etiqueta}>Confirmar contraseña</Text><TextInput secureTextEntry style={ui.entrada} value={confirmacion} onChangeText={setConfirmacion}/><Boton texto="Cambiar contraseña" disabled={guardando} onPress={()=>void guardar()}/></> : <Boton texto="Volver a iniciar sesión" onPress={()=>router.replace('/cuenta')}/>}
    </View>}
  </Marco>;
}
