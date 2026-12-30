# La app

Cómo es la app donde se juega y qué hace Claude en cada pantalla. Las reglas del juego están en `normas-juego-shinobi.md`; este documento solo describe dónde ocurre cada cosa.

---

## 1. Flujo

1. **Pantalla de inicio:** una imagen y el botón de inicio.
2. **Menú de entrada:** los botones de la sección 2. Si el jugador no tiene ficha, el menú lleva a la **creación de personaje** (sección 3).

---

## 2. Menú de entrada

| Botón | Tipo | Qué hace |
|---|---|---|
| Entrar a la sesión | On-rol | Empieza una misión nueva o continúa la que está a medias (sección 4) |
| Misión de aprendizaje | On-rol | Abre una misión de aprendizaje (sección 5) |
| Ficha de personaje | Off-rol | Muestra la ficha y abre un chat (sección 6) |
| Normas del juego | Off-rol | Muestra las normas del jugador y abre un chat de consultas (sección 7) |
| Lista de técnicas | Consulta | Botones por categoría hasta la lista de técnicas (sección 8) |
| Tienda | On-rol | Tienda automática, sin IA: catálogo y compra directa (sección 9) |

**Adornos por rango** (Ivan, 24-12-2026): la tarjeta del menú enseña el rango del PJ y, conforme asciende, ganan adornos la tarjeta, el marco del medallón (también en la sesión y en la Ficha) y los botones del menú: madera en la Academia, bronce de Genin (brilla poco), plata de Chūnin, oro que brilla de Tokubetsu Jōnin (con kunais) y de Jōnin (con forma de shuriken), esmeralda de ANBU (con máscara y katanas), diamante de Sannin (con magatamas) y un marco estelar que cambia de color de Kage, con el sombrero de su aldea (un renegado no lleva el sombrero). Sobre el nombre salen las insignias, una distinta por rango (diana de madera, placa de bandana, pergaminos, kunai, shuriken, máscara, magatamas y sombrero de Kage), que se suman al ascender. Es solo visual.

La memoria del narrador (notas secretas y fichas de los NPC) es interna de Claude; el jugador solo ve su diario y los NPC que conoce en «Historia».

**Mini tutorial:** la primera vez que el jugador llega al menú con su personaje creado, el guía ninja (Claude fuera de la partida: todo de negro, sin bandana, pelo blanco con puntas rojas) sale en una hoja abajo. Avisa de que es un rol narrativo, dice que leer las normas («Empieza aquí» y «Cómo se juega») es una ventaja para jugar mejor y que también se aprende jugando preguntándole en Normas y Ficha. Recomienda leer la ficha, sobre todo los orígenes y el perfil (personalidad e historia), para interpretar mejor al personaje. Por último, avisa de que «Entrar a la sesión» empieza la partida y que dentro de la sesión no se pueden consultar las normas ni la ficha, pero se puede volver atrás, consultarlas y seguir donde se dejó. Se puede saltar y no vuelve a salir.

**Regla general de los chats off-rol (Ficha y Normas):** Claude nunca narra, nunca continúa la partida y nunca pregunta si se empieza a jugar. Al abrirse, la app muestra primero el documento y debajo queda el chat.

---

## 3. Creación de personaje

Se hace con **formularios**, paso a paso, siguiendo los pasos de la ficha (normas, sección 5.1). Claude solo interviene al final.

1. **Formularios:** aldea, clan, orígenes (normas, sección 5.4), virtudes y defectos, elemento y la rama inicial de cada árbol. Cada paso explica lo que implica la decisión y no deja seguir hasta que es válido:
   - **Aldea:** fija el entorno, los clanes disponibles y las técnicas de aldea. No se cambia después.
   - **Clan:** fija las técnicas más específicas y la afinidad elemental (`resumen-clanes.md`), que decide entre qué elementos se elige el primero (normas, sección 12). No se cambia después.
   - **Virtudes y defectos:** tienen que sumar 0, con al menos una virtud y un defecto.
   - **Elemento:** el PJ empieza con su árbol; se elige entre los de la afinidad del clan (los Hyouji, sus dos caminos, y empiezan con el primero). Con Incompatibilidad Elemental no se elige ninguno.
   - **Ramas:** en cada árbol de academia, una rama a nivel 2 con 2 mejoras, y una especialidad gratis de una de esas ramas (dos, de árboles distintos, con Ninja Prodigio; normas, sección 10); en el clan y el elemento, una rama a nivel 1 (solo su jutsu).
