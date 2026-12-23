import { Shojumaru_400Regular, useFonts } from '@expo-google-fonts/shojumaru';
import { QueryClientProvider } from '@tanstack/react-query';
import { DefaultTheme, Stack, ThemeProvider, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { queryClient } from '@/api/consultas';
import { ProveedorSesion } from '@/api/sesion';
import { SimboloAldea } from '@/aldeas';
import { AtrasCabecera } from '@/components/boton-atras';
import { botonesDeLaApp } from '@/components/escritorio';
import { ProveedorEnlacesNormas } from '@/components/enlaces-normas';
import { Presencia } from '@/components/presencia';
import { FondoTema, ProveedorTema, useTema } from '@/components/tema';
import { fuentes } from '@/theme';

export default function Layout() {
  // La fuente de títulos pesa 70 KB; mientras carga se usa la del sistema.
  useFonts({ Shojumaru_400Regular });
  return (
    <QueryClientProvider client={queryClient}>
      <ProveedorSesion>
        <Presencia />
        <ProveedorTema>
          <ProveedorEnlacesNormas>
            <Navegacion />
          </ProveedorEnlacesNormas>
        </ProveedorTema>
      </ProveedorSesion>
    </QueryClientProvider>
  );
}

/** Pila de pantallas con los colores, la cabecera y el fondo del tema activo. */
function Navegacion() {
  const { simbolo, paleta, renegado } = useTema();
  const ruta = usePathname();
  const temaNavegacion = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: 'transparent',
      card: paleta.cabecera,
      text: paleta.cabeceraTexto,
      border: paleta.borde,
      primary: paleta.acento,
    },
  };
  return (
    <ThemeProvider value={temaNavegacion}>
      {/* El inicio no tiene cabecera: barra de estado oscura sobre el papel. */}
      <StatusBar style={ruta === '/' ? 'dark' : 'light'} />
      <Stack
        screenLayout={({ children }) => <FondoTema>{children}</FondoTema>}
        screenOptions={{
          headerBackButtonDisplayMode: 'minimal',
          headerStyle: { backgroundColor: paleta.cabecera },
          headerTintColor: paleta.cabeceraTexto,
          headerTitleStyle: { fontFamily: fuentes.titulo, fontSize: 18 },
          headerShadowVisible: false,
          // Flecha de volver en todas las pantallas, aunque no haya una anterior en la pila.
          headerLeft: ({ tintColor }) => <AtrasCabecera color={tintColor} />,
          contentStyle: { backgroundColor: 'transparent' },
          headerRight:
            !simbolo
              ? undefined
              : () => (
                  <View style={{ paddingLeft: 4, paddingRight: Math.max(4, botonesDeLaApp().ancho) }}>
                    <SimboloAldea
                      aldea={simbolo}
                      tamano={28}
                      color={paleta.cabeceraTexto}
                      grosor={7}
                      tachado={renegado}
                      colorTachado={paleta.sello}
                    />
                  </View>
                ),
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="entrar" options={{ title: 'Entrar' }} />
        <Stack.Screen name="menu" options={{ title: 'Menú' }} />
        <Stack.Screen name="ajustes" options={{ title: 'Ajustes' }} />
        <Stack.Screen name="admin" options={{ title: 'Administración' }} />
        <Stack.Screen name="creacion" options={{ title: 'Creación de personaje' }} />
        <Stack.Screen name="sesion" options={{ title: 'Sesión' }} />
        <Stack.Screen name="aprendizaje" options={{ title: 'Misión de aprendizaje' }} />
        <Stack.Screen name="ficha" options={{ title: 'Ficha de personaje' }} />
        <Stack.Screen name="normas" options={{ title: 'Normas del juego' }} />
        <Stack.Screen name="historia" options={{ title: 'Historia' }} />
        <Stack.Screen name="tecnicas" options={{ title: 'Lista de técnicas' }} />
        <Stack.Screen name="tecnicas-lista" options={{ title: 'Técnicas' }} />
        <Stack.Screen name="tecnicas-documento" options={{ title: 'Técnicas' }} />
        <Stack.Screen name="tienda" options={{ title: 'Tienda' }} />
        <Stack.Screen name="temas" options={{ title: 'Temas de aldea' }} />
      </Stack>
    </ThemeProvider>
  );
}
