import Cuenta from '@/features/auth/ui/Cuenta';
import Perfil from '@/features/casos/ui/Perfil';
import { EsperarSesion } from '@/features/auth/ui/proteger-ruta-web';
import { useAuth } from '@/features/auth/auth-context';
export default function CuentaScreen() {
  const {
    usuario, cargando
  } = useAuth();
  if(cargando) return <EsperarSesion/>;
  return usuario ? <Perfil /> : <Cuenta />;
}
