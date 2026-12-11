import { getSupabaseClient } from '@/lib/supabase';

export async function subirImagen(usuario: string, base64: string, mime = 'image/jpeg', bucket = 'findit-images') {
  if (!['image/jpeg','image/png','image/webp'].includes(mime)) throw new Error('Selecciona una imagen JPG, PNG o WebP.');
  const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const limpio = base64.replace(/=+$/, '');
  const bytes = new Uint8Array(Math.floor(limpio.length * 6 / 8));
  let acumulado = 0, bits = 0, posicion = 0;
  for (const c of limpio) {
    const valor = caracteres.indexOf(c);
    if (valor < 0) throw new Error('Imagen no válida.');
    acumulado = (acumulado << 6) | valor; bits += 6;
    if (bits >= 8) { bits -= 8; bytes[posicion++] = (acumulado >> bits) & 255; }
  }
  if (bytes.length > 10 * 1024 * 1024) throw new Error('La imagen supera 10 MB.');
  const supabase = getSupabaseClient();
  const ruta = `${usuario}/${Date.now()}-${Math.random().toString(36).slice(2)}.${mime.split('/')[1]}`;
  const { error } = await supabase.storage.from(bucket).upload(ruta, bytes.buffer, { contentType: mime });
  if (error) throw error;
  return { ruta, url: supabase.storage.from(bucket).getPublicUrl(ruta).data.publicUrl };
}
