import { ActivityIndicator, View } from 'react-native';

import { useMensajes } from '@/api/consultas';
import { AsistenteCreacion } from '@/components/asistente-creacion';
import { BannerEscena } from '@/components/banner-escena';
import { Chat } from '@/components/chat';
import { useTema } from '@/components/tema';
import { espacio } from '@/theme';

/**
 * Creación de personaje (app.md 3; normas 5). Primero la parte de reglas en
 * formularios, sin IA; cuando se guarda, el chat con Claude empieza con un
 * resumen y completa los datos básicos, el perfil y el retrato.
 */
export default function Creacion() {
  const { paleta } = useTema();
  const { data: mensajes, isLoading } = useMensajes('CREACION');
  if (isLoading) return <ActivityIndicator style={{ marginTop: espacio.xl }} color={paleta.acento} />;
  // Sin mensajes, el jugador aún no ha terminado los formularios.
  if (!mensajes?.length) return <AsistenteCreacion />;
  return (
    <View style={{ flex: 1 }}>
      <BannerEscena icono="ficha" nota="Claude completa contigo los datos, el perfil y el retrato." />
      <Chat modo="CREACION" placeholder="Responde a Claude…" />
    </View>
  );
}