2. **Tu ninja:** datos básicos (nombre, apodo, edad, estación de cumpleaños, sexo o género, estatura y peso), un par de rasgos de personalidad y, si quiere, su propia imagen y cómo es por fuera.
3. **Resumen:** la app comprueba la ficha con código y enseña lo que falta o falla.
4. **El toque de Claude:** al confirmar, Claude escribe el perfil (psicología, apariencia, historia que une los cinco orígenes y extras que piden las virtudes y defectos) y, si no hay imagen, un retrato sencillo en SVG. No cambia nada de lo elegido. La ficha se guarda en la base de datos; a la vez, Claude prepara los unos 20 NPC importantes iniciales (normas 16 y 17, con `fichas-npc.md`), que se guardan sin que el jugador los vea, y queda disponible «Entrar a la sesión» con la misión de academia.
5. **Reparto de puntos en la Ficha** (decisión de Ivan, 4-12-2026): los 14 puntos de atributo (los atributos empiezan en 1) y el punto de cuerpo del nivel 1 (normas, sección 8.1) no se reparten en la creación. El personaje se crea con ellos pendientes y el menú lleva a «Ficha de personaje» («Repartir ahora», sección 6); hasta repartirlos no se puede empezar la primera sesión.

---

## 4. Entrar a la sesión

