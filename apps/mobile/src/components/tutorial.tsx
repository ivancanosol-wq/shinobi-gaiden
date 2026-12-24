import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { almacen } from "@/components/almacen";
import { AvatarGuia, NOMBRE_GUIA } from "@/components/guia-ninja";
import { useTema } from "@/components/tema";
import { espacio, fuentes, radio } from "@/theme";

/**
 * Mini tutorial de la primera vez (idea de Ivan, 4-12-2026): una hoja abajo,
 * en el menú, con el guía ninja. Avisa de que es un rol narrativo, recomienda
 * leer lo básico de las normas y dice dónde preguntar. Se puede saltar y no
 * vuelve a salir (se apunta en el dispositivo).
 */
const CLAVE_VISTO = "tutorial-visto";

/** Trozos de texto: los que van entre ** salen resaltados. */
const PASOS: string[][] = [
  [
    "¡Eh, tú! Antes de lanzarte, un aviso rápido.",
    "Esto es un **juego de rol narrativo**: tú decides qué hace tu ninja y yo narro el mundo, la gente y lo que pasa. No hay botón de atacar: escribes y la historia responde.",
  ],
  [
    "Leerte las normas es una **ventaja**: sabrás qué puede hacer tu ninja y jugarás mejor. Empieza por **«Empieza aquí»** y **«Cómo se juega»**.",
    "Pero no hace falta saberlo todo antes. También puedes **aprender mientras juegas**: búscame en **Normas** y en tu **Ficha**, en «Preguntar». Te resumo una norma, te aclaro qué técnicas tiene tu personaje o qué podrá aprender al subir de nivel.",
  ],
  [
    "Y no te olvides de **tu ficha**: no son solo números.",
    "Lee sus **orígenes** y el **perfil** que escribí para tu personaje (su personalidad y su historia). Conocerlo bien te ayudará a **interpretarlo mejor** en la partida.",
  ],
  [
    "Un último aviso: el botón **«Entrar a la sesión»** empieza la partida.",
    "Dentro de la sesión **no puedes consultar las normas ni la ficha**, pero puedes **volver atrás** cuando quieras, mirar lo que necesites y seguir donde lo dejaste.",
    "Eso es todo. Te dejo que consultes las normas básicas y tu ficha antes de empezar la misión.",
  ],
];

export function Tutorial() {
  const [visible, setVisible] = useState(false);
  const [paso, setPaso] = useState(0);
  const { paleta } = useTema();
  // En Android la hoja llega hasta abajo de la pantalla: sin este margen, la barra
  // de navegación tapaba el botón «Siguiente» y solo quedaba «Saltar».
  const margen = useSafeAreaInsets();

  useEffect(() => {
    almacen
      .leer(CLAVE_VISTO)
      .then((v) => setVisible(!v))
      .catch(() => {});
  }, []);

  const cerrar = (normas = false) => {
    setVisible(false);
    almacen.guardar(CLAVE_VISTO, "1").catch(() => {});
    if (normas) router.push("/normas");
  };

  const ultimo = paso === PASOS.length - 1;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => cerrar()}
    >
      <View style={[styles.velo, { paddingTop: margen.top + espacio.l }]}>
        <View
          style={[
            styles.hoja,
            {
              backgroundColor: paleta.superficie,
              borderTopColor: paleta.acento,
              paddingBottom: espacio.xl + margen.bottom,
            },
          ]}
        >
          <View style={styles.guia}>
            <AvatarGuia tamano={56} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.nombre, { color: paleta.texto }]}>
                {NOMBRE_GUIA}
              </Text>
              <Text style={{ color: paleta.textoSuave, fontSize: 13 }}>
                Tu guía
              </Text>
            </View>
            {!ultimo ? (
              <Text
                onPress={() => cerrar()}
                accessibilityRole="button"
                style={{
                  color: paleta.textoSuave,
                  textDecorationLine: "underline",
                  padding: espacio.s,
                }}
              >
                Saltar
              </Text>
            ) : null}
          </View>
          <ScrollView
            style={styles.textos}
            contentContainerStyle={{ gap: espacio.s }}
          >
            {PASOS[paso].map((t, i) => (
              <View
                key={`${paso}-${i}`}
                style={[styles.burbuja, { backgroundColor: paleta.cabecera }]}
              >
                <Text style={[styles.texto, { color: paleta.cabeceraTexto }]}>
                  {t.split("**").map((trozo, j) =>
                    j % 2 ? (
                      <Text
                        key={j}
                        style={{ fontWeight: "700", color: "#FFCF9A" }}
                      >
                        {trozo}
                      </Text>
                    ) : (
                      trozo
                    ),
                  )}
                </Text>
              </View>
            ))}
          </ScrollView>
          <View style={styles.puntos}>
            {PASOS.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.punto,
                  { backgroundColor: i <= paso ? paleta.acento : paleta.borde },
                ]}
              />
            ))}
          </View>
          {ultimo ? (
            <View style={styles.fila}>
              <BotonHoja
                titulo="Leer lo básico"
                secundario
                onPress={() => cerrar(true)}
              />
              <BotonHoja titulo="A jugar" onPress={() => cerrar()} />
            </View>
          ) : (
            <BotonHoja titulo="Siguiente" onPress={() => setPaso(paso + 1)} />
          )}
        </View>
      </View>
    </Modal>
  );
}

function BotonHoja({
  titulo,
  onPress,
  secundario,
}: {
  titulo: string;
  onPress: () => void;
  secundario?: boolean;
}) {
  const { paleta } = useTema();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.boton,
        secundario
          ? { borderWidth: 1.5, borderColor: paleta.acento }
          : { backgroundColor: paleta.acento },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Text
        style={{
          color: secundario ? paleta.acentoTinta : paleta.acentoTexto,
          fontWeight: "700",
          fontSize: 15,
        }}
      >
        {titulo}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  velo: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(30,26,22,0.6)",
  },
  hoja: {
    borderTopWidth: 4,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: espacio.l,
    paddingBottom: espacio.xl,
    gap: espacio.s,
    width: "100%",
    maxWidth: 560,
    maxHeight: "100%",
    alignSelf: "center",
  },
  textos: { flexGrow: 0, flexShrink: 1 },
  guia: {
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.m,
    marginBottom: espacio.s,
  },
  nombre: { fontFamily: fuentes.titulo, fontSize: 18 },
  burbuja: {
    borderRadius: radio.m,
    borderTopLeftRadius: 4,
    paddingHorizontal: espacio.m,
    paddingVertical: espacio.m - 2,
  },
  texto: { fontSize: 15, lineHeight: 21 },
  puntos: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginVertical: espacio.s,
  },
  punto: { width: 7, height: 7, borderRadius: 4 },
  fila: { flexDirection: "row", gap: espacio.m },
  boton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: espacio.m,
    borderRadius: radio.m,
  },
});
