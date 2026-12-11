import { Image } from 'react-native';
import { adaptarColor, useModoVisual } from './modo-visual';
import { tema } from '@/features/inicio/ui/tema-findit';

const iconos = {
  filter: require('../../../assets/images/findit-icons/filter.png'),
  'check-check': require('../../../assets/images/findit-icons/check-check.png'),
  paperclip: require('../../../assets/images/findit-icons/paperclip.png'),
  send: require('../../../assets/images/findit-icons/send.png'),
  calendar: require('../../../assets/images/findit-icons/calendar.png'),
  reply: require('../../../assets/images/findit-icons/reply.png'),
  close: require('../../../assets/images/findit-icons/close.png'),
  search: require('../../../assets/images/findit-icons/search.png'),

  home: require('../../../assets/images/findit-icons/home.png'),
  clipboard: require('../../../assets/images/findit-icons/clipboard.png'),
  message: require('../../../assets/images/findit-icons/message.png'),
  bell: require('../../../assets/images/findit-icons/bell.png'),
  settings: require('../../../assets/images/findit-icons/settings.png'),
  moon: require('../../../assets/images/findit-icons/moon.png'),
  sun: require('../../../assets/images/findit-icons/sun.png'),
  'chevron-left': require('../../../assets/images/findit-icons/chevron-left.png'),
  'chevron-down': require('../../../assets/images/findit-icons/chevron-down.png'),
  bag: require('../../../assets/images/findit-icons/bag.png'),
  'arrow-right': require('../../../assets/images/findit-icons/arrow-right.png'),
} as const;

export type NombreIcono = keyof typeof iconos;

export default function IconoFindIt({ nombre, color = tema.texto, tamano = 20 }: { nombre: NombreIcono; color?: string; tamano?: number }) {
  const { oscuro } = useModoVisual();
  return <Image source={iconos[nombre]} accessible={false} resizeMode="contain" style={{ width: tamano, height: tamano, tintColor: adaptarColor(color, oscuro, true) }} />;
}
