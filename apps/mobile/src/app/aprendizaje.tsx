import { View } from 'react-native';

import { BannerEscena } from '@/components/banner-escena';
import { Chat } from '@/components/chat';

/** Misión de aprendizaje (app.md 5; normas 11). On-rol. */
export default function Pantalla() {
  return (
    <View style={{ flex: 1 }}>
      <BannerEscena icono="aprendizaje" nota="Elige qué aprender y juégalo como una misión." />
      <Chat modo="APRENDIZAJE" placeholder="¿Qué quieres aprender?" />
    </View>
  );
}
