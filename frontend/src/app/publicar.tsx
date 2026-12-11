import { protegerRutaWeb } from '@/features/auth/ui/proteger-ruta-web';
import { Pressable, View } from '@/components/ui/modo-visual';
import { Text, TextInput } from '@/components/ui/inter-text';
import { useEffect, useRef, useState } from 'react';
import { router,useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/features/auth/auth-context';
import { rpc,errorTexto } from '@/features/casos/colaboracion';
import { Boton } from '@/features/casos/ui/Marco';
import * as ImagePicker from 'expo-image-picker';
import { Image, Platform, StyleSheet, type TextInputProps } from 'react-native';

import { CATEGORIAS, LUGARES, fechaHoyLocal, fechaHoraHallazgo, validarPublicacion, type EntradaPublicacion } from '@/features/objetos/modelo';
import { usePublicaciones } from '@/features/objetos/publicaciones';
import { Marco, useAncho } from '@/features/casos/ui/Marco';
import { tema } from '@/features/inicio/ui/tema-findit';

type ErroresFormulario = Partial<Record<keyof EntradaPublicacion, string>>;

const ZONAS: Record<string, string[]> = {
  Universidad: ['Biblioteca', 'Cafetería', 'Edificio B', 'Parqueo'],
  'Mall Megaplaza': ['Zona de bancos', 'Zona de comida', 'Parqueo'],
};

function Campo({ etiqueta, error, style, ...props }: TextInputProps & { etiqueta: string; error?: string }) {
  return (
    <View style={styles.campo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <TextInput
        {...props}
        accessibilityLabel={etiqueta}
        placeholderTextColor="#697E77"
        style={[styles.entrada, props.multiline && styles.entradaMultilinea, error && styles.entradaError, style]}
      />
      {error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
    </View>
  );
}

function Opcion({ texto, seleccionada, onPress }: { texto: string; seleccionada: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: seleccionada }}
      onPress={onPress}
      style={({ pressed }) => [styles.opcion, seleccionada && styles.opcionSeleccionada, pressed && styles.presionado]}>
      <Text style={[styles.opcionTexto, seleccionada && styles.opcionTextoSeleccionado]}>{texto}</Text>
    </Pressable>
  );
}

function PublicarScreen() {
  const { agregarPublicacion, objetos } = usePublicaciones();
  const {usuario}=useAuth();
  const {editar,perdido}=useLocalSearchParams<{editar?:string;perdido?:string}>();
  const [listo,setListo]=useState(false);
  const [preview,setPreview]=useState(false);
  const inicializado=useRef('');
  const ancho = useAncho();
  const [fechaDeHoy, setFechaDeHoy] = useState(() => Platform.OS === 'web' ? '' : fechaHoyLocal());
  const [horaHallazgo, setHoraHallazgo] = useState('');
  const [formulario, setFormulario] = useState<EntradaPublicacion>(() => ({
    tipo: 'encontrado', titulo: '', categoria: '', lugar: LUGARES[0], zona: '',
    fechaSuceso: fechaDeHoy, descripcion: '',
  }));
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [errorFoto, setErrorFoto] = useState('');
  const [errorGeneral, setErrorGeneral] = useState('');
  const [seleccionandoFoto, setSeleccionandoFoto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const envioEnCurso = useRef(false);

  useEffect(() => {
    const actualizarHora = () => setHoraHallazgo(fechaHoraHallazgo());
    actualizarHora();
    const intervalo = setInterval(actualizarHora, 1000);
    // El día local puede diferir del día en que se generó el HTML estático.
    const hoy = fechaHoyLocal();
    setFechaDeHoy(hoy);
    setFormulario((actual) => actual.fechaSuceso ? actual : { ...actual, fechaSuceso: hoy });
    return () => clearInterval(intervalo);
  }, []);

  function actualizar<K extends keyof EntradaPublicacion>(campo: K, valor: EntradaPublicacion[K]) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }));
    setErrores((actuales) => ({ ...actuales, [campo]: undefined }));
    setErrorGeneral('');
  }

  const clave=`findit-draft-${usuario?.id??'guest'}`;
  const origen=objetos.find(x=>x.id===(editar??perdido));
  useEffect(()=>{const token=`${usuario?.id??''}:${editar??''}:${perdido??''}`;if(!usuario||inicializado.current===token)return;if((editar||perdido)&&!origen)return;inicializado.current=token;let activo=true;setListo(false);if(origen){setFormulario(editar?{...origen,fotosNuevas:[]}:{tipo:'encontrado',titulo:origen.titulo,categoria:origen.categoria,lugar:origen.lugar,zona:origen.zona,fechaSuceso:fechaHoyLocal(),descripcion:''});setListo(true);}else{void AsyncStorage.getItem(clave).then(v=>{if(activo&&v)setFormulario(JSON.parse(v));}).catch(()=>undefined).finally(()=>{if(activo)setListo(true);});}return()=>{activo=false;};},[usuario,editar,perdido,origen,clave]);
  useEffect(()=>{if(!listo||editar||perdido||!usuario)return;const timer=setTimeout(()=>{const {fotoBase64,fotoUri,fotoMime,fotosNuevas,...texto}=formulario;void AsyncStorage.setItem(clave,JSON.stringify(texto)).catch(()=>undefined);},500);return()=>clearTimeout(timer);},[formulario,listo,editar,perdido,usuario,clave]);
  async function seleccionarFoto(camara=false) {
    setErrorFoto('');setSeleccionandoFoto(true);
    try {if(camara&&Platform.OS!=='web'){const permiso=await ImagePicker.requestCameraPermissionsAsync();if(!permiso.granted)throw new Error('Permite el acceso a la cámara.');}
      const opciones:ImagePicker.ImagePickerOptions={mediaTypes:['images'],allowsMultipleSelection:!camara,quality:.8,base64:true,selectionLimit:5};
      const resultado=camara?await ImagePicker.launchCameraAsync({...opciones,allowsMultipleSelection:false}):await ImagePicker.launchImageLibraryAsync(opciones);
      if(resultado.canceled)return;
      const fotos=resultado.assets.filter(a=>a.base64&&(!a.fileSize||a.fileSize<=10*1024*1024)).map(a=>({uri:a.uri,base64:a.base64!,mime:'image/jpeg'}));
      if(!fotos.length)throw new Error('Selecciona imágenes válidas de hasta 10 MB.');
      setFormulario(actual=>{const [principal,...resto]=fotos;const adicionales=[...(actual.fotosNuevas??[]),...(actual.fotoUri?fotos:resto)].slice(0,Math.max(0,4-(actual.fotos?.length??0)));return {...actual,...(!actual.fotoUri?{fotoUri:principal.uri,fotoBase64:principal.base64,fotoMime:principal.mime}:{}),fotosNuevas:adicionales};});
    }catch(e){setErrorFoto(errorTexto(e));}finally{setSeleccionandoFoto(false);}
  }
  async function publicar() {
    if (envioEnCurso.current) return;
    const nuevosErrores = validarPublicacion(formulario);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      setErrorGeneral('Revisa los campos marcados antes de continuar.');
      return;
    }
    envioEnCurso.current = true;
    setEnviando(true);
    try {
      const id=await agregarPublicacion(formulario,editar);
      if(!editar&&!perdido)await AsyncStorage.removeItem(clave).catch(()=>undefined);
      if(perdido){try{await rpc('link_action',{p_lost:perdido,p_found:id,action:'propose'});}catch{router.replace({pathname:'/detalle',params:{id,vincular:perdido}});return;}}
      router.replace({pathname:'/detalle',params:{id}});
    } catch (error) {
      envioEnCurso.current = false;
      setEnviando(false);
      setErrorGeneral(error instanceof Error ? error.message : 'No pudimos añadir la publicación. Revisa los datos y vuelve a intentarlo.');
    }
  }

  const fotoPanel = (
    <View style={styles.campo}>
                <Text style={styles.etiqueta}>Fotos (hasta 5)</Text>
                {formulario.fotoUri ? (
                  <View style={styles.fotoContenedor}>
                    <Image
                      source={{ uri: formulario.fotoUri }}
                      accessibilityLabel="Vista previa de la foto del objeto"
                      resizeMode="cover"
                      style={styles.foto}
                      onError={() => {
                        setFormulario(actual => ({ ...actual, fotoUri: undefined, fotoBase64: undefined, fotoMime: undefined }));
                        setErrorFoto('No pudimos mostrar esa foto. Prueba con otra imagen.');
                      }}
                    />
                  </View>
                ) : (
                  <Pressable accessibilityRole="button" disabled={seleccionandoFoto} onPress={()=>void seleccionarFoto()} style={styles.anadirFoto}>
                    <Text accessible={false} style={styles.signoFoto}>+</Text>
                    <Text style={styles.anadirFotoTexto}>{seleccionandoFoto ? 'Abriendo fotos…' : 'Añadir foto'}</Text>
                    <Text style={styles.ayuda}>Selecciona una imagen de hasta 10 MB.</Text>
                  </Pressable>
                )}
                {formulario.fotoUri && (
                  <View style={styles.accionesFoto}>
                    <Pressable accessibilityRole="button" disabled={seleccionandoFoto} onPress={()=>void seleccionarFoto()} style={styles.botonTexto}>
                      <Text style={styles.enlace}>Añadir más fotos</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" onPress={() => { setFormulario(actual => ({ ...actual, fotoUri: undefined, fotoBase64: undefined, fotoMime: undefined })); setErrorFoto(''); }} style={styles.botonTexto}>
                      <Text style={styles.quitarTexto}>Quitar foto</Text>
                    </Pressable>
                  </View>
                )}
                {formulario.fotos?.map((url,i)=><View key={url}><Image source={{uri:url}} style={styles.foto}/><Boton alterno texto="Quitar foto" onPress={()=>setFormulario(x=>({...x,fotos:x.fotos?.filter((_,j)=>i!==j)}))}/></View>)}
                {formulario.fotosNuevas?.map((f,i)=><View key={f.uri+i}><Image source={{uri:f.uri}} style={styles.foto}/><Boton alterno texto="Quitar foto" onPress={()=>setFormulario(x=>({...x,fotosNuevas:x.fotosNuevas?.filter((_,j)=>i!==j)}))}/></View>)}
                {Platform.OS!=='web'&&<Boton alterno texto="Tomar foto" disabled={seleccionandoFoto} onPress={()=>void seleccionarFoto(true)}/>}
                {errorFoto !== ''  && <Text accessibilityLiveRegion="polite" style={styles.error}>{errorFoto}</Text>}
              </View>
  );
  return (
    <Marco titulo={editar?"Editar publicación":"Publicar objeto"} activo="Inicio">
      <View style={[styles.contenido, ancho && { maxWidth: 1050 }]}>
            {errorGeneral !== '' && <Text accessibilityRole="alert" style={styles.resumenError}>{errorGeneral}</Text>}

            <View style={{flexDirection:ancho?'row':'column',gap:20,alignItems:ancho?'flex-start':'stretch'}}>
            <View style={[styles.formulario,ancho?{flex:1,minWidth:0}:{width:'100%',backgroundColor:tema.fondo,borderWidth:0,padding:0}]}>
              <View style={styles.tipoFila}>
                <View style={styles.tipoOpcion}><Opcion texto="Encontré algo" seleccionada={formulario.tipo === 'encontrado'} onPress={() => {if(!editar&&!perdido)actualizar('tipo', 'encontrado');}} /></View>
                <View style={styles.tipoOpcion}><Opcion texto="Perdí algo" seleccionada={formulario.tipo === 'perdido'} onPress={() => {if(!editar&&!perdido)actualizar('tipo', 'perdido');}} /></View>
              </View>

              {!ancho && fotoPanel}

              <Campo etiqueta="¿Qué objeto es? *" placeholder="Ej.: Llaves con llavero rojo" value={formulario.titulo} onChangeText={(valor) => actualizar('titulo', valor)} maxLength={80} error={errores.titulo} />

              <View style={styles.campo}>
                <Text style={styles.etiqueta}>Categoría *</Text>
                <View style={styles.opciones}>
                  {CATEGORIAS.map((categoria) => <Opcion key={categoria} texto={categoria} seleccionada={formulario.categoria === categoria} onPress={() => actualizar('categoria', categoria)} />)}
                </View>
                {errores.categoria && <Text style={styles.error}>{errores.categoria}</Text>}
              </View>

              <View style={styles.campo}>
                <Text style={styles.etiqueta}>Lugar *</Text>
                <View style={styles.opciones}>
                  {LUGARES.map((lugar) => <Opcion key={lugar} texto={lugar} seleccionada={formulario.lugar === lugar} onPress={() => {
                    if (formulario.lugar !== lugar) {
                      actualizar('lugar', lugar);
                      actualizar('zona', '');
                    }
                  }} />)}
                </View>
                {errores.lugar && <Text style={styles.error}>{errores.lugar}</Text>}
              </View>

              <Campo etiqueta="Establecimiento o zona *" placeholder="Ej.: Cafetería, aula 12, parqueo…" value={formulario.zona} onChangeText={(valor) => actualizar('zona', valor)} maxLength={100} error={errores.zona} />
              <View style={styles.opciones}>
                {(ZONAS[formulario.lugar] ?? []).map((zona) => <Opcion key={zona} texto={zona} seleccionada={formulario.zona === zona} onPress={() => actualizar('zona', zona)} />)}
              </View>

              {formulario.tipo === 'encontrado' ? <>
                <Campo etiqueta="Fecha y hora de hallazgo" value={editar?origen?.horaSuceso??origen?.fecha??'':horaHallazgo} editable={false} selectTextOnFocus={false} style={{ opacity: .85 }} />
                <Text style={styles.ayuda}>Se registra automáticamente al publicar (hora de Honduras). No se puede modificar.</Text>
              </> : <><Campo
                etiqueta={formulario.tipo === 'perdido' ? 'Fecha de pérdida *' : 'Fecha de hallazgo *'}
                placeholder="AAAA-MM-DD"
                value={formulario.fechaSuceso}
                onChangeText={(valor) => actualizar('fechaSuceso', valor)}
                maxLength={10}
                autoCorrect={false}
                autoCapitalize="none"
                error={errores.fechaSuceso}
              />
              <Text style={styles.ayuda}>Formato: año-mes-día. Ejemplo: {fechaDeHoy || 'AAAA-MM-DD'}.</Text></>}

              <Campo etiqueta="Descripción (opcional)" placeholder="Describe el color, tamaño o dónde lo viste…" multiline value={formulario.descripcion} onChangeText={(valor) => actualizar('descripcion', valor)} maxLength={1000} error={errores.descripcion} />
              <Text style={styles.ayuda}>Usa una ubicación aproximada y reserva algún detalle del objeto para comprobar quién es su dueño.</Text>

              {preview&&<View style={styles.aviso}><Text style={styles.avisoTitulo}>Vista previa</Text><Text style={styles.avisoTexto}>{formulario.titulo} · {formulario.tipo}</Text><Text style={styles.avisoTexto}>{formulario.lugar} · {formulario.zona} · {formulario.categoria}</Text><Text style={styles.avisoTexto}>{formulario.descripcion}</Text></View>}
              <Boton alterno texto={preview?'Ocultar vista previa':'Vista previa'} onPress={()=>setPreview(!preview)}/>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: enviando, busy: enviando }}
                disabled={enviando||!listo||(!!editar&&origen?.ownerId!==usuario?.id)}
                onPress={publicar}
                style={({ pressed }) => [styles.publicarBoton, (pressed || enviando) && styles.presionado]}>
                <Text style={styles.publicarTexto}>{enviando ? 'Guardando…' : editar?'Guardar cambios':'Publicar'}</Text>
              </Pressable>
            </View>
            {ancho && <View style={{flex:0.8,backgroundColor:tema.panel,borderColor:tema.borde,borderWidth:1,borderRadius:16,padding:16}}>{fotoPanel}</View>}
            </View>
      </View>
    </Marco>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: tema.fondo },
  flex: { flex: 1 },
  cabecera: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#DBE5E1' },
  cabeceraInterior: { width: '100%', maxWidth: 820, alignSelf: 'center', paddingHorizontal: 20, minHeight: 82, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  marca: { color: tema.verde, fontSize: 30, fontWeight: '800', letterSpacing: -1 },
  volver: { minHeight: 44, justifyContent: 'center', paddingVertical: 10 },
  enlace: { color: tema.verde, fontSize: 14, fontWeight: '700' },
  scroll: { paddingHorizontal: 20, paddingTop: 30, paddingBottom: 40 },
  contenido: { width: '100%', maxWidth: 780, alignSelf: 'center', gap: 16 },
  titulo: { color: '#172825', fontSize: 32, fontWeight: '700', letterSpacing: -0.7 },
  subtitulo: { color: '#596C67', fontSize: 16, lineHeight: 24 },
  aviso: { backgroundColor: tema.verdeClaro, borderRadius: 14, padding: 16, gap: 6 },
  avisoTitulo: { color: '#075C4C', fontSize: 14, fontWeight: '700' },
  avisoTexto: { color: '#315F52', fontSize: 14, lineHeight: 21 },
  formulario: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DBE5E1', borderRadius: 20, padding: 20, gap: 20 },
  tipoFila: { flexDirection: 'row', gap: 8 },
  tipoOpcion: { flex: 1 },
  campo: { gap: 10 },
  etiqueta: { color: '#172825', fontSize: 16, fontWeight: '600' },
  entrada: { minHeight: 54, borderWidth: 1, borderColor: '#B7CBC3', borderRadius: 13, paddingHorizontal: 15, paddingVertical: 13, fontSize: 16, color: '#172825', backgroundColor: '#FFFFFF' },
  entradaMultilinea: { minHeight: 130, textAlignVertical: 'top' },
  entradaError: { borderColor: '#B42318' },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opcion: { minHeight: 44, borderWidth: 1, borderColor: '#DBE5E1', borderRadius: 24, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  opcionSeleccionada: { backgroundColor: tema.verde, borderColor: '#0D7F6B' },
  opcionTexto: { color: '#172825', fontSize: 14, fontWeight: '600' },
  opcionTextoSeleccionado: { color: '#FFFFFF' },
  presionado: { opacity: 0.7 },
  anadirFoto: { minHeight: 158, borderWidth: 2, borderColor: '#A5BEB4', borderStyle: 'dashed', borderRadius: 16, justifyContent: 'center', alignItems: 'center', padding: 16, gap: 8 },
  signoFoto: { color: tema.verde, fontSize: 32 },
  anadirFotoTexto: { color: tema.verde, fontSize: 18, fontWeight: '700' },
  ayuda: { color: '#596C67', fontSize: 13, lineHeight: 20 },
  fotoContenedor: { borderRadius: 14, overflow: 'hidden', backgroundColor: tema.verdeClaro },
  foto: { width: '100%', aspectRatio: 1.5 },
  accionesFoto: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  botonTexto: { minHeight: 44, paddingVertical: 12, justifyContent: 'center' },
  quitarTexto: { color: '#B42318', fontSize: 14, fontWeight: '600' },
  error: { color: '#B42318', fontSize: 13, lineHeight: 20 },
  resumenError: { color: '#B42318', backgroundColor: '#FFF0EC', borderRadius: 12, padding: 14, fontSize: 14, lineHeight: 22 },
  publicarBoton: { minHeight: 54, backgroundColor: tema.verde, borderRadius: 15, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16, marginTop: 4 },
  publicarTexto: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
});

export default protegerRutaWeb(PublicarScreen);