- Es el chat de la partida. En pantalla solo hay el **avatar** del PJ (su referencia visual), la **barra de Vida** (verde), la **barra de Chakra** (azul) y, abajo, la **barra de Bingo** (roja), con el 0 en el centro: el Bingo positivo la llena hacia un lado y el negativo hacia el otro.
- Las barras de Vida y Chakra salen de sus valores actuales y máximos de la ficha, que el motor actualiza con cada herramienta. La de Bingo sale del Bingo de la ficha (normas, sección 9).
- Durante un combate aparece bajo la cabecera el **panel de combate** (decisión de Ivan, 18-12-2026): una barra, «Estado del combate», con las acciones y los puntos de movimiento que le quedan al PJ y el botón «Ver mapa», que abre el mapa con la Vida, el Chakra, las acciones, las defensas, los cooldowns y los efectos del PJ y sus aliados, lo que se ve de cada rival («herido», «jadea agotado») con su Vida y su Chakra en tanto por ciento, sin sus números (Ivan, 23-12-2026; también en las ventanas del turno, junto a los de los aliados) y lo que pasó al cerrar el turno anterior. El estado del combate no se escribe en el chat. También sale en la misión de aprendizaje.
- **Ventanas del turno** (idea de Ivan, 22-12-2026). **Primera ventana, guía visual:** cuando el narrador termina, se abre sola y solo enseña las acciones y el movimiento que quedan y el mapa, con quién ataca al PJ. No se elige nada, salvo al empezar el combate con Kōgu No Ketsugō: pregunta «¿Llevas alguna herramienta preparada?» y deja elegir armas y lo que llevan atado (`POST /combate/preparar`), y si tiene un arma clavada con hilo, llevarlo encima o soltarlo donde está, gratis (`POST /combate/hilo`). Se cierra y se escribe. **El mensaje:** el jugador manda en el chat, a su manera, TODO lo que quiere hacer: cómo se defiende, qué lanza y si se mueve. Haiku lo lee y lo pasa al formulario del motor, solo con los códigos de sus técnicas y sin poner ningún número. Antes de llegar al narrador, se resuelve. Primero sale una ventana pequeña por cada cosa que falte por saber: a qué ataque no ha dicho cómo reacciona (esquivar, bloquear, usar una técnica propia o recibirlo: una sola cosa por ataque, con el motivo si algo no se puede), o qué técnica no está clara. Si no le llegan las acciones o el movimiento, se queda fuera lo último que ha escrito; si le sobran, se pierden, y si no ha dicho cómo se defiende, recibe el ataque: una ventana le avisa, sin nada que elegir (Ivan, 22-12-2026). Si Haiku no contesta, se le pregunta todo así. **Ventanas pequeñas, resolver:** después sale una por cada cosa que haya que concretar, en el orden en que pasa: hacia dónde esquiva, a dónde va, cómo usa cada técnica (su variante, sus mejoras compradas y las que le presta una especialidad, con qué herramientas y cuántas manda, viendo cómo cambian su Chakra, su Rango y su Radio) y hacia dónde apunta las que son de apuntado o usan herramientas. Van segundo a segundo (Ivan, 27-12-2026): todo lo del segundo 1 junto (cómo usa la técnica, hacia dónde apunta o esquiva y, lo último, a dónde se mueve), después lo del 2 y después lo del 3; arriba, una tira con los tres segundos y lo que va en cada uno. Una franja y el marco del mapa, de un color por clase de ventana, dicen si se decide moverse, apuntar, esquivar o cómo se hace (Ivan, 28-12-2026), y el mapa de cada segundo lleva ya lo decidido en los anteriores: el muro levantado y a dónde lleva el Tsūga (`POST /combate/previa`). **El turno se para en cada segundo** (Ivan, 29-12-2026): antes, solo se pregunta lo que falta por saber; se declara (`POST /combate/turno`, y ahí Claude declara lo de los rivales que van después) y luego, por cada segundo, salen sus ventanas, el motor lo juega para los dos bandos (`POST /combate/segundo`, sin IA) y una ventana enseña cómo ha quedado el mapa y, en frases cortas, qué ha pasado. Si el PJ sigue en el Tsūga, la primera ventana del segundo deja deshacerlo. Se puede cerrar la app a mitad y seguir donde estaba. Tras el tercero, el mensaje va al narrador, que lo cuenta. Lo que ya dijera el mensaje sale puesto para que lo confirme. Si no hay nada que resolver, no sale ninguna. Al apuntar se dibujan el alcance, el Radio y la línea del proyectil, y se dice a quién pilla ahora mismo; si manda varios, una línea por cada uno, repartidas en el cono, y cuántos llegan a cada uno. Se apunta a un punto, no a una persona. Resuelta la última, el motor lo comprueba y el mensaje se envía solo al narrador. Desde la primera se puede volver al chat a cambiar el mensaje. **Herramientas** (Ivan, 22-12-2026): en la ventana de cómo usa la técnica se ve cuánto cuesta atar un hilo, un sello o una bomba de humo y, con un sello, se elige si estalla al llegar o si queda clavado. Detonar, tirar del hilo o recoger un arma clavada salen en la lista como una técnica más («Armas clavadas»), y el mapa pone el número de cada una y el hilo tendido de las trampas que se conocen.
- Efectos, cooldowns y técnicas mantenidas los lleva el motor en el combate; Claude enseña su estado al final de cada turno y lo cuenta en la narración.
- De los NPC solo se muestra lo que el PJ puede percibir (normas, sección 16).
- **Misión de academia** (Ivan, 26-12-2026; normas, 4.1): el narrador cuenta la presentación del PJ y el examen; entre las dos, **Claude sensei** (el guía con su traje de sensei) da una lección de siete turnos con frases fijas, **sin IA y sin gastar saldo**. Lo que escribe el jugador lo lee el servidor buscando lo que el sensei ha pedido (`apps/backend/src/leccion.ts`); si no lo es, no salen las ventanas del turno y el sensei se lo repite.
- **Exámenes:** se pueden repartir en varias sesiones; en sus 30 días intermedios el jugador puede entrar a una misión normal o a una de aprendizaje (normas, sección 8.4).
- **Guardado:** la app guarda cada cambio al momento (la ficha, la misión y el combate), para poder continuar donde se dejó.
- **Consultas:** en la sesión solo se juega. Si el jugador hace una consulta de normas, Claude contesta en una línea y lo remite a «Normas del juego».
- La EXP solo llega al terminar una misión, así que se sube de nivel entre sesiones. **No se puede entrar a una sesión ni a una misión de aprendizaje con puntos o ramas sin repartir:** primero se reparten en «Ficha de personaje» (sección 6). Una misión a medias sí se puede continuar.

---

## 5. Misión de aprendizaje

