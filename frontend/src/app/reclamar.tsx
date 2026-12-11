import { protegerRutaWeb } from '@/features/auth/ui/proteger-ruta-web';
import Detalle from '@/features/casos/ui/Detalle';
function Reclamar(){return <Detalle reclamar/>;}

export default protegerRutaWeb(Reclamar);
