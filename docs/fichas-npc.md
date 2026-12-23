# Cómo crear las fichas de los NPC

Instrucciones de Claude para crear o revisar la ficha de un NPC (los NPC importantes del PJ, los olvidables que combaten y los personajes del mundo). Las reglas están en las normas (secciones 6, 7, 8, 10 y 16); si algo de aquí choca con ellas, mandan las normas.

## Antes de empezar

1. Pensar primero el papel del NPC en la historia del PJ: nivel, rango, técnicas, virtudes y defectos encajan con ese papel (normas 16). Un villano es una amenaza real y no cae en su primera aparición; un rival está a la altura del PJ; un maestro lo supera con claridad; un protegido es débil por algo.
2. Leer solo lo necesario: `resumen-clanes.md` para elegir clan, el archivo `clan-<aldea>-<clan>.md` del NPC y los `elemento-<nombre>.md` que tenga.
3. No usar nombres de personajes del mundo ni repetir nombres de NPC ya guardados. El apellido de quien es de clan es el del clan.

## Cálculos

- **Atributos** FUE, DES, CCK, INT: cada uno empieza en 1; se reparten 14 puntos en el nivel 1 y 15 por cada nivel siguiente (15 × nivel + 3 en total), y ninguno pasa de 100.
- **Cuerpo** (Salud, Velocidad, Tenketsu, Sigilo): 9 cada uno, más 1 punto por nivel (también el nivel 1) a repartir; ninguno pasa de 20 antes de las mejoras de rango.
- **Mejoras de rango**, acumuladas por todos los rangos por los que pasó (normas 8.3): Chūnin +1 Salud y +1 Tenketsu; Jōnin +1 Velocidad y +1 Sigilo; ANBU +1 a los cuatro; Sannin +2 a los cuatro; Kage +3 a los cuatro.
- **Nivel mínimo de cada rango** (normas 8.3): Chūnin 10; Tokubetsu Jōnin, Jōnin y ANBU 15; Kage 17.
- **Vida y Chakra:** los calcula el motor con los atributos y el cuerpo (normas 6.3) al guardar el NPC con `combate`.
- **Virtudes y defectos:** de la lista de la sección 7, con su valor exacto y sin incompatibles a la vez; suman exactamente 0. Lealtad es lealtad a la aldea y no va en renegados; Deshonor, solo en renegados. Los que piden concretar llevan el dato (sentido, fobia, alergia, vicio, objetivo de la venganza…).

## Cuánto sabe (compras, normas 16)

De las técnicas elementales de su aldea, solo las de sus elementos principales (normas 10.2 y 12). Cada compra es un árbol nuevo, una rama nueva, un nivel de rama o un nivel de una técnica de aldea o general. Las compras de su nivel salen de la tabla de la sección 16 (niveles gratis, misiones de aprendizaje y veteranía de su rango). Los caminos especiales de `tecnicas-npc.md` no gastan compras.

- Ramas (normas 10): máximo nivel 3, sin tope por nivel del personaje; nivel 1, solo el jutsu; niveles 2 y 3, cada uno 2 mejoras y 1 especialidad de esa rama. Tope de nivel de técnica: 2 (1–4), 3 (5–9), 4 (10–14), 5 (15–20).
- De clan, solo el árbol del propio clan. Un solo pacto de invocación; el Senjutsu exige ese pacto y nivel 15.
- Reparto habitual: primero el clan y la invocación (o el primer árbol elegido) hasta completarlos; después una rama de cada árbol restante, y así sucesivamente. En cada rama, primero las mejoras de nivel más bajo (2 en el nivel 2 y otras 2 en el nivel 3).
- Solo técnicas que existan en los archivos de técnicas.
- Los NPC olvidables no llevan este detalle: nivel, rango, atributos, cuerpo y 2 o 3 técnicas.

## Guardarla

- Un NPC importante se guarda con `guardar_npc`: `descripcion` (quién es, personalidad, motivaciones y relación con el PJ), `notas` (nivel, árboles y técnicas, virtudes y defectos, secretos y planes) y `combate` con sus atributos y su cuerpo, para que el motor lo use en combate. El motor le pone las resistencias y los contraataques del jutsu base de su clan por el apellido; si es de clan y lleva otro apellido, escribe en `notas` el ID de su jutsu base (por ejemplo, TAJU101B). Sus medidores de clan (Gordura, Hidratación, Furor, enjambres) también los lleva el motor; los enjambres Kamizuru cuentan los niveles de árbol si su ficha los guarda (`arboles` con `ramas` y `nivel`) y, si no, empieza con 1.
- Un personaje del mundo que entra en la historia del PJ se guarda con la ficha que ya tiene en `personajes-del-mundo.md`, sin cambiarla.