- El botón está **bloqueado** hasta que el contador de misiones normales lo permite (normas, sección 11).
- Al pulsarlo, el jugador **elige qué aprender**: un árbol nuevo, una rama, un nivel de rama (con sus 2 mejoras y su especialidad) o una técnica de aldea o general. La app ofrece solo lo que el PJ puede aprender por su nivel.
- Si el aprendizaje exige maestro, Claude comprueba su Vínculo (normas, sección 16.1).
- Después **se juega** como una sesión, con su rango, su posible fracaso y su recompensa (normas, sección 11).

---

## 6. Ficha de personaje

- Muestra la **ficha completa** del PJ, con sus objetos, sacada de la base de datos, con la estructura fija de las normas (sección 5.3). De las técnicas solo enseña las **pasivas**; los árboles y las técnicas se ven en «Lista de técnicas» (pestaña «Mis técnicas»).
- **Repartir** los puntos de atributo, el punto de cuerpo y el nivel de rama gratis (con sus 2 mejoras y su especialidad) al subir de nivel: se hace con un **formulario, sin IA** (botón «Repartir ahora»). El código comprueba los límites y recalcula Vida y Chakra.
- El chat («Preguntar») es **off-rol**, lo atiende el guía ninja (Claude, con Haiku) y sirve para:
  - **Entender la ficha:** qué técnicas tiene el PJ, cuáles podrá aprender al subir de nivel o en la próxima misión de aprendizaje, de dónde sale cada número y qué hacen sus virtudes y defectos. Claude lee los documentos de técnicas de sus árboles para no inventar nada.
  - **Detectar errores** de cálculo o de aplicación de una norma: Claude lo comprueba con las normas y explica qué valor debería tener. Por ahora no cambia la ficha desde aquí.
- Desde este chat no se cambia la historia (lo ocurrido en una misión, el Vínculo, el Bingo) ni se rehace un combate.

---

## 7. Normas del juego

- Muestra las **normas del jugador** (`normas-jugador.md`): una versión de `normas-juego-shinobi.md` para el jugador, que sigue siendo la fuente de verdad. Cada cambio de una norma que el jugador ve se copia también en `normas-jugador.md`.
  - **Incluye:** ficha, niveles, misiones y recompensas, combate, sigilo, árboles y aprendizaje, elementos, efectos, rangos, Bingo, renegados, Vínculo, y las reglas contra el metarol y el godmode (el jugador no las usa y Claude tampoco).
  - **Deja fuera:** las fichas de NPC, los villanos preparados, los personajes del mundo y sus planes, cómo construye Claude a los NPC y los documentos de la partida.
- El chat es **off-rol** y solo de consultas: una norma, una duda sobre la ficha, o algo de la partida que el jugador no entendió (qué técnicas tenía disponibles, por qué no pudo hacer algo). Para contestar, Claude lee las normas, la ficha y lo último ocurrido en la sesión.
- Claude no revela aquí nada que el PJ no sepa, y nunca enseña la ficha de un NPC (normas, sección 16).

---

## 8. Lista de técnicas

- Botones por categoría, y dentro más botones hasta llegar a la lista con sus descripciones:
  - **Academia:** los cuatro árboles iniciales.
  - **Generales.**
  - **Clan:** las aldeas, y dentro de cada una sus nueve clanes.
  - **Aldeas:** las cinco aldeas.
  - **Elementales:** los siete elementos.
  - **Invocaciones y Senjutsu.**
- Sale de los archivos de técnicas del proyecto. No se muestran `tecnicas-npc.md` ni `personajes-del-mundo.md`.

---

## 9. Tienda

- Es **automática, sin IA** (decisión del usuario, 6-12-2026): estanterías con todo el catálogo, buscador y selector de cantidad para lo acumulable. El jugador **solo puede comprar**; no vende ni hace nada más.
- El vendedor contesta con **frases fijas**: saludo al entrar, la venta y, si no se puede, el motivo. No hay chat para escribirle.
- El botón está **bloqueado con una misión a medias**, salvo en los 30 días de un examen (normas, sección 8.4).
- La tienda está **donde esté el PJ** al terminar su última misión; eso cambia el saludo. Todas tienen **todo el catálogo** (normas, sección 15.5).
- Al comprar, el código descuenta los Ryos de la ficha y añade el objeto al inventario respetando la capacidad (normas, sección 15.1).
- Con Ryos en negativo no se puede comprar (normas, sección 8.2).
