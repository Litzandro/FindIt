import { useState } from 'react';
import { Modal } from 'react-native';
import { Pressable, ScrollView, View } from '@/components/ui/modo-visual';
import { Text, TextInput } from '@/components/ui/inter-text';
import IconoFindIt from '@/components/ui/icono-findit';
import { tema } from '@/features/inicio/ui/tema-findit';
import { LUGARES } from '@/features/objetos/modelo';
import { Boton, ui } from './Marco';

export const zonaEntrega = 'America/Tegucigalpa';
const dos = (n:number) => String(n).padStart(2,'0');
export function partesEntrega(fecha:Date) {
  const p = new Intl.DateTimeFormat('en-CA',{timeZone:zonaEntrega,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(fecha);
  const get=(k:string)=>p.find(x=>x.type===k)?.value??'';
  return { fecha:`${get('year')}-${get('month')}-${get('day')}`, hora:get('hour'), minuto:get('minute') };
}
export function momentoEntrega(fecha:string,hora:string,minuto:string) {
  return new Date(`${fecha}T${hora}:${minuto}:00-06:00`);
}
export function leerLugar(lugar:string) {
  const coincidencia=LUGARES.find(x=>lugar.startsWith(`${x} · `));
  return coincidencia?{lugar:coincidencia,punto:lugar.slice(coincidencia.length+3)}:{lugar:'Otros lugares',punto:lugar};
}
export type FormEntrega={lugar:string;punto:string;fecha:string;hora:string;minuto:string};
export const formularioVacio=():FormEntrega=>({lugar:'',punto:'',fecha:'',hora:'',minuto:''});
export function lugarEntrega(f:FormEntrega){return `${f.lugar} · ${f.punto.trim()}`;}
export function validoEntrega(f:FormEntrega){return LUGARES.some(x=>x===f.lugar)&&f.punto.trim().length>=3&&lugarEntrega(f).length<=200&&!!f.fecha&&!!f.hora&&!!f.minuto&&momentoEntrega(f.fecha,f.hora,f.minuto).getTime()>Date.now();}

function Campo({etiqueta,valor,onPress,calendario=false}:{etiqueta:string;valor:string;onPress:()=>void;calendario?:boolean}){
  return <View style={{gap:6,flex:1,minWidth:0}}><Text style={ui.etiqueta}>{etiqueta}</Text><Pressable accessibilityRole="button" accessibilityLabel={`${etiqueta}: ${valor}`} onPress={onPress} style={[ui.entrada,ui.fila,{justifyContent:'space-between'}]}><Text style={{color:tema.texto,flex:1,fontSize:14}}>{valor}</Text><IconoFindIt nombre={calendario?'calendar':'chevron-down'} color={tema.secundario}/></Pressable></View>;
}
export default function SelectorEntrega({form,onChange}:{form:FormEntrega;onChange:(f:FormEntrega)=>void}){
  const [abierto,setAbierto]=useState<'lugar'|'fecha'|'hora'|'minuto'|null>(null);
  const hoy=partesEntrega(new Date()).fecha;
  const [mes,setMes]=useState(hoy.slice(0,7));
  const [year,month]=mes.split('-').map(Number);
  const primero=new Date(Date.UTC(year,month-1,1));
  const inicio=(primero.getUTCDay()+6)%7;
  const dias=new Date(Date.UTC(year,month,0)).getUTCDate();
  function cambiar(k:keyof FormEntrega,v:string){onChange({...form,[k]:v});setAbierto(null);}
  function mover(n:number){const d=new Date(Date.UTC(year,month-1+n,1));setMes(`${d.getUTCFullYear()}-${dos(d.getUTCMonth()+1)}`);}
  const opciones=abierto==='lugar'?[...LUGARES]:abierto==='hora'?Array.from({length:24},(_,i)=>dos(i)):Array.from({length:60},(_,i)=>dos(i));
  const titulos={lugar:'Seleccionar lugar',fecha:'Seleccionar fecha',hora:'Seleccionar hora',minuto:'Seleccionar minutos'};
  return <View style={{gap:14}}>
    <Campo etiqueta="Lugar público" valor={form.lugar||'Selecciona un lugar'} onPress={()=>setAbierto('lugar')}/>
    <View style={{gap:6}}><Text style={ui.etiqueta}>Punto específico de encuentro</Text><TextInput accessibilityLabel="Punto específico de encuentro" style={ui.entrada} placeholder="Ej. Entrada principal o recepción" value={form.punto} maxLength={170} onChangeText={punto=>onChange({...form,punto})}/><Text style={ui.muted}>Indica una referencia pública que ambas personas puedan localizar.</Text></View>
    <Campo etiqueta="Fecha" valor={form.fecha?new Date(`${form.fecha}T12:00:00-06:00`).toLocaleDateString('es-HN',{timeZone:zonaEntrega,dateStyle:'long'}):'Selecciona una fecha'} calendario onPress={()=>{setMes((form.fecha>=hoy?form.fecha:hoy).slice(0,7));setAbierto('fecha');}}/>
    <View style={{flexDirection:'row',gap:12}}><Campo etiqueta="Hora (24 h)" valor={form.hora||'HH'} onPress={()=>setAbierto('hora')}/><Campo etiqueta="Minutos" valor={form.minuto||'MM'} onPress={()=>setAbierto('minuto')}/></View>
    <Text style={ui.muted}>Horario de Honduras (UTC−6). El encuentro debe estar en el futuro.</Text>
    {!!form.fecha&&!!form.hora&&!!form.minuto&&momentoEntrega(form.fecha,form.hora,form.minuto).getTime()<=Date.now()&&<Text style={ui.error}>Selecciona una fecha y hora futuras.</Text>}
    <Modal transparent visible={abierto!==null} animationType="fade" onRequestClose={()=>setAbierto(null)}>
      <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.48)',justifyContent:'center',alignItems:'center',padding:16}}>
        <Pressable accessibilityLabel="Cerrar selector" onPress={()=>setAbierto(null)} style={{position:'absolute',top:0,bottom:0,left:0,right:0}}/>
        <View accessibilityViewIsModal style={[ui.tarjeta,{width:'100%',maxWidth:400,maxHeight:'85%'}]}>
          <View style={[ui.fila,{justifyContent:'space-between'}]}><Text style={ui.negrita}>{abierto?titulos[abierto]:''}</Text><Pressable accessibilityRole="button" accessibilityLabel="Cerrar" style={ui.redondo} onPress={()=>setAbierto(null)}><IconoFindIt nombre="close"/></Pressable></View>
          {abierto==='fecha'?<>
            <View style={[ui.fila,{justifyContent:'space-between'}]}><Pressable accessibilityRole="button" accessibilityLabel="Mes anterior" disabled={mes<=hoy.slice(0,7)} onPress={()=>mover(-1)} style={[ui.redondo,{opacity:mes<=hoy.slice(0,7)?.35:1}]}><IconoFindIt nombre="chevron-left"/></Pressable><Text style={ui.negrita}>{primero.toLocaleDateString('es-HN',{month:'long',year:'numeric',timeZone:'UTC'})}</Text><Pressable accessibilityRole="button" accessibilityLabel="Mes siguiente" onPress={()=>mover(1)} style={ui.redondo}><IconoFindIt nombre="arrow-right"/></Pressable></View>
            <View style={{flexDirection:'row'}}>{['L','M','M','J','V','S','D'].map((d,i)=><Text key={i} style={[ui.muted,{flex:1,textAlign:'center'}]}>{d}</Text>)}</View>
            {Array.from({length:Math.ceil((inicio+dias)/7)},(_,semana)=><View key={semana} style={{flexDirection:'row'}}>{Array.from({length:7},(_,i)=>{const dia=semana*7+i-inicio+1;const f=`${mes}-${dos(dia)}`;const visible=dia>0&&dia<=dias;const disabled=f<hoy;return <View key={i} style={{flex:1,padding:2}}>{visible&&<Pressable accessibilityRole="button" accessibilityLabel={f} accessibilityState={{selected:form.fecha===f,disabled}} disabled={disabled} onPress={()=>cambiar('fecha',f)} style={{minHeight:40,justifyContent:'center',alignItems:'center',borderRadius:9,backgroundColor:form.fecha===f?tema.verde:tema.fondo,opacity:disabled?.35:1}}><Text style={{color:form.fecha===f?'#fff':tema.texto,fontWeight:'600'}}>{dia}</Text></Pressable>}</View>;})}</View>)}
          </>:abierto&&<ScrollView style={{maxHeight:300,flexGrow:0}} contentContainerStyle={{gap:5}}>{opciones.map(v=><Pressable key={v} accessibilityRole="button" accessibilityState={{selected:form[abierto]===v}} onPress={()=>cambiar(abierto,v)} style={[ui.entrada,{backgroundColor:form[abierto]===v?tema.verdeClaro:tema.panel}]}><Text style={{color:tema.texto}}>{v}</Text></Pressable>)}</ScrollView>}
          <Boton alterno texto="Cancelar" onPress={()=>setAbierto(null)}/>
        </View>
      </View>
    </Modal>
  </View>;
}
