import { protegerRutaWeb } from '@/features/auth/ui/proteger-ruta-web';
import Mensajes from '@/features/casos/ui/Mensajes';
function Chat(){return <Mensajes soloChat/>;}

export default protegerRutaWeb(Chat);
