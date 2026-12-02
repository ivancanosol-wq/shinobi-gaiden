import { View } from 'react-native';

import { BannerEscena } from '@/components/banner-escena';
import { Chat } from '@/components/chat';

/** Tienda (app.md 9; normas 15.6): escena on-rol en la que solo se compra. */
export default function Pantalla() {
  return (
    <View style={{ flex: 1 }}>
      <BannerEscena icono="tienda" nota="Aquí solo se compra. El vendedor te enseña lo que tiene." />
      <Chat modo="TIENDA" placeholder="Habla con el vendedor…" />
    </View>
  );
}
