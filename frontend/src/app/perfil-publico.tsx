import { protegerRutaWeb } from '@/features/auth/ui/proteger-ruta-web';
import { useLocalSearchParams } from 'expo-router';
import { Marco } from '@/features/casos/ui/Marco';
import { PerfilAcciones } from '@/features/casos/ui/Colaboracion';
function PerfilPublico(){const {id}=useLocalSearchParams<{id:string}>();return <Marco titulo="Perfil de la comunidad">{id&&<PerfilAcciones persona={id}/>}</Marco>;}

export default protegerRutaWeb(PerfilPublico);
