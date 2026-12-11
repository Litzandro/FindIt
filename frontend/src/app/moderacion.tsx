import { protegerRutaWeb } from '@/features/auth/ui/proteger-ruta-web';
import { useCallback,useEffect,useState } from 'react';
import { router } from 'expo-router';
import { View } from '@/components/ui/modo-visual';
import { Text } from '@/components/ui/inter-text';
import { Boton,Carga,Marco,ui } from '@/features/casos/ui/Marco';
import { useAuth } from '@/features/auth/auth-context';
import { getSupabaseClient } from '@/lib/supabase';
type Reporte={id:string;post_id:string|null;person_id:string|null;reason:string;status:string;created_at:string};
function Moderacion(){const {usuario}=useAuth();const permitido=usuario?.app_metadata?.findit_moderator===true;const [datos,setDatos]=useState<Reporte[]>([]);const [cargando,setCargando]=useState(true);const [aviso,setAviso]=useState('');const cargar=useCallback(async()=>{if(!permitido)return;const r=await getSupabaseClient().from('reports').select('*').order('created_at',{ascending:false});if(r.error)setAviso(r.error.message);else setDatos(r.data);setCargando(false);},[permitido]);useEffect(()=>{void cargar();},[cargar]);async function cambiar(id:string,status:string){const r=await getSupabaseClient().from('reports').update({status}).eq('id',id);if(r.error)setAviso(r.error.message);else await cargar();}return <Marco titulo="Moderación" volver="/configuracion">{!permitido?<Text style={ui.muted}>Acceso exclusivo de moderadores.</Text>:cargando?<Carga/>:<>{datos.map(r=><View key={r.id} style={ui.tarjeta}><Text style={ui.negrita}>{r.post_id?'Reporte de publicación':'Reporte de usuario'} · {r.status==='pending'?'Pendiente':r.status==='reviewed'?'Revisado':'Descartado'}</Text><Text style={ui.muted}>{r.reason}</Text><Text style={ui.muted}>{new Date(r.created_at).toLocaleString()}</Text><Boton alterno texto="Ver elemento" onPress={()=>r.post_id?router.push({pathname:'/detalle',params:{id:r.post_id}}):router.push({pathname:'/perfil-publico',params:{id:r.person_id??''}})}/>{r.status==='pending'&&<><Boton texto="Marcar revisado" onPress={()=>void cambiar(r.id,'reviewed')}/><Boton alterno texto="Descartar" onPress={()=>void cambiar(r.id,'dismissed')}/></>}</View>)}{!datos.length&&<Text style={ui.muted}>Sin reportes.</Text>}</>}{!!aviso&&<Text style={ui.error}>{aviso}</Text>}</Marco>;}

export default protegerRutaWeb(Moderacion);
