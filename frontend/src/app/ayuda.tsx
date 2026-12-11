import { protegerRutaWeb } from '@/features/auth/ui/proteger-ruta-web';
import { View } from '@/components/ui/modo-visual';
import { Text } from '@/components/ui/inter-text';
import { Marco, ui } from '@/features/casos/ui/Marco';
function Ayuda() {
  return <Marco titulo="Ayuda" volver="/mi-perfil">
    <View style={ui.tarjeta}>{[['¿Cómo publico un objeto?', 'Elige Publicar, indica si lo perdiste o encontraste, completa la información y guarda.'], ['¿Cómo recupero un objeto?', 'Abre el detalle de un objeto encontrado y envía una solicitud con información que solo su dueño conozca.'], ['¿Cómo coordino la entrega?', 'Usa Mensajes y acuerda un lugar público y seguro.'], ['¿Cómo cierro un caso?', 'En Mis casos abre tu publicación y marca el objeto como recuperado o cierra el caso.']].map(([t, d]) => <View key={t} style={{
      gap: 6
    }}>
      <Text style={ui.negrita}>{t}</Text>
      <Text style={ui.muted}>{d}</Text>
    </View>)}</View>
  </Marco>;
}

export default protegerRutaWeb(Ayuda);
