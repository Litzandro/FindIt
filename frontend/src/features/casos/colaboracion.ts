import { getSupabaseClient } from '@/lib/supabase';
import * as ImagePicker from 'expo-image-picker';
import { subirImagen } from '@/features/objetos/imagenes';
export function errorTexto(e:unknown){return typeof e==='object' && e!==null && 'message' in e ? String(e.message) : 'No se pudo completar la acción.';}
export async function rpc(nombre:string,args:Record<string,unknown>){const {data,error}=await getSupabaseClient().rpc(nombre,args);if(error)throw error;return data;}
export async function elegirImagen(usuario:string,privada=true){
 const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],base64:true,quality:.8});
 if(r.canceled)return undefined;const a=r.assets[0];if(!a.base64)throw new Error('No se pudo leer la imagen.');
 return subirImagen(usuario,a.base64,'image/jpeg',privada?'findit-private':'findit-images');
}
export const estados:Record<string,string>={pending:'Pendiente',accepted:'Aceptada',rejected:'Rechazada',cancelled:'Cancelada',evidence_requested:'Requiere evidencia',completed:'Completada',proposed:'Propuesta',agreed:'Acordada'};
export function similitud(a:{titulo:string;categoria:string;lugar:string;zona:string;fechaSuceso:string},b:typeof a){
 const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const palabras=(s:string)=>norm(s).split(/\W+/).filter(x=>x.length>2);
 const x=palabras(a.titulo),y=palabras(b.titulo);const comunes=x.filter(w=>y.includes(w)).length;
 return (a.categoria===b.categoria?25:0)+(a.lugar===b.lugar?20:0)+(norm(a.zona)===norm(b.zona)&&a.zona?15:0)+(Math.abs(Date.parse(a.fechaSuceso)-Date.parse(b.fechaSuceso))<=7*86400000?10:0)+(comunes?Math.round(30*comunes/Math.max(x.length,y.length)):0);
}
