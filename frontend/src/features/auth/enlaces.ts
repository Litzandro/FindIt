import * as Linking from 'expo-linking';
import { getSupabaseClient } from '@/lib/supabase';

export function urlAutenticacion(recuperar = false) {
  return Linking.createURL('auth-callback', recuperar ? { queryParams: { recovery: '1' } } : undefined);
}

// Una devolución puede llegar desde el navegador y desde Expo Router al mismo tiempo.
const intercambios = new Map<string, Promise<void>>();
export function intercambiarCodigo(code: string) {
  const anterior = intercambios.get(code);
  if (anterior) return anterior;
  const proceso = getSupabaseClient().auth.exchangeCodeForSession(code).then(({ error }) => { if (error) throw error; });
  intercambios.set(code, proceso);
  return proceso;
}
