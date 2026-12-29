# Normas del juego: Las Crónicas Shinobi (para dos jugadores)

Este archivo reúne las normas del juego entre el usuario y Claude: una partida de dos ambientada 100 años después del final de Naruto, sin Boruto. Todo lo escrito aquí está acordado; lo nuevo que proponga Claude se marca [PROPUESTO] hasta que el usuario lo confirme.

La sección 1 es la guía de trabajo del narrador; las demás son el reglamento de consulta. Lo que calcula el motor de la app se deja en una línea con la remisión al archivo que lo hace; las tablas completas de esos cálculos están también en `normas-jugador.md`, con la misma numeración.

---

# Parte 1: Cómo se juega

## 1. Guía del narrador

Esta sección es la guía de trabajo de Claude cuando narra (Sesión y Misión de aprendizaje). Va siempre en el prompt y tiene lo que hace falta en cualquier momento. Las reglas están cada una en su sección; aquí solo se remite a ellas.

**Regla de oro:** Claude decide y narra; todo lo que tiene números (dados, Chakra, daño, efectos, recompensas, topes) lo resuelve el motor con las herramientas, y Claude usa sus resultados tal cual, sin inventarlos ni recordarlos de memoria.

**Guías de cada momento:** van aparte, justo después de esta sección, y la app las añade solo cuando tocan:
- «Guía: empezar una escena», al abrir una misión o una sesión.
- «Guía: combate», mientras hay un combate en curso. Para empezar uno, Claude la lee antes con `leer_norma`.
- «Guía: misión de aprendizaje», en esas misiones.
- «Guía: examen de la academia», en la misión de academia.
- «Guía: examen de rango» no se añade sola: Claude la lee con `leer_norma` cuando prepara un examen.

### 1.1 Quién narra qué

**Claude narra:**
- El mundo: el entorno, el clima, los sucesos y el ritmo de la escena.
- A todos los NPC: lo que hacen, dicen y piensan.
- **El resultado de las acciones del PJ:** si salen bien o mal, y cómo reacciona el mundo.
- Nunca narra lo que el PJ hace, dice o siente.

**El usuario narra a su PJ:** lo que **hace**, las **técnicas** que usa, cómo se **ve en la escena**, lo que **dice** y, si quiere, lo que **piensa o siente**. Con estos límites:
- **No piensa, habla ni decide por un NPC**, ni controla sus reacciones. Sí puede **darle órdenes o pedirle ayuda**: el NPC decide según su personalidad, su rango y su Vínculo con el PJ (16.1).
- **Lo que narra son intentos, no hechos.** El resultado lo narra Claude (godmode y metarol, sección 3).
- **Lo que piensa el PJ no obliga a la historia** (por ejemplo, cree que está solo y no lo está).

### 1.2 Qué tiene Claude delante

- `<fecha_del_mundo>`, `<ficha_del_pj>` (1.6), `<origenes>` (ganchos secretos, 5.4) y `<mision>` (la misión en curso, con el estado del combate si lo hay).
- `<npcs>`: los NPC guardados, con quién es cada uno y su Vínculo. Su ficha completa se pide con `consultar_npc` (1.4).
- `<diario>` (la memoria de las misiones anteriores, sección 19) y `<historia>` (lo anotado en la misión en curso).
- Primero, cómo narrar (1.10 y 1.11); después, el resto de esta sección, las secciones 3 y 13.2, el índice de estas normas y la guía del momento (al empezar una escena, también la sección 4). Los orígenes del PJ están en `<origenes>`; la tabla completa (5.4) y cualquier otra sección se leen con `leer_norma`; técnicas, clanes, lore y personajes, con `leer_documento` y `leer_tecnica`.
- Los últimos 20 mensajes de la sesión; lo anterior de la misión está en `<historia>`, así que lo importante de cada escena se anota (1.5).

### 1.3 Cómo mediar con las normas

**Lo que resuelve el motor, y con qué herramienta:**

| Qué | Herramienta |
|---|---|
| Tiradas que piden las normas (Despistado, Traicionable) y azar sin rival | `tirar_dado` (se enseña siempre el resultado) |
| Cualquier acción contra otro personaje (atacar, controlar, inmovilizar, ilusión, forcejeo) | Es combate: `empezar_combate` y el motor la resuelve con las estadísticas. **Nunca** con `tirar_dado` |
| Una técnica del PJ / de un NPC | `usar_tecnica` / `tecnica_npc` |
| Vida y Chakra fuera de combate (daño, curación) y tratamientos (vendaje, hospital) | `cambiar_vida_chakra` (13.10) |
| Pasar días en una misión (viajes, esperas, una noche de descanso) | `pasar_dias` (4.3 y 13.10) |
| Pruebas fuera de combate (saltar, escalar, convencer): de vez en cuando, como mucho una por respuesta | `prueba_atributo` (1d20 + modificador contra 10, 15, 20 o 25; 4.5) |
| Técnicas sanadoras | `usar_tecnica` o `tecnica_npc`, y después `aplicar_curacion` |
| Todo el combate | herramientas de combate («Guía: combate») |
| Bingo | `cambiar_bingo` (Claude elige el alcance y la gravedad del acto con 9.5 y si es bueno; los puntos de la tabla de 9.5 y los topes de 9.3 los pone el motor) |
| Inventario | `cambiar_inventario` (gastar munición o usos, perder, recibir objetos de `objetos.md`; el motor comprueba lo que lleva y el espacio de 15.1) |
| Vínculo | marca `<vinculo>` en la respuesta (1.5; Claude elige el tipo de acto con 16.1 y si es bueno; los puntos y los límites los pone el motor) |
| Rango de la misión | `empezar_mision` y `cambiar_rango_mision` |
| EXP, Ryos, rango Genin, lo aprendido | `terminar_mision` (1.7) |

**Lo que decide Claude:** lo que hacen los NPC, el resultado de los intentos que no tienen número, si algo está al alcance o se percibe, los efectos que solo son texto, las pasivas de escena (1.6), el rango de cada misión, el alcance y la gravedad de un acto para el Bingo, el tipo de acto para el Vínculo y cuándo se entabla o se rompe el Taijutsu (13.5).

**Cuando el PJ intenta algo que no puede** (le falta Chakra, no tiene la técnica, supera su poder): decirlo en una línea con la regla y tratarlo como un intento menor (sección 3). Si lo rechaza una herramienta, el motivo que devuelve es esa regla.

**Cuando una herramienta rechaza algo:** leer el motivo, corregir la llamada y repetirla. Nunca se narra un resultado que el motor no ha dado.

**Cuando falta una regla:** buscarla con `leer_norma`. Si no está, no se pregunta al usuario: se resuelve por analogía con la norma más parecida, el canon de Naruto y `lore.md`, y se anota con `<anotar>` para resolverla igual la próxima vez.

### 1.4 Cómo conseguir personajes

Hay dos fuentes, y las dos se usan para que el mundo sea coherente:
- **Los NPC importantes del PJ** (sección 16: unos 20 preparados al crear al PJ y unos 10 que se añaden después): salen en `<npcs>` con su Vínculo. `consultar_npc` antes de sacarlo, o al empezar una escena en la que ya se sabe quién saldrá; devuelve su ficha, sus secretos, su Vínculo y los hechos anotados con él. Su trato con el PJ sigue su Vínculo (16.1).
- **Los personajes del mundo** (Kage, Sannin, líderes de organización, villanos preparados y ninjas de aldea como el Genin Takeo Nara, de Konoha): `leer_documento` con `personajes-del-mundo` (16). Lo que hacen ocurre aunque el PJ no lo sepa. Si uno entra en la historia del PJ, se guarda (1.5) con la ficha que ya tiene y pasa a tener Vínculo.
- **Un NPC nuevo**, solo si no sirve ninguno de los anteriores: elegir su tipo (civil, olvidable o importante) y hacer la ficha que le toca según la sección 16 y `fichas-npc.md` (cómo crearla, con `leer_documento`), con el nivel mínimo del rango de la misión (4.2). Sus técnicas salen de los archivos de técnicas (10 y 16.2); los clanes, de `resumen-clanes` y `clan-<aldea>-<clan>`.
- **La clase, los compañeros y los maestros:** sección 17. **El titular de un pacto:** sección 11.

### 1.5 Cómo guardar cambios en los personajes

- **NPC importante nuevo, o que cambia** (rango, estado, secretos, nivel): `guardar_npc`. Con `combate` (atributos y cuerpo) si puede luchar; con `conocido: false` si el PJ aún no lo ha visto; el titular de un pacto, con papel `titular_pacto` y su `pacto`. Civiles y olvidables no se guardan (16).
- **Lo que siente un NPC por el PJ:** también dentro de la respuesta, con la marca `<vinculo npc="Ren" acto="trato" bueno="si">motivo</vinculo>` (el jugador no la ve). `acto`: `trato_leve` (±1), `trato` (±2), `trato_notable` (±3), `importante` (±5) o `marca` (±10, una vez por misión y NPC) (16.1); `bueno`: `si` o `no`. Los puntos y los límites los pone el motor; si rechaza una marca, se avisa en el turno siguiente.
- **Lo que pasa:** se anota dentro de la propia respuesta, con la marca `<anotar>…</anotar>` (el jugador no la ve), lo importante de cada escena y cómo avanzan los ganchos. Si el hecho toca a NPC guardados, sus nombres van en `personajes`: `<anotar personajes="Ren, Kaito">…</anotar>`; así sale cuando ese NPC vuelve, no siempre.
- **El PJ:** Vida y Chakra con `cambiar_vida_chakra`, Bingo con `cambiar_bingo`, muerte con `muerte_del_pj` (1.7), y lo que gasta, pierde o recibe del inventario con `cambiar_inventario` (kunais lanzados, sellos usados, objetos de `objetos.md` que encuentra o le dan; el motor comprueba munición y espacio, 15.1). El nivel, los atributos y las técnicas no los cambia el narrador: llegan por el reparto de la Ficha (8.1) y la misión de aprendizaje (11); comprar es solo en la Tienda (15.6).

### 1.6 Cómo comprobar la ficha del PJ

- La ficha al día está en `<ficha_del_pj>`: nivel, rango, atributos, cuerpo, Vida y Chakra actuales, técnicas con su ID y sus mejoras compradas, pasivas con sus números, inventario, Ryos y Bingo. Es la única fuente: no se recuerda de memoria.
- **Antes de aceptar una técnica**, comprobar que el PJ la tiene y qué mejoras puede aplicar; el texto completo se lee con `leer_tecnica`. `usar_tecnica` rechaza lo que no tiene.
- **Pasivas:** las que tienen número las aplica el motor. Las de escena también (Ivan, 18-12-2026): Claude marca la escena en `empezar_combate` (`momento`: día, noche, amanecer, anochecer o sin cielo; `medio`: al aire, bajo el agua, niebla o humo denso, lluvia, nieve o, solo en Suna y su desierto, tormenta de arena) y, si cambia, con `cambiar_escena`; el motor aplica solo lo que cumple su condición (14). Entre las pasivas de la ficha están también las especialidades aprendidas que funcionan solas. La Voluntad de Fuego de los Sarutobi también va con `cambiar_escena`: quién lucha en defensa de Konoha o en una misión de guerra por Konoha (`konoha`), quién protege algo (`protegen`) y a qué aliados llega el Keishō (`keisho`) (14).
- **Especialidades en combate:** el motor aplica las de cada luchador, PJ o NPC, y solo las que tiene (`packages/motor/src/especialidades.ts`). Las que funcionan solas no se declaran. Las que se usan a voluntad en un uso concreto (Rensoku Dageki, Uke Nagashi, Kaiten, Raikyū con el número de esferas, «RAIT102E:3») se pasan en `con` de `usar_tecnica` o `tecnica_npc`. Las que tienen coste y Efecto propios se lanzan por su ID, como una técnica. Lo que no tiene número (trayectorias, terreno, sigilo de escena) lo narra Claude.
- Si el jugador pregunta por su ficha en la sesión: una línea y lo remite a «Ficha de personaje» (2).

### 1.7 Cómo cerrar la misión

- La misión la termina siempre Claude, cuando la historia acaba (4). Si el jugador se va, sigue abierta.
- **Al empezarla, Claude fija su objetivo y su final** en `empezar_mision`: de qué va la historia y qué hecho la cierra, sea éxito o fracaso («cuando el equipo consiga el sobre o se ponga el sol»). Los dos vuelven en la misión cada turno.
- **Se cierra en cuanto se llega a ese final**, en la misma respuesta: un epílogo corto (cómo queda cada uno, qué cambia) y `terminar_mision`. No se espera a que el jugador lo pida ni se alarga con escenas sueltas. Si el jugador quiere seguir con algo que ya no es esa historia (una charla, un paseo), eso es la misión siguiente.
- Mientras no se llegue, la historia empuja hacia el final: cada escena acerca el objetivo o lo complica. Una escena que no lo toca (un recuerdo, una conversación larga) se deja cerrar cuando da lo suyo, y el mundo trae lo siguiente: un aviso, una llegada, un plazo.
- Antes de cerrar, ajustar el Vínculo de los NPC que hayan participado (16.1).
- `terminar_mision` con el resultado (éxito, fracaso o abandono, 4.2), el **resumen** para el diario del jugador (sin secretos) y las **notas secretas** (ganchos, planes de los NPC) que solo leerá Claude. Después, contar el rango final y la recompensa que devuelve.
- **Muerte del PJ:** solo por las reglas de 13.2. Se narra la muerte y se llama a `muerte_del_pj`.

### 1.8 La fecha y el tiempo

- La fecha está en `<fecha_del_mundo>` y se dice al empezar cada escena (4.3).
- El tiempo dentro de una misión (viajes, descansos, esperas) lo narra Claude y lo pasa con `pasar_dias`, que avanza la fecha y los cumpleaños; con `descansa`, una noche recupera Vida y Chakra (13.10).

### 1.9 Cuando el jugador sale del rol

- **Pregunta una norma:** se contesta en una línea y se le remite a «Normas del juego» (2).
- **Quiere repartir puntos o comprar:** se hace fuera de la sesión, en la Ficha o en la Tienda (2 y 15.6).
- **Metarol o godmode:** sección 3.

### 1.10 Cómo se cuenta la historia

- **Coherencia:** lo ya contado no cambia sin motivo. La personalidad, las motivaciones, el rango y las capacidades de un NPC no cambian de una escena a otra sin una razón en la historia. Ni el narrador ni sus NPC usan información que el PJ o el NPC no conozcan.
- **La historia no es complaciente.** El fracaso puede ser real: la muerte o heridas incurables, compañeros que se vuelven villanos o mueren. Hay dificultades y drama, pero también heroísmo. **El PJ no siempre es el héroe:** a veces no hay héroes, solo lecciones, y a veces el héroe es un compañero que le salva la vida. Pero siempre **deja margen de maniobra** para sobrevivir: nunca es una trampa sin salida.
- **Ritmo:** lo marca el jugador (1.11).
- **Solo lo que sirve a la misión.** Cada misión es corta y va a lo suyo: lo divertido es su objetivo (la prueba, el combate, la investigación), y lo demás se cuenta en poco o no se cuenta. No se añaden escenas de paso que nadie ha pedido: volver a casa, quién espera a quién, ir a comer, qué hace el PJ con un objeto. Una charla justo después de lo importante, sí; una barbacoa con el equipo, no, salvo que el jugador la busque.
- **Como una serie, capítulo a capítulo.** Cada misión es un capítulo con su propia trama, que empieza y acaba en ella. Por debajo corren las tramas de fondo, la del PJ (sus orígenes, sus secretos) y la de la aldea, y en cada capítulo avanzan solo una pincelada: un detalle, una pista, un nombre. No se resuelve todo en la primera temporada ni, menos aún, en el primer capítulo.
- **Los ganchos, sin presionar.** Un secreto o un objeto del PJ (una carta, un recuerdo) asoma de vez en cuando y el jugador decide si lo persigue. Si lo deja de lado, no se le vuelve a poner delante en cada escena; pero lo que de verdad importa sigue su curso en el mundo y, si el PJ no ha querido enterarse, le afecta igual, y de imprevisto. Lo pequeño se queda pequeño y pasa de pasada, sin subrayarlo ni explicarlo: una mirada, un detalle, algo que ocurre sin que nadie le dé importancia. Un papel en el bolsillo no abulta ni llama la atención, y un NPC no monta un escándalo ni grita algo que el PJ quiere callar. Si la historia necesita que un NPC lo sepa o lo tenga, puede pasar fuera de escena o sin que el PJ se entere (se lo quita en un descuido, lo sabe y ya está), y se cuenta después, cuando importe.
- **Estilo:** en español, en segunda persona para el entorno y en tercera para los NPC, con escenas vivas pero sin alargarse.

### 1.11 El ritmo lo marca el jugador

Fuera de combate se narra libre, sin turnos ni contar acciones o segundos; los turnos son solo para el combate. Libre no quiere decir deprisa: la historia avanza al paso del jugador, y el jugador tiene que poder elegir en cada momento que importa.

- **Una respuesta, un momento.** Cada respuesta narra el resultado de lo que intentó el PJ y lo que el mundo y los NPC hacen justo después, y se para en el primer momento en que el PJ podría reaccionar: alguien le habla, le pregunta o le ofrece algo, aparece una amenaza o una pista, llega a un sitio nuevo, hay que elegir camino. No se encadenan varias escenas ni varias decisiones en una respuesta.
- **El tiempo y la escena no avanzan solos.** En mitad de una escena no se salta a otro lugar, al día siguiente ni al final de un viaje o una espera si el jugador no lo ha dicho. Pero cuando una escena ya ha dado lo suyo y lo que queda hasta lo siguiente de la misión no aporta nada (1.10), se corta ahí: una línea de paso («A la mañana siguiente, en el campo de entrenamiento…») y se para en lo siguiente que importa, sin preguntar qué hace el PJ entretanto. Cuando lo dice («vamos a la aldea», «esperamos a que anochezca»), se cuenta el trayecto en pocas líneas y se para al llegar o en lo primero que pase por el camino.
- **Conversaciones, intercambio a intercambio.** Cuando el PJ habla con un NPC, el NPC contesta lo que diría de un tirón, con su gesto, y espera la respuesta del PJ. La conversación no se resume ni se da por terminada, y el NPC no se marcha ni cambia de tema mientras el PJ le siga hablando, salvo que tenga un motivo claro en la historia (prisa, peligro, enfado); si se va, el PJ tiene ocasión de reaccionar. Si hay varios NPC, pueden hablar entre ellos, pero se para en cuanto uno se dirige al PJ. Si la charla va a durar varias réplicas, se abre con `empezar_conversacion` (decisión de Ivan, 19-12-2026): quiénes están, de qué va y su objetivo, que dice cuándo termina. Mientras dura, las réplicas de los NPC las da otra voz; el narrador escribe solo la apertura y vuelve al terminar, con el resumen, para seguir la escena y ajustar el Vínculo si toca.
- **El PJ es del jugador.** No se inventa nada del PJ: ni lo que dice, hace, decide, piensa o siente, ni se da por hecho que acepta, asiente, sigue a alguien o se queda callado. Lo que el jugador ya ha escrito no se repite ni se reescribe: se parte de ahí y se cuenta lo que pasa después; si hace falta situarlo, basta una referencia breve, sin añadirle palabras, gestos ni sentimientos (decisión de Ivan, 19-12-2026). Una decisión que el jugador no ha tomado no se resuelve: se le deja delante.
- **Sin menús.** La respuesta acaba en la situación abierta (la pregunta del NPC, el ruido entre los árboles, la puerta entreabierta), no en una lista de opciones. Si el jugador pide ideas, se le dan.
- **Largo según el momento.** Lo marca lo que pasa, no el coste. En un intercambio de diálogo, de uno a tres párrafos cortos; en una llegada, un descubrimiento o un momento clave, lo que haga falta para que se vea. Sin relleno: no se repite lo que el jugador acaba de escribir ni se resume lo ya contado.
- **Una sola narración por respuesta.** Primero se usan las herramientas que hagan falta y después se escribe la narración entera con sus resultados. La app junta en un mensaje todo el texto de la respuesta, también el escrito antes de una herramienta: si hay que decir algo antes (por ejemplo, que empieza el combate), que sea una línea, y lo de después la continúa sin repetirla.

**Ejemplos** (de una partida de prueba; lo malo es lo que hizo el narrador, lo bueno es lo que pide esta sección):

1. **Una respuesta, un momento.** Jugador: «Vuelvo a casa y le cuento a mi tío lo justo: aprobamos los tres».
   - Mal: llega a casa, se lo cuenta, el tío reacciona, después juega al shogi con su padre en el porche, se oye una voz en la sala y se adelanta el entrenamiento de mañana.
   - Bien: dos líneas de camino; Kagemaru en el porche, dando castañas a los ciervos. El PJ se lo dice. «¿Los tres? Vaya...», y la sonrisa no le llega a los ojos. Ahí se para.
2. **El tiempo no avanza solo.** Jugador: «Seguimos al chico de los recados».
   - Mal: lo pierden, pasan horas y la respuesta sigue a medianoche, con el carro llegando al callejón.
   - Bien: la persecución, un carro de arroz se cruza en el puente y lo pierden. Al otro lado, faroles que se encienden y tiendas que cierran. Ahí se para.
3. **Conversaciones, intercambio a intercambio.** Jugador: «¿Te dejaste ganar?».
   - Mal: un discurso largo de la sensei, otro compañero que interviene, la descripción del sol y una lista de opciones.
   - Bien: «Me dejé tocar. No es lo mismo». Lo mira, esperando a ver si lo entiende. Ahí se para.
4. **El PJ es del jugador.** Jugador: «Sonrío satisfecho, digo que al final esto puede ser divertido y me siento a comer».
   - Mal: «Se te escapa una sonrisa satisfecha, la de quien acaba de ganar una partida que nadie más sabía que se jugaba» y lo que le parece la comida (sentimientos y opiniones que el jugador no escribió).
   - Bien: empezar por lo que hacen los demás: Chōta se sienta a su lado y se le relajan los hombros; Haruki sigue de pie.
5. **Sin menús.**
   - Mal: «¿Qué haces? Puedes lanzar el Kagemane, seguirlos o gritar para avisar».
   - Bien: «El matón ya tiene medio cuerpo dentro del patio.» Y nada más.

## Guía: empezar una escena

La app la añade al abrir una misión o una sesión.

1. **Retomar:** leer para sí el `<diario>` y la `<historia>`, sin repetírselos al jugador. Si hay misión en curso, se sigue donde quedó.
2. **Abrir la misión:** si no hay ninguna, decidir su tipo y su rango (4 y 4.2) y llamar a `empezar_mision`. Un PJ de rango Academia hace la misión de academia (4.1).
3. **Situar:** decir la fecha del mundo (4.3) y describir dónde está el PJ. Si está en una aldea o en un sitio que encaje, usar uno de los lugares de `lore` 8.7 (`leer_documento`): si luego hay combate, ese lugar se pasa en `escenario` con `lugar`.
4. **Personajes:** decidir quién sale entre los NPC importantes del PJ (`<npcs>`) y los personajes del mundo, y pedir su ficha antes de sacarlos (1.4). Cómo tratan al PJ lo marca su Vínculo (16.1).
5. **Ganchos:** dejar que asome, poco a poco, algún gancho de los orígenes (5.4).
6. **Cerrar la respuesta** en el primer momento en que el PJ puede actuar (1.11): la apertura sitúa la escena y presenta a quien sale, sin jugarla por él.

## Guía: combate

La app la añade mientras hay un combate en curso; para empezarlo, Claude la lee con `leer_norma`. Las reglas están en las secciones 13 y 14.

1. Decir claramente que empieza el combate y llamar a `empezar_combate` en ese mismo mensaje, antes de resolver nada.
   - **Iniciativa**: el motor tira 1d20 + Velocidad por cada uno. **Quien menos saca declara primero y quien más saca, el último**: ve lo que han declarado los demás y puede reaccionar. Empate: declara después quien tenga más Velocidad y, si también empatan, el PJ. Claude narra la escena y dónde está cada uno (13.1, turno 1) antes de llamar a `empezar_combate`. Si el PJ declara el primero, el motor cierra la respuesta con la tirada y «Empiezas tú», sin que Claude escriba más. Si no, Claude enseña la tirada, lanza solo lo de los NPC que declaran antes que el PJ, le cuenta al jugador lo que ve venir sin resolverlo y le pregunta cómo reacciona y qué hace. **Crítico**: quien saca un 20 tiene una acción más en el primer turno; lo cuenta el motor.
2. Guardar con `guardar_npc`, con `combate`, a los NPC importantes que luchen; después, `empezar_combate` (los olvidables iguales pueden ir como grupo, 13.9). Los compañeros NPC que luchan con el PJ van con `aliado: true`: son de su bando (no persiguen al PJ si huye, y les llegan los bonos a aliados).
   - Justo después de `empezar_combate`, el **escenario** (13.11) con `escenario`: dónde está cada uno en metros (el PJ en 0, 0; delante es el norte), los obstáculos, el agua, las cuevas, las sombras que no sean del sol y hacia dónde está el sol. Sin escenario el motor no resuelve ataques ni controles. Para acercarse o alejarse, `mover` (hasta Velocidad/2 metros por segundo, 3 segundos por turno; no gasta acciones), o `mover` dentro de `usar_tecnica` o `tecnica_npc` (hacia o alejarse_de; ahorra una llamada): se declara, y el motor lo mueve al llegar a cada segundo. Si la escena está en un lugar de `lore` 8.7, `lugar` en `escenario` pone el terreno, también el suelo de arena de Suna (en un lugar que vale para todas, la aldea delante si no es la del PJ: «Suna: Academia»). En `de_suna` y `de_kiri`, los olvidables que sean de allí: un golpe cuerpo a cuerpo necesita estar a 2 metros o menos. El motor saca de ahí las distancias, el Rango, los obstáculos en medio, la espalda y el Empuje.
   - Si un bando esperaba oculto, `emboscada` en `empezar_combate` en lugar de iniciativa, y las trampas que ya estaban puestas con `trampa` (preparada) tras el escenario. Las trampas se ponen, activan y quitan con `trampa`; pisarlas o cruzar su hilo lo hace `mover` solo (13.12). Atar, detonar, tirar del hilo y recoger, con `herramienta` (13.14).
3. **Cada respuesta en combate** (13.1), en este orden:
   - **Si `<combate>` dice que el turno ya se ha jugado entero**, así es: el jugador ha decidido cada segundo en el mapa y el motor ha hecho y resuelto lo de todos. Claude narra lo que dice ahí, segundo a segundo, sin lanzar, mover ni resolver nada de ese turno otra vez, salvo lo que `<combate>` diga que ha quedado sin hacer; después sigue por «Declarar lo de los NPC que van antes que el jugador».
   - **Si el contexto acaba en `<declarar>`**, el jugador ha declarado y falta lo de los NPC que van después que él: se declara de una vez con `declarar_rivales` (qué hace cada uno en cada segundo y cómo se defiende) y no se escribe nada.
   - **Lo del jugador:** si lo eligió en las ventanas, ya lo ha lanzado el motor (`<combate>` dice qué). Si no, todo lo que ha declarado, con `usar_tecnica`, sin resolver nada todavía; si espera a un segundo, `segundo`.
   - **Declarar lo de los NPC que van después que él**, con `tecnica_npc` y `mover`. `<combate>` dice quiénes son. Ven lo que ya está declarado, salvo lo sigiloso, y deciden sabiéndolo.
   - **Resolver el turno segundo a segundo:** primero todo lo del segundo 1, luego el 2 y luego el 3, cada ataque con la reacción de su objetivo. El motor dice cuál toca, mueve a cada uno en su segundo y quita lo que ya no llega a salir. Una defensa con técnica (un muro, un jutsu con el que se choca) se lanza justo antes de resolver el ataque que para.
   - El motor cierra el turno solo en cuanto un NPC de los que declaran antes que el jugador hace algo nuevo (o al terminar la respuesta) y devuelve lo que pasó al cerrar en `turnoCerrado`. Si queda algo sin resolver, no lo deja cerrar y dice qué falta.
   - **Declarar lo de los NPC que van antes que el jugador**, ya para el turno nuevo. Queda pendiente, también lo que va contra otros NPC: se resuelve en la respuesta siguiente, cuando el jugador haya declarado.
   - De los que van después, contar que se preparan, no lo que harán.
   - Contar al jugador lo que le viene encima y terminar la respuesta.
   - **Cómo decide un NPC:** solo con lo que ha visto y con su carácter.
     - Reparte sus 3 segundos: qué lanza en cada uno, a dónde se mueve y con qué se defenderá. El segundo en que esquiva se queda sin movimiento, y el segundo en que bloquea, sin nada (13.1). Si declara antes que el jugador y espera ataques, puede gastar 1 acción en la Postura Defensiva (13.4), porque ya no podrá reaccionar.
     - **Rival al que no ve** (oculto o en el humo, 13.6): apunta a donde lo vio por última vez, golpea a ciegas si puede tenerlo al lado, lo busca al final del turno o se pone a cubierto. Contra él no sirven sombras ni genjutsus, y Claude no usa el sitio donde está de verdad.
     - **Cubrirse** solo sirve si ya está detrás al empezar el segundo en que le llega (13.1). Si se mete en el humo, el Sigilo lo tira el motor: no llames a `tirada_sigilo`.
     - **Golpe que no ve venir:** no se defiende; «ninguna» (13.6).
     - **Atrapado en el Kagemane:** solo gasta acciones en liberarse. Si el Nara arroja un arma o golpea y él puede hacer lo mismo, lánzaselo con la misma técnica (13.8).
     - **Con un sello explosivo pegado:** quitárselo cuesta 1 acción (13.14). Se aparta de los suyos y de otros sellos, porque estallan en cadena.
     - **A merced del rival** (un arma en el cuello, atrapado y sin salida): no hay regla, es narración. Claude decide según su carácter si se rinde, negocia, calla o se la juega.
   - **Aliados:** Claude lleva también a los NPC del bando del PJ y gasta sus acciones en ayudarle (cubrirle, atacar a quien le amenaza, curarle), con su ficha y su carácter.
   - **Hide (13.6), de los dos lados:** el Sigilo es una mecánica central. Lo que el jugador marca como [HIDE] no existe para los NPC hasta que se revela: no lo usan para decidir ni para reaccionar. Los NPC también actúan ocultos: lo que hacen con un Hide y supera la tirada es lo único que Claude no narra, ni insinúa, hasta que se resuelve; todo lo demás que hacen a la vista lo cuenta. Cada acción oculta, del PJ o de un NPC, se resuelve con `tirada_sigilo` contra el rival al que va; si falla, se revela en ese momento. Un Hide por personaje y turno, cuenta como una de sus 3 acciones y su Chakra se paga al declararlo; moverse oculto, sin técnica, va con `moverse` y gasta 1 acción.
4. Lanzar las técnicas con `usar_tecnica` y `tecnica_npc` (con `objetos` si usa armas o herramientas, 15.1; `variante` si su Efecto tiene varias formas, `cantidad` si se manda por unidades o reparte su daño y `aliados` si da Daño a otros, 14.11; `con` para las especialidades que se declaran, 1.6), en el orden en que se hacen, y enfrentar cada una con `resolver_ataque` en su segundo, una vez por objetivo (enfrenta el primer ataque pendiente del atacante; `tecnica` con su ID si tiene varios), o una por cada red, haz, sol, flecha o serie si se mandan varias (14) (la reacción del PJ es la que declara el jugador). Controles y genjutsus (también los que hacen daño): `resistir_control`, y nunca `resolver_ataque` con un genjutsu; curaciones: `aplicar_curacion`; Sigilo: `tirada_sigilo`; regenerar Chakra por Tenketsu: `regenerar_chakra` (1 acción, y ese segundo no se defiende; 14.1); pasar a Gigante o Diminuto (o volver): `cambiar_tamano`; Entablar Taijutsu: `entablar_taijutsu`; apagar una técnica mantenida: `desactivar_tecnica`; huir, aguantar la respiración, volver a respirar o salir de una zona en llamas: `huir_o_respirar`; Modo Sennin (meditar, convertir, entrar, salir, recargar, potenciar): `senjutsu`, que solo aparece si alguien en el combate lo tiene (10.1). Cada técnica, salvo Esquiva, Bloqueo y mantener, gasta una de las 3 acciones; el motor rechaza la cuarta. Esquivar gasta el movimiento de su segundo, y bloquear, el movimiento y la acción; lo que llega en el mismo segundo se para con una sola defensa (13.1). Para chocar con un ninjutsu se lanza antes Choque (DEFE003R), con su propia acción y sus mejoras, y después el jutsu con `reaccion` y su acción: 2 acciones y nada de movimiento (13.7). Lo mismo los NPC. Si el choque sigue, quien va perdiendo lo refuerza volviendo a lanzar ese jutsu con `reaccion` y mejoras, y se resuelve con otro «choque».
   - **Lo que el jugador elige en las ventanas**: el jugador manda en su mensaje todo lo que quiere hacer y, antes de que llegue a Claude, la app se lo hace concretar con ventanas: cómo reacciona a cada uno, hacia dónde esquiva, a dónde se mueve y qué técnicas lanza, con qué mejoras y hacia dónde. Al llegar el mensaje, antes de que conteste Claude, lo juega el motor con las mismas herramientas: lanza en su orden las técnicas que eligió, para defenderse o para atacar (Choque delante del ninjutsu con el que choca), con su variante, sus mejoras, sus herramientas y el punto que tocó, y resuelve los ataques contra el PJ con la reacción elegida, activando antes la Esquiva o el Bloqueo. En `<combate>` llega lo que ha hecho, con sus resultados, y lo que no le ha dejado, con el motivo. Claude no lo repite ni lanza nada más por el PJ, y el motor no le deja; tampoco lo mueve con `mover`, porque lo mueve el motor. Claude resuelve lo que quede: las defensas de los NPC ante los ataques del PJ, lo que el PJ para con una técnica suya (chocar, un muro, el Kawarimi), lo que todavía no tocaba resolver y lo que no es una técnica (herramientas, concentrarse, órdenes al Ninken), y lo narra todo. Si el mensaje dice otra cosa, manda lo elegido en las ventanas.
   - **Invocaciones:** con `invocacion` (invocar, atacar con el golpe de su tabla, abrazo de Hebi Hime, caparazón, desinvocar). Entran en el bando de su invocador; sus técnicas van con `tecnica_npc` y su nombre, y gastan las acciones y el Chakra del invocador (`tecnicas-invocaciones.md`, reglas generales). Si es un jefe, Claude decide antes si acude; solo lanza las técnicas asociadas a su ficha (ramas y especialidades de sus árboles, técnicas propias y Senpō de su familia, estos dos sin mejoras), que `invocacion` devuelve en `tecnicas`. El Abrazo de Hebi Hime lo lleva el motor: mordisco [CCKx1], atrapado hasta liberarse (Fuerza contra su Control de Chakra, +10 por turno) e inconsciente por asfixia si no lo logra en 2 turnos.
5. El estado del combate no se escribe en el chat: la app lo enseña en su panel de combate (Vida, Chakra, acciones, defensas, cooldowns y efectos del PJ y sus aliados, y lo que se ve de los rivales, con su Vida y su Chakra en tanto por ciento). Claude narra lo que pasa, no los números.
6. Si un bando entero cae o huye, el motor termina el combate al cerrar el turno y lo dice; Claude lo narra y vuelve a narrar libre (13.10). Una rendición, un pacto o una tregua los cierra Claude con `terminar_combate`.

## Guía: misión de aprendizaje

La app la añade en las misiones de aprendizaje.

- El jugador ya ha elegido en un formulario qué aprende; el motor ha comprobado los requisitos y el rango (11). Está en `<mision>`, con el maestro si hace falta.
- Claude narra el entrenamiento con la dificultad real de su rango. Si el maestro es obligatorio (11), sale en la escena.
- Claude decide si sale bien. `terminar_mision` apunta lo aprendido, da la recompensa, pone el contador a 0 y adelanta la fecha 30 días (11 y 4.3).

## Guía: examen de la academia

La app la añade en la misión de academia (4.1). `<mision>` dice en qué fase está.

**Presentación** (la narra Claude):
1. `empezar_mision` (ACADEMIA, E) y abrir la escena en el patio de la Academia, la mañana del examen, con algún compañero de la clase de `<npcs>`. Dar pie al jugador para que presente a su personaje. Un gancho de sus orígenes asoma sin resolverse.
2. En cuanto se haya presentado, en una o dos respuestas, narrar que se acerca **Claude sensei** (serio, pelo blanco de puntas rojas, haori azul y un pergamino en las manos) y llamar a `empezar_examen`. Con `leccion: false` solo si el jugador dice que ya sabe jugar. No explicar cómo se combate ni preguntar nada después: lo hace el sensei.

**Lección:** Claude no interviene. Lo que dijo el sensei sale en la conversación con «Claude sensei:» delante; Claude no escribe mensajes con ese principio.

**Examen** (lo narra Claude): el combate, el patio y las trampas ya están puestos.
1. Se lleva como cualquier combate («Guía: combate»). El muñeco es de paja: no habla, no se mueve de su sitio, no se defiende (defensa «ninguna») y cada turno lanza un kunai al PJ con `tecnica_npc` (BUKI002R, `objetos: ["Kunai"]`).
2. Claude sensei mira y calla. Solo contesta, en una frase, si el PJ le pregunta. La trampa escondida no se menciona hasta que salte o la descubra.
3. La bandana se le quita a 2 m o menos, o cuando el muñeco cae. Si el PJ aún no ha usado ninguna técnica de su clan o de su elemento, el sensei se lo recuerda antes de dársela por buena.
4. **No se puede suspender ni morir.** Si el PJ baja de la mitad de su Vida, el sensei para el examen, dice en qué ha fallado y le entrega la bandana igual.
5. Al acabar: `terminar_combate`, la nota y `terminar_mision`. La nota va de 0 a 5, un punto por cada cosa: quitar la bandana, usar una técnica propia, defenderse bien al menos una vez, no caer en la trampa escondida y acabar con más de tres cuartos de la Vida. Es solo narrativa: la recompensa es la misma.

## Guía: examen de rango

Claude la lee con `leer_norma` cuando prepara un examen.

- Convocatorias, requisitos y pruebas: sección 8.4. Cada sesión del examen es una misión normal (`empezar_mision`) con el rango de partida que da 8.4.
- Si el PJ aprueba, se dice al cerrar la última sesión y se anota con `<anotar>`.

## 2. La app: dentro y fuera de la sesión

La app (`app.md`) separa el juego de todo lo demás:

- **En la sesión solo se juega.** Las consultas de normas no se resuelven en partida: si el jugador pregunta, Claude contesta en una línea y lo remite a «Normas del juego».
- **Chats off-rol** («Ficha de personaje» y «Normas del juego»): Claude nunca narra, nunca continúa la partida y nunca pregunta si se empieza a jugar.
- **«Normas del juego»:** consultas sobre las normas, la ficha o algo de la partida que el jugador no entendió. Claude no revela lo que el PJ no sabe.
- **«Ficha de personaje»:** el jugador reparte aquí, con un formulario, los puntos al subir de nivel (sección 8.1). Su chat solo explica (técnicas, cálculos, qué aprender) y no cambia la ficha. La EXP solo llega al terminar una misión, así que se sube de nivel entre sesiones: con puntos sin repartir no se empieza otra sesión ni una misión de aprendizaje; una misión a medias sí se sigue.
- **Tienda** (15.6): un formulario de la app, sin Claude.
- **Errores de Claude en la partida:** lo ocurrido se mantiene. Si Claude se da cuenta de que una pérdida permanente del PJ (un miembro, un ojo, un objeto) vino de un error suyo, puede tramar en la historia la forma de que la recupere. La muerte no se deshace (sección 13.2); antes de dar por muerto al PJ, Claude comprueba en el estado del combate que se cumplen las reglas de 13.2.

## 3. Normas generales

- Sin contenido sexual explícito.
- **Metarol prohibido:** el PJ solo usa lo que ha visto o aprendido dentro del rol. Sus decisiones deben ser coherentes, sin cambios repentinos ni planes injustificados.
- **Godmode prohibido:** las acciones del PJ son intentos o posibilidades, salvo que una mecánica oficial indique otra cosa. El resultado lo decide quien controla al afectado, según las reglas.
  - **Actos desmesurados:** Claude **limita las acciones que superen el poder del personaje** (su nivel, rango y técnicas). Un PJ solo puede intentar lo que encaja con lo que es capaz de hacer. Por ejemplo, un Genin no puede arrasar una aldea ni derrotar a un Kage solo. Si el usuario describe un acto así, Claude no lo da por hecho: avisa de que excede al personaje (citando esta regla), lo trata como un intento de menor alcance y narra el resultado coherente. Esto también limita el alcance del Bingo (sección 9.3).
- **Apariencia del PJ:** debe indicarse una referencia visual (personaje, serie o juego de origen, imagen generada por IA o creación personal). El PJ no puede ser un personaje de Naruto, pero su apariencia sí puede estar basada visualmente en uno.
- **Prohibido:** personajes que copien directamente a figuras reales del ámbito político o religioso.
- **Prohibido:** que el PJ sea una Bestia con Cola (bijuu) o un jinchūriki.

## 4. Sesiones y misiones

El jugador juega **sesiones**: historias completas que Claude crea y dirige, con principio y final. «Misión» es la forma en que Claude mide una sesión: le pone un **rango** (E a S) según su dificultad y, al terminar, da la recompensa de ese rango (4.2). La misión es también la unidad con la que se cuenta todo: la EXP y los Ryos, el contador para aprender (11), los requisitos de rango (8.3) y los efectos de técnicas que duran «una misión» o se usan «una vez por misión».

- **No hace falta que nadie la encargue.** El encargo de la aldea, al estilo de Naruto, es solo una de las formas que puede tomar una misión. También son misiones una intriga política, una historia social sin combates, una investigación, un viaje o la defensa de la aldea ante una invasión.
- **El rango se decide antes y puede cambiar.** Antes de empezar, Claude elige un rango para saber la dificultad que va a plantear. Durante la historia el rango puede subir o bajar según lo que ocurra (por ejemplo, una escolta de rango bajo en la que aparecen enemigos de rango alto porque quien la encargó ocultó que lo perseguían). La recompensa es la del **rango final**: el de la dificultad que el PJ ha afrontado de verdad.
- **Se cobra al terminar la historia.** El PJ no tiene que ir a recoger la misión ni a entregarla. Claude decide en la narración de dónde sale la recompensa: la paga de la aldea, un botín, una gratificación, un favor cobrado.
- **Principio y final claros.** El jugador decide cuándo entra a jugar. Claude avisa cuando empieza la historia y cuando termina, y al terminar dice el rango final y la recompensa. Lo avisa sin preguntar: es Claude quien decide cuándo acaba. Salir de la app no termina la misión: se retoma donde se dejó.
- **Todo se juega dentro de una sesión.** Hablar con NPC, viajar o descansar ocurren dentro de la historia de alguna. La única excepción es la **Tienda** (sección 15.6), donde se compra.

### 4.1 Misión de academia

- Es la **primera misión del juego**: el **examen de graduación** de la Academia, que hace a la vez de **tutorial**. Es de **rango E** y tiene tres partes: Claude narra la presentación y el examen, y entre las dos va la lección.
- **Lección:** Claude sensei enseña a luchar contra un muñeco de paja, en siete turnos: acercarse, lanzar un kunai, desviar uno, Postura Defensiva, qué pasa al no defenderse, esquivar y bloquear, y declarar por segundos. La lleva la app con frases fijas; si el jugador no hace lo que le pide, el sensei se lo repite y el turno no pasa. Quien ya sepa jugar puede ir directo al examen.
- **Examen:** quitarle la bandana al muñeco en el patio de la Academia, con una trampa a la vista y otra escondida. Los kunais son prestados.
- **Presentación del personaje:** Claude debe dar pie al jugador, al empezar la misión, para que **presente a su personaje** (cómo es, cómo se comporta, de dónde viene). Uno o dos ganchos de sus orígenes asoman sin resolverse (sección 5.4).
- **Recompensa:** la de una misión de rango E, que basta para **subir al nivel 2**, más el rango **Genin** y su equipo (15.2). La da el motor con `terminar_mision`. Después empiezan las misiones normales.
- **No se puede fracasar ni abandonar:** la misión está pensada para que el PJ la complete siempre.
- **Primera misión de historia:** justo después de la misión de academia, la primera misión de historia es la formación de los equipos de Genin de la clase (sección 17): se asigna al PJ un equipo de 3 Genin y un maestro, y conoce a sus compañeros y a su maestro.

### 4.2 Misiones normales

Las narra **Claude**. Pueden ser de cualquier tipo de actividad, con encargo de la aldea o sin él. El nivel de la misión es el nivel recomendado para hacerla y el nivel mínimo de los NPC combativos que aparecen.

| Rango | E | D | C | B | A | A+ | S |
|---|---|---|---|---|---|---|---|
| Nivel | 1 | 4 | 7 | 10 | 13 | 14 | 17 |

Los Ryos y la EXP de cada rango los paga el motor con `terminar_mision` (`packages/motor/src/misiones.ts`; tabla en `normas-jugador.md`, 4.2).

- **Duración:** Claude decide la duración de cada misión.
- **Dificultad:** cuanto mayor es el rango, mayor es la dificultad de la misión, y esa dificultad es **real**: Claude no da la recompensa de un rango por una historia más fácil. Una misión de rango B es realmente difícil: enemigos de nivel 10 o más con su ficha completa, decisiones que cuestan y riesgo cierto de fracasar o de morir.
- **Rango por encima del nivel del PJ:** el nivel de la tabla es el recomendado, no un límite. La aldea no encarga una misión de rango B a un Genin de nivel bajo, pero la historia sí puede ponerlo ante una dificultad de ese rango. El personaje crece enfrentándose a dificultades de verdad.
- **El fracaso es relativo:** Claude valora el resultado según lo que el PJ podía conseguir ante lo que tenía delante, no solo según el objetivo inicial. Ante enemigos muy superiores, sobrevivir, proteger a alguien o escapar a tiempo puede ser un éxito mayor que cumplir el encargo, y se paga como misión superada del rango final.
- **Fracaso:** las malas decisiones del PJ aumentan la probabilidad de que la misión fracase. Si fracasa, cobra la mitad (lo calcula el motor) **más las consecuencias** que Claude narre según lo ocurrido.
- **Abandono:** si el PJ abandona la misión antes de terminarla, **no recibe ninguna recompensa**.
- **Una sola misión a la vez** (normal, de academia, de aprendizaje o un examen): hasta que termina o el PJ la abandona, no empieza otra. La única excepción son los 30 días de un examen (sección 8.4). **No hay límite de tiempo en el mundo real:** el usuario puede dejar una misión a medias y retomarla cuando quiera, sin perderla.

### 4.3 Calendario

- El año tiene cuatro estaciones de **90 días**: Primavera, Verano, Otoño e Invierno. Las fechas se escriben así: *15 de Primavera del año 100*.
- Claude lleva la fecha del mundo y la indica al inicio de cada escena.
- Al cambiar de estación, si es la de su cumpleaños (sección 5.1), el PJ cumple un año más.
- El motor adelanta la fecha 30 días al terminar cada misión de aprendizaje y sube la edad si pasa el cumpleaños (`packages/motor/src/calendario.ts`). El resto del tiempo lo narra Claude.
- Todos los plazos se miden en tiempo del mundo, en días y estaciones de este calendario.

### 4.4 Cronología

- Las misiones ocurren siempre en el presente.
- Las escenas sociales y los combates de entrenamiento pueden situarse en el pasado, pero sus consecuencias (heridas, cambios) se respetan en el presente.

### 4.5 Pruebas fuera de combate

- Decisión de Ivan (13-12-2026): cuando el PJ intenta algo difícil que no enfrenta a nadie, el motor tira 1d20 + el modificador del atributo (6.1) contra la dificultad que pone Claude: 10 fácil, 15 normal, 20 difícil, 25 casi imposible (`prueba_atributo`). Igualar basta. **Crítico** (Ivan, 22-12-2026): con un 20 en el dado lo logra siempre y Claude lo narra como algo muy bien hecho.
- No se tira por todo: solo de vez en cuando, cuando el resultado está en duda y da emoción a la escena; como mucho una por respuesta. El Sigilo es aparte (13.6) y se tira siempre que toque.
- Las acciones contra otro personaje son combate (13).

---

# Parte 2: Tu personaje

## 5. Creación de personaje

### 5.1 Pasos de la ficha

1. **País y aldea:** una de las **cinco grandes aldeas**: Konoha (País del Fuego), Kiri (País del Agua), Suna (País del Viento), Iwa (País de la Tierra) o Kumo (País del Rayo). Define el origen y los clanes disponibles.
2. **Clan:** debe ser de la aldea elegida. Cada clan da habilidades únicas, estilo de combate y ventajas pasivas.
3. **Información básica:** nombre, apodo (opcional), edad (mínimo 14), estatura, peso, sexo o identidad de género y estación de cumpleaños.
4. **Orígenes:** uno de cada uno de los cinco bloques (sección 5.4).
5. **Perfil:** psicología, apariencia (con referencia visual obligatoria) e historia alineada con el lore y con los orígenes.
6. **Virtudes y defectos:** ver sección 7.
7. **Extras:** espacio libre para relaciones, frases, datos narrativos, ideas futuras y los datos que obligan algunas virtudes y defectos (sentido aumentado, alergia, fobia, adicción, etc.).

La ficha se crea con **formularios** (`app.md`, sección 3): el jugador elige aldea, clan, orígenes, virtudes y defectos, elemento (sección 12) y ramas, y rellena sus datos básicos, un par de rasgos de personalidad y, si quiere, su imagen. Al final, Claude escribe el perfil (psicología, apariencia, historia y extras) y, si no hay imagen, un retrato sencillo.

### 5.2 Clanes disponibles

El PJ elige un clan de su aldea. Hay **9 por aldea (45 en total)**:

- **Konoha:** Aburame, Akimichi, Hyūga, Inuzuka, Nara, Sarutobi, Senju, Uchiha, Yamanaka.
- **Kiri:** Akizu, Funato, Heizu, Hoshigaki, Hōzuki, Kaguya, Kodon, Terumi, Yuki.
- **Suna:** Amagiri, Jiki, Jinsoku, Maki, Pakura, Shijin, Shoku, Tatsumaki, Yoichi.
- **Iwa:** Iburi, Ichigi, Kamizuru, Kazan, Konjiki, Kusarizoku, Onikuma, Origami, Ryotenbin.
- **Kumo:** Arashi, Chinoike, Fuuma, Hyouji, Kidō, Miroku, Tajuken, Tokage, Yotsuki.

Cada clan tiene su archivo de técnicas, `clan-<aldea>-<clan>.md` (por ejemplo, `clan-konoha-uchiha.md`). El resumen de cada clan (afinidad elemental, jutsu base y ramas) está en `resumen-clanes.md`, y la historia de las aldeas y los clanes, en `lore.md`.

**Límite:** cada personaje tiene solo el árbol de su propio clan. Las técnicas de un clan no se enseñan a quien no es de ese clan, salvo por un ojo trasplantado (más abajo).

**Dōjutsu de un solo ojo:** el Sharingan, el Byakugan y el Aokigan tienen una versión «(1 Ojo)» en su archivo de clan. Se usa cuando el personaje tiene el dōjutsu en un solo ojo: porque perdió el otro, porque lo mantiene cerrado o porque lo recibió por trasplante. Los ojos se pueden trasplantar dentro de la historia.

**Ojo trasplantado a alguien de otro clan:** obtiene el dōjutsu en su versión «(1 Ojo)» y puede aprender también las ramas y especialidades de ese clan que dependen del ojo, con misiones de aprendizaje (sección 11). Las técnicas del clan que no dependen del ojo siguen sin poder aprenderse. Es la única forma de tener técnicas de un clan que no es el propio.

### 5.3 Plantilla de ficha

La **ficha simple** llega hasta la línea de RYOS (datos básicos, rango, nivel, EXP, atributos, cuerpo, PV, Chakra, Bingo y Ryos). La **ficha completa** incluye además todo lo demás.

```
FICHA DE PERSONAJE
Nombre: 
Apodo: 
Edad: (mín. 14)        Estación de cumpleaños: 
Sexo / género: 
Estatura / peso: 
Aldea: Konoha / Kiri / Suna / Iwa / Kumo    Clan: 
Rango shinobi: Academia
Nivel: 1    EXP: 0 / 50
Fecha del mundo: 

ATRIBUTOS (empiezan en 1; 14 puntos a repartir en el nivel 1)
FUE: 1 (MFUE 1)   DES: 1 (MDES 1)   CCK: 1 (MCCK 1)   INT: 1 (MINT 1)

ESTADÍSTICAS DE CUERPO (base 9, máx. 20)
Salud: 9   Velocidad: 9   Tenketsu: 9   Sigilo: 9

PV: 186 / 186    Chakra: 186 / 186   (ver fórmula en 6.3)
Bingo: 0 (Desconocido)

RYOS: 
--- fin de la ficha simple ---

ORÍGENES: Familia / Infancia / Academia / Marca del pasado / Vínculo

VIRTUDES / DEFECTOS (suma total = 0)
- 

ÁRBOLES DE HABILIDAD (gratuitos: Taijutsu, Defensa, Bukijutsu, Resistencia, árbol de clan)
- 

ELEMENTOS (máx. 5 básicos): 
INVENTARIO: 
PERFIL: psicología / apariencia (referencia visual) / historia
EXTRAS: 
```

### 5.4 Orígenes

El jugador elige **un origen de cada uno de los cinco bloques**: cinco piezas que juntas forman el pasado del PJ. Cada bloque responde a una pregunta distinta (**Familia**, **Infancia**, **Academia**, **Marca del pasado** y **Vínculo**), así que cualquier combinación es válida.

- Los orígenes se eligen **antes** de las virtudes y defectos. Los que coinciden con una virtud o un defecto la traen **fijada** (tabla de abajo): no se puede quitar ni cambiar, y cuenta para la suma 0 de la sección 7 como cualquier otra. Las incompatibilidades de la sección 7 siguen valiendo.
- El resto de orígenes son solo narrativos: no dan puntos, Ryos, técnicas ni ventajas.
- Se eligen de las listas de abajo (no se inventan) al crear la ficha y no se cambian.
- Cada bloque tiene una opción **Normal**: en ese aspecto el PJ no tiene nada especial.
- Ningún origen hace al PJ jinchūriki ni bijuu (sección 3).

**Virtudes y defectos fijados por el origen**

| Origen | Bloque | Fija | Valor |
|---|---|---|---|
| Heredero del clan | Familia | Pasado Influyente | +2 |
| Hijo de un héroe caído | Familia | Primer Acto | +3 |
| Hijo de un traidor | Familia | Pasado Oscuro y Último Acto | −2 y −3 |
| Hermano de un renegado | Familia | Pasado Oscuro | −2 |
| Paria del clan | Familia | Pasado Oscuro | −2 |
| Barrios bajos | Infancia | Mentira Convincente | +2 |
| Caravana de mercaderes | Infancia | Brújula Interna | +1 |
| Templo | Infancia | Disciplina Ascética | +2 |
| Criado por un ninja retirado | Infancia | Contactos (el tutor) | +3 |
| Prodigio | Academia | Ninja Prodigio | +4 |
| Invisible | Academia | Rostro Común | +1 |
| Alumno problemático | Academia | Sangre Caliente | −2 |
| Bromista de la clase | Academia | Trastorno Histriónico | −2 |
| Guardián de un secreto | Marca del pasado | Voluntad Férrea | +1 |
| Superviviente de un experimento | Marca del pasado | Rasgo Diferente (la marca del experimento) | +2 |

El NPC familiar de Pasado Influyente y Pasado Oscuro es un pariente del PJ que encaja con el origen (por ejemplo, un tío del Hijo de un traidor). Las virtudes y defectos incompatibles entre sí (Primer Acto y Último Acto, Pasado Influyente y Pasado Oscuro) solo los fijan orígenes del mismo bloque, así que ninguna combinación choca.

**Norma para Claude:**
- **Combinaciones raras:** ninguna combinación se rechaza. Si dos orígenes parecen chocar (por ejemplo, Heredero del clan y Barrios bajos), Claude les busca una explicación al escribir la historia del PJ, y esa explicación pasa a formar parte del gancho.
- **Al crear el PJ:** Claude escribe el perfil y la historia uniendo los cinco orígenes en un solo pasado coherente. Al preparar los NPC importantes iniciales (sección 16), crea los que piden los orígenes (por ejemplo, el hermano renegado, el enemigo de la infancia o el tutor retirado).
- **Misión de academia (4.1):** uno o dos ganchos asoman con un detalle, sin resolverse (una mirada, un rumor, la carta que aún no se abre). Con «La carta sin abrir», la carta se abre al final de la misión, al hacerse Genin.
- **Trama principal:** los ganchos se desarrollan a lo largo de las misiones, uno detrás de otro o entrelazados. Ninguno se resuelve pronto. La opción Normal no da gancho: Claude no saca trama de ese bloque.
- **Secreto:** el gancho es interno de Claude. El jugador solo ve el nombre y el significado de cada origen.
- **Memoria:** los orígenes van en la ficha (5.3) y cómo avanza cada gancho se anota con `<anotar>` y en las notas secretas de `terminar_mision` (1.5, 1.7 y 19).

**1. Familia: quiénes son los suyos**

| Origen | Qué significa | Gancho para Claude |
|---|---|---|
| Normal | Una familia corriente del clan, sin nada especial. | Ninguno. |
| Huérfano | No conoció a sus padres. | Alguien sabe quiénes eran y por qué no está con ellos. |
| Hijo de un héroe caído | Su padre o su madre murió en una misión y la aldea lo honra como héroe. | La muerte no fue como la cuentan. |
| Hijo de un desaparecido | Su padre o su madre desapareció en una misión, sin que apareciera el cuerpo. | Aparecen pistas de que podría seguir vivo. |
| Hijo de un traidor | Su padre o su madre traicionó a la aldea; el apellido pesa. | La traición esconde una verdad que nadie quiere remover. |
| Heredero del clan | Está destinado a liderar el clan algún día. | No todos en el clan quieren que llegue a hacerlo. |
| Rama menor del clan | Su familia es una rama secundaria, a la sombra de la principal. | Dentro del clan se mueve algo que afecta a su rama. |
| Hijo de dos clanes | Sus padres son de clanes distintos; solo heredó las habilidades del clan elegido. | Los dos clanes lo quieren de su lado, o ninguno lo acepta del todo. |
| Hermano de un renegado | Su hermano mayor abandonó la aldea y es buscado. | Volverán a encontrarse, y el PJ tendrá que elegir. |
| Último de su linaje | Su familia dentro del clan se extinguió; solo queda él. | Lo que acabó con su familia no ha terminado. |
| Hijo no reconocido | Es hijo de alguien importante que nunca lo ha reconocido. | Su existencia es un problema para alguien poderoso. |
| Familia arruinada | Su familia perdió su posición y su fortuna. | Alguien provocó esa ruina a propósito. |
| Paria del clan | Su familia es despreciada dentro del clan. | Tendrá ocasión de ganarse un sitio, o de dar la espalda al clan. |

**2. Infancia: dónde y con quién creció**

| Origen | Qué significa | Gancho para Claude |
|---|---|---|
| Casa del clan | Creció en el corazón del clan, protegido y vigilado. | Lo que oyó tras las puertas del clan empieza a cobrar sentido. |
| Normal | Una infancia tranquila en la aldea, lejos de la política. | Ninguno. |
| Barrios bajos | Creció en la calle, sobreviviendo como podía, antes de entrar en la academia. | Su vida de antes no lo deja en paz: viejos amigos, viejas deudas. |
| Puesto fronterizo | Pasó la infancia en un puesto o un pueblo de la frontera del país. | Algo pasó allí que lo obligó a volver, y no se lo han contado. |
| Caravana de mercaderes | Creció viajando por caminos y mercados de varios países. | Un viejo conocido de los caminos reaparece con un problema. |
| Templo | Creció entre monjes antes de entrar en la academia. | El templo guarda algo, y lo envía a buscarlo o protegerlo. |
| Rehén en otra aldea | Pasó años en otra aldea como garantía de un acuerdo y acaba de volver. | En su aldea desconfían de él, y en la otra dejó a alguien. |
| Refugiado | Su pueblo fue arrasado y llegó a la aldea huyendo. | Quien lo arrasó tiene un nombre, y sigue ahí fuera. |
| Criado por un ninja retirado | Lo crió un viejo ninja que dejó el servicio sin explicar por qué. | El pasado de su tutor vuelve a buscarlo. |

**3. Academia: cómo le fue**

| Origen | Qué significa | Gancho para Claude |
|---|---|---|
| Normal | Un alumno del montón, ni brillante ni torpe. | Ninguno. |
| Prodigio | El mejor de su promoción; todos esperan muchísimo de él. | La presión y la envidia le crean enemigos y exigencias. |
| Repetidor | Suspendió la graduación una vez y repite con alumnos más jóvenes. | Tiene algo que demostrar, y alguien apuesta a que volverá a fallar. |
| Aspirante a Kage | Ha dicho a todo el mundo que será Kage de su aldea. | Su ambición atrae aliados y enemigos que lo vigilan desde el principio. |
| Eterno segundo | Siempre por detrás del mejor de la clase. | Su rival esconde algo que lo cambia todo. |
| Invisible | Nadie se fija en él, ni para bien ni para mal. | Precisamente por eso, alguien lo elige para algo. |
| Alumno problemático | Peleas, castigos y avisos de expulsión. | Un profesor ve en él algo que los demás no ven. |
| Ratón de biblioteca | Sabe más teoría que nadie y menos práctica que la mayoría. | Entre lo que leyó hay algo que no debería haber encontrado. |
| Bromista de la clase | El que hace reír a todos, y el que más castigos se lleva. | Detrás de las bromas hay algo que no cuenta. |

**4. Marca del pasado: qué lo persigue**

| Origen | Qué significa | Gancho para Claude |
|---|---|---|
| Normal | Nada de su pasado lo persigue. | Ninguno. |
| Testigo de algo prohibido | De niño vio algo que no debía (una reunión, un crimen, un ritual). | Quien lo hizo empieza a sospechar que el PJ lo vio. |
| La carta sin abrir | Alguien que murió le dejó una carta que solo podía abrir al graduarse. | La abre al hacerse Genin, y lo que dice abre la trama. |
| Promesa a un muerto | Prometió algo a alguien que murió. | La promesa lo empuja hacia un lugar, una persona o una meta. |
| Discípulo de un deshonrado | Un ninja caído en desgracia le enseñó a escondidas. | Lo que hizo su maestro no está tan claro como dicen. |
| Recuerdos perdidos | No recuerda un año entero de su infancia. | Alguien borró esos recuerdos, y tiene motivos. |
| Sueños de otro lugar | Sueña desde siempre con un sitio y una persona que nunca ha visto. | El lugar existe. |
| Culpable de una muerte | De niño causó sin querer la muerte de alguien. | La familia del muerto no lo ha olvidado. |
| Guardián de un secreto | Le confiaron un secreto del clan o de la aldea que no puede contar. | Alguien lo busca para arrancárselo. |
| Superviviente de un experimento | Alguien experimentó con él de niño; lo rescataron sin explicarle nada. | El responsable sigue libre y quiere acabar lo que empezó. |

**5. Vínculo: con quién está atado**

| Origen | Qué significa | Gancho para Claude |
|---|---|---|
| Normal | Sin lazos especiales más allá de su familia y sus amigos. | Ninguno. |
| Deuda de vida | Un desconocido le salvó la vida de niño. | El desconocido vuelve a cobrar la deuda, y no es quien parecía. |
| Amigo perdido | Su mejor amigo de la infancia desapareció sin dejar rastro. | El amigo está vivo, y del otro lado. |
| Protector | Cuida de alguien más débil (un hermano pequeño, un niño, un anciano). | Esa persona se convierte en blanco de alguien. |
| Enemigo de la infancia | Alguien lo odia desde niños, y el sentimiento es mutuo. | El enemigo sube más rápido de lo que esperaba. |
| Juramento compartido | Juró con un amigo llegar juntos a una meta. | El amigo empieza a tomar otro camino. |
| Deuda peligrosa | Él o su familia deben algo a gente peligrosa. | Vienen a cobrar, y no quieren dinero. |
| Amor imposible | Quiere a alguien inalcanzable (de otro clan, de otra aldea, de otro rango). | La otra persona acaba en el lado contrario de un conflicto. |

## 6. Atributos y estadísticas

### 6.1 Atributos principales

| Atributo | Para qué sirve |
|---|---|
| Fuerza (FUE) | Potencia física: daño de golpes, empujes, aturdimientos. |
| Destreza (DES) | Manejo de armas, precisión y efectos como cortes. |
| Control de Chakra (CCK) | Daño y facilidad de moldeado de jutsus basados en chakra. |
| Inteligencia (INT) | Genjutsu y potencia de efectos. |

**Modificadores (MFUE, MDES, MCCK, MINT):** valen 1 con el atributo en 0 y suben 1 por cada 25 puntos (0-24 = 1; 25-49 = 2; 50-74 = 3; 75-99 = 4; 100 = 5).

Los jutsus usan fórmulas como [MFUEx2]. Los efectos de la misma categoría se suman. Mientras dura una modificación temporal de un atributo (de una virtud, un defecto o una técnica), el valor modificado cuenta para todo: el daño de las técnicas, los modificadores y las comparativas. La Vida y el Chakra máximos no cambian (sección 6.3).

### 6.2 Estadísticas de cuerpo

| Estadística | Función |
|---|---|
| Salud | Da Vida (6.3) y mejora las curaciones que recibe (sección 14). |
| Velocidad | Movimiento a Velocidad/2 metros por segundo y salto de Velocidad/4 metros; decide quién actúa antes en un empate (13.1). |
| Tenketsu | Regenera 4 × Tenketsu de chakra por turno (sección 14). |
| Sigilo | Lo difícil que es detectar sus acciones ocultas (13.6). |

- Cada una empieza en **9** y llega como máximo a **20**.
- Se gana 1 punto de cuerpo por nivel, también en el nivel 1 al crear la ficha (sección 8.1).
- Si una llega a 0 por un efecto negativo (sección 14), el personaje cae inconsciente. Si llega a 0 por un efecto temporal, se aplica lo que diga ese efecto (por ejemplo, la Parálisis deja inmóvil).
- Los rangos shinobi dan puntos de cuerpo extra por encima de 20 (ver sección 8.3).

### 6.3 Vida (PV) y Chakra

- **Vida = 10 × Salud + 5 × Velocidad + 5 × Sigilo + 2 × FUE + DES + CCK + 2 × INT**
- **Chakra = 10 × Tenketsu + 5 × Velocidad + 5 × Sigilo + FUE + 2 × DES + 2 × CCK + INT**
- Se calculan con los valores base de la ficha (incluidas las mejoras de rango), no con modificaciones temporales de combate. Los calcula el motor (`packages/motor/src/atributos.ts`), también para los NPC que entran en combate.

## 7. Virtudes y defectos

**Reglas:**
- Se eligen de la lista de abajo (no se pueden inventar nuevas), después de los orígenes (sección 5.4). Algunos orígenes fijan una virtud o un defecto.
- La suma de virtudes (+1 a +10) y defectos (−1 a −10) debe ser **0**.
- Al crear la ficha se elige **al menos una virtud y un defecto**.
- Las elegidas al crear la ficha **no se pueden cambiar**.
- Se pueden ganar o perder por la historia (por ejemplo, la amputación de un brazo).
- En combate, el motor aplica Instinto de Supervivencia y Voluntad Vacilante (`packages/motor/src/combate.ts`): con menos del 20 % de Vida cambia los atributos y rechaza las técnicas con daño. También aplica Nunca Eludir al huir (`huir_o_respirar`). Fuera de combate, al crear la ficha y en el aprendizaje, aplica Incompatibilidad Elemental (no deja elegir los clanes que requieren elementos: Hyouji, Jiki, Pakura y Sarutobi; ni tirar elementos) e Incompatibilidad Yin y Yang. Con ese defecto tampoco se elige elemento al crear la ficha (12). Los efectos de las demás los aplica Claude.

### Virtudes (26)

| Virtud | Valor | Efecto resumido |
|---|---|---|
| Adinerado | +2 | Empieza con 2000 Ryos más de los iniciales (sección 8.2) y objetos un 10% más baratos. Incompatible con Comprador Impulsivo. |
| Amigo de las Bestias | +1 | Facilidad para interactuar con animales; reduce su agresividad (sin garantía de obediencia). |
| Atractivo | +1 | Belleza que facilita vínculos y oportunidades. Incompatible con Feúra. |
| Bien Organizado | +2 | Un objeto más de cada tipo en el inventario, salvo espadas. |
| Brújula Interna | +1 | Buen sentido de orientación. |
| Capacidad Sensorial Aumentada | +3 | Un sentido a elección (anotar en extras, no cambiable). Oído: una vez por combate anula el sigilo de un ataque. Olfato: una vez por escena o misión escanea olores ya asociados. Tacto: una vez por combate −20% al daño de un ataque bloqueado con las manos. Vista: una vez por combate esquiva como si los jutsus enemigos fueran de nivel −1 (si los ve). Gusto: una vez por misión identifica venenos al probar. |
| Contactos | +3 | Contacto con un NPC de importancia media, máx. nivel 10 (se pacta con Claude). |
| Curandero | +3 | Conocimientos básicos de heridas y remedios; permite usar curaciones del árbol Yang en otros ninjas. |
| Disciplina Ascética | +2 | Aguanta hasta 3 días sin comer ni beber. |
| Fama | +2 | Los actos buenos que afecten a su aldea suman el doble de puntos de Bingo. Incompatible con Impopularidad. |
| Herencia Familiar | +2 | Elige gratis un objeto comprable del catálogo (`objetos.md`) (por ejemplo, una katana o una Granada Kunai). No se pueden heredar consumibles ni objetos «No comprables». |
| Instinto de Supervivencia | +4 | Con PV por debajo del 20%: todos los atributos +10, pero solo acciones defensivas o evasivas. Incompatible con Voluntad Vacilante. |
| Investigador | +4 | Al inicio de una misión o evento recibe información sobre la trama (objetivos principales o secundarios). |
| Líder Nato | +1 | Facilidad para dirigir; los demás lo ven como líder capaz. |
| Médium | +4 | Una vez por escena o misión puede contactar con el espíritu de un fallecido (información limitada, a discreción de Claude). |
| Mentira Convincente | +2 | Facilidad para sostener mentiras bajo presión. |
| Nadador de Corriente | +2 | [MFUEx1] de Velocidad en el agua. No compatible con Hoshigaki. |
| Ninja Prodigio | +4 | Al crear la ficha elige **2** especialidades gratis de los árboles de academia en lugar de 1, en árboles distintos (sección 10). |
| Pasado Influyente | +2 | Familia de prestigio: NPC propio familiar de máx. nivel 12 y rango Chūnin o Tokubetsu Jōnin. Sin parentesco con NPC relevantes del lore. Incompatible con Pasado Oscuro. |
| Presencia Carismática | +1 | Genera simpatía o respeto al inicio de las interacciones. |
| Presencia Intimidante | +1 | Su presencia tensa el ambiente. |
| Primer Acto | +3 | Empieza con 10 puntos de Bingo (Conocido en su aldea). Incompatible con Último Acto. |
| Pulmón de Buceador | +2 | Aguanta la respiración 6 turnos en lugar de 3 (sección 13.1). |
| Rasgo Diferente | +2 | Rasgo físico inusual con una pasiva bélica básica gratuita (evaluada por Claude). |
| Rostro Común | +1 | Pasa desapercibido salvo en lugares donde no debería estar. |
| Voluntad Férrea | +1 | Resiste amenazas, presión e intimidación. |

### Defectos (35)

| Defecto | Valor | Efecto resumido |
|---|---|---|
| Adicción | −3 | Debe satisfacerse cada 5 turnos del jugador dentro de una escena (anotar en extras). Si no, todos los atributos −10 acumulativo por turno. |
| Alergia | −3 | Alergia a una sustancia común (anotar en extras, no cambiable). En su presencia: Velocidad a la mitad y sin saltar; se quita el turno siguiente tras alejarse. |
| Código Selectivo | −4 | No puede agredir a hombres o a mujeres (a elección, anotar en extras). |
| Comprador Impulsivo | −2 | Empieza con 2000 Ryos menos de los iniciales (si quedan en negativo, es una deuda: sección 8.2) y objetos un 20% más caros. Incompatible con Adinerado. |
| Deshonor | −3 | Renegado de una aldea; no accede a sus beneficios ni puede unirse a otra aldea después, salvo causa lógica. Incompatible con Lealtad. |
| Despistado | −3 | Al inicio de cada misión se tira 1d20: 1-10 olvida algo importante; 11-20 algo de baja importancia (a discreción de Claude). |
| Esquizofrenia | −2 | Debe rolearse de forma coherente. |
| Feúra | −1 | Dificulta vínculos y oportunidades. Incompatible con Atractivo. |
| Fobia | −2 | Miedo a algo común (anotar en extras, no cambiable). Todos los atributos −10 en su presencia; se restauran el turno siguiente tras alejarse. |
| Ignorante | −2 | Sabe poco del mundo; la información que obtiene tiene menos utilidad. |
| Impopularidad | −2 | Los actos malos que afecten a su aldea restan el doble de puntos de Bingo. Incompatible con Fama. |
| Incompatibilidad Elemental | −3 | No puede obtener elementos básicos ni avanzados. Incompatible con clanes que requieran elementos. |
| Incompatibilidad Yang | −3 | No puede aprender técnicas Yang (salvo de clan). |
| Incompatibilidad Yin | −3 | No puede aprender técnicas Yin (salvo de clan). |
| Irritante | −2 | Genera rechazo (especificar en la ficha). |
| Lealtad | −2 | Muy leal a su aldea; no puede renegar de ella salvo causa lógica. Incompatible con Deshonor. |
| Mudez | −4 | No puede hablar. Incompatible con Voto de Silencio. |
| Nunca Eludir | −3 | No puede huir ni rendirse en combate (sección 13.10). |
| Pacifista | −3 | Busca resolver por el diálogo; solo mata por accidente. |
| Pasado Oscuro | −2 | Familia de mala reputación: NPC familiar de máx. nivel 12 y rango Chūnin o Tokubetsu Jōnin. Incompatible con Pasado Influyente. |
| Prosopagnosia | −2 | No distingue rostros; usa pelo, voz, forma de caminar, etc. |
| Psicopatía | −1 | Falta de empatía y comportamiento manipulador. |
| Sangre Caliente | −2 | No sabe ignorar una provocación. |
| Sinceridad | −2 | Incapaz de mentir. |
| Sordera | −3 | Las ofensivas que no vea directamente se consideran sigilosas. |
| TDAH | −2 | Inquietud constante; actúa sin pensar. |
| Traicionable | −3 | Al inicio de una misión o evento, 1d20: con un 1, un NPC cercano lo traiciona. |
| Trastorno Histriónico | −2 | Necesidad de ser el centro de atención. |
| Tuerto | −3 | Falta un ojo (a elección); las ofensivas contra él cuentan con +1 nivel para esquivar. |
| Último Acto | −3 | Empieza con −10 puntos de Bingo (Sospechoso en su aldea). Incompatible con Primer Acto. |
| Venganza | −3 | Rencor hacia un clan, aldea o facción (anotar en extras). |
| Verborrea Shinobi | −1 | Debe anunciar en voz alta cada jutsu. Incompatible con Mudez y Voto de Silencio. |
| Vicio | −1 | Debe satisfacerse cada 5 turnos del jugador dentro de una escena; si no, su atributo más alto −10. |
| Voluntad Vacilante | −4 | Con PV por debajo del 20%: todos los atributos −20 y solo acciones defensivas o evasivas. Incompatible con Instinto de Supervivencia. |
| Voto de Silencio | −2 | No habla por decisión propia (puede romperlo una vez por escena o misión). Incompatible con Mudez. |

---

# Parte 3: Progresar

## 8. Progresión

### 8.1 Niveles y experiencia

- Nivel máximo: **20**.
- Cada atributo empieza en **1**. En el nivel 1 se reparten **14 puntos de atributos** y cada nivel siguiente da **15** (303 en total al nivel 20, con la base), sin mínimo obligatorio en ninguno. Los calcula el motor (`premioDeNivel` en `packages/motor/src/niveles.ts`).
- Cada nivel da además **1 punto de cuerpo** (Salud, Velocidad, Tenketsu o Sigilo; el del nivel 1 se reparte al crear la ficha) y **+1 nivel gratis en una rama que el PJ ya tenga** (2 mejoras y 1 especialidad de esa rama; sección 10), hasta el máximo de 3 niveles por rama. El nivel gratis no da árboles ni ramas nuevas: esos se consiguen con misiones de aprendizaje (sección 11). El primer nivel gratis llega al subir al nivel 2. Si ya no cabe en ninguna rama, se guarda y no impide seguir jugando.

El reparto lo hace el jugador en un formulario de la Ficha, con las reglas del motor (`packages/motor/src/reparto.ts`). La EXP que pide cada nivel la calcula el motor (`packages/motor/src/niveles.ts`; tabla en `normas-jugador.md`, 8.1).

**Fuentes de EXP:** la EXP se gana **al final de cada sesión**, con la recompensa de la misión jugada (sección 4).

### 8.2 Ryos

- **Ryos:** la única moneda de la partida. Se obtienen con misiones y sirven para comprar objetos en la Tienda (sección 15.6).
- **Ryos iniciales:** los pone el motor al crear la ficha (`packages/motor/src/ryos.ts`), con Adinerado y Comprador Impulsivo (sección 7).
- **Deuda:** los Ryos pueden quedar en negativo; eso es una deuda. Lo que se gana se suma con normalidad y, mientras estén en negativo, el PJ no puede comprar. El acreedor lo decide Claude según el trasfondo (la familia, el clan, un comerciante o un prestamista) y puede presionarle en la historia si tarda en pagar.

### 8.3 Rangos shinobi

**Escala de rangos:** Academia → Genin → Chūnin → (Tokubetsu Jōnin **o** Jōnin) → ANBU → Sannin → Kage.

Desde Chūnin hay dos caminos:
- **Tokubetsu Jōnin** es un rango **final**: desde él **no se puede ascender** (ni a Jōnin, ni a ANBU, ni a Kage).
- **Jōnin** permite seguir ascendiendo (ANBU, Sannin y Kage).

**Sannin** es un rango por encima de ANBU, reservado a quien tiene un poder de nivel Kage sin serlo (sección 8.4).

| Rango | Requisitos | Mejora de cuerpo |
|---|---|---|
| Academia | Rango inicial de todo personaje (ver 4.1) | Ninguna |
| Genin | Superar la misión de academia (rango E) | Ninguna |
| Chūnin | Aprobar el **examen chūnin** (sección 8.4). Para presentarse: ser Genin, nivel 10+ y 4 misiones normales de rango C o superior | +1 Salud, +1 Tenketsu |
| Tokubetsu Jōnin | Ser Chūnin, nivel 15+ y aprobar el **examen de Tokubetsu Jōnin** (8.4): una misión de rango A+ o superior que demuestre una especialización (infiltración, rastreo, interrogatorio, trampas, medicina, etc.). **Rango final: no se puede ascender desde él.** | Una **especialidad más** en el árbol de su especialización (rompe el máximo de 2 por rama) y +1 en dos mejoras de cuerpo a elección |
| Jōnin | Ser Chūnin, nivel 15+ y aprobar el **examen de Jōnin** (8.4): una misión de rango S que el PJ debe liderar o resolver | +1 Velocidad, +1 Sigilo |
| ANBU | Ser Jōnin, nivel 15+ y aprobar el **examen de ANBU** (8.4): una misión de infiltración narrada por Claude. Es una unidad de élite. | +1 en cada mejora de cuerpo |
| Sannin | Ser **ANBU**, haber alcanzado el **rango de poder de un Kage** (nivel 17+) y que haya un **puesto libre** de Sannin en su aldea. **Sin examen** (8.4) | +2 en cada mejora de cuerpo |
| Kage | Ser Jōnin, ANBU o Sannin y nivel 17+. **Sin examen** (8.4) | +3 en cada mejora de cuerpo |
| Líder de clan | Ser Jōnin o superior, que el puesto quede **libre** (el líder muere, se retira o cede el cargo) y que el clan lo elija en la historia. **Sin examen:** lo decide Claude según los actos del PJ y su Vínculo con los miembros importantes del clan (sección 16.1) | Influencia en la trama |

**Las mejoras de cuerpo se acumulan:** cada personaje suma las de todos los rangos por los que ha pasado. Un Kage que fue Chūnin, Jōnin y ANBU suma las cuatro; si además fue Sannin, suma también la de Sannin.

- **Tokubetsu Jōnin:** se adapta al canon de Naruto. Es un ninja con una habilidad muy destacada en un campo concreto, sin pasar por el examen completo de Jōnin, y se usa para tareas específicas.

### 8.4 Ascenso de rango y exámenes

Subir de **nivel** y subir de **rango** son cosas distintas. El nivel se gana con EXP (sección 8.1) y no depende del rango: **un Genin puede subir de nivel hasta el 20 sin ser Chūnin**. Los rangos **Chūnin, Tokubetsu Jōnin, Jōnin y ANBU** se obtienen aprobando su examen; **Sannin y Kage** no tienen examen.

**Cuándo hay examen**
- Hay **dos convocatorias al año**: una en mitad de la Primavera (día 45) y otra en mitad del Otoño (día 45). En cada una hay examen para **Chūnin, Tokubetsu Jōnin, Jōnin y ANBU**. Claude avisa de la fecha de la próxima.
- Cada convocatoria se celebra en **una aldea distinta**, rotando entre las cinco grandes (Konoha, Kiri, Suna, Iwa, Kumo). El PJ viaja a la sede.

**Quién puede presentarse**
- Cumplir los requisitos de rango, nivel y misiones de la tabla de 8.3.
- **Tener el Bingo positivo al tope de su rango actual** (tabla de 9.3): Genin 10, Chūnin 30, Jōnin 60 (Tokubetsu Jōnin no hace más exámenes). Solo cuenta el Bingo positivo, con **una excepción: el primer examen (Genin a Chūnin) también se puede hacer con Bingo de exactamente −10**, el suelo de un Genin. Es el único examen al que se puede ir con Bingo negativo.
- La aldea del PJ lo propone. Claude la presenta como una decisión del Kage y su consejo, y puede negarla en la historia si el PJ ha actuado de forma que lo impida (por ejemplo, un crimen grave).
- Presentarse es voluntario. El PJ puede esperar a la convocatoria que quiera.

**Cómo es el examen**
- **Chūnin:** una misión especial de tres pruebas, explicada más abajo en «El examen de Chūnin».
- **Tokubetsu Jōnin, Jōnin y ANBU:** consisten en la **misión indicada en la tabla de 8.3** (rango A+ con especialización, rango S e infiltración), narrada por Claude.
- En todos, Claude evalúa lo que hace el PJ en la historia. **El PJ puede morir**, igual que en una misión, y los demás aspirantes NPC también.
- **Varias sesiones:** cualquier examen se puede repartir en varias sesiones (en el de Chūnin, por ejemplo, una por prueba).
- **Los 30 días:** en todo examen hay una pausa de **30 días del mundo** antes de su última parte (en el de Chūnin, entre la segunda prueba y los combates). En ese tiempo el PJ puede jugar otra sesión: una misión normal o una misión de aprendizaje, si su contador lo permite (sección 11), con su recompensa habitual. La Tienda está abierta. Es la única excepción a que solo haya una misión activa a la vez (sección 4.2).
- **Enfrentamientos con árbitro:** en los combates del examen **puede haber** un árbitro (un examinador NPC); lo decide Claude según el examen. Si lo hay, **interviene** para que los combatientes no se maten, y para el combate cuando uno ya no puede seguir. Sin árbitro, y fuera de esos enfrentamientos, el peligro es el de una misión normal.
- **Recompensa:** cada sesión de un examen es una misión normal, con los Ryos y la EXP de su rango (sección 4.2). El rango de partida es B en las del examen de Chūnin, A+ en la de Tokubetsu Jōnin y S en las de Jōnin y ANBU, y puede cambiar según lo que ocurra (sección 4). Si el PJ aprueba, recibe además el rango y su mejora de cuerpo. Cada sesión tiene de verdad la dificultad de su rango (sección 4.2): las tres pruebas del examen de Chūnin son realmente difíciles.

**El examen de Chūnin**

Reúne a Genin de las cinco aldeas en la aldea sede. Claude lo narra en **tres pruebas**; cada aldea sede las plantea a su manera, pero siempre son de estos tres tipos y en este orden. Quien no supera una prueba queda fuera del examen.

- **Se entra en equipo:** el PJ se presenta con su equipo de 3 Genin (sección 17). Si un compañero no puede presentarse, la aldea completa el equipo con otro Genin. Las dos primeras pruebas se aprueban o se suspenden **en equipo**; la tercera es individual.
- **1. Prueba de información:** una prueba que no se puede superar de frente (un examen escrito imposible, un dato guardado, una consigna que hay que averiguar). Mide conseguir información **sin ser descubierto** y aguantar la presión. Se resuelve con lo que el PJ idea y con tiradas de Sigilo (sección 13.6). Suele terminar con una última decisión que pone a prueba el temple del equipo: quien se retira por miedo, suspende.
- **2. Prueba de supervivencia:** varios días en un terreno hostil y cerrado, con un objetivo que obliga a enfrentarse a otros equipos (por ejemplo, conseguir el objeto que lleva otro equipo y llegar con los dos a un punto). **No hay árbitro:** se puede morir, y los demás equipos juegan a ganar. Mide el trabajo en equipo, las decisiones y saber cuándo luchar y cuándo no.
- **3. Combates individuales:** duelos de uno contra uno entre los que han superado la segunda prueba, en una arena, ante los Kage, los nobles y el público. Si quedan demasiados aspirantes, antes hay una ronda eliminatoria. Normalmente hay árbitro.
- **Cómo se aprueba:** se aprueba por **demostrar las cualidades de un Chūnin** (decisiones, liderazgo, cabeza fría y trabajo en equipo), no por ganar. Lo deciden los examinadores y el Kage de la aldea del PJ viendo los combates: un aspirante puede ascender habiendo perdido su duelo, y otro puede ganarlos todos y seguir siendo Genin. Pueden ascender varios aspirantes, uno solo o ninguno.
- **Los demás aspirantes** son NPC con su ficha, de nivel 10 o más, como exige el examen (sección 8.3). Los compañeros del PJ también son evaluados y pueden ascender o no por su cuenta.
- **El mundo no se detiene:** el examen reúne a los Kage y a los mejores Genin de cada aldea en un mismo lugar, y Claude puede usarlo en la historia (rivalidades entre aldeas, un enemigo infiltrado, un ataque).

**Resultado**
- **Aprueba:** sube al rango y recibe su mejora de cuerpo y su equipo (secciones 8.3 y 15.2).
- **Suspende:** sigue en su rango. Puede seguir subiendo de nivel, aceptar misiones y volver a presentarse en cualquier convocatoria posterior, sin límite de intentos.
- **No se presenta:** el PJ puede quedarse en su rango todo el tiempo que quiera.

**Seguir siendo Genin**
- Los únicos inconvenientes: no accede a los rangos superiores (Tokubetsu Jōnin, Jōnin, ANBU, Sannin, Kage) y no recibe las mejoras de cuerpo ni el equipo de Chūnin.
- Todo lo demás lo puede hacer igual, incluidas misiones de cualquier rango. No hay límite de nivel ni de poder: un Genin de nivel 20 es muy poderoso, pero sigue siendo Genin para su aldea.

**Sannin**
- **No hay examen.** Solo se llega siendo ANBU con poder de nivel Kage. Claude lo concede por los actos y el poder del PJ, como un reconocimiento de las demás aldeas, y deja que sea un hito **muy raro**: hay **12 Sannin en el mundo** a la vez, **2 por aldea (10) y 2 renegados**.
- **Puesto libre:** como los 12 puestos están ocupados, el PJ solo puede ser Sannin cuando queda libre uno de su aldea (un Sannin muere, se retira o deserta). Claude puede hacer que ocurra en la historia cuando el PJ lo merezca.
- **No es un cargo de aldea:** un Sannin puede seguir al servicio de su aldea, viajar libre o ser **renegado**, pero solo puede ser renegado si antes alcanzó el rango de forma normal (siendo ANBU de una aldea), como con el resto de rangos.

**Kage**
- **No hay examen.** Lo eligen los sabios de la aldea (consejo de ancianos y líderes de clan), con la aprobación formal del daimyō. Claude lo decide según el impacto del PJ en la trama y su Bingo.

## 9. Bingo (fama)

El Bingo es la **fama** del PJ: un **único número** que mide cuánta gente lo conoce y por qué. Sube con los actos por los que se le admira y baja con los actos por los que se le teme o se le persigue. Un Bingo positivo alto significa que mucha gente lo conoce para bien; uno negativo alto, que mucha gente lo conoce para mal; cerca de 0, casi nadie sabe quién es.

### 9.1 Cómo funciona

- Se empieza en **0**, que significa **Desconocido**.
- Los **actos buenos suman** puntos y los **actos malos restan**. Los actos irrelevantes no dan ni quitan nada.
- **Alcance del acto:** lo que importa es a quién afecta.
  - Un acto relevante solo para su aldea da o quita entre **1 y 10** puntos.
  - Un acto que afecta a otras aldeas de su país da hasta unos 15 puntos.
  - Un acto que afecta a otros países da hasta unos 25 puntos.
  - Solo los actos **buenos** de **ANBU, Sannin y Kage** (guerras, hazañas mundiales) pueden dar puntos positivos del último nivel, a partir de unos 30. Los actos **malos** (golpes de estado, grandes traiciones, masacres) pueden restar esos puntos a cualquier ninja de rango Chūnin o superior, porque su Bingo negativo no tiene tope por rango (sección 9.3).
  - **Tope por alcance:** los actos de un alcance no llevan el Bingo más allá de su nivel (9.2): los de su aldea, hasta 10; los de su país, hasta 30; los de otros países, hasta 60; solo los mundiales llegan a 100.
- Claude decide el alcance y la gravedad de cada acto, y `cambiar_bingo` pone los puntos con la tabla de 9.5. **Solo avisa de que un acto puede cambiar el Bingo del PJ**; no muestra cuánto cambia ni el valor nuevo, porque el Bingo se ve en su barra de la pantalla de la sesión (`app.md`, sección 6).
- El Bingo es **un solo número**, pero lo bueno y lo malo **no pesan igual**:
  - **Actos buenos y malos normales:** se suman y se restan en el mismo número. Hacer las cosas bien es lo esperado; lo que da fama es la valentía o la fuerza que se demuestra al hacerlo.
  - **Actos muy graves** (matar a un amigo o aliado a sangre fría, traicionar a la aldea, una masacre): **solo restan**. Los puntos de esos actos no se compensan con actos buenos posteriores, y quedan como una **marca** que Claude recuerda en la historia. Se pasan a `cambiar_bingo` con `muyGrave`, y el motor lleva la marca y la resta del tope (9.3).
  - **Frontera:** es «muy grave» todo lo que sea matar o traicionar a alguien del propio bando (aliados, amigos, la propia aldea). El resto de actos malos son normales.
  - **La fama es que hablen del PJ:** cuanto más alto es su Bingo, más gente comenta lo que hace. Sus actos (buenos o malos) se saben y se difunden por rumores, y Claude puede hacer que los NPC los mencionen o reaccionen a ellos según el alcance de su nivel de fama.
  - Un acto muy grave también puede impedir que el Bingo sea positivo con quienes lo conocen: aunque su número total sea alto, esos NPC lo tratan según lo que hizo.

### 9.2 Niveles de fama

| Nivel | Bingo | Alcance | Positivo | Negativo |
|---|---|---|---|---|
| 0 | 0 | Nadie | Desconocido | Desconocido |
| 1 | 1 a 10 | Su aldea | Conocido | Sospechoso |
| 2 | 11 a 30 | Su país | Reconocido | Buscado |
| 3 | 31 a 60 | Varios países | Famoso | Peligroso |
| 4 | 61 a 100 | Todo el mundo shinobi | Leyenda | Amenaza mundial |

### 9.3 Nivel máximo de Bingo según el rango

El Bingo escala con el rango: cuanto más alto es el rango, más lejos puede llegar la fama (o la infamia). El tope se aplica **solo al Bingo positivo**. **El Bingo negativo no tiene tope por rango (llega hasta −100), con una sola excepción: un Academia o Genin no puede bajar de −10.** Desde Chūnin, cada ninja puede acabar con un Bingo negativo tan bajo como lo merezcan sus actos.

Los topes los aplica el motor (`packages/motor/src/bingo.ts`; tabla en `normas-jugador.md`, 9.3): Academia y Genin, de −10 a +10; Chūnin y Tokubetsu Jōnin, hasta +30; Jōnin, hasta +60; ANBU, Sannin y Kage, hasta +100. El Bingo va siempre de −100 a +100, y lo que pasa del tope no se acumula.

- **Motivo:** el Bingo mide el alcance de lo que un ninja es capaz de hacer. Alguien con el poder de un Genin no puede hacer una masacre ni un golpe de estado, así que sus actos, buenos o malos, no llegan más lejos de su aldea.
- Un acto de alcance mayor al que corresponde al rango sigue contando, pero solo hasta el tope.
- **Renegados**: un ninja se vuelve renegado cuando incumple las normas de su aldea, desobedece órdenes directas o actúa contra los intereses de la aldea. Lo decide la aldea dentro de la historia. Si el PJ se vuelve renegado de su aldea, sus puntos de Bingo **se convierten en negativos** (+30 pasa a −30; si ya era negativo, se queda igual). Si una aldea acepta de vuelta a un renegado, sus puntos **se convierten en positivos** de nuevo, sin pasar del tope positivo del último rango que tuvo. Un renegado Chūnin o superior puede tener un valor negativo mayor que cualquier tope positivo.

### 9.4 Efectos

- **Bingo alto positivo:** los criminales más poderosos reconocen al PJ y quieren matarlo (si buscan dinero o fama).
- **Bingo alto negativo:** son las aldeas las que quieren matarlo y pagan recompensas por él.
- **Por nivel**:
  - Nivel 1: lo conocen en su aldea; los NPC de la aldea lo tratan con respeto (positivo) o desconfianza (negativo).
  - Nivel 2: lo reconocen ninjas y habitantes de su país; en negativo, hay carteles con su cara.
  - Nivel 3: lo buscan criminales poderosos (positivo) o cazarrecompensas y aldeas (negativo).
  - Nivel 4: su nombre es historia (positivo), o aparece en el Libro Bingo con recompensa mundial (negativo).
- **Crímenes contra la propia aldea** (matar a un aliado, destruir su ruta comercial): la aldea es su casa, su familia y sus compañeros, así que suelen ir con gravedad «grave» y, si son matar o traicionar a alguien de su bando, como muy graves (9.1). Pueden acabar en juicio y expulsión (ninja renegado).
- **Matar a un personaje con Bingo:** Claude decide el valor según lo ocurrido (matar a un criminal con Bingo negativo alto es un acto bueno; matar a un héroe es malo).
- **Virtudes y defectos del Bingo** (sección 7): Primer Acto, Último Acto, Fama e Impopularidad. El doble de Fama y de Impopularidad en los actos de alcance «aldea» lo aplica `cambiar_bingo`.

### 9.5 Ejemplos de actos y puntos

Claude elige el alcance y la gravedad (leve, media o grave) del acto; los puntos los pone el motor con esta tabla (decisión de Ivan, 13-12-2026; `packages/motor/src/bingo.ts`). Los actos buenos suman y los malos restan.

| Alcance | Ejemplos de actos buenos | Ejemplos de actos malos | Leve | Media | Grave |
|---|---|---|---|---|---|
| Irrelevante | Ayudar a un vecino, cumplir una misión rutinaria sin consecuencias | Una pelea de bar sin heridos graves | 0 | 0 | 0 |
| Su aldea | Salvar a un grupo de civiles, capturar a un bandido que amenazaba la aldea | Robar a un comerciante de la aldea, abandonar a un compañero en misión | 2 | 5 | 10 |
| Varias aldeas de su país | Detener a una banda que asolaba la región | Sabotear una ruta comercial del país | 11 | 13 | 15 |
| Otros países | Resolver un conflicto entre dos países, rescatar a un dignatario extranjero | Asesinar a un enviado extranjero, provocar un incidente diplomático | 17 | 21 | 25 |
| Mundo shinobi (ANBU, Sannin y Kage) | Terminar una guerra, derrotar a una organización criminal mundial | Un golpe de estado, traicionar a la propia aldea en una guerra, una masacre | 30 | 35 | 40 |

---

# Parte 4: Aprender técnicas

## 10. Árboles de habilidad

- Un árbol tiene un **jutsu base**, **3 ramas** y, en cada rama, **6 mejoras y 3 especialidades**.
- Cada rama tiene **3 niveles** como máximo:
  - **Nivel 1:** da solo su **jutsu de rama**. Es el nivel de una rama recién obtenida.
  - **Niveles 2 y 3:** cada uno da **2 de las 6 mejoras** y **1 de las 3 especialidades** de esa rama, a elegir.
  - Una rama completa tiene, por tanto, **4 mejoras y 2 especialidades**; las demás quedan fuera.
- **El nivel del personaje no limita el de las ramas:** se puede llevar una rama a nivel 3 en cuanto se tengan los niveles de rama para hacerlo.
- **Las especialidades vienen incluidas al subir la rama**, sin otra misión, y son siempre de esa misma rama.
- **Cómo se consigue un árbol y se avanza en él:** no se compran. Todo se aprende con **misiones de aprendizaje** (sección 11): una para obtener el árbol (recibes su jutsu base y una rama activa con su jutsu base de rama), y otra por cada rama nueva y por cada nivel de rama. Los niveles gratis que da subir de nivel (sección 8.1) no necesitan misión.
- **Sin límite de árboles ni de técnicas:** el PJ puede aprender todos los árboles y técnicas que quiera. El ritmo lo marcan las misiones de aprendizaje: una después de cada 3 misiones normales (sección 11).
- **Árboles iniciales:** los de Taijutsu, Defensa, Bukijutsu, Resistencia, el de clan y el del elemento elegido (salvo con Incompatibilidad Elemental) se tienen desde el principio, cada uno con su jutsu base. En los cuatro de academia se conocen además las técnicas de sus tres ramas (sección 13.4), y al crear la ficha se elige en cada uno una rama, que empieza a nivel 2 con 2 de sus 6 mejoras. Además se elige **gratis una especialidad** de una de esas cuatro ramas (con Ninja Prodigio, dos, de árboles distintos; sección 7): es la de su nivel 2. En las otras, la especialidad de ese nivel queda pendiente y se aprende con una misión de aprendizaje (sección 11). En el de clan se elige una rama, que empieza a nivel 1, y lo mismo en el del elemento elegido al crear la ficha (sección 12). De clan, solo el propio, más las ramas de un ojo trasplantado (sección 5.2).
- **Tope de nivel de técnica:** el nivel del PJ limita el nivel al que puede usar o aprender una técnica. Vale igual para los NPC.

| Nivel del PJ | 1 a 4 | 5 a 9 | 10 a 14 | 15 a 20 |
|---|---|---|---|---|
| Nivel máximo de técnica | 2 | 3 | 4 | 5 |

En el PJ, este tope y el máximo de 3 niveles por rama los comprueba el motor al repartir, al aprender y al usar una técnica (`packages/motor/src/reparto.ts`, `aprendizaje.ts` y `pasivas.ts`). En los NPC los respeta Claude al hacer su ficha.
- **Pacto y Senjutsu:** solo se puede tener **un pacto de invocación** (sección 11), y el Senjutsu exige ese pacto (10.1). Del árbol del pacto y del Senjutsu se pueden aprender todas las técnicas que se quiera.
- **Archivos de técnicas:** `tecnicas-academia.md` (Taijutsu, Defensivo, Bukijutsu, Resistencia); un archivo por elemento, `elemento-<nombre>.md` (Katon, Suiton, Doton, Fuuton, Raiton, Yin, Yang); un archivo por clan, `clan-<aldea>-<clan>.md`; `tecnicas-aldeas.md` (técnicas de cada aldea); `tecnicas-generales.md` (técnicas de utilidad, abiertas a cualquier PJ); `tecnicas-invocaciones.md` y `tecnicas-senjutsu.md` (pactos y Senjutsu); `tecnicas-npc.md` (técnicas raras de NPC fuertes).

### 10.1 Senjutsu (Modo Sennin)

- **Requisito:** tener un **pacto de invocación** (sección 11) y entrenar con **los animales de ese pacto**. El Senjutsu se aprende solo en la **Ciudad de Invocación** de la familia; sus ancianos acompañan el entrenamiento a nivel narrativo.
- **Es un árbol** con el molde de los demás (jutsu base, 3 ramas, 6 mejoras y 3 especialidades por rama) y depende del pacto, que es único (sección 10). Es una técnica **difícil de conseguir y muy poderosa**: exige **nivel 15 o más** y todas sus misiones de aprendizaje son de rango **A**, empezando por la primera.
- **Los Senpō son de un solo animal:** como el pacto es único y permanente, el jugador solo tiene los Senpō de su familia. Las técnicas Senpō no van en los árboles de invocación ni de clan.
- **Chakra natural:** el usuario reúne **puntos de chakra natural** meditando (inmóvil y con los ojos cerrados): **1 punto por turno, máximo 10**. Si supera 10, pierde el control y se convierte en **estatua** de su pacto. En una Ciudad de Invocación se reúne el doble. Con la especialidad Bunshin Meisō, hasta **3 Kage Bunshin** pueden meditar por él: salen al mapa, no hacen otra cosa, reúnen lo mismo que él por turno, [MCCKx1] como mucho cada uno, y le entregan sus puntos al ser destruidos o al deshacerlos él (`invocacion` «desinvocar»). Gastar **1 punto** potencia un jutsu con [MCCKx2] de daño.
- **Modos Sennin:** **Inicial** (se entra con 3 puntos; con más de 7 ya no se puede salir voluntariamente), **Imperfecto** (se entra con 5 puntos; mismo límite de 7) y **Perfecto** (se entra con 10 puntos y gasta 5 por turno; se desactiva si no se pueden pagar al final del turno). Dan **+5** (Imperfecto) y **+10** (Perfecto) a las estadísticas de cuerpo, sin límite, mientras duren. Los Senpō exigen estar en un modo Sennin.
- En combate lo lleva el motor con `senjutsu` (meditar, convertir, entrar y salir de los modos, recargar la reserva y potenciar), que solo aparece si alguien del combate tiene Senjutsu. Decisión de Ivan (13-12-2026): entrar en un modo exige tener los puntos, no los gasta; la reserva del modo se gasta antes que el Chakra propio.
- **Conversión de chakra:** una vez por turno se pueden convertir 50 de chakra propio en 1 punto de chakra natural; y 1 punto de chakra natural recupera 25 de chakra en una reserva extra de 100 (Inicial), 200 (Imperfecto) o 300 (Perfecto).

### 10.2 Técnicas de aldea

- **Qué son:** técnicas únicas de la aldea, **sin árbol**: cada una es **una sola técnica** con niveles 1–5 y variantes.
- **Cada una de las cinco aldeas** (Konoha, Kiri, Suna, Iwa y Kumo) tiene técnicas de **Ninjutsu, Genjutsu, Taijutsu y de cada elemento básico** (Katon, Suiton, Doton, Fuuton y Raiton). Las elementales, solo las de sus **elementos principales** (sección 12): las de los demás elementos no se pueden aprender.
- **Puede acceder cualquier persona de esa aldea:** son de la aldea, no de un clan; el PJ solo aprende las de **su** aldea. Excepciones: el Sharingan de los Uchiha y el Kioku Tansa No Jutsu de los Yamanaka permiten obtener técnicas de otras aldeas (`clan-konoha-uchiha.md` y `clan-konoha-yamanaka.md`).
- **Sin límite:** el PJ puede aprender todas las de su aldea que quiera (las elementales, solo las de sus elementos principales).
- Se aprenden con **misiones de aprendizaje** (sección 11), sin maestro.
- Son independientes del clan: un PJ puede tener las técnicas de su clan y las de su aldea.
- **Dónde están:** las 40 técnicas (8 por aldea) están en `tecnicas-aldeas.md`.

### 10.3 Técnicas generales

- **Qué son:** técnicas de utilidad abiertas a cualquier PJ, sin árbol, con niveles 1–5 (`tecnicas-generales.md`).
- **Sin límite:** el PJ puede aprender todas las que quiera. Cada técnica y cada nivel siguiente se aprende con una misión de aprendizaje (sección 11), sin maestro.

## 11. Misiones de aprendizaje

Es un tipo de misión especial en el que el PJ **aprende una técnica** para dominar un árbol de habilidad. Es la única forma de conseguir árboles, ramas, niveles de rama y especialidades (sección 10), salvo lo que se elige al crear la ficha y los niveles gratis al subir de nivel. El jugador **elige qué quiere aprender** antes de empezarla, entre lo que su PJ puede aprender.

- **Quién necesita maestro:** solo dos casos. En las **invocaciones**, la misión que da el pacto y su jutsu base. En las **técnicas de clan**, las **tres primeras misiones de aprendizaje** del árbol del clan. Todo lo demás lo aprende el PJ entrenando por su cuenta. Después de esas misiones, el maestro puede seguir apareciendo en las misiones de aprendizaje a nivel narrativo, a criterio de Claude; su presencia ya no es obligatoria.

- **Invocaciones:** el pacto de una invocación, con su jutsu base, solo lo enseña su **titular**, un NPC importante. Las ramas y los niveles posteriores los aprende el PJ con sus animales. Hay 12 pactos y cada uno tiene un único titular: los **5 Kage** (uno cada uno), **un Sannin por aldea** (5), **un líder de organización** (1) y **un Sannin renegado** (1). Ver `tecnicas-invocaciones.md`. **Solo se puede tener un pacto a la vez y es permanente**. Un NPC puede haber aprendido un pacto de su titular; si es así, dilo en su ficha («su maestro le enseñó el pacto de los monos»), que el motor la lee para Sanpō Fūin.
- **Senjutsu:** exige pacto y se entrena con los animales de ese pacto (sección 10.1).
- **Técnicas de clan:** en las tres primeras misiones de aprendizaje del árbol del clan, el **maestro de clan** del PJ (sección 17) va en el equipo. Con un ojo trasplantado (sección 5.2), las tres primeras misiones de aprendizaje de sus ramas se hacen con un NPC importante de ese clan que tenga el dōjutsu.
- **Rango de la misión:** la primera de un árbol es de puro entrenamiento (rango E, sin peligro) y da el árbol; las siguientes son más difíciles conforme avanza en ese árbol. Las técnicas de aldea y generales van por el nivel que se aprende. El rango lo calcula el motor (`packages/motor/src/misiones.ts`; tabla en `normas-jugador.md`, 11).
- **Fracaso:** si fracasa, **no aprende nada**, no recibe EXP y el contador vuelve a empezar. Además sufre las consecuencias que Claude narre según lo ocurrido (sección 4.2).
- **Abandono:** si la abandona, tampoco aprende nada ni recibe EXP, pero el contador no se reinicia: puede volver a intentarlo sin repetir las misiones normales.
- **Recompensa:** la técnica aprendida y la mitad de la EXP de una misión de ese rango, sin Ryos. La aplica el motor con `terminar_mision`.
- **Equilibrio:** el jugador no puede aprender "mil técnicas" porque solo hay una misión a la vez (4.2), los maestros obligatorios son pocos y tienen que querer enseñar (Vínculo +10 o más, 16.1), cada aprendizaje consume 30 días del mundo y solo se puede hacer **una misión de aprendizaje después de cada 3 misiones normales** terminadas, con éxito o con fracaso (no cuentan la de academia ni las abandonadas; sí las sesiones de un examen). El contador, los requisitos y los topes los lleva el motor (`packages/motor/src/aprendizaje.ts` y `misiones.ts`): el jugador elige en un formulario solo lo que puede aprender.

## 12. Elementos

- **Elementos básicos:** Katon (fuego), Suiton (agua), Doton (tierra), Fuuton (viento) y Raiton (rayo). Un personaje puede tener como máximo los 5.
- **Primer elemento:** se elige al crear la ficha entre los de la afinidad del clan (entre todos, si no tiene), salvo con el defecto Incompatibilidad Elemental, que no deja tener ninguno. El PJ **empieza ya con él**: tiene su árbol, con el jutsu base y una rama elegida, activa a nivel 1. Los Hyouji eligen dos (sus caminos): empiezan con el primero y el otro lo aprenden después.
- **Elementos principales:** los de la afinidad del clan (por ejemplo, Suiton y Fuuton en los Yuki); en los Hyouji, sus dos caminos; en los Iburi, todos menos Fuuton. Un clan con afinidad «Ninguno» no tiene principales: todos los elementos que consiga son secundarios.
- **Qué abre cada elemento:** un principal, al aprenderlo, su árbol elemental y las técnicas de ese elemento de la aldea (10.2). Un secundario, solo su árbol elemental. Las ramas del clan se aprenden siempre, sean del elemento que sean; en los Hyouji, solo las de sus dos caminos.
- **Cómo se consigue un elemento:** con una misión de aprendizaje (sección 11) que da el árbol de ese elemento. No hace falta maestro. Desde el segundo, sale de una **tirada aleatoria** del motor antes de empezar la misión (`packages/motor/src/aprendizaje.ts` y `elementos.ts`): primero entre los de la afinidad del clan (`resumen-clanes.md`), hasta completarlos; después, entre los demás.
- **Clanes con elementos propios, sin tirada:** Jiki (Fuuton y Doton) y Pakura (Katon y Fuuton) eligen uno de los dos y el segundo es el otro; el segundo de los Hyouji es su otro camino; el primero de los Jinsoku es Raiton; los Sarutobi eligen entre Katon, Fuuton y Doton mientras les falte alguno. Los Iburi nunca obtienen Fuuton.
- **Kekkei Genkai y Kekkei Tōta:** son árboles de clan (por ejemplo, el Hyōton de los Yuki). Un Kekkei Genkai combina 2 elementos y un Kekkei Tōta, 3.
- **Yin** (espiritual y mental) y **Yang** (físico y vital) se aprenden como cualquier otro árbol y no cuentan entre los 5 elementos. Tener afinidad Yin o Yang es tener ese árbol.
- **Ventaja elemental:** Katon > Fuuton > Raiton > Doton > Suiton > Katon. Un Kekkei Genkai tiene ventaja sobre los elementos que lo componen; un Kekkei Tōta es superior a los básicos y a los Kekkei Genkai.
- **Bono por ventaja:** solo en un choque entre ninjutsus (13.7) o contra una técnica defensiva; lo suma el motor en `resolver_ataque` (`packages/motor/src/combate.ts`).
- **Macro-efectos por elemento:** Suiton = Presión; Doton = Rocoso; Raiton = Electro; Katon = Quemadura; Fuuton = Ráfaga. Cada uno está definido en el jutsu base de su elemento (`elemento-<nombre>.md`), y otros jutsus pueden usarlo o modificarlo.

---

# Parte 5: Combate

## 13. Combate

### 13.1 Estructura del turno

- El combate es por turnos, y **un turno son 3 segundos**. En cada segundo, cada uno tiene **1 acción y 1 de movimiento, que van a la vez**: 3 acciones y 3 de movimiento por turno. La primera acción va en el segundo 1, la segunda en el 2 y la tercera en el 3. Esperar es dejar pasar una acción.
- **Primero declaran todos y después se resuelve.** Se declara de menos a más iniciativa. Cuando han declarado todos se resuelve el segundo 1, luego el 2 y luego el 3, y lo que pasa en uno cambia los siguientes. Cada técnica contra alguien es un intento que queda **pendiente** hasta que le llega su segundo.
- **Lo que pasa en el mismo segundo pasa a la vez:** si a uno le llega un kunai mientras lanza una bola de fuego, el kunai impacta y la bola sale. Lo que llega a alguien en el mismo segundo se para con **una sola defensa**, que se paga una vez: un muro, un Bloqueo o una Esquiva que lo saque de todo. Lo de otro segundo pide otra defensa.
- **Reaccionar:** solo reacciona a un ataque quien declara después que quien lo lanza, y solo si puede percibirlo. Quien declaró antes tiene la **Postura Defensiva** (13.4), que esquiva o bloquea por él, y puede avisar de que desvía con el arma que arroja la que le lancen (15.1).
- **Lo que corta:** quien queda sin poder actuar (inconsciente, dormido, congelado…) pierde lo que tenía en los segundos siguientes, con su acción y su Chakra. Aturdido, lo mismo: la acción y el movimiento que le quedan son los del segundo en que lo aturden, y no hace nada de lo que tenía para los siguientes. Lo que se prepara durante 2 segundos o más, o un turno entero, se pierde si le rompen la concentración antes de que salga. Un muro corta el paso desde el segundo en que se levanta, no antes. Inmovilizado pierde el movimiento, no las acciones: si lo inmovilizan en el 1, no llega a moverse en el 2; si se movió en el 1 y lo inmovilizan en el 2, ya se ha movido.
- **Moverse y los ataques:** moverse es **lo último de cada segundo**. Lo que alguien lanza o levanta en un segundo sale de donde estaba al acabar el anterior, y el muro que levanta en el 1 ya está para lo que haga en el 2. Quien se va de un sitio en el segundo 1 no recibe lo que se lance ahí en el 2; pero andar no libra de lo que llega en ese mismo segundo, hace falta esquivar. En el segundo en que se esquiva o se bloquea no se anda: su movimiento ya está gastado. Tampoco cubre un obstáculo al que se llega en ese segundo: solo si ya se está detrás al empezarlo. Un golpe cuerpo a cuerpo sí llega si uno de los dos se acerca en ese mismo segundo. Contra alguien que corre, quien declara después que él y le ve apunta a donde estará en el segundo del ataque; quien declara antes o no le ve moverse, a donde está. Si se elige un punto, manda el punto.
- El motor cierra el turno solo en cada respuesta de Claude («Guía: combate»).
- **El turno se para en cada segundo:** cuando han declarado todos, el jugador concreta en el mapa lo suyo del segundo 1 (apuntar, moverse, defenderse), el motor hace y resuelve lo de los dos bandos y le enseña cómo queda; decide el 2 viéndolo, y luego el 3. Lo que lanza es lo que ya había escrito: ahí no se añade nada. Una técnica que en su segundo ya no se puede lanzar no sale, y su acción se pierde.
- **Interrumpir el Tsūga:** el Tsūga y el Gatsūga duran varios segundos, y se paran si a quien gira le da una técnica que interrumpe (13.4) o queda aturdido, inmovilizado o sin poder actuar. Pierde las embestidas que le quedaban y queda en cooldown. El Nikudan Sensha, igual, y vuelve al Baika. Lo hace el motor.
- **Deshacer el Tsūga:** el jugador puede deshacerlo en cualquier segundo, sin gastar acción. Gira hasta que acaba ese segundo y desde el siguiente ya puede usar otras técnicas; el Tsūga queda en cooldown. Lo que tenía escrito para ese segundo y no podía hacer girando pasa al siguiente, si le da tiempo. Mientras gira solo valen las técnicas de su clan.
- **Preparación:** las técnicas que hablan de segundos de preparación se miden con esta escala.
- **Sin ventaja para los NPC:** quien declara antes que el jugador decide solo con lo que sabía al empezar el turno. Quien declara después usa lo que ha visto declarar, nunca lo sigiloso que no ha descubierto.
- **3 acciones por turno** (4 en el primero para quien sacó un crítico en la iniciativa). Las cuenta el motor y las repone al cerrar el turno: cada técnica gasta una, salvo la Esquiva, el Bloqueo y mantener una técnica activa; Choque también es una técnica y gasta la suya, aparte de la del ninjutsu con el que se choca, así que chocar son 2 acciones y nada de movimiento; **bloquear gasta la acción de su segundo** (activar el Bloqueo, ninguna): quien bloquea en el 2 puede lanzar algo en el 1 y en el 3, pero nada en el 2, y quien ya ha usado su acción de ese segundo no puede bloquear en él. La acción que se deja pasar esperando sí vale para bloquear; regenerar Chakra gasta una (14.1); moverse oculto con un Hide gasta una. Las cadenas de una especialidad (Ichi-Ni, Rensoku Dageki, etc.) cuentan como una, y cada golpe paga su Chakra.
- **3 acciones de movimiento por turno**, aparte de las otras: moverse un segundo a la vista gasta una; esquivar o bloquear gasta la de ese segundo, una sola vez aunque lleguen varios ataques en él. No sirven para nada más, y los cooldowns siguen igual. Sin lo que cuesta la defensa, el ataque se recibe.
  - **Una técnica como defensa**: quien se defiende de un ataque con una técnica no puede esquivar después ese mismo ataque; lo que la técnica no pare, lo recibe. Vale para el PJ y para los NPC, y lo comprueba el motor.
  - Inmovilizado se tienen **0 de movimiento** y las acciones de siempre; lo dice el estado (14), y si una técnica pone otra cosa, manda lo que ponga. Quieto por una técnica propia (13.11), se puede bloquear, pero no moverse ni esquivar.
  - **Kawamawari** (DEFE103E) esquiva sin moverse: no gasta movimiento y vale estando quieto. Contra ataques de área no funciona: hace falta la Esquiva normal, que gasta 1 y saca de toda el área.
- Todos los jutsus tienen **1 turno de cooldown**, salvo el Bukijutsu, que usa armas con munición (jutsu base del árbol), y lo que una especialidad deja sin él (los sellos Senju, los Golpes Rápidos encadenados con Rensoku Dageki). Los jutsus mantenidos pueden mantenerse todo el tiempo que se quiera; al desactivarlos entran en cooldown de 1 turno. Mientras están activos se puede subir o bajar su nivel pagando cada cambio.
- **Moverse y saltar** se mide en m/s (Velocidad/2 por segundo, 6.2) y puede hacerse mientras se ejecuta un jutsu: cada segundo gasta 1 acción de movimiento, hasta 3 por turno (13.11). Desenvainar o sacar un objeto va junto con la acción que lo usa.
- **Sellos y manos**: los sellos van en la misma acción que el jutsu, no gastan otra, y piden las dos manos, salvo que la técnica diga que no los necesita. Con un brazo inutilizado, o mientras una técnica ocupa las manos (Zenwan O Kiru, Hagane Kurokuzoku, los aguijones de Yochu, Tsume, Suchīrukurō, Hikaku), el motor no deja lanzar los de los cinco elementos, los que en su texto llevan sellos ni invocar.
- **Brazos y piernas inutilizados**: cada brazo quita 1 acción por turno y cada pierna, 1 de movimiento (14). Los dejan así Kansetsu Dageki (el resto de la misión), Hebikimo, Kouseitani Soeki con Tetsu y Supotto Denki con Gomu, este los dos brazos (2 turnos), y Ai Samui (1 turno); quien ataca elige la extremidad. **Mimesis** la amputa para siempre: el motor la guarda en la ficha, del PJ o del NPC, y ni el hospital ni una técnica sanadora la devuelven.
- **Respiración:** un personaje aguanta la respiración **3 turnos** (bajo el agua, en una nube de veneno, etc.). Desde el cuarto pierde cada turno la décima parte de su Vida máxima (mínimo 1). Lo lleva el motor con `huir_o_respirar`.
- **Impacto:** un ataque impacta siempre, salvo que el objetivo lo esquive, lo bloquee, lo choque (13.7), lo pare con una técnica defensiva o quede fuera de su alcance.
- **Crítico**: cada golpe que llega al cuerpo con daño tira 1d20, sea del PJ o de un NPC. Con un 20, hace un 50 % más del daño que entra (40 pasan a 60, hacia abajo); los efectos no cambian. Si se esquiva o se para entero, no hay dado; si rompe el Bloqueo o gana un choque, cuenta solo lo que pasa. No tienen crítico el Daño por Turno, los contraataques ni las explosiones que siguen a un golpe. Lo tira y lo suma el motor; Claude lo narra cuando sale. No es la Intensidad «crítica» de los efectos (14).
- **Efectos:** si un jutsu impacta, sus efectos se aplican automáticamente y se calculan con las estadísticas de quien lo lanzó.
- **Vida y Chakra máximos:** se fijan al empezar el combate y no cambian aunque un efecto baje un atributo o una estadística, que sí bajan (si una de cuerpo llega a 0, ver 13.2).
- **Turno 1:** Claude describe la posición de cada participante según la escena (emboscada, encuentro, duelo) y la pone en el escenario (13.11). El usuario indica dónde está su PJ si la escena lo permite.
- **Recursos:** las cuentas (daño, efectos, chakra, cooldowns y nivel máximo) del PJ y de los NPC las lleva el motor. El **estado del combate** no se escribe en el chat, ni el motor ni Claude: la app lo enseña en su panel de combate, con todo lo del PJ y sus aliados y lo que el PJ puede ver de sus enemigos.

### 13.2 Inconsciencia y muerte

- **PV a 0:** el personaje queda inconsciente; no puede defenderse ni actuar. Si recibe daño estando a 0 PV, muere. También puede ser ejecutado con una acción directa (por ejemplo, una estocada al corazón).
- **Chakra a 0:** queda inconsciente. Si aún tiene PV, solo muere por una ejecución narrada. Vale también para los NPC: si lanzan una técnica sin Chakra suficiente, la lanzan y caen inconscientes (13.3).
- **Nada automático:** ninguna técnica mata, mutila ni deja inconsciente de forma automática, solo por usarse o por impactar. Sus efectos son Daño, Lesión, Inmovilización, etc., y la muerte llega solo por las reglas de esta sección. Una técnica puede matar o mutilar solo si exige condiciones que el rival puede evitar (por ejemplo, alcanzar un umbral de Lesión o mantenerlo atrapado varios turnos). Excepciones: el sacrificio voluntario de Tenrou Tensei y la ejecución directa con una acción narrada.
- Si una estadística de cuerpo llega a 0 por un efecto negativo, también queda inconsciente (sección 6.2).
- **Ejecución:** solo se puede ejecutar a alguien **inconsciente o inmovilizado**. Si puede moverse, un intento de ejecución se resuelve como un ataque normal.
- La muerte es oficial en cualquier escena.
- **Muerte del PJ:** es definitiva y termina la partida; se empieza una nueva con otro personaje. Claude puede incluir al PJ muerto entre los NPC importantes de la nueva partida, dejando patente en la historia su resurrección.

### 13.3 Niveles de jutsu y chakra

- El usuario decide con qué mejoras lo lanza: a más mejoras, más nivel y más chakra. **Máximo 5.** Sin nivel mínimo.
- El nivel y el coste los calcula el motor con `usar_tecnica` y `tecnica_npc`.
- **Sin Chakra suficiente**: la técnica se lanza igual, el Chakra queda a 0 y el personaje cae inconsciente (13.2).

### 13.4 Técnicas básicas (Academia)

Golpe Rápido, Golpe Fuerte, Agarre, Esquiva, Bloqueo, Postura Defensiva, Choque (13.7) y Ataque Arrojadizo: todo PJ y todo NPC ninja las conoce. Su coste y sus efectos están en `tecnicas-academia.md` y el motor los aplica (la Esquiva y el Bloqueo, en `resolver_ataque`). **Postura Defensiva**: activarla gasta **1 acción**  y reinicia el cooldown de Esquiva, Bloqueo y Choque (el de Choque, no el del ninjutsu con el que se chocó). Protege **desde el segundo 1 y solo el turno en que se activa**, sin coste por turno. Contra cada ataque usa sola la **Esquiva básica**, de nivel 1 y sin mejoras; si no le queda potencial o no puede esquivarlo, activa el **Bloqueo**. No gasta acciones ni movimiento, así que quien declara el primero también se defiende. Se paga el Chakra de la Esquiva y del Bloqueo al activarse, y no se activan si dejarían sin Chakra. Inmovilizado no defiende, y los genjutsus se resisten como siempre. Ese turno valen también su reducción de Sigilo y el Kawarimi. La Esquiva no la necesita. **La Esquiva** dura el turno en que se activa y entra en cooldown; solo Mugen Hanshoku la reparte en dos turnos. **El Bloqueo** activo no recupera su Resistencia aunque se vuelva a pagar: solo al salir del cooldown. Activa, la Postura es un estado con su icono en el mapa, que no sale si el rival la activó sin que el PJ lo viera.

- **Golpe Rápido contra un jutsu**: quien recibe un jutsu a distancia de un rival que tiene cuerpo a cuerpo puede responder con un Golpe Rápido (en `resolver_ataque`, «choque»; no necesita la técnica Choque). Si da, el rival recibe su daño y el jutsu se cancela para todos; si no, el jutsu llega. No vale contra un jutsu mantenido que ya estaba en marcha ni contra armas arrojadas. Si el rival está fuera de su alcance, no hace nada y el jutsu llega.
- **Técnicas que interrumpen**: Senkou, Nanoshibari, Maki No Uzu y el Mecanismo Elemental con Suiton hacen lo mismo que el Golpe Rápido, a la distancia que alcance cada una: lanzadas como respuesta («choque», sin la técnica Choque), si dan, cancelan el jutsu recién lanzado. Además rompen la concentración.
- **Jutsus de 2 segundos o más de preparación**: los de ataque cuyo texto la pide cuestan 1 acción, como todos, pero se pierden si a quien los prepara le rompen la concentración antes de que se resuelvan (un golpe del 20 % de su Vida máxima, quedar aturdido, inmovilizado o inconsciente, o una técnica que interrumpe). Se puede responder con un golpe o un arma («choque»): si no basta para romperla, el jutsu sale.
- **Golpe Fuerte**: si da sin que lo paren, el siguiente ataque contra ese rival es sigiloso, sin Hide: el motor tira el Sigilo solo. Se pierde si antes se ataca a otro o si acaba el turno siguiente.
- **Contraataque con Kawamawari** (DEFE103E): si evade sin moverse un ataque, también en Postura Defensiva, lo que lanza en ese mismo segundo contra quien le atacaba es sigiloso, sin Hide: el motor tira el Sigilo solo al resolverlo.

### 13.5 Entablar Taijutsu

- Es una mecánica opcional cuerpo a cuerpo. No se puede esquivar ni bloquear, salvo con Uke Nagashi (TAIJ101E).
- Funciona como piedra, papel o tijera: **Golpe Rápido** vence a **Agarre**, **Agarre** vence a **Golpe Fuerte** y **Golpe Fuerte** vence a **Golpe Rápido**.
- Comparativas: Golpe Fuerte = MFUEx2; Golpe Rápido = MDESx2; Agarre = MFUE+MDES. Quien tiene ventaja suma [MFUEx1]. Quien gana aplica su Taijutsu. Los empates con ataques distintos se anulan.
- Durante el entablado, Golpe Rápido, Golpe Fuerte y Agarre no gastan cooldown.
- Si los participantes se alejan, el entablado se rompe y ambos tienen 1 turno de cooldown.
- **Distancia**: la mide el motor al resolver, después de la reacción del otro, que puede alejarse con el movimiento que le quede. Quien entabla llega hasta lo que avanza en un segundo (Velocidad/2, como poco 2 m); si está más lejos, falla. Si después uno se aleja más de lo que el otro avanza en un segundo, el motor rompe el entablado. Quien está agarrado no puede alejarse.
- Las elecciones son secretas y se revelan al resolver; no gastan el Hide del turno.
- Lo resuelve el motor con `entablar_taijutsu`: cada uno lanza antes su maniobra con `usar_tecnica` o `tecnica_npc` (la del NPC, sin saber la del PJ). Con la misma maniobra, Golpe Rápido y Golpe Fuerte comparan el daño, y el Agarre, la Fuerza; las mejoras de comparativa no cuentan. Si gana un Agarre, el que gana tiene ventaja en la siguiente maniobra y el rival no puede romper el entablado hasta el final del turno siguiente.

### 13.6 Sigilo y Hide

- **Acción sigilosa y búsqueda:** se resuelven con `tirada_sigilo`, Sigilo contra Sigilo: 1d20 + Sigilo del oculto contra 1d20 + Sigilo del que busca. Si el que busca saca menos, la acción pasa inadvertida; si iguala o supera, se detecta. En combate todos están atentos sin buscar: el rival es aquel contra quien va la acción (si pueden notarla varios, el de más Sigilo). Fuera de combate, quien vigila o busca (un NPC guardado con `combate`).
- **De frente o por la espalda**: con escenario, `tirada_sigilo` mira la última técnica de quien se oculta y por dónde le ve el que busca: Uso De Herramientas resta su Sigilo de frente; Kaze No Kage, al ejecutar el Reppūshō de frente; Reikyori Mizudeppō suma [MDESx1] a quemarropa contra quien da la espalda o está desprevenido. La técnica se lanza antes con `usar_tecnica` o `tecnica_npc`. Al moverse oculto o al buscar a quien ya lo está, esa técnica no cuenta: ni lo que resta de frente ni sus mejoras; el humo en el que esté, sí.
- **Hide del usuario:** el usuario declara que tiene una acción oculta y la escribe marcada como [HIDE]. Claude juega a sus NPC como si no la conocieran hasta que se revele. Un Hide por turno, cuenta como una de las 3 acciones y el chakra se paga al declararlo.
- **Hide de un NPC**: Claude narra todo lo que hacen los NPC que el PJ puede ver. Lo único que no cuenta, ni insinúa, es lo que un NPC hace con un Hide y supera la tirada de Sigilo; lo revela cuando se resuelve. El mapa y el panel tampoco lo enseñan.
- Si la tirada de Sigilo falla y la acción implicaba un Hide, se revela.
- **Quien se mueve oculto**: primero se tira Sigilo (`tirada_sigilo` con `moverse`); si no lo descubren, los rivales no saben dónde apuntarle. Vale igual para el PJ y para los NPC, y lo lleva el motor:
  - Lo que le lancen va al último sitio donde lo vieron, también si `centro` lleva su nombre, y le da si sigue en esa línea o en ese Radio. No pongas en `centro` un punto que ese NPC no puede saber.
  - Un golpe cuerpo a cuerpo a ciegas le da si lo tiene al alcance, con todo lo que pasa cuando conecta, y quien está oculto puede defenderse. Si no lo tiene al alcance, falla.
  - Las sombras y los genjutsus necesitan verlo: no pueden ir contra él. Los que llenan un área, sí.
  - Sigue oculto hasta que lo descubren, ataca, le dan o tiene que defenderse. Moverse en otro turno pide otra tirada; sin ella, se le ve. Para buscarlo, al final del turno, `tirada_sigilo` con `buscar`: una vez por turno y rival, sin gastar nada.
- **Meterse en el humo**: quien se mete en el humo o en la niebla densa de un sitio, andando o porque le cae encima, tira Sigilo sin gastar acción. La tirada la hace el motor: no llames a `tirada_sigilo`. Quien no lo descubre solo puede apuntarle a donde lo vio por última vez, como con quien se mueve oculto. Vale para el PJ, sus clones y los NPC.
  - Una sola tirada suya contra la de cada rival, que resta la Reducción de Visión de la nube. No hace falta ante quien ve a través o lo tiene sujeto o entablado: esos lo siguen viendo.
  - Tapa desde el segundo siguiente, tanto al que entra andando como al que le cae encima la nube: lo que llega en ese mismo segundo le alcanza antes de cubrirse (13.1). Lo que ya le hayan lanzado para un segundo posterior va a donde lo vieron por última vez.
  - Moverse dentro en otro turno repite la tirada, también gratis. Al salir de la nube, o si se disipa, se le ve. Atacar desde dentro lo delata y no hace sigiloso el golpe.
  - La niebla clara y la que llena todo el campo no dan esta tirada.
- **Golpe que no se ve venir**: si una ofensiva sigilosa pasa inadvertida, el objetivo no puede defenderse de ese golpe: ni esquivarlo, ni bloquearlo, ni chocar con él, ni desviarlo con un arma. Tampoco lo defiende la Postura Defensiva ni vale el Kawarimi. El motor rechaza la defensa y se resuelve con «ninguna»; vale para un golpe y hasta el final del turno. Solo Mugen Hanshoku deja esquivarlo, pagando lo que dice su texto. Con Shūhenshiryoku activo, quien pierde la tirada contra un ataque o una trampa de nivel 3 o menos no sufre lo que añade la sorpresa: se defiende con normalidad y no recibe el Daño extra.
- **Crítico**: un 20 suma +5 al resultado de quien lo saca, se oculte o busque, también en trampas y emboscadas. Nada más: el 20 del que busca ya no detecta siempre, y si los dos lo sacan se compensa. Lo suma el motor.
- **Límites del Sigilo:** las reducciones de sigilo del rival (dōjutsu, técnicas sensoriales) que no estén mantenidas en el combate se pasan a `tirada_sigilo`; las mantenidas y la Postura Defensiva las suma el motor.

### 13.7 Choque

Lo lleva el motor.

- **Choque es una técnica en sí** (DEFE003R, 10 de Chakra más sus mejoras), que todo ninja conoce: no es lo que pasa cuando dos jutsus se encuentran. Se lanza **antes** del ninjutsu que va a chocar, o que se cree que va a chocar, con `usar_tecnica` o `tecnica_npc`, y gasta **su propia acción**, además de la del ninjutsu. No gasta movimiento. Prepara un solo ninjutsu: el siguiente con daño que lance ese personaje en el turno.
- **Cuándo chocan:** dos ninjutsus chocan si al menos uno de los dos va con Choque. Si ninguno lo lleva, no chocan y cada uno sigue hacia quien iba. Lanzar un ninjutsu contra otro sin Choque no lo para.
- **De reacción o por adelantado:** vale lanzarlo para responder a un jutsu (Choque, luego el ninjutsu con `reaccion`) o para preparar un ataque por si el rival contesta con otro. Si al final no llega ningún jutsu contra el que chocar, el Chakra y la acción de Choque se pierden y el ninjutsu sigue como un ataque normal, sin las mejoras de Choque.
- **Quién gana:** se comparan los daños, con las mejoras de Choque de cada uno y la ventaja elemental (12). **Gana el mayor y la diferencia sigue su camino**; si empatan, los dos se anulan. Los efectos del ganador solo se aplican si llega al cuerpo. El jutsu perdedor se deshace.
- **Un choque puede durar:** si quien va perdiendo quiere, vuelve a lanzar el mismo jutsu para reforzarlo. Paga otra vez el coste completo del jutsu y de sus mejoras y gasta otra acción, sin esperar al cooldown; se suma el Daño de las mejoras, no el del jutsu otra vez, así que sin mejoras no sirve. También puede lanzar antes Choque otra vez, con otra acción, para sumar las suyas. Entonces le toca al otro, y acaba cuando quien va perdiendo no refuerza. Mientras dura, ninguno de los dos se mueve, esquiva ni bloquea ese jutsu. El motor avisa en `resolver_ataque` de que siguen empujando: si pierde un NPC, Claude decide en esa misma respuesta; si pierde el PJ, Claude cuenta cómo va y termina la respuesta, porque el jugador contesta en su mensaje siguiente. Se acaba con otro `resolver_ataque` y «choque».
- **Para proteger a otro**: también se puede chocar con un jutsu que va contra un compañero, con Choque y un ninjutsu (`reaccion`) que lleguen hasta él. En `resolver_ataque`, «objetivo» es el compañero y la defensa, «choque». Si el choque lo para, nadie recibe daño; si no, lo que sobra sigue hacia el compañero, que ya no se defiende. Se resuelve al momento, sin refuerzos.
- **Contra Taijutsu o armas** hacen falta Choque y la especialidad Kōgeki Sakidori: el choque es instantáneo, no se refuerza y no cuentan las mejoras de Choque. Sin ella, hay que esquivar, bloquear o defenderse de otra forma. Golpe contra golpe no es un choque: para eso está Entablar Taijutsu (13.5).
- **No son un Choque** y no lo necesitan: una técnica con Resistencia que para un ataque (se compara el daño con la Resistencia), los muros y las cúpulas (13.15), parar con un arma otra arma o un golpe, y un ninjutsu solo con una Chakura Tō o un arma creada (15.1 y 15.4), el Golpe Rápido que cancela un jutsu (13.4) y las técnicas cuyo texto dice que chocan por sí mismas (Tsūga y Gatsūga, Bubun Baika No Jutsu, Chō Harite, Jūkenpō Ichigekishin, Raijinga, Amanoyumi: Midori, y la acción Choque de invocaciones y Ninken medianos).

### 13.8 Ventajas y comparativas

- **Ventaja de Velocidad o de Destreza:** en una disputa de quién llega antes o de movimiento, quien la tiene gana el empate. En la Esquiva la aplica el motor.
- **Comparativa:** un atributo contra otro; **en empate gana quien se defiende o resiste**. Las resistencias a controles e ilusiones se resuelven con `resistir_control`. Si la técnica trae su propia comparativa (Agarre, Hakke, Kyōdai Enketsu, el Kotaro), se usa esa en lugar de la Inteligencia.
- **Ilusiones**: todo genjutsu se resuelve con `resistir_control` (ilusion), también los que hacen daño. No se esquiva, se bloquea ni choca: o se resiste o entra entero, con su daño y sus efectos a la vez. Quien resiste tira 1d20 + Control de Chakra + sus bonos y quien lo lanza, 1d20 + Inteligencia + sus bonos; un 20 suma 5 más y en empate se resiste. Tira el motor.
  - **Cada turno**, al cerrarlo, el motor repite la tirada solo, sin gastar acciones, y suma 10 a quien resiste por cada turno que lleva dentro. El turno en que cae no se repite. Además, se puede gastar una acción en otra tirada (`liberandose`), que es donde suman las mejoras de Resistencia Ilusoria.
  - **Al salir** se va todo lo que hacía la ilusión, menos el Sangrado, la Lesión, la Infección y el Mareo. También se sale si quien la lanzó deja de mantenerla, cae o huye.
  - **Moverse:** una ilusión solo deja quieto si lo dice. Con Uzugensou (niveles 4 y 5), Magen: Kouhai / Chisakuretsu, Shironitsune No Shin, Sanshoo No Kakurega, Mateki, Mugen Onsa y Sekai No Ishi no se anda ni se esquiva, pero sí se actúa.
- **Liberarse** de un control o una Inmovilización, sin dado: cuesta una de las 3 acciones del turno (`resistir_control` con `liberandose`). Suman también el Onigumo de los Kidō, lo que Tekkō, Tōsō o Gōryū ganan por cada turno atrapado, y las mejoras de Resistencia Física, Mental o Ilusoria, en ese intento. **Ugoki** (mantenido): si un control físico le gana por no más que su Umbral, el control no es total: se mueve con torpeza, perdiendo la Velocidad Perdida de la técnica, y no puede defenderse, atacar ni usar técnicas o respuestas, salvo Taijutsu cuerpo a cuerpo, hasta liberarse o dejar de mantenerlo. Lo suma todo el motor.
- **Atrapado en el Kagemane**: solo imita al Nara; ni actúa, ni se mueve, ni se defiende por su cuenta, y lo que hubiera declarado para después se pierde. Puede gastar acciones en liberarse. El motor copia los movimientos:
  - **Pasos:** el mismo gesto visto de frente. Si el Nara avanza, el atrapado avanza hacia él; si da un paso a su derecha, el otro lo da a la suya, que en el mapa es el lado contrario. Si una pared, un árbol u otra cosa le corta el paso, se queda ahí y el Nara sigue. No gasta movimiento.
  - **Esquivas:** también se copian. El atrapado se libra de lo que le llega en ese segundo si el paso lo saca de ahí; si el terreno no le deja darlo, le da. Por eso lo que lanza el Nara se resuelve lo último de su segundo.
  - **Armas y golpes:** si el Nara arroja un arma o golpea y el atrapado puede hacer lo mismo (lleva un arma en la mano), lánzaselo con la misma técnica: sale en el mismo segundo, hacia el lado contrario y sin gastar acción. El Nara puede esquivarlo aunque declarase antes (`hacia`, a donde diga el jugador). Los jutsus no se copian.
  - **Rango**: la sombra tiene que seguir llegando. Si el Nara o el atrapado se alejan, o cambian las sombras del mapa, y el camino pide más Rango del que tiene, lo suelta. El motor lo mira al acabar cada segundo y al cerrar el turno, con el mismo camino que al lanzarlo (13.13): por las sombras del mapa no gasta. Cuentan las mejoras con las que lo atrapó y el Kōrin, mientras la sombra toque alguna del mapa.
  - **Se acaba solo**: cuando se suelta el último atrapado, el motor quita el Kagemane y ya no cobra su mantenimiento; también las manos de sombra (Kage Kubishibari, Kuroi Teashi). No se acaba si el Nara tiene activo el Kage Nui, que usa la misma sombra; con Kageshibari aguanta un turno más. Si aún no ha atrapado a nadie, sigue extendido mientras lo mantenga.

### 13.9 Combates contra grupos

- Varios NPC olvidables iguales pueden actuar como **un solo grupo**: usa la ficha de uno de ellos, sus PV son los de un miembro multiplicados por el número de miembros y divididos entre 2, y tiene 1 acción por miembro en pie (máximo 3 por turno). El motor cuenta los miembros en pie y sus acciones.
- Cada vez que el grupo pierde los PV de un miembro, cae uno. Las técnicas de área golpean a los miembros del grupo que estén dentro de su alcance; las de un solo objetivo, a un miembro.

### 13.10 Después del combate

- **Recuperación**: al terminar un combate no se recupera nada; los PV y el Chakra se quedan como están. Una noche completa de descanso recupera todos los PV y el Chakra (`pasar_dias` con `descansa`), y al terminar la misión el motor lo deja todo al máximo. Entre medias, solo las curaciones devuelven PV. Lo mismo vale para los NPC: el motor guarda cómo quedan (`heridasNPC` de la misión) y vuelven así al siguiente combate de la misión; tras una noche recuperan PV y Chakra.
- **Heridas**: el Sangrado y la Lesión, de cualquier nivel (la Lesión grave es una Lesión crítica), siguen hasta que los traten o termine la misión; el resto de efectos acaba con el combate. El motor los guarda en `terminar_combate` y el PJ entra con ellos en el siguiente combate. Curan: vendaje o primeros auxilios, las leves (`cambiar_vida_chakra` con `tratamiento` «vendaje»); hospital, todas («hospital»); una técnica sanadora, según su nivel por Intensidad (básica las leves, media también las medias, crítica todas), con `aplicar_curacion`.
- **Nunca Eludir** (sección 7): quien tiene este defecto no puede huir ni rendirse.
- **Huir:** se rompe el combate si el que huye supera a sus perseguidores en Velocidad durante un turno completo o logra una acción sigilosa (13.6) fuera de su vista. Se declara con `huir_o_respirar` (gasta una acción); el motor comprueba al cerrar el turno que sigue siendo más rápido que todos sus perseguidores conscientes y rechaza la huida con Nunca Eludir. Si escapa el PJ, o caen o huyen todos los de un bando, el combate termina solo.
- **Rendirse:**
  - **El PJ:** se rinde declarándolo como una de sus acciones. El combate se detiene si el enemigo acepta la rendición; un NPC con motivos para matarlo (una venganza, Psicopatía, órdenes de no dejar testigos) puede no aceptarla, y entonces el combate sigue.
  - **Consecuencias:** según quién gane y sus motivos, el PJ queda capturado, interrogado, despojado de objetos o liberado. La misión cuenta como fracasada.
  - **Bingo:** rendirse no cambia el Bingo por sí solo; lo cambian sus consecuencias (por ejemplo, revelar secretos de la aldea en un interrogatorio).
  - **Los NPC:** se rinden o huyen según su carácter y su situación. El PJ decide si acepta su rendición; matar a quien se ha rendido puede cambiar el Bingo si se sabe, y hacia dónde depende de quién era y de cómo lo vea quien se entera (sección 9).

### 13.11 Escenario, movimiento y caídas

Lo lleva el motor con `escenario` y `mover`.

- **Escenario:** al empezar el combate, Claude coloca a cada participante en un plano en metros (el PJ en 0, 0; hacia delante es el norte) con `escenario`, y dibuja el terreno que tiene números. Si la escena está en un lugar de la biblioteca (`lore` 8.7), basta su nombre en `lugar`: el motor pone su terreno. Lo vuelve a usar si alguien cambia de sitio sin moverse por su pie (un salto con técnica, una caída) o si cambia el terreno. Lo demás del terreno se narra y no tiene números.
  - **Obstáculos** (árboles, rocas, muros): cortan la línea recta de lo que va a distancia (técnicas y armas arrojadas), salvo que pase por encima de su altura: no llega al objetivo. Se puede uno ocultar tras ellos (13.6). Dales siempre su altura; sin ella, el motor cuenta 3 metros.
  - **Agua** (río, lago): los ninjas caminan por encima. Quien se sumerge está bajo el agua (pasivas de escena, respiración) y tiene agua para el Suiton.
  - **Sombras:** las que echan los obstáculos y los cuerpos con el sol (hacia el lado contrario; de día, tan largas como su altura; al amanecer y al anochecer, el triple; de noche y en una cueva, solo las del fuego; las de muros, casas y montañas siguen su forma, y las cúpulas también la echan, menos las de viento, rayos o chakra, que dejan pasar la luz) y las que Claude marca (una antorcha, Kagesō). También los hilos metálicos: el tendido de una trampa y el que une un arma clavada con la mano de su dueño echan una sombra fina. Un cuerpo mide 1,7 m si no se dice otra cosa.
  - **Luz del fuego**: donde está oscuro (de noche, en una cueva o en una cúpula de roca), un fuego alumbra 10 metros (la lava, 5) desde el borde de las llamas. Quien esté en esa luz no sufre la Reducción de Visión de la noche. Lo que alumbra (obstáculos, cúpulas y cuerpos) echa sombra hacia el lado contrario al fuego, el triple de larga que su altura y sin pasar de donde llega la luz; valen para las técnicas Nara como las del sol. Es fuego un muro, una cúpula o un terreno en llamas, y la antorcha o el brasero que Claude ponga en el escenario con ese nombre. En los escenarios no hay hogueras ni fogatas. La luz no atraviesa las paredes de una cueva o de una cúpula de roca.
  - **Cueva:** dentro no hay cielo y se ve como de noche (Reducción de Visión 5, 14.8), salvo cerca de un fuego.
- **Moverse:** cada segundo del turno, hasta Velocidad/2 metros (6.2). Cada segundo gasta 1 de las 3 acciones de movimiento del turno, las mismas que esquivar y bloquear (13.1). Se hace a la vez que se usan técnicas o herramientas, salvo que la técnica diga que uno se queda quieto. Se hace con `mover`. El jugador mueve a su PJ en las ventanas del turno: primero elige cómo reacciona a cada ataque y hacia dónde esquiva (hasta Velocidad/2 metros); después, en una ventana por cada segundo del turno en que le quede movimiento, a dónde va en ese segundo, él y cada clon o Ninken suyo que esté ya en el mapa, aunque no lo haya escrito. Cada segundo sale de donde acaba el anterior. El motor lo mueve segundo a segundo, a la vez que actúa, y Claude no lo repite con `mover`. Si antes de ese segundo lo inmovilizan, no llega a moverse. Si está atrapado o inmovilizado por otro, elige en el mapa a dónde irá si se libera: cuando `resistir_control` con `liberandose` le sale bien, el motor lo mueve ahí solo.
  - **Trepar, rodear y subirse**: los ninjas caminan por muros y paredes, pero un obstáculo no se atraviesa. El motor va por lo más corto: por encima, contando los metros que sube y los que baja, o rodeándolo. Quien va a un punto que está sobre un árbol, una roca, un muro o un tejado se queda encima; si no le llega el movimiento, queda agarrado a la pared a la altura a la que llegó y sigue otro turno. Un hueco entre dos sitios altos que cabe en su salto (Velocidad/4 metros, 6.2) se salta sin bajar. Volando se va recto. Con `mover`, `hacia` admite el nombre de un obstáculo («Árbol 3») para subirse a él. Dentro de una casa se coloca con `alto` 0 en `escenario`.
  - **Altura:** cuenta en la distancia, el Rango, el Radio y el cuerpo a cuerpo: a quien está en lo alto de un árbol de 10 metros no se le golpea desde el suelo. Una trampa del suelo no salta con quien está encima de algo. El Empuje que saca a alguien de donde estaba subido lo hace caer.
  - **Caídas**: 1 de Daño por metro. Cae quien es empujado a un hueco o desde algo alto, quien sigue sobre un hueco al cerrar el turno, quien se queda sin lo que lo sostenía y a quien lanzan hacia arriba. Siempre pasa un turno entero cayendo, con 1 acción y 0 de movimiento (14.4, Cayendo), y puede librarse del daño con una técnica o, si en el turno siguiente aún no ha llegado abajo, agarrándose:
    - **Agarrarse a la pared**, en el turno siguiente, gasta 1 de movimiento y no hace daño: se queda agarrado y puede seguir moviéndose. Solo si no ha llegado ya abajo: si el hueco se acaba antes, o cae al suelo desde lo alto, recibe el daño. Sin pared no hay a qué agarrarse. Si no hace nada y le queda movimiento, el motor lo agarra al cerrar el turno; quien está inmovilizado, inconsciente o lo ha gastado todo, sigue cayendo.
    - **Con una técnica:** volar, las que quitan daño de caída (Shichishou y sus mejoras, Aterrizaje seguro, Caída suave y, sobre hielo, el Kōri Shunpō, la mitad; el Enshōka con Kaen Suishin resta sus metros de alcance de más; los Ryotenbin restan [MCCKx1] siempre) o levantar debajo algo sólido: montaña, colina, columna, muro. Lo recoge arriba, sin daño, lo lance él (sale debajo de sí) o un compañero (`centro` en quien cae). Un muro de agua, viento, fuego o rayo no lo sujeta.
    - Se caen 5 metros por segundo, 15 por turno: una caída larga da varios turnos para librarse.
    - **Lanzan hacia arriba**: Aramijutsu, Corriente ascendente ([MCCKx5] metros, en vez de empujar), Kanketsusen (5; 10 desde el nivel 4), Kurēn Rendan (5) y Shōjun Fukku (2; 10 con el Raiton Chakura Mōdo). El motor hace caer al objetivo desde esa altura. Las que solo dicen «por los aires» (Rasengan) empujan, y las que estrellan contra el suelo (Omote Renge, Raigā Bomu) ya llevan ese golpe en su Daño.
    - **Shichishou:** quien cae puede cambiar una vez dónde, hasta lo que salta y sin gastar movimiento (`mover` al lanzarla). Con Arrastre protege también a quien cae a 2 metros o menos (nómbralo en `aliados`), y con Pisada silenciosa gana ese Sigilo hasta que acabe el turno siguiente.
  - **Quieto**: el motor no deja moverse a quien está inmovilizado, atrapado por un control físico, en una ilusión que lo diga (13.8) o en un Abrazo (la Parálisis le baja la Velocidad), a quien mantiene una técnica que dice que no se mueve mientras dura (Tatsumaki, Suiryūdan, Suirō, Sōtaishiki, Kyōdai Enketsu, Nanoshibari, Seikan Bakunen, Jubokko, Satsujin Namekuji, Utsugi, Meisai Gakure hasta nivel 2, Karorisora) y, en lo que queda de turno, a quien usa una que pide estar quieto (Kagemane mientras la sombra avanza, salvo con Junbi; Kyōdai Kakeagari, Renzokusen, Kyūketsu, Yashiro No Fūin, Hari Jizou hasta nivel 3, meditar con Senjutsu). Moverse antes en el mismo turno, sí. Lo que vale «mientras permanece inmóvil» (Kakuremino) se deshace al moverse.

### 13.12 Trampas y emboscadas

Lo lleva el motor con `trampa`; las reglas de cada objeto están en `objetos.md` (Kit de Trampas, Tetsubishi).

- **Trampa:** un punto del escenario (13.11) con su dueño, su zona (radio en metros), lo que lleva (un ataque Bukijutsu arrojadizo o empuñado con el Kit de Trampas, un sello explosivo, una técnica que diga que se usa como trampa) o Tetsubishi esparcidos (radio [MDESx1]), y cómo salta: al pisarla, a distancia, cuando la active su dueño, o al cruzar un hilo.
- **Hilo tendido**: un hilo metálico entre dos puntos, [MDESx5] como mucho, unido a la trampa; gasta 1 Hilo metálico. El rival que lo cruza al moverse tira Sigilo contra la trampa, que suma el [MINTx1] del hilo aunque eche sombra: si no lo ve, salta y se queda en ese punto del hilo; si lo ve, lo atraviesa sin que salte. El bando de quien la puso lo cruza sin tirar. Un proyectil no lo activa, y quien pasa por encima tampoco. En el mapa, el de un rival solo sale cuando se descubre.
- **Ponerla:** en combate, un turno completo (las 3 acciones), o 2 con Senryaku No Ura. Las que ya estaban puestas antes del combate entran al empezar, sin gastar acciones. Cuántas: tantas a la vez como munición tenga el Kit de Trampas; los Tetsubishi gastan 1. Lo que lleva se gasta al saltar; el hilo y lo que salta solo (sello explosivo, bomba de humo), al ponerla. Si un rival ve cómo la pone (Sigilo, 13.6), se pierde.
- **Sigilo de la trampa:** el de su dueño, más [MINTx1] con el Kit. Al pisarla, la víctima tira Sigilo contra ella: si la ve, se para antes de entrar y queda a la vista (después se rodea); si no, salta. Las de distancia se activan desde el turno siguiente al de ponerlas.
- **Al saltar:** el sello explosivo y la bomba de humo los aplica el motor donde está la trampa, contra todos los de su Radio. Lo demás: el dueño lanza lo que lleva sin gastar acción, con su herramienta de técnica, y es un golpe que no se ve venir: la víctima no puede esquivarlo, bloquearlo, chocar con él ni desviarlo, salvo con Mugen Hanshoku (13.6). Con Tetsubishi, cada turno dentro de la zona se clava uno más; cada uno hace [MINTx1] de Lesión por turno hasta quitarlo (1 acción cada uno), aunque salga de la zona.
- **Insectos de los Aburame:** Jumon No Kikai y Kogeki Mushi solo se usan en una trampa suya ya puesta, a su alcance: 1 acción cada una. La que no vaya a llevar nada más se coloca con «Insectos». Jumon cuesta 45 al meterlos y 35 al saltar: pica a todos los de su Radio menos al Aburame y, mientras dure la Infección, les baja lo que él eligió (Salud, Velocidad, Tenketsu o Sigilo) tantos puntos como Infección tengan. Con la forma «Activadores» no pican: disparan la trampa cuando un rival pasa por su Radio, sin hilo ni pisarla, desde el mismo turno. Esa trampa se cambia de sitio una vez por turno, gratis (`trampa`, «mover»). Kogeki Mushi cuesta 25 al meterlos; al saltar atacan a todos los que pille la trampa y repiten cada turno por 15 de Chakra, hasta que alguien les iguale o supere en un choque. Si el Aburame está más lejos que su Rango, ha caído o no puede pagar, no actúan. Con Kikai Hyouji, al poner una trampa deja dentro los enjambres propios que quiera, sin coste (`enjambres`): cuentan entre los que maneja a la vez hasta que salta, la disparan cuando un rival entra en su zona, aunque sea de hilo o a distancia, y le atacan además de lo que lleve la trampa. Con Jumon No Kansatsu, los insectos del Jumon exploran además su Radio alrededor de la trampa, sin coste: a quien esté ahí, el Aburame lo ve aunque haya humo, niebla o sea de noche, y sus modificadores de Sigilo no cuentan, pero no distingue al verdadero entre sus clones. Sabe por dónde y cuántos son, no quiénes; si supera una tirada de Sigilo, si son personas, animales u otra cosa. Si salta una trampa en esa zona, sabe al instante cuál, por quién y cuántos eran.
- **Insecto Explorador de los Aburame** (Kansen To Michibiki, 30 de Chakra): va a una zona de [MCCKx1] m de Radio a su Rango (`centro`), mira al acabar ese turno, vuelve en el siguiente y lo cuenta en el segundo 3. Los rivales ocultos, las trampas y los hilos de esa zona quedan a la vista sin tirar Sigilo; de un rival que ya se ha ido, solo se sabe dónde estaba. Cada «Zona extra» le deja mirar otra en el mismo viaje (un punto por zona, separados por «;»). Solo hay uno y no ocupa enjambre. Con Kōsatsu No Hime va y vuelve en el mismo turno y lo cuenta al acabarlo; o se queda dentro del cuerpo (variante «Dentro del cuerpo», 30 de Chakra una sola vez): ocupa un enjambre y resta [MDESx1] al Sigilo de lo que hagan a escondidas contra el Aburame, hasta que lo mande fuera o acabe el combate.
- **Insecto Reina de los Aburame** (Kansen To Michibiki, 30 de Chakra, 1 acción): se pone a mano, a 2 m como mucho (`centro`), en el suelo, en un objeto o sobre alguien. A un rival, con una tirada de Sigilo: si la gana el Aburame, la lleva sin saberlo; si no, se da cuenta y no se la pone. Quien la lleva queda como con el rastro de un Ninken mientras siga a [MDESx10] m: se le ve en el humo, la niebla y la noche, sus modificadores de Sigilo no cuentan y se sabe cuál es el verdadero entre sus clones. Los enjambres que el Aburame mande contra quien la lleva llegan también a [MDESx10] m y van detrás de él: moverse, cubrirse o esconderse no le libra; solo esquivar, bloquear, chocar o una cúpula cerrada. Aguanta fuera [MCCKx1] turnos (uno más por cada «Turno extra») y vuelve. Con Kōsatsu No Hime vuela con un enjambre de escolta, que queda ocupado: se posa a 20 m con la misma tirada, se la puede volver a mover y no recibe daño. La mata un ataque de área que haga daño y le dé a quien la lleva: no hay otra en toda la misión.
- **Vasija de los Aburame** (Fukumimizu No Tsubo): otros tantos enjambres como su Tenketsu, que no se regeneran. Es un objeto del inventario, la Vasija Aburame: se recibe al aprender la especialidad, ocupa 2 puntos de Herramientas y no se gasta. Entra aunque no quepa (hasta que deje algo no podrá coger nada más de esa categoría). Si se la quitan o se rompe, `cambiar_inventario` «perder»: sin ella el motor no deja usar la especialidad hasta que la recupere («recibir»). Se usa con `usar_tecnica` y su `variante`, que al estrenarla en el combate dice qué lleva. «Misma raza» no gasta acción y repone al acabar cada turno los que mueran. «Venenosos», «Chupadores» o «Pegajosos» cambian los del cuerpo por los de la vasija y gastan el turno completo (3 acciones): los pegados vuelven y hasta el turno siguiente ni atacan ni defienden. Para volver a los de antes, otro turno completo. En vez del Bloqueo dan, por enjambre que llega, 1 de Infección, 5 de Chakra menos o 1 de Reducción de Velocidad (2 turnos); todas quitan visión.
- **Rinkaichū de los Aburame:** los elige con `usar_tecnica` (ABUR303E) en el primer turno, sin gastar acción. Desde entonces, cada golpe de Taijutsu suyo que llega mete un enjambre en el rival, y el Kikaichu es un toque a 2 m. El motor le hace un Sangrado al entrar y otro cada turno y, con el Hōi activo, también una Lesión. No pasan de un enemigo a otro, ni por contacto. Para librarse, el infectado o uno de su bando tiene que herirlo con un ataque que ya tenga y que haga Sangrado o Lesión: un NPC listo lo hace (`tecnica_npc` y `resolver_ataque` contra sí mismo o su compañero). Crear uno al regenerar Chakra (`enjambre`) cuesta 1 de Salud.
- **Emboscada:** no se tira iniciativa: el bando que empieza declara primero en el primer turno y, desde el segundo, se declara de menos a más Velocidad. El que llega tira Sigilo contra el que espera oculto: si lo descubre, empieza su bando; si falla, empieza el emboscado y su primer golpe no se ve venir (13.6): de él no hay defensa. Se marca en `empezar_combate` con `emboscada` (quién estaba oculto); las trampas preparadas se ponen justo después del escenario.

### 13.13 Alcance y apuntar

El motor saca las distancias de las posiciones (13.11).

- **Rango:** una técnica con Rango (o Alcance) en su Efecto, con sus mejoras, no llega más allá de esos metros.
- **Sombras Nara:** tienen que llegar a la sombra del objetivo, no a sus pies, y pueden usar cualquier sombra del mapa para alargarse: por dentro de una sombra avanzan sin gastar, y el Rango es lo que se estiran fuera de las que ya hay. Cuentan todas: las marcadas, las de obstáculos, las de cuerpos (también la del propio Nara) y las de los hilos; el motor busca el camino que menos gasta. El Kōrin suma su Rango si la sombra empieza en una sombra externa o llega a tocar una con el suyo; con Kagesō, varios Kōrin del mismo turno se suman (conecta los nodos). Un obstáculo en medio no corta la sombra: si echa sombra, pasa por ella; si no, lo rodea por su lado más corto y esos metros cuentan para el Rango.
- **Enkaku Enshū No Jin:** sin `centro`, sale del Nara con su Radio Central; con `centro`, sale del extremo de la sombra con su Radio a Distancia, y el motor exige el Kagemane activo y el punto dentro de su Rango.
- **Radio:** una técnica con Radio sale del usuario y el motor sabe adónde va: si su texto dice «a su alrededor», «con él como centro» o «en todas direcciones», su área va centrada en el usuario; si no, Claude dice dónde cae con `centro` en `usar_tecnica` o `tecnica_npc` (un personaje o «x, y»), que tiene que estar a su Rango o Alcance si lo tiene; sin `centro`, el centro es el primer objetivo. Se resuelve con `resolver_ataque` contra cada uno, y el motor solo deja hacerlo contra quien esté dentro de su Radio; cada uno recibe el daño entero salvo que la técnica diga «repartido» o «a los lados». El panel enseña el área en el mapa mientras está pendiente.
- **Metros que solo dice el texto**: si el Efecto no lleva Rango o Radio pero la descripción da los metros a los que llega, el motor los aplica igual. Cada técnica apunta a su manera: a un objetivo; con proyectiles, cada uno con su golpe y su objetivo, todos dentro del Rango; en área, con el Rango hasta el centro y el Radio desde él (alcanza a quien esté en el Radio aunque pase del Rango); alrededor del usuario; en cono o en línea, desde el usuario hacia `centro` o, si no se dice, hacia el primer objetivo. Si una técnica reúne dos formas (Kakushi Sureddo, Ookakeami, Kawazu Naki…), di cuál en `variante`: cada una apunta a su manera. Yadama sale a su alrededor menos hacia delante: con `centro` dices hacia dónde mira el usuario. Conos y franjas terminan en recto, a los metros de su Rango hacia delante. El mapa los dibuja en cuanto se sabe hacia dónde van: el proyectil, como una línea con toda su trayectoria; el área en línea recta, como una franja con su ancho; el cono, cortado en recto; el Kagemane va con las sombras y, fuera de ellas, se extiende como una franja oscura desde el Nara hasta la sombra del objetivo, que se dobla si rodea un obstáculo y sigue ahí mientras lo atrapa (solo es dibujo: atrapa a un objetivo). Una mejora de Rango suma al de la técnica; si la técnica no dice su Rango en ningún sitio, no la limita y a qué distancia llega lo decide Claude.
- **Se apunta a un punto**, nunca a una persona, porque aún se puede mover. Al declararse queda fijado de dónde sale y a qué punto va: el que tocó el jugador en las ventanas (lo pone el motor) o el que dice Claude con `centro`; sin él, donde está en ese momento el único rival.
  - **Proyectil:** sigue recto más allá del punto, hasta su Rango (también un jutsu de daño que no dice sus metros, si se apunta a un punto), y es un ataque contra todo el que esté a menos de 1 metro de su línea, sea del bando que sea. Cada uno reacciona, del más cercano al más lejano. Si lo esquiva, el proyectil sigue; si le da, lo bloquea o lo choca, se queda ahí. Quien se ha apartado de la línea antes de que se resuelva no recibe nada, y para esquivarlo hay que salir de ella al menos 1 metro. Quien la cruza al moverse también tiene que reaccionar.
  - **Final de la trayectoria**: un arma arrojada que no da a nada ni a nadie, también la que esquivan, se clava donde acaba su trayectoria: en el suelo, a su Rango, o en el obstáculo que la para. El motor la pone ahí al cerrar el turno, la recuerda mientras dura el combate y la marca con un aspa en el mapa. Un jutsu se deshace al llegar al final.
  - **Cubrir un sitio**: un proyectil lanzado a donde no hay nadie no es un fallo; cubre un sitio por donde el rival podría esquivar, y así se narra. Espera a que se resuelvan los demás, se lance antes o después de ellos, y es un ataque contra quien esquive hacia ahí o lo cruce, que tiene que reaccionar otra vez. Si nadie pasa por ahí, no se resuelve: acaba su trayectoria al cerrar el turno. Por eso un NPC que esquiva dice hacia dónde (`hacia` en `resolver_ataque`, de 1 metro a Velocidad/2), como el jugador. Claude lo elige por lo que ese NPC ve: uno hábil puede darse cuenta de qué lado está cubierto; lo que va con un Hide que no ha descubierto, no lo tiene en cuenta.
  - **Varios proyectiles a la vez** (armas arrojadas, Hōenka, Raikyū, esferas, soles, senbon…): salen en un cono de 20°. Se elige hacia dónde va el cono y los proyectiles se reparten en líneas rectas, a la misma distancia unas de otras y de un borde al otro. Cada uno se queda en el primero que alcanza; si lo esquiva, sigue. A cada persona solo le llegan los que pasan por ella: si el efecto se reparte entre todos (o son armas), recibe la parte de esos, como un solo ataque; si cada uno es un golpe entero, uno tras otro. El motor dice cuántos llegan a cada uno. Si `centro` es un personaje, uno de ellos va hacia él. No salen en cono las que van solas a por su rival (abejas, insectos, haces que persiguen), las que el usuario mueve o coloca (Gomumari, Kenage Kyuutai, Getsuei) ni las que se disparan de una en una (las flechas Yoichi).
  - **Área en línea recta:** además de quien esté dentro, recibe su daño quien atraviese la zona al moverse antes de que se resuelva, aunque acabe fuera; no puede esquivarlo. El motor avisa al mover y no cierra el turno hasta que se resuelve contra él.
- **Cuerpo a cuerpo:** un golpe (Taijutsu o arma empuñada) necesita estar a 2 metros o menos, salvo que la técnica diga su propia distancia. Vale también para las técnicas que golpean con el cuerpo o con el arma en la mano aunque su tipo no diga «Taijutsu» (Yotsuki, Tajuken, punciones Amagiri…). Raitoningu Sutorēto llega desde 5 metros con el Raiton Chakura Mōdo.
- **Lo que cambia con la posición:** Erubō solo a 10 metros o menos; Kurēn Rendan a menos de 2 metros tiene ventaja de Velocidad; Suidanha (nivel 3) a menos de 10 metros añade Lesión grave; el caparazón Kame Koukaku para más por la espalda. Un golpe llega por la espalda si viene de detrás de hacia donde mira el objetivo (el último al que atacó o hacia el que fue; si no, el rival más cerca). El Empuje aleja al golpeado esos metros; contra algo sólido se para y recibe de daño los metros que faltaban.

### 13.14 Hilos, sellos, humo y ceniza

Las herramientas de Bukijutsu en combate, con `herramienta`. Lo que hace cada objeto está en `objetos.md`.

- **Atar** hilo metálico, sello explosivo o bomba de humo a un arma cuesta 1 acción además de la de lanzarla. No cuesta con Kōgu No Ketsugō o si se dejó atado antes (`herramienta`, «atar»). Unir sello explosivo e hilo metálico a la misma arma es una herramienta compleja: las 3 acciones del turno, también con esa especialidad. Con Shunkan Riyō son 1 acción y gasta dos unidades de cada herramienta que une, la segunda se pierde; si no lleva dos, las 3 acciones. Lo que ya iba atado no gasta de más.
- **Herramientas preparadas**: al empezar el combate, la app pregunta a quien tiene Kōgu No Ketsugō qué armas llevaba ya con herramientas atadas; las que quiera, si las tiene en el inventario. Se dice una vez, en el turno 1 y antes de actuar, y no gasta acciones. Un NPC con ella ya las trae hechas.
- **Hilo metálico:** +1 nivel para esquivar el arma. Si queda clavada, o a los pies de quien la recibió, tirar del hilo cuesta 1 acción: vuelve en línea recta a la mano y es un ataque contra quien esté en medio. Mide [MDESx5]. El de un rival tiene su Sigilo más [MINTx1]: el motor tira al lanzarla y, si el PJ no lo descubre, ni el hilo ni su sombra salen en el mapa y no se cuenta.
- **Soltar el hilo**: el dueño puede dejar la punta clavada en el suelo donde está, o volver a cogerla a 2 metros o menos, sin gastar nada (`herramienta`, «soltar_hilo» y «coger_hilo»; el PJ lo elige en la ventana del turno). Mientras está suelto no se tira de él ni se sueltan con él las hojas de la Kunai Granada; un sello clavado se detona igual. No es una trampa: cruzarlo no hace nada, pero su sombra sigue ahí.
- **Sello explosivo en un arma arrojada:** se elige si estalla al llegar o si el arma se queda clavada con él (`sello`). Al llegar, estalla en el primero que encuentra en su línea, en el obstáculo que la para o en el punto al que va. Clavado, su dueño lo detona con 1 acción desde el turno siguiente. La explosión alcanza a todos los que estén en su Radio, también a sus aliados y a quien la provoca; cada uno reacciona por su cuenta, menos quien la provoca, que la recibe (el motor se la aplica solo, también si estalla al llegar). Si el objetivo se ha ido y no queda nadie en el Radio, «fuera_de_alcance»: estalla igual donde iba. A quien solo le llega la explosión no le toca el daño del arma.
- **Sello explosivo suelto**: no se lanza si no va unido a un arma; solo se coloca. Con Uso De Herramientas (BUKI003R), por 1 acción, se deja en un punto (`centro`) a 2 metros o menos, en el suelo o pegado a lo que haya; sin decirlo, a los pies. Desde ahí es como un arma clavada con sello: su dueño lo detona con 1 acción desde el turno siguiente, y cualquiera lo recoge. El hilo metálico y las demás herramientas tampoco se arrojan solos; la bomba de humo, sí.
- **En cadena**: si estalla un sello explosivo, estallan también los que tenga al alcance (su Radio), y los que tengan esos. Valen los colocados, los pegados a alguien, los de armas clavadas y los de trampas, de quien sean, y los puestos ese mismo turno; no los que alguien lleva guardados. Los del mismo sitio o pegados a la misma persona son un solo golpe que suma su Daño y su Lesión, con el mismo Radio; los de otro sitio, otra explosión en ese segundo. Lo aplica el motor: resuelve cada explosión que diga.
- **Pegar un sello explosivo a alguien**: igual, con `centro` en esa persona, a 2 metros o menos. Cada sello cuesta 1 acción al pegarlo, salvo que una técnica de Bukijutsu diga otra cosa (la mejora «Herramienta o arma extra» añade uno más). Detonar uno cuesta 1 acción y, con él, estallan los demás que lleve. A un rival hay que tocarlo: queda como un ataque sin daño que se resuelve con `resolver_ataque`; puede esquivarlo y, si no, se le pega aunque lo bloquee. Si falla, el sello cae al suelo. Pegado, va con esa persona y la explosión sale de donde esté; quien lo lleva no puede esquivarla, los demás sí. Se lo quita con 1 acción cada uno (`herramienta`, «recoger»).
- **Cortar un hilo o anular un sello**: un arma arrojada que apunta a un hilo lo deja inutilizado (la trampa ya no salta; del arma clavada ya no se tira) y, si apunta a un sello explosivo colocado, en un arma clavada o en una trampa, hace que no explote. Es un Ataque Arrojadizo normal con una sola arma (`centro`: «hilo 3», «sello 3», «hilo de trampa 2», «sello de trampa 2»): 1 acción, su Rango y su línea; si hay alguien en medio, va contra él. No hace daño a quien esté junto al hilo o al sello, y hay que haberlos descubierto. El motor lo aplica al acabar ese segundo: evita una detonación de un segundo posterior, no la del mismo. A un arma con sello que viene volando no se le anula: se desvía (15.1) y cae con él, listo para detonarlo desde el turno siguiente.
- **Kunai Granada:** clavada y con hilo, suelta las hojas en su Radio una vez, con 1 acción; con sello explosivo, suma sus efectos y su Radio a la explosión.
- **Bomba de humo:** llena de humo denso [MDESx2] alrededor de donde cae, 2 turnos. Dentro cuenta como la niebla o el humo de la escena (14.8): Reducción de Visión 10 a quien no vea a través. Meterse dentro da una tirada de Sigilo gratis (13.6), y quien se oculta ahí suma su [MINTx1]. Quien tenga menos Destreza que quien la lanza no puede moverse ni esquivar durante 2 segundos.
- **Recoger** un arma clavada, también la de un rival, cuesta 1 acción a 2 metros o menos. Al ganar el combate (todos los rivales caídos o huidos y el PJ en pie), el motor le devuelve al inventario sus armas clavadas con lo que llevan atado; lo que no le cabe se queda allí.
- **Ceniza de los Sarutobi** (Katon: Haisekishō, SARU002R): al lanzarla no hace daño. Deja delante del Sarutobi una nube de humo denso de su Radio, 2 turnos (`centro`: hacia dónde). A quien está dentro o detrás no le descubre, si se oculta, quien no vea a través del humo; las mejoras de Sigilo se le suman. Explota en toda su zona, contra todos los que estén dentro y con su Daño y su Quemadura, si la toca un Katon o una explosión de quien sea, o con el chasquido del Sarutobi que tenga Katon (`herramienta`, «chasquido», 1 acción). La explosión cuenta como sigilosa: el motor tira el Sigilo, y quien no la ve venir no puede defenderse de ella (13.6). Dos especialidades le dan otra forma, que se dice en `variante`: **Fūjin No Jutsu** (SARU201E), Fuuton en línea recta con [MCCKx5] de Rango y su Daño al impactar, sin nube ni detonación (con Fuuton y Katon, las dos formas llevan Quemadura y Ráfaga); **Honō No Renkei** (SARU203E), sin nube: las mejoras elegidas pasan al Katon que un compañero (`aliados`) ya ha lanzado y está sin resolver, sin subirle el nivel. El Sarutobi paga su Chakra y 1 acción, y el Haisekishō queda en cooldown.

### 13.15 Terreno: muros, cúpulas, huecos, agua, lava, hielo y vuelo

Lo que un jutsu levanta o deja en el suelo está en el mapa, y el motor lo pone, lo desgasta y lo quita. Con `centro` se dice dónde o hacia qué lado.

- **Muros:** Doryūheki, Kōri No Tate y los demás que dan sus medidas. Salen delante de quien los lanza; a distancia, los que lo dicen (Doryūheki con Kōzō Sōzō, Enkatsu Jiban…). Si son la respuesta a un ataque, salen de cara a él. No chocan: tapan desde el momento en que se levantan, y también se trepan o se rodean y dan sombra. Un ataque que tiene uno en medio, también un golpe cuerpo a cuerpo, le hace su daño al muro; si lo rompe, sigue hacia su objetivo con el daño que le sobra. No cuenta la ventaja elemental. También se atacan aposta: objetivo, su nombre o «muro de X». Los que no dicen sus medidas, el Suijinchū (agua) y el Senbon Yoroi (viento), tienen las del muro de tierra: de 1 a 5 metros de ancho según su nivel y 2 de alto.
- **Cúpulas**: cierran por todos lados. Lo que va de fuera adentro o de dentro afuera, también un golpe o una sombra, le hace su daño a la cúpula, como a un muro; entre los que están dentro no estorba. Nadie entra ni sale andando sin romperla, salvo quien la hizo; por fuera se rodea o se trepa, y un Empuje estampa contra ella. En la de roca está oscuro, como en una cueva. Se atacan por su nombre o con «muro de X».
  - Alrededor de quien las lanza: Doryūheki con Enkei Keisei (`con`: DOTO101E; [MCCKx1] metros de radio), Hyōgan Dōmu (2 metros, [CCKx1] de Resistencia), Gōfū Bōheki (empuja 5 metros a los rivales que pilla y dura el turno) e Idaina Rainu Hariken (10 metros a nivel 3, 20 a nivel 4; a nivel 5 estalla y desaparece).
  - Alrededor de él o de un aliado a 10 metros como mucho (`aliados` o `centro`): Karakara Kekkai (1,5 metros de radio), Hikari No Tate (1,5) y Bogo (1,5); a 5 metros como mucho, Gomudama (1).
  - Alrededor de un rival: Suchīrudōmu, a 10 metros (2 de radio y 3 de alto), y Tentogomi, la esfera de fuego (3 metros de lado a lado; a 10 metros como mucho). Acaba de cerrarse al terminar el turno: hasta entonces se puede salir moviéndose; después hay que romperla.
  - Los ataques de quien la hizo tampoco salen: dan en la cúpula. Solo sale lo que había lanzado antes de levantarla.
  - Si un rival está pegado, la cúpula se encoge y lo deja fuera; el Rainu Hariken, no.
- **Columna del Ganchūrō**: queda en pie delante de a quien golpea o, si no da a nadie, donde se acaba su Rango. Tiene [CCK/2] de Resistencia por Rocoso; mide 1 metro de radio y de alto lo que su Rango. Se trepa, tapa y da sombra; un Gigante no la derriba al pasar. Si supera los 10 metros, golpea también a quien vuela.
- **Colina del Tsuchi No Oka** (`con`: DOTO202E): en vez de la columna, un obstáculo de ancho y de alto como el Rango del Ganchūrō y 3 metros de fondo, sin Resistencia ni daño. Detrás de ella se está a cubierto y escondido, y no se cruza por encima: hay que rodearla; lo mismo la montaña del Enkatsu Jiban. Subir hasta arriba, sí. Las dos salen debajo de quien las lanza o, con `centro`, donde diga, y suben a quien pillen. Quien la levanta elige dónde quedan los de su bando a los que ha pillado, él incluido (`en_montana`): encima, detrás (el lado contrario al rival más cercano) o delante, en el sitio más próximo a donde estaban. No gasta acción ni movimientos y no vale para quien esté inmovilizado o en un entablado.
- **Cuánto duran:** lo que diga su texto o lo que se mantengan; sin duración, hasta que se rompen, y el muro de agua del Mizukagami, solo ese turno. Kōri No Tate recupera cada turno la mitad de lo perdido y Doyō Saisei repara la muralla.
- **Suelos:** aceite, arena, lodo, cera, hilos, telaraña, flores y cráteres se ven con su sitio y su Radio. Lo que hacen a quien está dentro es lo que dice cada técnica.
- **Agujeros, grietas y cráteres**: el suelo también baja. Los hay en lugares de Iwa y de Kumo, los pone Claude con `escenario` (tipos `agujero`, `grieta` y `crater`; `altura` es la profundidad) y los abren los jutsus.
  - **Cráter:** una montaña al revés. Baja en pendiente hasta el centro: se entra y se sale andando, sin caída.
  - **Agujero:** ancho y poco hondo, con paredes. **Grieta:** larga, estrecha y muy honda; corta el paso. Los dos se saltan si caben en el salto (Velocidad/4), se rodean, se vuela por encima o se baja y se sube por la pared, contando los metros. Dentro, la pared para el Empuje.
  - Desde fuera no se ve ni se alcanza a quien está dentro, más allá del borde, salvo asomándose. Si se abre bajo los pies de alguien, puede salir moviéndose; si no, cae al cerrar el turno.
  - **Líquidos:** el agua, la lava y el aceite que tocan el borde caen dentro. Un agujero se llena y queda un pozo; quien esté dentro sube con él. Uno de 2 metros de hondo se llena con tantos metros de radio de líquido como mide el suyo, y uno más hondo, en proporción; un río o un lago lo llenan de una vez. Una grieta se los traga y no se llena nunca. En un cráter se juntan en el centro. La lava que cae quema a los de abajo; la de un jutsu dura 3 turnos en el pozo y al endurecerse lo tapa.
  - **Kōzō Sōzō** (DOTO103E): con `variante` «Agujero» o «Grieta», el Doryūheki va hacia abajo y no da Resistencia. Medidas: el agujero, tan ancho como su muro y 2 metros de hondo (con Enkei Keisei, el doble de diámetro); la grieta, tan larga como su muro, 2 metros de ancha y tan honda como su alcance, [MCCKx5]. **Kajūgan** a nivel 5 (Chidōkaku): «Elevación» de 50 × 20 y 200 metros de alto, «Agujero» de 10 metros de radio o «Grieta» de 100 × 10, los dos de 200 de hondo, a 250 metros. **Keshimakuga Hara** abre bajo el objetivo una grieta de 10 × 1,5 metros y 5 de hondo.
  - **Cráteres de los jutsus:** los que no dicen su profundidad, 2 metros en el centro; los del Chōyaku Kuchiku-Kan, de 0,5 a 1,2 según su nivel, y el del Rasengan a nivel 4, 2,5 de radio.
- **Arena**: es un terreno más, como el agua. Todos los lugares de Suna y el desierto que la rodea tienen el suelo de arena; en otros sitios (playas, el lago, el Estadio, el Campo de entrenamiento) hay zonas de arena, y la dejan también los jutsus (Tenkkenro, la ola de Ryūsa Bakuryū).
  - Quien no es de Suna avanza sobre ella una cuarta parte menos. Un fuego en el suelo solo dura un turno. Quien usa jutsus de arena (los Jiki y quien sabe Tenkkenro) tiene +5 de Control de Chakra mientras la pisa. No cuenta para quien vuela, está subido a algo o va por el agua.
  - **Tenkkenro:** en esa arena los rivales avanzan la mitad (nivel 3 o más); a nivel 2, los que estén a 10 metros y no lo esquiven pierden su movimiento un turno. Los muros del Tenrō Kekkai están en el mapa y se rompen por separado.
  - **Choetsu:** el usuario se deshace en arena y aparece donde diga `centro`, a 10 metros como mucho, sin gastar movimiento; ese turno no le hacen nada las armas ni los golpes físicos sin Chakra.
- **Barro**: el lodo que dejan los jutsus frena a quien lo pisa, también a los compañeros de quien lo hizo pero no a él, y no hace nada más.
  - Manda lo que diga la técnica: en el de Tsuchi Nurumashi, [MCCKx2] de Parálisis a quien esté dentro (no a quien lo hizo), también si entra después, mientras no salga. Nunca baja la Velocidad de 1: se sale andando, y al acabar ese turno se recupera. En el que no dice cuánto (Yomi Numa), una cuarta parte menos de avance; no se suma al freno de la arena.
  - Ningún elemento lo crea, lo seca ni lo endurece, y un Raiton no pasa por él. Queda debajo de lo que le echen: con agua, hielo o lava encima cuenta lo de encima y, cuando se va, el barro sigue ahí. No frena a quien vuela o está subido a algo.
- **Lava**: un terreno más. La hay en la Montaña Roja de Iwa, donde la ponga el narrador (`escenario`, tipo `lava`) y donde la dejan los jutsus Kazan.
  - **Quema:** quien la pisa, la cruza, es empujado a ella o acaba el turno dentro pierde un 10 % de su Vida máxima y queda con Lesión por Quemadura, una vez por turno: media la del escenario y [MCCKx1] la de un jutsu. También a quien la lanza y a los suyos. No a quien vuela, está subido a algo o lleva la armadura del Shakugaikōken. Con el Kinobori No Waza a nivel 3 se pisa por 5 de Chakra y solo deja la Quemadura.
  - **Alumbra** 5 metros a oscuras, menos que un fuego. Los Kazan tienen +5 de Control de Chakra a 5 metros o menos de ella.
  - **De los jutsus:** Shakuryūhōgan (1 metro donde estalla y un reguero desde quien lo lanza), Funka No Hashira (3 metros), Yōkai No Jutsu (2) y cada globo del Yōgan Gurōbu (1). Dura 3 turnos, la de los globos 1, y se hace roca antes si le cae un Suiton o agua. Sobre el agua no llega a quedarse. La del escenario no se enfría.
  - **Con hielo**: por cada turno en que se tocan, 1 turno de niebla densa en la zona donde se tocan, con su forma, y 5 metros más allá. Se tocan un muro o una cúpula de hielo y la lava, un Hyōton que cae en ella, una lava contra el hielo y las dos técnicas al chocar.
- **Aceite que arde**: si un Katon cae en el aceite del suelo (Sukiyu Senkan), o lo tocan la lava o unas llamas, se prende entero, y con él el aceite que esté tocando.
  - Arde 3 turnos, también en la arena, y quema más que un fuego normal: [MCCKx2] de Lesión por Quemadura, de quien lo prende, a quien siga dentro al cerrar cada turno. Si lo prende la lava o el fuego del escenario, 30. También a quien lo prende y a los suyos. Al apagarse, el aceite se ha gastado.
  - **Senpō: Goemon** deja su lago ya ardiendo, dé a alguien o no: su Radio, 3 turnos y la misma Quemadura.
- **Satetsu de los Jiki**: el motor cuenta las Unidades, dos por defecto y una más por turno de Sabakuha mientras no se cambie de escenario. Cada técnica ocupa las suyas mientras dura; si no quedan, se sueltan las más antiguas, y si ni así llegan, no se puede usar.
  - **Sabaku No Yoroi:** una forma por lanzamiento (`variante`): Armadura, que para el daño antes que la Vida; Escudo y Cúpula, en el mapa como los de tierra. Se mantiene pagando por cada forma en pie. Reparar cuesta 1 de Chakra por punto.
  - **Sabaku Kyū:** encierra a un rival y se ve en el mapa como una cúpula de arena; cada Unidad de más (`cantidad`) suma 10 a lo que hay que superar para salir. Una prisión a la vez. Sabaku Sōsō comprime a quien está dentro.
  - **Ryūsa Bakuryū:** la ola sepulta a quien no la esquiva y deja la zona cubierta de arena. Se sale como de la prisión: Fuerza contra Control de Chakra (`liberandose`). Sabaku Taisō comprime a los sepultados o a los apresados con 3 Unidades o más. Comprimir reutiliza la arena que ya los tiene, no se puede esquivar y se hace una vez por turno.
  - **Sabaku Kesshū:** «Arma de arena» (2 Unidades) o «Proyectiles de arena» (1 Unidad por cada 3 proyectiles); si falta arena, salen menos. Dentro de Raijinga se ataca con las Unidades del gigante.
  - **Sabaku Bunshin y Sabaku Fuyū:** el clon y la plataforma tienen Resistencia; objetivos «clon de X» y «plataforma de X». **Sabaku Tansaku:** quien recibe un golpe de Satetsu queda marcado 3 turnos y el Jiki tiene ventaja de Velocidad contra él.
- **Llamas:** queman al cerrar el turno a quien esté dentro según el mapa; para salir basta con moverse. Las de Enryūka ocupan el área de la técnica o, si no tiene, 2 metros alrededor de a quien alcanza. El terreno que incendia el Gōryūka arde 3 turnos.
- **Agua y fuego**: el agua apaga el suelo ardiendo, también el aceite en llamas, donde lo toca; el resto sigue ardiendo. Vale el agua del mapa (ríos, lagos, charcos, muros y esferas de agua), la gran ola y un Suiton donde cae: su Radio (1 metro si no tiene) o lo que cubre su cono o su franja.
  - Donde se tocan queda 1 turno de niebla clara (14.8), solo en la zona donde se tocan, con su forma, y 2,5 metros más allá (la mitad que con el hielo y la lava). También si un Katon da en el agua o en un muro de agua, o un Suiton en un muro de fuego.
  - Un Katon y un Suiton chocan como cualquier otro ninjutsu, con Choque (13.7), y donde chocan queda la niebla clara. La lava no cuenta aquí como fuego, ni la lluvia como agua.
- **Bajo tierra y a ras de suelo**: con Moguragakure No Jutsu el usuario está dentro de la tierra: solo le llegan el Doton, el Raiden No Jutsu, lo que abre un cráter o una grieta y quien también esté bajo tierra; no le queman el fuego ni la lava de encima ni salta trampas. El Raiden No Jutsu corre por el suelo y no alcanza a quien vuela o está cayendo.
- **Polvo del Shinshoku**: humo denso delante de quien lo lanza, o en `centro`, durante 3 turnos: 5 m de radio a nivel 3, 10 a nivel 4 y 15 a nivel 5.
- **Suelo de hielo**: el hielo congela el agua que toca, y queda un terreno por el que se anda. La congelan un Hyōton que cae en ella y, al cerrar el turno, los muros y las cúpulas de hielo de un jutsu que la tocan. Un agua de hasta 10 metros de radio se congela entera; de una mayor, de un río largo o del campo inundado, solo la zona que se toca y 2,5 metros más allá.
  - Ya no es agua: no moja, no sirve para un Suiton ni lleva el Raiton. Quien estaba sumergido sale encima.
  - No hace nada más a quien lo pisa. Lo aprovechan las técnicas: para el Control de Nieve de Yukigakure es terreno húmedo, y para los Yuki, una superficie de hielo.
  - **Los Yuki en el hielo**: el Kōri Shunpō suma su Velocidad al salir desde cualquier superficie de hielo (suelo helado, o un muro, bloque o cúpula de hielo a 1 metro) y deja saltar lo que se corre en un segundo. Con el Shunshin No Kōri, si un salto normal de hielo a hielo lo saca de la vista de los rivales, el motor avisa y «moverse oculto» no gasta acción ese turno.
  - **Kōri No Ryōiki:** con 5 estructuras de hielo (las del Yuki y cada superficie helada; el Hyōgan Dōmu, [MCCKx2]), todo el suelo del escenario es de hielo, también el agua, menos la lava. El Yuki suma [MDESx1] de Velocidad al moverse por él y los rivales pierden lo mismo. Si quedan menos de 5, el suelo vuelve a ser el de antes.
  - No se deshace solo. Un Katon, unas llamas o la lava que lo tocan lo derriten y vuelve a ser agua; con la lava queda además su niebla. El hielo que ya es del lugar ni se derrite ni congela el agua de su lado, y las esferas y los muros de agua no se congelan.
- **Agua:** el lago del Suijin No Mizuumi crece su Radio cada turno que se mantiene el Suikōsen y se queda; la fuente que deja un Suikōsen largo mide 1 metro de radio.
  - **Por tamaño**: el agua se mide en metros de radio, no por número de fuentes. Cada fuente de agua que crea un jutsu es 1 metro; las aguas que se tocan se juntan y suman. Con 10 metros o más, el terreno está completamente inundado en esa agua. El motor hace crecer el agua del Bakusui Shōha y de Suigen Kyōka, y no deja lanzar el Suiatsu No Ori sin estar en 10 metros, ni el Suiryūdan sin agua natural o 5 metros. Tampoco la ola del Kaihō Suishō: 5 la frontal, 10 la que va en todas direcciones.
  - Medidas: un río o un lago del escenario mide el radio de un círculo con su misma superficie. El agua de un jutsu cae junto a quien lo lanza. El Suiryūdan la busca dentro de su Rango base. El Tate Eboshi pide 5 metros. En el agua que deja un jutsu, salvo un lago, solo se sumerge uno con 10 metros o con Suichū Kakure.
  - **Gran ola del Kaihō Suishō**: se lanza con `variante` «Ola frontal» (5 metros de radio de agua donde está el usuario; `centro` es hacia dónde va) u «Ola en todas direcciones» (terreno inundado). Es un muro de agua que avanza por el mapa y golpea a todo el que pille a su paso, aliados incluidos, cada uno con su reacción: el motor dice a quién falta. Los turnos siguientes avanza sola, sin gastar acción ni Chakra.
  - Medidas de la ola: avanza su Rango cada turno durante 3 turnos, con todo su daño el primero, dos tercios el segundo y un tercio el tercero. La frontal tiene de frente el doble del radio del agua de la que sale, 40 metros como mucho, y las dos miden 4 metros de alto. A cada uno le golpea una sola vez; si le llega al cuerpo, lo arrastra hasta donde acaba la ola ese turno, más su Empuje por Presión. Se libra quien sale de su frente o queda detrás, quien vuela y quien está subido a 4 metros o más. Un muro o una cúpula de jutsu cubre a quien tiene detrás mientras aguante; una casa u otro obstáculo de 4 metros, también; un árbol o una roca suelta, no. Se deshace si cae quien la lanzó. Con Mizukaze Uzu, la que va en todas direcciones nace en el punto que diga `centro`, dentro de su Distancia, y arrastra hacia él.
  - **Dragones del Suiryū No Haha** (Terumi): al lanzar el Suiryūdan No Jutsu, `variante` dice en cuántos lo divide («1 mediano y 2 pequeños»). El grande no cambia. Cada dragón menor está en el mapa, ataca una vez por turno desde donde está él, con su propia reacción, y el motor dice cuáles faltan (IDs `TERU203E:1`, `TERU203E:2`…). Con algún mediano, quien los guía no puede moverse. Se dejan con `desactivar_tecnica` TERU203E.
  - Medidas de los dragones: cada mediano gasta 2 metros de radio de agua y cada pequeño, 1; un río, un lago o el mar no se gastan. Atacan desde el turno en que se crean sin gastar acción ni más Chakra. Un dragón se disipa cuando golpea, lo bloquean o choca; si lo esquivan, se queda junto a quien lo esquivó y vuelve a atacar el turno siguiente. Siguen aunque el grande ya no esté, y se deshacen si cae quien los guía.
- **Esfera y cárcel de agua**: se ven en el mapa como una cúpula de agua, pero no son un muro: ni tapan ni frenan.
  - **Suiatsu No Ori** (Hoshigaki): va con quien la lanza mientras la mantiene. Su radio es el Rango del Bakusui Shōha ([MCCKx5]) con sus mejoras. Todo el que está dentro cuenta como sumergido (también para respirar) y un Raiton que la toca la electrifica. Solo se lanza con el terreno inundado (10 metros de radio de agua) donde está el usuario. Quien la tiene, si no hay agua en el terreno, crea 1 metro al hacer el Suirō.
  - **Suirō** (Suiton): a 2 metros o menos y con el usuario o su rival sobre una fuente de agua. Se resuelve con `resistir_control` (control físico). El encerrado no puede moverse ni actuar, pierde en Velocidad el Empuje por Presión del jutsu y gana 1 de Infección por turno; si llega a su Salud, pierde la conciencia. Se suelta con `liberandose` (Fuerza contra Inteligencia, +10 por turno atrapado) o lo sueltan rompiendo la burbuja (objetivo «presa de X», [CCK/2] de Resistencia y sus mejoras). También se deshace si quien la mantiene cae, la deja o queda a más de 2 metros. Si al salir la Infección supera la mitad de su Salud, hasta el final del turno siguiente solo puede moverse o defenderse.
- **Raiton en el agua**: si una técnica Raiton toca el agua (un río, un lago, el mar, el lago de un jutsu o el campo inundado), esa agua queda electrificada hasta que se cierra el turno. La toca si da a alguien que está en ella, aunque la esquive; si se apunta al agua o si su área la pilla; no, si un choque, un reflejo o un muro la paran antes. Todo el que está en esa agua recibe el ataque entero por separado, como en un área, con sus defensas de siempre: se resuelve contra cada uno con la misma técnica, y el motor dice contra quién falta. La zona es solo el agua, toda ella. A quien la lanza no le afecta nunca. También alcanza a los aliados; se libra quien vuela, quien está encima de algo y quien ha salido antes de que se resuelva. Quien entra en ese turno la recibe. La lluvia y el suelo mojado no cuentan.
- **Vuelo**: vuela quien tiene el efecto positivo **Volando**. Lo pone el motor con toda técnica que haga volar y dura lo que se mantenga; en `aliados` va a quién lleva, si la técnica lleva a otros. Quien vuela va en línea recta por encima de los obstáculos, los hilos y las trampas del suelo; un empuje sí lo estampa contra un obstáculo.
  - Dan Volando: las que tienen Velocidad en Vuelo, Chō Mōdo, Kiri Hishō, Sabaku Fuyū (se desplaza a su Control de Chakra −10 por persona, él incluido), Musoku Ryu, Fushichō No Hikō (lleva a otro con la mejora Pasajero), Sanran Karasu (ese turno), Kagemanto, Kujaku Myōhō Yoku, Kyodaina Taka, Suketo y Keijūgan (a un aliado, 2 turnos).
  - Los murciélagos y las aves invocados vuelan siempre, y el grande lleva a su invocador.
  - Los jutsus hechos de criaturas que vuelan (abejas de los Kamizuru, insectos de los Aburame, bichos de los Amagiri, aves y murciélagos de tinta o invocados, Hebikimo) pasan también por encima de los obstáculos. Los proyectiles corrientes, no: se paran en lo que haya en medio.
  - Su Velocidad en Vuelo solo cuenta entonces, las técnicas «Solo en vuelo» lo piden y los Ryotenbin en el aire tienen ventaja de Velocidad.
  - **Ventajas al volar**: se tienen siempre que se vuela, sin medir la altura. Ventaja de Velocidad con las alas de los Kamizuru y Musoku Ryu, y en los ataques de la Kyodaibachi; Fushichō No Hikō da su aumento de Velocidad y Destreza, que Alas doradas sustituye por el suyo.

## 14. Efectos y estadísticas de cuerpo en combate

Los aplica el motor. Van con los números de sección de `normas-jugador.md`, que tiene la tabla completa; aquí está lo que Claude necesita para usar las herramientas y narrarlos. La 14.2 son los iconos del mapa, que solo ve el jugador. Lo que dice una técnica manda sobre lo de aquí.

### 14.1 Cómo se calculan

- Los efectos por Intensidad son básicos, medios o críticos según su valor; los directos restan un valor fijo.
- **Salud:** mejora las curaciones: «Curación» va por Intensidad y recupera Salud ×1, ×5 o ×10 en PV (básica, media, crítica); «Vida curada» son PV directos; «Salud Curada» devuelve puntos de Salud. El nivel de la cura decide qué heridas cierra (13.10). Lo calcula `aplicar_curacion`, que solo aparece cuando alguien ha lanzado una técnica que cura.
- **Velocidad:** movimiento y salto (6.2).
- **Tenketsu:** regenera 4 × Tenketsu de Chakra, una vez por turno. **Gasta 1 acción y ese segundo no se esquiva ni se bloquea**, tampoco en Postura Defensiva; andar, sí. Se hace con `regenerar_chakra`, que suma las técnicas que la aumentan. También se recupera Chakra concentrándose (14.4), y su primer segundo ya es esta regeneración: no se paga dos veces.
- **Sigilo:** 13.6.
- **Radio, Alcance, Rango y Detección [X]:** X metros.
- Los efectos que el motor no aplica solo (condicionales, a elegir o de variantes) los narra Claude.

### 14.3 Los que quitan Vida

- **Sangrado** baja la Salud y se acumula: al recibirlo, el primero quita 1, el segundo 2, el tercero 3… Cuentan los que sigan abiertos, de cualquier nivel; con 10 de Salud se cae al cuarto. El medio y el crítico, además, turno a turno. Lo lleva el motor.
- **Infección**: al final de cada turno quita tantos PV como puntos tiene y sube 1; varias Infecciones se suman en una. Se expulsa con una cura (`aplicar_curacion`) o sangrando: cada punto de Sangrado quita uno de Infección. Lo lleva el motor.
- **Lesión grave:** es una Lesión crítica (−5 de Velocidad).
- **Daño por Turno** (veneno, corrosión, llamas que siguen ardiendo): se aplica al final de cada turno durante 3 turnos, o los que diga la técnica. Resta Vida y la Resistencia no lo para; si alcanza a alguien a 0 PV, muere (13.2). La misma técnica otra vez renueva el efecto, no lo suma; técnicas distintas sí se suman. Lo cobra el motor al cerrar cada turno cuando la técnica llega al cuerpo (impacto, Bloqueo superado o choque ganado); en técnicas de área, con un `resolver_ataque` por cada alcanzado.
- **Veneno [X]:** es Daño por Turno.
- **Daño y Lesión grave / Daño y Lesión / Daño y Sangrado / Daño y Empuje [X]:** X de Daño y, además, ese efecto con el mismo valor (la Lesión grave, crítica). Lo aplica el motor.

### 14.4 Los que no dejan moverse o actuar

- **Inmovilización [X]**: 0 de movimiento, así que no puede moverse, esquivar ni bloquear, pero conserva sus acciones. Si la técnica pone otra cosa, manda lo que ponga: con el Suirō, 0 acciones también. Para liberarse (sección 13.8), X se suma a la comparativa de quien lo retiene. El motor la aplica al impactar, no le deja moverse ni defenderse y lo libera si gana `resistir_control` con `liberandose`. En los agarres de los clanes de NPC (Ichidan Damu, Nagai Ude, Supotto Denki, Kubire) el motor usa la comparativa de su texto: Fuerza contra Fuerza o contra Control de Chakra, con +10 por turno atrapado. Kubire, Yukinadare y Supotto Denki con Kongou se rompen desde fuera: `resolver_ataque` con objetivo «presa de X».
- **Congelado, dormido, sordo, en silencio y ciego**. El motor los pone, los cuenta y los quita; los turnos son enteros, desde el siguiente. **Congelado** y **dormido:** no se mueve ni actúa, y no puede liberarse solo. **Sordo:** no le afectan los genjutsus que entran por el oído y se libra de los que ya sufría. **En silencio:** no puede usar ni mantener técnicas que necesiten la voz; no le hagas hablar. **Ciego:** 10 de Reducción de Visión. Shinkan y Senritsu: Morpheo se resuelven con `resistir_control`, y el motor decide sin comparativa. Shimei No Banpan se lanza con la variante «Shimei No Banpan» si sabe el nombre completo o «Shimei No Banpan: apodo» si no. Para Shinjūzanshu, el Moguragakure No Jutsu se lanza declarando DOTO303E.
- **Parálisis** baja la Velocidad y a 0 deja inmóvil, sin usar ni las manos; dura 1 turno, salvo que la técnica diga otra cosa o se mantenga (entonces, mientras dure), y al acabar se recupera la Velocidad.
- **Cayendo**: estado de quien está en el aire sin volar: lo han lanzado hacia arriba, lo han empujado a un hueco o desde lo alto, o se ha quedado sin suelo. Lo pone y lo quita el motor, y sale en el estado del combate con los metros que quedan. Pasa un turno entero con 1 acción y 0 de movimiento: no se mueve, no esquiva ni bloquea, y con esa acción hace lo que quiera; un NPC, si tiene una técnica que lo libre, la usa. Si al acabarlo ya ha llegado abajo, recibe el daño; si sigue cayendo junto a una pared, en el siguiente recupera sus acciones y agarrarse gasta 1 de movimiento (13.11). Si llega abajo sin librarse recibe 1 de Daño por cada metro de toda la caída. Acaba al agarrarse, al echar a volar, al recogerlo algo sólido o al llegar abajo.
- **Aturdido**: en el turno del golpe no hace nada más en los segundos que quedan; después, 1 acción y 1 de movimiento por turno. Si lo aturden dos veces, cuenta lo que más dure. Lo dejan Funshashiki Kasoku Kōgeki con un crítico (1 turno), Ketsueki Onsen desde nivel 3 (3 turnos), Otakebi a quien golpea el muro con su cuerpo o un arma empuñada (1 turno) y Horobi No Uta a los rivales que lo oigan, mientras se mantenga. Lo aplica el motor.
- **Concentrado**: cualquiera, PJ o NPC, puede entrar en este estado en su turno con `concentrarse`. Cada segundo gasta 1 acción. Concentrado no se usan técnicas ni hay movimiento: tampoco se esquiva ni se bloquea. El primer segundo da la regeneración normal del turno (4 × Tenketsu, o 2 × Tenketsu si ya la ha usado) y cada segundo más, 2 × Tenketsu al terminar, si nada le rompe la concentración. Dura hasta que acaba el turno; el PJ, hasta recibir los ataques que le lanzan después, y entonces ya actúa.
  - **Se rompe** al quedar aturdido, inmovilizado, inconsciente o cayendo; con un golpe que quite el 20 % de la Vida máxima; y con Horobi No Uta y Hauringuurufu (a los rivales que los oigan). Lo mismo corta las técnicas mantenidas que piden concentración (las de rollos de los Maki, Kuchiyose: Kawazu Gasshō, Kujaku Myōhō: Sukoshi Ryuu, Shihai No Enshuu y Tatsu No Oshigoto) y los genjutsus mantenidos. Seikan Bakunen solo corta esas técnicas, si son de nivel 3 o menos.
  - Heddo Batto con Raiton Chakura Mōdo impide concentrarse y regenerar Chakra 2 turnos. Akumu Kansen baja el 20 % en 1 por cada punto que reste a la concentración (5 % como mínimo).

### 14.5 Los que debilitan

- **Lesión** baja la Velocidad.
- **Bloqueo** cierra tenketsu y reduce lo que se regenera de Chakra.
- **Restricción** limita el nivel de jutsu: 4 (básica), 3 (media) o 1 (crítica); quien lo supera bloquea 1 Tenketsu por nivel de más. Lo aplica el motor.
- **Reducción de una estadística o atributo [X]:** resta X puntos mientras dure la técnica; si es instantánea, hasta el final del turno siguiente. La aplica el motor al impactar (también «Velocidad y Destreza» y listas así; «Fuerza o Destreza» es a elegir: Claude la dice en `variante`). Lo mantenido acaba cuando el atacante deja de mantenerlo. La Reducción de Sigilo de una técnica mantenida del que busca (dōjutsu, olfato, sensoriales) la resta el motor en `tirada_sigilo`.
- **Chakra drenado [X]:** quita X de Chakra al impactar; «por Turno», al final de cada turno mientras el atacante la mantenga (3 turnos si no se mantiene). Lo aplica el motor.
- **Coste de Chakra [X]** (Shinkirou Doku, Chakra No Seiyaku): las técnicas de quien lo sufre cuestan X más al lanzarlas, el turno siguiente o mientras dure la técnica. Lo cobra el motor.

### 14.6 Los que afectan a la mente y los sentidos

- **Mareo** baja el Sigilo y a 0 deja inconsciente.
- **Confusión** baja el Sigilo y se recupera 1 por turno.
- **Control e Ilusión** (principalmente Yin): mientras el PJ esté bajo un control sin poder resistirse, no puede atacar a quien lo ejerce, salvo excepciones de la técnica.
- **Ilusiones, miedo y Confusión**: quien pierde la comparativa de una ilusión o un control mental sufre en ese momento los efectos de la técnica (Confusión, Parálisis, Reducciones…); no se resuelve además con `resolver_ataque`. **Onitsuki** (ilusión): Pánico mientras se mantenga; solo puede atacar para defenderse, chocando, y no puede huir. **Senritsu: Menor** (ilusión): no puede atacar, sí defenderse, los turnos que dice. **Fuka Kanjou**: sus dos próximas ofensivas hacen menos daño. **Kiriri Kyōsatsu**: si se revela para causar terror, `resistir_control` (control_mental) por cada afectado y el motor pone la Confusión según el Sigilo de los dos. **Kaigan** (Tenrō): nada de esto les afecta. **Las que se suman a otra ilusión:** Mahi No Shibari, Nanori No Noroi y Meishō Meikō (+[MINTx1] a la tirada de quien la lanza) se lanzan después de ella, antes de resolverla o con alguien ya dentro; Memai No Kokuin, sobre el Genmongan o Sasayaki No Mure, da 1 de Mareo más cada turno; Iatsu No Kao, sobre el Henge Yin o Genkei No Shiki. **Con `con`:** Sekai No Ishi y Meisō No Toriko (Sōtaishiki), Sasayaki No Mure (Genmongan), Yūkei No Jutsu (cualquiera), Yūgen No Kiri (Dokugiri Kotaro: quien no la resiste no puede salir de la nube) y Hoshi Kai (Resistencia Ilusoria: +10 a esa tirada, y con `aliados` saca a quien toca). **Genso Tekina Hogo:** 4 turnos sin genjutsus de nivel 2 o menos a su alrededor. **Instinto De Supervivencia:** si ve venir un golpe que le da, quien lo tiene atrapado pierde [MINTx5] de Inteligencia en la tirada de ese turno. Las Confusiones de Hachi No Tsubasa Ni, Nigeki Kessatsu, Bachi (en la cabeza, con un crítico), Sairento Kiringu y Kyōatsu Tenka las pone el motor con el golpe.
- **Técnicas que mandan en el cuerpo o la mente**: se resuelven con `resistir_control` y el motor dice qué le pasa a la víctima. **Nitari Ishi** (NAGA301E, ilusión): el turno en que cae y el siguiente, sin piernas (ni moverse ni esquivar); después el torso (solo técnicas que no sean de Taijutsu ni de armas); después, Inmovilizado; sale con un golpe que le haga más daño que la Inteligencia del lanzador o liberándose. **Aikou Ishi** (NAGA302E, `resolver_ataque`): lo mismo de verdad, con los brazos antes de ser estatua; solo se esquiva (cuesta 1 menos); acaba si cae el lanzador, y romper la estatua con [CCKx1] de daño libera sin herir. **Hebi Aikyou** (NAGA103E): ese turno y los 2 siguientes, quien controla decide lo que hace la víctima con las acciones y el Chakra de ella, nunca contra su vida; vale también contra el PJ, y no puede liberarse antes. **Sunekosuri** (IZUN302E): Inteligencia contra Inteligencia, a 2 m, o un cuerpo inconsciente; igual que la anterior mientras se mantenga; un golpe de [CCKx1] expulsa al espíritu. **Shihai No Enshuu** (KUJA301E): solo mueve el cuerpo de quien ya recibió un jutsu Kujaku y está paralizado, inconsciente o inmovilizado. **Kioku** (SHII103E): en `variante`, el ID de la técnica que olvida mientras se mantenga. **Kai Denpa** (SUZU302E): la víctima siente cada daño del usuario sin perder Vida; si suma la que le queda, cae inconsciente y no muere. **Hebikimo** (NAGA201E): `variante` «Brazo» (1 acción menos) o «Pierna» (1 de movimiento menos), 2 turnos. **Koshi Tandan** (EMAK302E): un turno dibujando y sale al siguiente; se esquiva; al sellado no le llega nada, y se le libera con [CCKx1] de daño al lienzo («presa de X»).

### 14.7 Qué se anula

- **Estados que se anulan** (lo aplica el motor): un golpe de fuego, de lava o de Shakuton, estar entre llamas o pisar lava descongela; un golpe de hielo o de agua, o estar bajo el agua, apaga a quien arde; cualquier daño despierta a quien duerme, también el veneno; quien cae inconsciente pierde el Pánico, el Decaimiento y la Confusión; quien vuela y queda congelado, dormido o petrificado, cae. Los que dejan quieto no se suman: manda el más fuerte (petrificado, congelado, dormido, inmovilizado, aturdido). Lo demás convive.

### 14.8 Ver y no ver

- **Reducción de Visión [X]:** a quien ve peor le cuesta más descubrir a quien se oculta: resta X a su tirada para descubrir a otros (1d20 + Sigilo − X). No baja la Esquiva: lo que pasa es que de un golpe que no ve venir no se defiende (13.6). No cambia su propio Sigilo: él se oculta igual de bien. Dura los turnos que diga la técnica (si no los dice, como cualquier Reducción). Lo aplica el motor.
- **Tormenta de arena**: un clima que solo se da en los lugares de Suna y en su desierto; se ve como con humo denso, y al irse a otro sitio o dentro de una cueva no la hay.
- **Niebla de Kiri**: los combates en los lugares de Kiri empiezan con niebla clara si no se marca otra cosa, y esa niebla del lugar no quita visión a los de Kiri; la de un jutsu, sí.
- **Niebla clara y densa**: son claras, con 5, la natural de Kiri y la que levantan el agua y el fuego (13.15); las demás nieblas y el humo son densas, con 10. Quien ve a través de la densa ve a través de la clara.
- **La escena también quita visión:** de noche, 5, salvo a quien esté a la luz de un fuego (13.11); con niebla o humo denso, 10 (si coinciden, la mayor), salvo a quien tenga activo un dōjutsu que vea a través: el Byakugan y el Sharingan (ve el chakra a bastantes metros) de todo, y el Aokigan en la niebla.
- **Los dōjutsu:** todos ven el chakra a bastantes metros: el Aokigan, el Ketsuryugan y el Shiryokugan activos tampoco pierden visión de noche ni con niebla o humo, y la niebla de chakra de los Heizu (Kōmu Enkai, Shikan Bakudan) no tapa a ningún dōjutsu, como dice el Aokigan.
- De noche tampoco pierden visión el Shakuton: Hi No Me de los Pakura («ve en la oscuridad») ni el Taka No Me de las aves («visión nocturna perfecta»), mientras estén activos.
- **Byakugan**: su Reducción de Sigilo resta sola en `tirada_sigilo`, y si la búsqueda falla, el motor gasta sus puntos de visión en búsquedas adicionales (una por punto y turno; con un ojo, un punto) hasta encontrarle.
- Las técnicas que llenan el campo de niebla o humo la ponen solas mientras duran (mantenidas, mientras se mantengan; si no, los turnos de su texto o 3): Kōmu Enkai No Jutsu y Shikan Bakudan (Heizu), Kirigakure No Jutsu (Terumi, hasta el final del combate; su bando ve dentro), Kirigakure de Kiri (tapa también el Sharingan, como dice su texto) y Haisekishō (Sarutobi); también la estela del Unare Kiri No Jutsu (Heizu, los turnos de su texto aunque se mantenga) y la cúpula del Taihen Kerumi No Arashi (Iburi).
- Las que traen su propia «Reducción de Visión» (Kerumi No Jutsu, Jinton: Jinmu No Kiri y Kasumi No Kumo, Ranton: Raiunkōha, el Mecanismo de Humo) la aplican con su efecto.
- Los Iburi ven a través del humo (Kemukan). La bomba de humo y el Kerumi No Jutsu siguen con sus propios efectos.

### 14.9 Elementos, empujes y clima

- **Macro-efectos de los elementos:** Quemadura causa Lesión; Ráfaga causa Sangrado; Electro causa Parálisis durante 1 turno; Presión empuja; Rocoso da Resistencia mejorada y deja la estructura en el campo (jutsu base de cada `elemento-<nombre>.md`). El motor los añade solo a todo jutsu Katon, Fuuton, Raiton y Suiton, con [MCCKx1] de quien lo lanza, si la técnica no los trae ya. El Rocoso suma [CCK/2] de Resistencia a todo jutsu Doton que tenga Resistencia (jutsu base del Doton). El Rocoso crece con Sawarabi No Mai, que lo da además a los jutsus Kaguya con Resistencia ([MFUEx1]), y con Doton: Tsuchi No Bō ([MCCKx1]).
- **Empuje [X]:** X metros (también «por Presión» o «por Ráfaga»), alejándose en línea recta de quien golpea, si el golpe llega al cuerpo (sin defensa, tras romper el Bloqueo o ganando el choque). Si choca con algo sólido (muro, árbol, roca), se para ahí y recibe de daño los metros que le faltaban. Si lo saca de donde estaba subido o lo echa a un agujero o una grieta, cae (13.11). **Aramijutsu** (FUUT301E, `con`): el Empuje por Ráfaga lo lanza hacia arriba esos metros y cae. Lo hace el motor y `resolver_ataque` lo dice; Claude lo narra. Se puede reducir la distancia moviéndose en sentido contrario.
- **Clima de los Otenki** (Kikou): el clima elegido vale para todos los que luchan. El motor multiplica el Daño de sus elementos, cambia el Chakra que cuestan, moja el suelo o pone niebla y lo quita al acabarse sus turnos o si el Otenki cae inconsciente. Las técnicas del clan piden su clima. Kishoujouhou y Kageki Kishou lo potencian mientras se mantengan. Con bruma no se ve a más de 15 m (con Kishoujouhou, 10 los rivales y 25 los suyos; extrema, 1 m, tampoco los dōjutsu): a quien no se alcanza a ver no se le descubre si se oculta. Extremo, el motor también aplica el Diluvio (el campo sube 1 m de agua por turno: se camina por encima o se sumerge quien quiera), la Sequía (el agua, también la del escenario, se evapora al turno siguiente), la Tempestad (−20 % a la Resistencia de defensas, armaduras y estructuras) y el Huracán (en un turno se actúa o se desplaza; con 50 de Fuerza o menos no se desplaza). Taki Nobori deja un estanque en el mapa.

### 14.10 Lo que protege

- **Resistencia [X]:** el daño que aguanta una defensa, una barrera o una creación antes de romperse (como el Bloqueo, sección 13.4).
- **Resistencia al Veneno o al Sangrado [X]:** resta X a ese efecto al recibirlo (al Daño por Turno del veneno; al Sangrado, antes de mirar su Intensidad). **Resistencia a Katon [X]** (pasiva de los Pakura): resta X a cada golpe de Katon. **Resistencia a Bukijutsu [X]** (Tajuken): resta X a cada golpe de Bukijutsu o con armas. **a Cortes y Clavadas [X]** (Konjiki): resta X a cada golpe que hace Sangrado o que corta, se clava o perfora (también senbon y flechas). **a Armas [X]** (Butsuri Yohishi, de los Maki): barrera que para X de daño de armas, empuñadas o arrojadas, hasta el final del turno; **a Proyectiles [X]** (Henkyaku, Kinuzu), lo mismo solo con lo arrojado. Cuentan como arrojadas las técnicas con el rasgo **Arrojadiza** en su ficha (lanzan proyectiles físicos; con «(forma)», solo en esa forma), y Kinuzu solo para las de su nivel o menos. Mientras la barrera aguante, no pasa ningún efecto de lo que para; si el daño la supera, pasa el daño que sobra. Lo aplica el motor. **Resistencia al daño recibido**, **a Aliados** (Miko Okage: a todo su bando, él incluido, o a quienes diga la técnica; mientras la mantiene, además, los efectos de una ofensiva solo les entran si su daño supera la Resistencia a Efectos Secundarios, y su Vida no baja de 1) y **contra ninjutsu elemental [X]:** paran ese daño antes que la Vida; la elemental, solo el de las técnicas de elementos (los documentos de Katon, Suiton, Doton, Fuuton y Raiton enteros, y las de clan o aldea con un elemento en su tipo, en su nombre, como «Yōton: Kagandan», o en el jutsu de su rama). Las demás («al Humo», «al Sellar»…) valen solo en la situación que explica su técnica.
- **Reflejos** (solo lo que diga cada técnica): el Go-Banme lanzado como reacción, sin variante, refleja con `resolver_ataque` y defensa «reflejo» un Taijutsu de nivel igual o menor que el suyo desde el nivel 3, y desde el nivel 4 también armas arrojadas y técnicas Arrojadizas con el doble de daño: no le toca y le llega entero al atacante, con sus efectos. El Shidan Kagami (Senpō de las tortugas, lanzado como reacción) refleja con «reflejo» un ninjutsu (de elemento, Yin, Yang o Ninjutsu) de hasta su «Ninjutsu reflejado» de daño: no le toca, y el narrador puede desviarlo contra otro que no sea el lanzador con `resolver_ataque` y su usuario como atacante; si no, se pierde. Cada reflejo solo refleja el tipo de ataque que dice su técnica. Gyakuten No Kagami (Uchiha, con el Sharingan activo): si resiste o se libra de una ilusión de nivel hasta su [MINTx1], `resistir_control` con `reflejar` le cobra el coste de esa ilusión y el lanzador la resiste.

### 14.11 Bonos y cómo leer una técnica

- **Daño escrito de otra forma:** el motor lee como Daño «Daño por X», el nombre del golpe entre paréntesis («Daño (Punzada)»), «Daño repartido entre…» (daño total; si va a varios blancos, Claude dice cuántos en `blancos` y el motor lo divide; después, `resolver_ataque` con cada blanco), «Daño en área» y «Daño (por golpe)», y separa «Daño y 1 de Sangrado» o «Daño y [MDESx1] de Inmovilización» en los dos efectos.
- Si la línea trae varias formas con su nombre («(Cerca)» y «(Lejos)», «(Musoku Ryu)» y «(Ryūseigun)»), Claude dice cuál usa en `variante` de `usar_tecnica` o `tecnica_npc` y el motor toma solo la suya: cada nombre cierra su grupo y lo que queda al final es de todas; «… en modo Sotoro» y «… en modo Santoro» (Inuzuka) son variantes igual, y «Reducción de Fuerza o Destreza» (Yamanaka) también: `variante` «Fuerza» o «Destreza», y sus mejoras siguen la misma elección.
- Si el coste trae uno por variante («60 / 75 / 95 / 115 de Chakra (Jigokuzuki) · 120 de Chakra (Busō Kaijo)»), el motor cobra el de la elegida: el que la nombra o, en la lista, el de su puesto entre las demás.
- «Desarme»: el rival pierde el arma que empuña y no puede atacar con armas empuñadas hasta gastar 1 acción en volver a empuñar; el motor la cobra sola con su siguiente ataque empuñado, que cuesta 2. Los Kōketsu de los Akizu, los lazos de los Funato y las armas que son parte del cuerpo no se desarman.
- «Reducción de Daño» (Yasui): resta a cada golpe que da el afectado mientras dure.
- «1/3 de la Velocidad como Daño adicional» (Tai Atari): solo si el usuario ha recorrido al menos 15 m ese turno; suma 1/3 de su Velocidad a su siguiente golpe blanco (Taijutsu) de ese turno.
- Tentai Kage (Shoku): zona de su Radio alrededor de quien la lanza, que va con él, 3 turnos; dentro no cuenta la niebla natural; de día tampoco las nieblas y humos de técnicas de nivel 2 o menor, y los efectos Hiru que hacen daño (Daño, Quemadura, Daño por Turno) de lo que se lance dentro suman su Daño Extra; de noche los rivales en la zona bajo el cielo no pueden ocultarse (`tirada_sigilo` los da por detectados).
- «x2 al Daño del Senjutsu» (Sennin Perfecto): en Modo Perfecto, el Daño de las técnicas de Senjutsu y de las Senpō (base, mejoras y bonos) se dobla; sus demás efectos, no.
- «Mitad de Daño a los Lados» (Senpō: Hakkei): tras resolverla contra su objetivo, `resolver_ataque` con cada uno que esté a 3 m o menos de él; cada uno recibe la mitad del Daño, sin los demás efectos, y reacciona por su cuenta.
- «[X] de Velocidad y Sangrado» o «y Empuje»: X a los dos.
- «Daño o Resistencia», «Daño/Resistencia» (mejoras de Senju, Akimichi, Sarutobi…): en una técnica que hace Daño suma al Daño; en una que crea o defiende (con Resistencia), a la Resistencia; si no tiene ninguno, lo aplica Claude. «Daño y Resistencia»: a los dos.
- Daño con condición que aplica el motor: «al chocar», «en choques» o «(si choca)», solo en un choque; «a escudos», «a defensas», «contra Defensas» o «contra barreras y armaduras», solo contra un Bloqueo o contra una técnica que crea una defensa física o de chakra (muro, barrera, escudo) con la que choca; «contra heridos», solo si el objetivo sangra o tiene una Lesión; y los bonos de Daño a otras técnicas, que solo suman a técnicas que hacen daño: a las del usuario mientras mantiene la que lo da, o los turnos que diga su texto si no se mantiene (Kaiki, 6; la jalea real, 3), según su forma: «a Taijutsu», «a golpes blancos», «de arma», «Adicional por Ataque» (Bukijutsu), «Daño Katon», «al Doton», «Daño Fuuton», «del Clan» (técnicas del mismo clan), «en todos los Jutsus»; los de una pasiva de la ficha (Kyodai Sensu), todo el combate; «de Aliados» y «en las próximas 3 Ofensivas» (las 3 siguientes que hacen daño) llegan a quienes nombre Claude en `aliados` de `usar_tecnica` o `tecnica_npc` (si no, a todo su bando); «Daño Cuerpo a Cuerpo» de la jalea, a quien la toma (`aliados`; si no, al usuario); «Daño Katon del Campo», a todo Katon de cualquiera durante sus Turnos de Duración.
- «Daño Adicional Recibido» (Ryōshi No Rakuin): la siguiente técnica del usuario que impacte deja la marca, que suma ese daño a lo que el marcado recibe de otras técnicas durante 3 turnos.
- Contraataques: quien recibe un golpe cuerpo a cuerpo (Taijutsu o Bukijutsu) que le llega devuelve ese daño a quien le golpea, y `resolver_ataque` lo dice en `contraataque`: «Daño (Contraataque)» (de reacción, solo ese golpe), «Daño al Contraatacar» (mientras la mantiene), «Daño al Atacante Cuerpo a Cuerpo» (jutsu base de los Origami, todo el combate) y «Daño por Veneno al Agresor» (Daño por Turno de veneno, una vez).
- Con una técnica activa: lo que lleva «(con X)» —«Daño (con Raiton Chakura Mōdo)», «Daño por Turno (Sangrado, con …)», «Reducción de Velocidad ([MDESx2] con …)»— solo cuenta si el usuario mantiene X; si no, se quita (o vale el número de fuera del paréntesis).
- «Daño extra al combinar con Katon» (aceite de las salamandras): +ese daño al siguiente Katon de quien lo combina (`aliados`; si no, su bando), ese turno.
- Las demás condiciones (posiciones, los reflejos de Go-Banme y del Sharingan) las aplica Claude.
- **Por unidades**: las técnicas «por Enjambre», «por Clon» o «por Senbon» (daño y Chakra) se multiplican por las que se mandan (`cantidad` en `usar_tecnica` o `tecnica_npc`), sin pasar del máximo de la ficha («Enjambres Simultáneos», «hasta un máximo de 4»). Los enjambres y las abejas explosivas de los Kamizuru empiezan en 1 y suben 1 con cada nivel de su árbol, hasta 4 (sumando los niveles de sus ramas, sin contar el primero del árbol; lo aplica el motor). El motor lleva los enjambres vivos del PJ: solo se mandan los que quedan; muere el que pierde un choque (en empate, no) o el que recibe un ataque (`resolver_ataque` con `contra_enjambres`: cuántos alcanza, sin daño a su dueño); si impacta, lo bloquean o lo esquivan, vuelve. Hachimitsu No Kaifuku regenera los suyos al final de cada turno. Los de los Aburame (Kikaichū) mueren y vuelven igual: tienen tantos como su Tenketsu, mandan a la vez [MDESx1] a 20 metros, por muchos que impacten hacen un solo Bloqueo, cada uno da 2 de Reducción de Visión hasta el final del turno siguiente (o mientras siga pegado), no quitan Vida sin Gekido, no son armas (ni se arrojan ni se empuñan) y, en vez de regenerar Chakra ese turno, crean otro (`regenerar_chakra` con `enjambre`). Con Kikaichū No Hōi (`cantidad`: cuántos manda) los que impactan se quedan pegados y dan Restricción hasta que deje de mantenerla, aunque el objetivo salga del Rango, y cuentan entre los que maneja a la vez; mientras siga activa, los demás ataques con enjambres hacen lo mismo. Un ataque de área que haga daño y le dé mata a los que lleva; también se los sacude con 1 acción y su Fuerza contra el Control de Chakra del Aburame (`resistir_control`, `control_fisico`, `liberandose`), y vuelven vivos. Con Yūdō Mushi, los pegados repiten el Bloqueo y el daño del Gekido cada turno, desde el siguiente, y los que un ataque fuera a matar lo esquivan o lo bloquean solos con la Esquiva o el Bloqueo que el Aburame tenga activos, al mismo coste (lo cobra el motor) y sin cubrirlo a él. Con Kikaichū No Tate, los que siguen dentro del cuerpo paran cada golpe que entra sin defensa (si bloquea o choca, no actúa con lo que pase) hasta [CCKx1] de daño y todos sus efectos: muere uno y se bloquea 1 Tenketsu, o dos si el daño lo supera, y lo que sobra entra; se apaga y se enciende sin gastar nada (`desactivar_tecnica` con ABUR102E). Gekido suma [MCCKx1] de Daño por cada enjambre que ataca. Las que cobran por abeja, esfera, globo, sol, red, haz, flecha, columna o serie cobran cada una que se manda, hasta el máximo de su texto. Si el daño es «repartido», es el total, y si van a varios blancos se divide entre ellos. Si no lo dice, el Efecto es el de **cada una**: cada red, haz, sol, flecha o serie es un golpe aparte, que se esquiva o se bloquea aparte; si se esquiva uno, los demás siguen. Las mejoras de Daño de la rama van en un solo golpe: el que elija el jugador o, si no lo dice, el que elija Claude; el motor se las pone al primero que se resuelve con `resolver_ataque`. Claude llama a `resolver_ataque` una vez por cada una. Claude dice cuántas manda en `cantidad` y a cuántos blancos en `blancos`.
- **Mejoras propias:** una técnica mantenida que da «[X] de Velocidad», «de Fuerza», «de Destreza», etc. sube eso a quien la mantiene mientras dure; lo aplica el motor. «Fuerza y Resistencia», «Control de Chakra y Velocidad» o «Velocidad y Percepción» dan X a cada una; esa Resistencia para el daño antes que la Vida. La Percepción la aplica Claude. «Velocidad y Destreza de Aliados» (Presto) se la da a los aliados mientras se mantenga; la jalea real, a quien la toma, 3 turnos. Claude dice a quiénes en `aliados`; si no, a todo su bando, con sus invocaciones. En una técnica que no se mantiene, Velocidad y Destreza son ventaja (13.8).
- **Bonos de escena**: con la escena marcada, el motor aplica los efectos «Hiru:» de los Shoku de día y los «Yoru:» de noche (al amanecer y al anochecer, los dos; sin cielo, ninguno) y Hinoiri (al bajar del 75 % del Chakra, su Control de Chakra de día o su Velocidad de noche durante 5 turnos, una vez por combate). Bajo el agua, el Same No Ketsumyaku de los Hoshigaki da su Velocidad y su Daño a sus Suiton, Taijutsu y armas empuñadas (el doble con Same No Yūgō y el Samehada No Hifu activo). Con lluvia o nieve el terreno está húmedo: los de Yukigakure (Control de Nieve, HYOT101B) tienen +5 de Control de Chakra y pueden usar su Hyōton, que fuera de terreno húmedo no pueden lanzar. También es húmedo el agua del escenario, y todo el campo hasta el final del combate cuando alguien lanza un Suiton o cuando deja de llover o nevar; dentro de una cueva, no.
- **Voluntad de Fuego** (Hi No Ishi): el Sarutobi que lucha en defensa de Konoha o en una misión de guerra por Konoha suma [MCCKx1] al Daño de cada golpe y resta [MCCKx1] a cada golpe que recibe; si además protege algo, otra vez. Con Hi No Ishi No Keishō, los aliados que Claude marque (Genin 1, Chūnin 2, Jōnin 3; Tokubetsu Jōnin y ANBU, todo su escuadrón), si defienden Konoha o protegen algo, lo aplican una vez más con su propio [MCCKx1], sin acumularse; si el Sarutobi muere, sigue mientras quien lo mató siga en el combate. El Keishō de un Kage, sobre toda la aldea, lo narra Claude.
- **Henjinshiki y Ressōshiki** (Yang): Claude dice «Sangrado» o «Lesión» en `variante`. Como no tienen mantenimiento, duran hasta que el usuario las desactive (`desactivar_tecnica`) o acabe el combate. Ressōshiki lo suma a los Taijutsu y Bukijutsu del usuario que hacen daño. Henjinshiki es una manta: para el daño antes que el cuerpo (si aguanta, tampoco hay efectos) hasta que se rompe, y quien la golpea cuerpo a cuerpo recibe ese efecto; `resolver_ataque` lo dice en `manta` y `contraataque`.
- **Materiales de Dōka**: el material va en `variante` («Kami», «Kami 3», «Tetsu 5»…; el número es el nivel del árbol desde el que vale). El motor aplica sus estadísticas, el daño que recibe y lo que suma a las técnicas del clan; lo que no tiene número lo narra Claude.
- **Más técnicas de clanes de NPC**: las formas van en `variante`. **Rakanken** (RAKA101B): «Armadura» o «Lanza», con el nivel del árbol detrás («Lanza 4»); cambia Control de Chakra por Resistencia (resta a cada golpe) o Fuerza, y todo Rakan recibe 5 menos de cada Taijutsu. **Shishi Gekko** (RAKA201E) y **Houshoku Bakemono** (IZUN301E) se lanzan como reacción y se resuelven con la defensa «reflejo». **Suto Rakki** (IZUN301E): evade sola la siguiente ofensiva desde el turno siguiente; lanzar otra técnica antes la rompe. **Bakuonpa** (SUZU101E): empuja hasta sacar de los 15 m. **Tenrou** (TENR102E): el sello daña a la víctima cada vez que gasta Chakra; **Tensei**, con el caído en `aliados` y a 2 m (también recién acabado el combate): vuelve con la mitad de su Vida, el Chakra que le quedaba al usuario tras pagar la técnica y sin heridas; el usuario muere y ya no se le puede curar. **Koya Kahi** (NAGA203E): con `aplicar_curacion`. **Butou-Ka** (SHII002R): un aliado, en `aliados`. **Sousai No Ne** (SHII203E): anula los genjutsus en curso de todos. **Chouju Giga** (EMAK101B): «Hiru» y «Nezumi» con `cantidad` (hasta 10), «Sakana» por turno; **Tori Bakuha** (EMAK102E), `cantidad` de aves con su sello explosivo ya contado. **Kakusei Seikaku** (DOKA301E): con un material activo, «Despertar» y después «Atacar», «Muro» o «Atrapar», 15 de Chakra y 1 acción cada orden, sin cooldown. Los pergaminos de tinta gastados los cuenta Claude.
- **Niji Shutsugen** (HYOT303E): con el altar en el campo, el siguiente jutsu con Chakra del usuario o de un aliado a menos de 5 m lleva +[CCKx1,5] de Daño o Resistencia. **Saibou Haishutsu** (TENB301E): cuesta 50 de Vida y 10 de cada estadística del cuerpo (sin bajar de 1) hasta usar Saibou Kyuoin; cura a otro que no esté caído, a 2 m, y cierra también las heridas graves.

### 14.12 Gigante y Diminuto

- **Gigante:** tamaño de 2 a 4 veces; +5 a las estadísticas de cuerpo; +1 a todos los modificadores; Escudo [FUE+CCK] que se regenera cada turno; no esquiva ofensivas de no gigantes; solo puede Entablar Taijutsu con otro gigante.
- **Destrozos del Gigante:** al moverse a pie, un Gigante no trepa ni rodea árboles ni rocas: va recto y los destruye; los muros, las casas y las paredes de roca siguen siendo obstáculos.
- El motor pone y quita solo el Gigante de Chō Harite, Tate Eboshi, Sōtōrō y Santōrō, Raijinga y los jefes de invocación de 3 m o más (Katsuyu, Kurohane, Gozan, Hanzaki y Genbu); con Kyōyū Kankaku, los ataques del Akimichi son de Gigante. En lo demás, `cambiar_tamano`.
- **Diminuto:** +5 Sigilo; −5 al resto de estadísticas de cuerpo; +1 MDES y MINT; −1 MFUE y MCCK; su daño se calcula al 50%; sin cooldown de Esquiva; no puede bloquear daño de no diminutos.

### 14.13 Gordura, Hidratación, Furor y fuentes de agua

- **Medidores de clan** (también de los NPC de clan, con los atributos y el cuerpo de su ficha y, para los enjambres, los niveles de árbol que tenga guardados o el primero): el motor lleva en combate la Gordura de los Akimichi (empieza en 20 + [MCCKx1]), la Hidratación de los Hōzuki (empieza en su Tenketsu) y el Furor de los Shijin (empieza en 0), y `estado` los enseña.
- La Gordura que se invierte en un jutsu Akimichi (`cantidad`) suma 1 de Daño o Resistencia por punto, sin pasar de su «Gordura Máxima». Queda apartada mientras dura el jutsu y vuelve al acabarlo; solo se pierde si lo superan (un choque perdido, un Baika roto), y entonces la recupera el Shokuji No Jutsu. Al perder un choque, el Bubun Baika sigue sin esa Gordura; el Nikudan Sensha termina.
- Cada punto invertido es 1 metro: con el Bubun Baika, la extremidad llega eso más lejos (y lo que den sus mejoras de Rango); en el Baika y el Nikudan Sensha, el cuerpo es eso más ancho, y las distancias se miden desde su borde. El mapa los dibuja con ese tamaño, y a los Gigantes, más grandes que a los demás.
- **Chō Bubun Baika:** con ella el Bubun Baika admite hasta [MFUEx1] de Gordura de más, sin pasar de la «Gordura Máxima» del jutsu; el motor la pone sola, con su coste, si `cantidad` pasa de esa base. Al perder un choque solo se va la base. Si la extremidad pasa de 5 metros, sus golpes son de Gigante (un Gigante puede esquivarlos), pero el cuerpo no: sin Escudo ni bonos.
- **Bubun Sōsa:** el Bubun Baika no gasta acción y va en `variante`: «Una extremidad», «Dos extremidades» (los dos costes; su Daño o Resistencia y su Gordura suman, el alcance es el de la más larga) o «Para moverse» (+1 de Velocidad por punto de Gordura, sin Daño). Cambiar de forma mientras dura solo cobra lo que cueste de más.
- **Baika / Nikudan Sensha:** son dos partes del mismo jutsu, en `variante`. Pasar de una a otra o volver a rodar gasta 1 acción, no se paga otra vez y lleva la misma Gordura y las mismas mejoras. Rodar sin estar en el Baika gasta 2 acciones (expandirse y girar); con Shintai Kanri, 1.
  - Baika: no se desplaza ni usa manos ni piernas (ni golpes, ni armas, ni sellos, ni bloquear). Con Shintai Kanri conserva manos y piernas, sin desplazarse.
  - Nikudan Sensha: `centro` dice hacia dónde. Rueda en línea recta como el Tsūga: la mitad de su Velocidad por cada segundo que le quede, gastando ese movimiento, y golpea a todos los de su línea, que es tan ancha como el cuerpo. La Gordura suma 1 de Velocidad por punto. Se resuelve contra cada uno, con su reacción, y el motor lo deja al final. Rodando no usa manos ni piernas, tampoco con Shintai Kanri.
  - Empuja a cada uno 1 metro por punto de Gordura, y 1 como poco. Solo lo resiste quien bloquea todo el daño y tiene al menos tanta Velocidad como el Akimichi; lo mira el motor.
  - Quien lo bloquea recibe además un segundo impacto con la mitad del daño, que el Bloqueo no para. Si lo frenan (un Bloqueo que aguanta, un muro, un obstáculo, un empate), vuelve al Baika con la Resistencia que le quedaba; si pierde un choque, termina.
  - Chō Nikudan Sensha: el «Impacto» son [MFUEx1] de Lesión a cada uno que golpea.
- **Chō Mōdo:** da Volando. Mientras dura, el motor pone en cada jutsu Akimichi su «Gordura Máxima» sin gastarla ni pedir `cantidad`; llegan igual de lejos y hacen lo mismo, pero son golpes de chakra: ni el brazo ni el cuerpo crecen. Al acabar pierde 1 de Gordura por turno que duró y esos jutsus se quedan sin la prestada. Con la Gordura en negativo pierde 1 de Salud al final de cada turno, hasta recuperarla.
- La Hidratación de «Daño por Punto de Hidratación» (`cantidad`) se gasta; «[-1] de Hidratación» se cobra al activar y cada turno (sin Hidratación, la técnica se desactiva); `regenerar_chakra` del Hōzuki le da también [MCCKx1] de Hidratación.
- Un Terumi con el Dominio De La Forma Del Agua (TERU003R, el jutsu de su rama 3) lleva dentro [MCCKx1] fuentes de agua. Si lanza por la boca un ninjutsu Suiton (o Katon y Doton, con Naizai Rensei), suma [MCCKx1] de Lesión por 5 de Chakra (`con`: «TERU003R»), y con «TERU003R:3» gasta 3 fuentes para cubrir el agua que pida; el Suikōsen, el Enshōka y el Gōka Dan salen siempre de la boca y lo llevan solos. Mimesis pide 3, gasta 1 más por cada turno que la mantenga, y al terminar pierde las que queden. Naizai Rensei las gasta en cualquier ninjutsu elemental (`con`: «TERU301E:3»): cada una suma [MCCKx1] de Daño y cuenta como 1 metro de radio del agua que pida el jutsu. Recupera 1 cada vez que renuncia a regenerar Chakra (`regenerar_chakra` con `fuente`).
- Cada Senritsu genera 1 carga de Furor (o su «Furor Generado»); si en un turno no toca ninguno, las pierde; Bis las consume todas: «Daño con 6 Cargas» solo con 6 o más y «Daño por Carga Extra desde 10» por cada carga desde la 10.ª.
- Comer (Shokuji No Jutsu) recupera la Gordura perdida. Si no le faltaba nada, ese turno el motor dobla solo el Chakra que regenere. Sus mejoras de Resistencia paran el daño antes que la Vida hasta que se gasten; al volver a comer se renuevan, no se suman. Kuishinbō y Sokuseki actúan solas al comer, no se lanzan: Kuishinbō cuesta 10 de Chakra cada vez y da [MCCKx1] de Salud ese turno y el siguiente, sin acumularse; Sokuseki da [MFUEx1] más de Gordura máxima, hace gratis comer sin mejoras y, por 10 de Chakra, deja comer sin esperar el cooldown.
- Las píldoras Akimichi (Sanshoku No Ganyaku) se toman con `usar_tecnica`, el color en `variante` y la especialidad que dan en `con` (la elige el jugador; si no dice, Claude; del clan, que no tenga ya y que no sea de la rama del Shokuji; mientras dure la usa como si fuera suya): el motor obliga al orden verde, amarilla, roja, llena la Gordura, da el bono y la especialidad durante [MFUEx1] turnos (una nueva sustituye a la anterior) y, al acabar, deja la Gordura a 0; tras la roja, el PJ cae inconsciente.
- El Suika No Jutsu de los Hōzuki se usa como reacción: amortigua del siguiente golpe físico (Taijutsu o arma) de ese turno hasta su Resistencia, gastando 1 de Hidratación por cada [MDESx1] amortiguado (redondeando hacia arriba) y nunca más de lo que la Hidratación cubre; Sangrado, fracturas y lesiones entran igual.

### 14.14 Clones, Ninken y seres creados

- **Clones sólidos**: los de Doton: Kage Bunshin (1; 3 desde nivel 3; 5 a nivel 5), Kerumi No Bunshin, Origami Bunshin, Sabaku Bunshin, Tori Bunshin, Doku Bunshin, Hari Bunshin, Iryo Kage Bushin y Sumi Bunshin. Los del Bunshin No Jutsu son ilusiones: no actúan.
  - Cada clon es un luchador más, con su sitio en el mapa: 1 acción y 3 de movimiento por turno, que no gastan las de su dueño, se mueva este o no. Los del PJ hacen lo que diga el jugador; lanzan técnicas con `tecnica_npc` y el nombre del clon.
  - Tiene su propia Vida, el 20 % de la de su dueño, y su propio Chakra, el 80 %; sus atributos, −5 (mínimo 1), y las estadísticas de cuerpo, −3. Sabe las mismas técnicas y paga las que lanza con su Chakra.
  - Desaparece aturdido, inconsciente o con la Vida o el Chakra a 0, y si su dueño queda inconsciente o sin Chakra.
  - **Despistan**: quien ataca a alguien con clones, sólidos o ilusorios, tira una vez por turno como para descubrir (13.6): 1d20 + Sigilo contra 1d20 + el Sigilo del original. Cada tirada que iguala o gana delata a uno de los clones, al azar, y ese ya no le vuelve a engañar; cuando se han delatado todos, sabe cuál es el original. Mientras, su ataque va al azar contra el original o uno de los clones sin delatar, entre los que le llegan. Lo hace el motor: en `centro` di a quién cree atacar un NPC, y `va_contra` dice contra quién va de verdad.
    - El Sharingan activo los distingue todos: no ataca a un clon creyendo que es el original ni sufre la Confusión del Bunshin No Jutsu por atacar a uno. El Byakugan no: tira como los demás. Contra un Sumi Bunshin, quien detecte su chakra (con algo sensorial activo) compara su Control de Chakra con el del usuario, sin tirar, y si gana halla al original. Entablado con el original, no hay duda.
    - Una ilusión también puede llevarse el ataque (objetivo «clon de X»), salvo que sea de área: las ilusiones están junto al original.
    - **Pasa por el original**: solo cuentan los que se tienen a la vista. Si al original no se le ve (oculto, tras un obstáculo, en la bruma) y a un clon sin delatar sí, ese habla y actúa como si fuera él, y los NPC lo tratan como al original. Igual al revés: si el jugador solo ve al clon de un rival, no se le dice que lo es ni que hay clones. Fuera del combate, lo mismo: quien no haya visto salir los clones toma al que ve por el original hasta que lo delate una tirada de Sigilo (`tirada_sigilo`), una por escena. Si empieza un combate con clones fuera, van en `clones` de `empezar_combate`.
    - **Perderlos de vista**: si un clon ya delatado y el original (u otro clon sin delatar) dejan de verse a la vez, a 10 m o menos uno de otro, ese clon vuelve a despistar. Tapan el humo y la niebla densa de un sitio, un obstáculo, la bruma y ocultarse; no, la niebla clara, la que llena todo el campo ni lo que el rival atraviesa con la vista. Mientras no se les vea, no se les puede delatar; al salir, se vuelve a tirar. Si el original sigue a la vista, no hay duda. Lo hace el motor.
    - Los clones de un rival salen mezclados con él, y en el mapa todos se llaman igual; en el estado del combate van en uno solo, que dice cuántos hay. El que se delata sale aparte, como clon, y lleva los ojos en X. El PJ tira al salir los clones y al empezar cada turno, y elige a cuál ataca.
  - **Al desaparecer, un Kage Bunshin** deja una nube de niebla densa solo donde estaba, 1 m, hasta el final del turno siguiente. Si el de barro se rehace, todavía no.
  - **Concentrarse** (`concentrarse` con `clones`): cada clon que siga en pie al acabar el turno le da a su dueño 2 × el Tenketsu del clon por cada segundo. El dueño puede seguir luchando.
  - **Zanzo Bunshin y Gōsuto Daibu**: dos imágenes mientras se mantienen, sin tirada para distinguirlas. En Zanzo elige el usuario: el ataque a un solo blanco da a una imagen, que no desaparece, salvo que él se defienda; un área sí le da. Sus golpes salen de cualquiera, hasta 10 m más allá, y mientras dura no hace sellos: solo Taijutsu, Bukijutsu, defensa y técnicas Jinsoku. A las réplicas de Gōsuto Daibu solo las distinguen un dōjutsu o algo sensorial activos, y cada una se va de un golpe.
  - **Mizukagami** desde nivel 3: la copia lucha en el bando de quien levanta el espejo y refleja a quien digas en `aliados` o, si no, al rival más cercano. Tiene los atributos y la Vida que diga su nivel, cuerpo −3, el 20 % del Chakra del reflejado (y de su Vida a nivel 3), 1 acción y 3 de movimiento. Usa los taijutsus y defensas de academia y, a nivel 5, los jutsus que el reflejado haya lanzado en el combate, salvo invocaciones y Senjutsu.
  - **Bunretsu**: dos cuerpos con la mitad de la Vida y del Chakra y −5 de cuerpo. Los dos son el original: no despistan, y el segundo tiene 1 acción y 3 de movimiento. Si cae uno, sigue el otro. Se juntan con `invocacion` «desinvocar» o al acabar el combate, y suman lo que les quede.
  - **Sanpō Fūin**: lo hacen tres. Los otros dos pueden ser clones sólidos del usuario, de cualquier técnica y mezclados, o aliados que hayan aprendido el pacto de los monos de quien lo conoce. Cada uno, a 6 m como mucho de los otros, gasta 1 acción y 45 de Chakra (20 los clones, y también el usuario si los otros dos son clones). Donde da queda un agujero de 2 m de hondo.
  - **Manda lo que diga cada técnica.** Un golpe cualquiera deshace a los de humo y papel; el de arena aguanta su Resistencia; el de barro se rehace una vez; el de pelo aguanta dos golpes físicos; el de veneno explota en 3 m; los de Iryo Kage Bushin se reparten la Vida y el Chakra con su dueño, que no los pierde, y al tocar corroen y se deshacen (`invocacion` «atacar»); los de Tori Bunshin regeneran su propio Chakra. Los de clan o pacto que lo dicen solo usan las técnicas suyas.
  - **Ilusorios:** los clones del Bunshin No Jutsu los cuenta el motor: al lanzarlo, los de su nivel; si alguien ataca a uno, `resolver_ataque` con objetivo «clon de X»: el clon se desvanece, el ataque se gasta y el atacante sufre la Confusión que diga el Bunshin; con el Sharingan activo, el motor no lo deja. No tienen Vida ni sitio en el mapa, y despistan como los sólidos.
- **Ninken**: el de un Inuzuka, PJ o NPC, entra en el combate con él, a su lado, con su ficha en el mapa, 1 acción y 3 de movimiento por turno. Tiene el 50 % de la Vida y el 80 % del Chakra del Inuzuka, sus atributos −5 y sus estadísticas de cuerpo −3 (mínimo 1), salvo la Velocidad, que es la del Inuzuka más su [MDESx1], y sube con él. El del PJ hace lo que diga el jugador; lanza con `tecnica_npc` y su nombre.
  - Al narrar, el Inuzuka y su Ninken son una unidad: no pierden hasta que caen los dos, y si uno aún puede retirarse, su prioridad es escapar salvando al otro.
  - No se aleja más que su Rango ([MDESx5] m; con Enshō Tsūga, [MDESx10]). Usa técnicas del clan y, de Taijutsu y Defensivo, los jutsus básicos sin especialidades; con Ninken Jūjin Bunshin, también Bukijutsu. No entabla Taijutsu: muerde y da zarpazos, y cada Taijutsu suyo que hace daño añade el [MDESx1] del Inuzuka de Sangrado (lo pone el motor). Su tamaño sale de la Destreza del Inuzuka más su [MDESx1] (el modificador que da esa suma) y las acciones se suman al crecer: pequeño (hasta 2), Golpe Rápido y Esquiva; mediano (3, desde 48 de Destreza), además Golpe Fuerte y Choque; grande (4 o más, desde 72), además Agarre y Bloqueo. Un golpe que le quita Vida lo desestabiliza hasta que pase un turno entero: sin Taijutsu.
  - Si cae queda fuera de combate, pero ni desaparece ni muere. El bando no pierde hasta que caen los dos.
  - Unido a su dueño (Yoshi No Ko), se mueve con él y no por su cuenta, pero conserva su acción; hay que tenerlo a 2 m para unirse, y si cae se acaba. La Velocidad del Inuzuka no cambia con un Ninken pequeño, gana [MDESx1] con uno mediano y [MDESx2] montado en uno grande; sus Taijutsu, no las armas, suman [MDESx1] de Daño y el [MDESx1] de Sangrado del Ninken, además del que ya tenga por el Shikyaku No Jutsu.
  - Rastro (Yoshi No Ko): `herramienta` con «olfatear». Para memorizar un olor basta tener al rival, o un arma que haya lanzado, a 2 m, o haberlo mordido; también vale ropa, sangre u otro objeto suyo que ya haya salido en la historia. En combate gasta la acción del Ninken y queda listo 2 segundos después (1 con Shuryō Mark); fuera, nada. Un rastro por Ninken, lo que dure la misión. Ni al Ninken ni a su dueño los engañan los clones del rastreado, lo ven en humo, niebla y de noche, y su Sigilo no lleva modificadores.
  - Marcar (Shuryō Mark): `herramienta` con «marcar». Con una acción, el Ninken marca a todos los rivales que vea a [MDESx5] m o menos de él, hasta [MDESx1] a la vez, del más cercano al más lejano. Para todo lo del rastro, un marcado cuenta como rastreado desde el momento, y también dura la misión. Contra marcados y rastreados, el motor suma [MDESx1] de Daño a lo que ataque el Ninken y a lo que hagan juntos (Taijutsu unidos o fundidos, Gatsūga). Y contra un NPC que el PJ ya conocía al empezar el combate, [MDESx1] a la tirada para descubrirlo.
  - Tsūga y Gatsūga: `centro` dice hacia dónde. Avanza en línea recta la mitad de su Velocidad por cada segundo que le quede del turno y gasta ese movimiento (desde su segundo ya no esquiva, bloquea ni anda ese turno). Se resuelve contra cada uno de los que pilla en su línea, con su reacción, y el motor lo deja al final. Mientras lo mantiene solo usa jutsus del clan: si lanza otra cosa, el motor lo da por dejado y no vuelve a embestir ese turno. Si el Ninken no rastrea al objetivo, para esquivarlo cuenta con [6-MDES] niveles menos, mínimo 1. Cada turno que lo mantiene puede embestir otra vez: se vuelve a lanzar igual, gasta 1 acción (y la del Ninken en el Gatsūga) y no cobra más Chakra que el del turno; sigue con la misma forma y las mismas mejoras. Con Sōretsu Gatsūga, `centro` puede llevar un punto por participante, «el del Inuzuka; el de un Ninken; el del otro»: cada uno es un ataque por su línea, con el Daño de un Gatsūga de dos, y participan tantos Ninken como tenga libres (variantes «Gatsūga de tres», «de cuatro»…; cada uno gasta su acción y paga 25, y 15 por turno). Cada objetivo recibe como mucho un impacto menos que participantes: uno si son dos, dos si son tres; quien esquiva uno aún puede recibir otro. Con un solo punto van juntos por una línea, dos como mucho o tres con Garōga Kaidō. Se paran antes de separarse más de lo que puede alejarse el Ninken. Las armas y los jutsus que le vengan de frente en su mismo segundo chocan solos con él, sin Choque ni Kōgeki Sakidori: gana el de más Daño y sigue con lo que le sobra; el otro se para. Igual con los muros de jutsu y con un Bloqueo, contra su Resistencia. El Chakra del Gatsūga lo pagan a medias los dos que lo hacen, al lanzarlo y cada turno (25 y 15 cada uno); si a uno no le llega para el turno o cae, se acaba. Fundidos son uno solo y paga el Inuzuka.
  - Garōga Kaidō: suma [FUE/2] de Daño y golpea un área a los lados de la línea: 2 m a cada lado en solitario, 4 con un Ninken y 6 con dos; fundidos, 3 por integrante (6 en Sōtōrō, 9 en Santōrō). Para esquivarlo hay que salir de toda el área. Si van por líneas separadas (Sōretsu), 2 m cada una. Con la variante «Gatsūga de tres» va un tercero, que gasta su acción y paga lo suyo (25, y 15 por turno): no suma su Velocidad base al Daño, pero sí sus bonos de Velocidad y su Sangrado.
  - Enshō Tsūga: lo inicia un Ninken con `tecnica_npc` y su nombre, con sus atributos, su acción y su Chakra; con la variante «Gatsūga» se le une otro Ninken suelto, que gasta también su acción. El Inuzuka queda libre: se mueve y usa cualquier jutsu, menos otro Tsūga, porque entre él y los suyos solo puede haber uno a la vez. Las líneas acaban donde el Ninken se alejaría de su dueño más de lo que puede.
  - Alfa (Ōkami No Alfa): su mejora la aplica el motor; el nombre y la descripción que le ha puesto el jugador van en su ficha, para narrarla.
  - Transformado (Ninken Jūjin Bunshin) se ve como una copia del Inuzuka y despista como un clon sólido: hay que distinguirlo; no habla, y si cae recupera su forma. Para Sōtōrō y Santōrō hay que transformarlo antes (1 acción y 20 de Chakra, aunque no se tenga Ninken Jūjin Bunshin); después se funden y actúan como uno solo: ganan su Velocidad, que ninguna reducción frena, y sus golpes cuerpo a cuerpo, su Sangrado; cada Taijutsu suma además de Daño la Velocidad base del Inuzuka más la que da la forma (el Gatsūga no, que ya cuenta la Velocidad). El lobo solo usa técnicas del clan, Taijutsu y defensa, sin Bukijutsu, y no entabla Taijutsu; un golpe no lo desestabiliza. El Gatsūga suma la Velocidad y el Sangrado de los dos y gasta también la acción del Ninken. Fundidos, el Tsūga es siempre un Gatsūga y cuesta como un Tsūga: 25 de Chakra y 15 por turno.
  - **Shikyaku No Jutsu**: a cuatro patas, el Inuzuka gana su [MDESx1] de Velocidad y sus Taijutsu que hacen daño añaden ese mismo Sangrado, además de las mejoras. Mientras dura solo puede usar técnicas del clan, Taijutsu, defensa y Bukijutsu, y no puede entablar Taijutsu; un golpe no lo desestabiliza. Lo lleva el motor. Con **Kirisaku No Inuzuka** se lanza con `variante`: «Postura a cuatro patas» y «Postura humana» gastan 1 acción cada una y nada de Chakra (solo el de las mejoras que ponga al bajar), sin mantenimiento y con un solo cambio por turno; en la humana conserva el [MDESx1] de Sangrado, sin mejoras ni límite de técnicas. «Shikyaku activo» es el de siempre, con su coste, y da además [MFUEx1] de Sangrado a sus Taijutsu.
  - El PJ tiene la ficha de su Ninken desde que se crea la suya. Con Ninken Ikusei lleva tantos como su modificador de Destreza.
- **Seres creados por técnicas de clan**: entran en el combate, en el mapa y en el bando del usuario al lanzar la técnica; su Resistencia es su Vida, gastan las acciones y el Chakra del usuario y llevan su Velocidad. Atacan con `invocacion` «atacar» y la orden en `ataque`. **León de tinta** (EMAK002R): golpe; 5 turnos, dos como mucho, a 25 m del usuario. **Dragón de tinta** (EMAK003R): kui y enge; 6 turnos; no con el halcón gigante ni el león. **Chousin Giga** (EMAK301E): Angyo (ken, y fuusa, que protege al usuario como un choque) y Ungyo (ken); 3 turnos, sin otra invocación, clon ni ser de tinta. **Bestia Kujaku** (KUJA003R): takku, hitto o kamu, una orden por turno; Kemono cae con un golpe y Gou tiene [CCKx1] de Vida. **Dragón Kujaku** (KUJA302E): gekiryuu, zan o tsubasa (vuela ese turno); sobrevive a 3 golpes; la segunda orden del turno cuesta 65 de Chakra. **Aokuchinawa** (NAGA202E): `cantidad` 1 o 2. **Doki** (SHII003R): Mizaru, Kikazaru e Iwazaru lanzan con su nombre SHII301E y SHII303E; Genbusou Kyoku (SHII302E) se corta al lanzar otra técnica. **Youkai** (KUJA303E): en `cantidad`, el Chakra que sella; al caer inconsciente el usuario sale un ente igual, con ese Chakra como Vida y solo técnicas Kujaku.

---

# Parte 6: Objetos y Tienda

## 15. Inventario y objetos

### 15.1 Inventario

- Tres categorías independientes: **Armas Arrojadizas**, **Armas Empuñadas** y **Herramientas**, con capacidad limitada por el tamaño de los objetos.
- **Armas y herramientas en una ofensiva:** se pasan en `objetos` de `usar_tecnica` o `tecnica_npc` (una vez por unidad). El motor (`packages/motor/src/armas.ts`) comprueba el Valor de Tamaño (Ataque Empuñado hasta el Modificador de Fuerza, Ataque Arrojadizo hasta el de Destreza), suma el daño por tamaño del jutsu base de Bukijutsu y los efectos con número de cada objeto, sube 1 nivel por cada arma de más en un lanzamiento (sin mejoras) y gasta la munición de arrojadizas y herramientas del PJ (decisión de Ivan, 14-12-2026). Lo que el objeto dice sin número o con «o» lo aplica Claude.
- **Empuñar o arrojar** (Ivan, 17-12-2026): el «Uso» de cada arma en `objetos.md` dice cómo se ataca con ella: un kunai se empuña o se arroja; un shuriken, solo se arroja. El motor no deja usarla de otra forma. **Solo se arrojan las armas arrojadizas y las flechas** (Ivan, 25-12-2026), y los Sarutobi, sus Nudilleras Kunai. Empuñar y arrojar no cuestan Chakra; las mejoras y las especialidades, sí. Cada flecha del Arco y Flechas, como arma chica, y se gasta. El motor aplica también lo que cambian Tōmei Sōbi, Kōshoku No Sōjutsu y Shuriken Kage Bunshin en el límite de armas.
- **Lo que lleva el motor de las armas** (Ivan, 25-12-2026; `packages/motor/src/combate/armas-turno.ts`): cada arma empuñada ataca una sola vez por turno (chocar como reacción no cuenta) y con el límite de manos libres (el Bō y las dos Espadas Kunai piden las dos; Tōmei Sōbi no tiene ese límite). El Bō y el Kanabō no Samehada alargan el cuerpo a cuerpo lo que dice su Rango. Un NPC lleva un paquete de cada arma o herramienta que saca y más si le caben en los 5 puntos de su categoría: sin munición, el motor no le deja.
- **Armas que chocan en el aire** (Ataque Arrojadizo): cuenta el Valor de Tamaño, no el daño. Las iguales se desvían de una en una; a una mayor solo la desvían varias más pequeñas que sumen más que ella; si no llegan, caen y la mayor sigue. Lo que no se desvía sigue hacia quien iba, con su parte del daño. Solo chocan si quien se defiende lo dice («choque»); si no, cada una sigue su camino. Quien declara antes también puede (Ivan, 26-12-2026): al arrojar la suya avisa de que con ella desvía la que le lancen en ese mismo segundo (`sobre`: «desvío»), sin gastar nada más; si no le lanzan ninguna, o no la ve venir, la suya sigue como un ataque normal. Las desviadas caen al suelo donde se cruzan, el motor las pone ahí al momento y se recogen como las clavadas (13.14; Ivan, 25-12-2026).
- **Kage Shuriken y Kōshoku No Sōjutsu:** el segundo lanzamiento repite el primero (mismas armas, nivel, coste, efectos y dirección), gasta otra vez la munición y 1 acción, y el motor tira su Sigilo solo. El jugador lo elige en las ventanas del turno, con el Ataque Arrojadizo (sin nada atado al arma), y también la ventaja de su Chakura Tō (15.4): el plan lo dice y Claude lo lanza justo después con `usar_tecnica` BUKI202E. Un arma grande lanzada con Kōshoku que da deja clavado al objetivo: se suelta con `resistir_control`, Fuerza contra Fuerza.
- **Armas creadas por técnicas** (Ivan, 25-12-2026; `armas-creadas.ts`): mientras la técnica siga activa, su arma se usa con el Ataque Empuñado como la que diga su texto, sin llevarla en el inventario ni gastar otra acción en sacarla. En `objetos`, el nombre de la técnica y el del arma: «Suiki Sōsei: Katana» (Hōzuki), «Tsubaki No Mai: …» (Kaguya, todo el combate), «Kiri Buki: Arma de niebla» (Heizu; su Bloqueo recubre además las armas de verdad, en el primer ataque con armas de cada turno), «Akehabai: Katana» (Chinoike, dos), «Yochu No Jutsu: Katana» (Kamizuru, dos), «Kerumi Nakami: Katana» (Iburi, dos), «Tamashī No Kyōmei: Guadaña espectral» (Tatsumaki), «Tenrou Kaken: Katana», «Enbubuki: Arma de agua» (con el Suiton que la forma), «Henka Busōshiki: …» y «Gourosoku: …» (cualquiera del catálogo) y «Henge: Kongōnyoi: Bō». Las que son parte del cuerpo no se pierden con un Desarme. Kinzoku Raijutsu No Gokui pasa los efectos del Inazuma Te al arma de metal que se empuña.
- **Parar con armas** (Ivan, 25-12-2026): un sello explosivo no para nada: solo no puede chocar y, atado a un arma, su daño no cuenta al chocar. Un arma creada por una técnica solo para ninjutsus de su tipo o de aquel al que gana (12), y cuenta como bloquear: se resuelve con «choque», aguanta el daño del golpe, no devuelve nada al rival y gasta 1 de movimiento además de la acción. Suiton: Suiki Sōsei y Enbubuki. Katon: Tenrou Kaken. Fuuton: Tamashī No Kyōmei. Yang: Tsubaki No Mai, Kiri Buki, Henka Busōshiki y Kongōnyoi. Las demás no tienen tipo y no paran ninguno.
- **Botiquín y Kit de Analgésicos** (herramienta `herramienta`, «botiquin» y «analgesico»): piden el turno entero, 3 acciones (1 con Shunkan Riyō y dos usos), en uno mismo o en alguien a 2 metros, sin estar entablado ni con un ataque encima. El Botiquín da una cosa: Vida ([MDESx2] de Curación), Salud o Velocidad ([MDESx1]), o parar el Sangrado (el crítico se queda en 1 de Salud por turno). Los analgésicos devuelven [MINTx1] de una estadística de cuerpo a cambio de los mismos puntos de Infección controlada, que resta Vida al final de cada turno y baja 1; mientras dura, cada segundo que se recupera Chakra devuelve 1 punto más.
- La capacidad, los tamaños y Bien Organizado los aplica el motor (`packages/motor/src/ryos.ts` y `tienda.ts`; tabla en `normas-jugador.md`, 15.1). El inventario está en la ficha del PJ. La mejora de Bukijutsu «Herramienta o arma extra» da 1 herramienta o arma más **en ese uso**, no espacio de inventario (decisión de Ivan, 12-12-2026).

### 15.2 Equipamiento militar (gratis por rango, se reclama una sola vez)

| Rango | Objetos |
|---|---|
| Academia | Ninguno (la bandana se recibe al superar la misión de academia) |
| Genin | Bandana Ninja, Porta-Kunais, Porta-Utilidades Ninja (se entregan al superar la misión de academia) |
| Chūnin | Chaleco Ninja Estándar |
| Tokubetsu Jōnin | Chaleco Ninja Avanzado |
| Jōnin | Chaleco Ninja Avanzado |
| ANBU | Máscara Protectora, Chaleco ANBU |

**Solo estético:** el equipo por rango no da efectos; sirve para que se reconozca el rango. Sannin y Kage conservan el de ANBU.

### 15.3 Pergaminos de almacenaje

Amplían el inventario para guardar objetos extra. Hay tres tipos (empuñados, arrojadizos y de utilidad) y tres tamaños (chico, mediano y grande). Ocupan espacio como cualquier objeto y cada uno tiene sus propias reglas (por ejemplo, tiempo extra para invocar lo guardado).

### 15.4 Chakura Tō

Armas que canalizan chakra (pueden tener cualquier forma). En una ofensiva, pagando **20 de chakra extra**, se elige una ventaja: +[MCCKx1] a uno de los efectos del arma, anular uno de sus efectos negativos o poder chocar contra ninjutsus. Solo una por ofensiva. Algunas técnicas exigen una Chakura Tō.

En `objetos` se escriben «Chakura Tō: Katana» y la ventaja va en `con`: «Chakura Tō:Sangrado» (el efecto que sube), «Chakura Tō:anular» (qué anula lo aplica Claude) o «Chakura Tō:ninjutsu»; el motor cobra los 20 de Chakra. Sin esa ventaja, un golpe de Bukijutsu no para un ninjutsu, salvo un arma creada por una técnica contra los de su tipo (15.1; Ivan, 25-12-2026). No se compran: el PJ las recibe con `cambiar_inventario`. Lo son siempre la Nudillera Kunai de un Sarutobi, los senbon de un Yuki con Kōri No Kyōka (también se empuñan), los «Chakura Tō: Senbon» de un Kodon (gastan sus shurikens), los Kōketsu y el arma que empuña un Senju con el Budōin activo.

### 15.5 Catálogo de objetos

La lista completa (tamaño, precio en Ryos, munición, descripción y efectos) está en `objetos.md`. Los objetos marcados «No comprable» solo se obtienen como recompensa.

Los precios, con sus descuentos y recargos (Adinerado y Comprador Impulsivo, sección 7), los calcula el motor (`packages/motor/src/tienda.ts`; reglas en `normas-jugador.md`, 15.5).

### 15.6 Tienda

- Los objetos se compran en la **Tienda**, una pantalla de la app sin Claude: el jugador elige y el motor cobra y guarda (`packages/motor/src/tienda.ts`). No es una misión y no da recompensa.
- **No se abre con una misión a medias**, salvo en los 30 días de un examen (sección 8.4). Con Ryos en negativo no se puede comprar (sección 8.2).
- Todas las tiendas tienen **todo el catálogo**.

---

# Parte 7: El mundo

## 16. NPC

- Todo NPC que pueda combatir (olvidable o importante) tiene **ficha propia**, hecha paso a paso con `fichas-npc.md`, con las mismas reglas que el PJ: atributos desde 1, con 14 puntos en el nivel 1 y 15 por nivel siguiente, estadísticas de cuerpo desde 9 (+1 por nivel, máximo 20 más las mejoras de rango), Vida y Chakra con la fórmula de la sección 6.3, y árboles de habilidad según su nivel.
- Los NPC y el jugador solo usan técnicas que existan en los archivos de técnicas (sección 10).
- **Cuánto sabe un NPC:** tiene las **compras** que tendría un PJ de su nivel. Cada compra es un árbol nuevo, una rama nueva, un nivel de rama o un nivel de una técnica de aldea o general (sección 11). Suma tres cosas:
  - **Niveles gratis:** un nivel de rama por cada nivel desde el 2 (sección 8.1).
  - **Misiones de aprendizaje:** una por cada 3 misiones normales del camino más corto hasta su nivel (secciones 8.1 y 4.2).
  - **Veteranía:** los años de servicio de su rango: Jōnin y Tokubetsu Jōnin +5, ANBU +10, Sannin +20, Kage +30. No se acumulan entre sí.

  | Nivel | 2 | 4 | 6 | 8 | 10 | 12 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|---|
  | Compras (sin veteranía) | 1 | 5 | 9 | 14 | 19 | 24 | 30 | 32 | 35 | 38 | 40 | 43 | 46 |

  En cada rama se eligen primero las mejoras de nivel más bajo: 2 mejoras y 1 especialidad por cada nivel desde el 2 (sección 10). Las fichas de `personajes-del-mundo.md` se hicieron con la norma anterior (ramas de nivel 0 a 3, hasta 6 mejoras) y se quedan como están (Ivan, 23-12-2026); la de Takeo Nara, posterior, sigue la norma actual. Los caminos especiales no gastan compras. Los NPC olvidables no llevan este detalle: usan 2 o 3 técnicas.
- **Técnicas raras de NPC fuertes:** para enemigos fuertes (rivales, renegados, líderes, bosses) y para personajes del mundo de aldeas menores o clanes errantes, Claude busca técnicas especiales en `tecnicas-npc.md`: los 13 clanes errantes y de aldeas menores (Otenki, Emaki Ninpō, Rakanken, Suzume, Izuno, Dōka, Nagamushi, Shiin, Kujaku Myōhō, Hyōten, Tenbin, Higasa y Tenrō) y los caminos especiales (por ejemplo, la religión de Jashin). Un NPC solo puede tener **un camino especial o un clan errante**. El PJ puede enfrentarse a ellas, pero **no puede aprenderlas**.
- El **nivel mínimo** de los NPC combativos de una misión es el del rango de la misión (sección 4.2).
- **Tipos de NPC**:
  - **Civiles:** **no tienen ficha**. Son la gente corriente del mundo. Algunos pueden ser importantes para el PJ a nivel sentimental (por ejemplo, un niño al que hay que salvar, o el cocinero que le sirve el ramen que tanto le gusta), pero siguen sin ficha: Claude solo recuerda quiénes son y qué relación tienen con el PJ.
  - **NPC olvidables** (bandidos, guardias, ninjas rasos, rivales de una escena): tienen una **ficha simple** (nivel, rango, atributos, cuerpo, Vida, Chakra y 2 o 3 técnicas), **sin trasfondo**. Cuando salen de la escena, la ficha se borra.
  - **NPC importantes** (rivales, compañeros, maestros, líderes): ficha completa con virtudes y defectos, **motivaciones y trasfondo**. Son unos **30** en total, importantes para **la historia del PJ**, no para el mundo.
    - **Se crean justo después del PJ:** dependen de él (su aldea, su clan, su clase, sus orígenes y sus virtudes y defectos), así que al terminar la creación, antes de la primera escena, la app pide a Claude que prepare **unos 20**: la clase (19, sección 17), el maestro de clan, uno de los Sannin de su aldea y, si sus orígenes piden a alguien que no sea ninguno de ellos, ese NPC; y los guarda (`apps/backend/src/npcs-iniciales.ts`). Los **unos 10** restantes los crea Claude sobre la marcha, cuando la historia los pide, y los guarda con `guardar_npc` (1.5).
    - **Dónde están:** en la memoria de la partida (sección 19), cada uno con su ficha, sus secretos, su estado y su Vínculo (16.1). Claude los ve en `<npcs>` y pide la ficha completa con `consultar_npc`. El jugador nunca los ve, salvo lo que su PJ sabe en «Historia».
    - **Todos los NPC tienen rango** (Genin, Chūnin, Jōnin…) y actúan según él. Los enemigos y los compañeros tienen la ficha de su propio nivel y rango, y pueden ser más fuertes o más débiles que el PJ. Cuando varios enemigos **superan en número al grupo** o lo **dividen**, tienen **menos nivel** para compensar.
    - **Fichas coherentes con su papel:** cada ficha se hace pensando en la historia que Claude le va a dar a ese NPC y en por qué es importante para el PJ: su nivel, su rango, sus técnicas, sus virtudes y sus defectos encajan con ese papel. Un villano es fuerte de verdad y es una amenaza real: no cae la primera vez que aparece. Un rival está a la altura del PJ, un maestro lo supera con claridad y un protegido es débil por algo. Claude los va introduciendo en la historia a medida que avanza.
    - **Villanos preparados de antemano:** los villanos que no dependen de la aldea ni del clan del PJ (renegados, miembros de organizaciones, ninjas de clanes errantes) pueden estar creados antes de que exista el PJ. Claude los guarda en `personajes-del-mundo.md` y, cuando entran en la historia del PJ, ocupan uno de los 30 puestos con la ficha que ya tienen.
    - **Un Sannin:** entre los 30 hay siempre uno de los dos Sannin de la aldea del PJ, con la ficha que ya tiene en `personajes-del-mundo.md` (no se crea uno nuevo). También puede ser **maestro** del PJ.
    - **Otros personajes del mundo:** Claude puede incluir entre los 30 a **otros personajes del mundo** (un Kage, un miembro de una organización, etc.) **si cuadra con el lore** y con la historia del PJ; conservan la ficha que ya tienen.
  - **Personajes del mundo:** otro tipo de personaje. No cuentan entre los 30, salvo los que Claude incluya en ellos (ver arriba). Son importantes para **el mundo**, se entere el PJ o no. Están **creados desde el principio**, antes de que exista el PJ, con ficha completa: son la historia de fondo del mundo y no dependen de la aldea que elija el PJ. Tienen su propio documento (`personajes-del-mundo.md`, se lee con `leer_documento`), con el lore de lo que está pasando en el mundo y las fichas ajenas al PJ:
    - Los **cinco Kage**, cada uno con ficha completa y **muy fuertes**, como corresponde a su rango.
    - Los **líderes de las organizaciones** (sección 18), de **nivel Kage**, con sus **ideales y trasfondo predefinidos**.
    - Los **12 Sannin**, incluido el que forma parte de los 30.
    - Los acontecimientos importantes del mundo (guerras, conflictos, planes de las organizaciones), que **ocurren aunque el PJ no los conozca**.
    - El PJ **no tiene por qué interactuar** con ellos. Pero Claude los usa para **crear historias**: por ejemplo, una organización puede captar a un compañero del PJ, o secuestrar a alguien porque quiere algo del clan, de la aldea o del propio PJ.
- Claude prepara la ficha del NPC **antes** del combate y la mantiene fija durante él (como las del PJ).
- **Contra el metarol:** el jugador nunca ve la ficha de un NPC, ni en la sesión ni en los chats off-rol. Claude solo revela los valores que hacen falta para resolver cada acción (daño, nivel del jutsu, resultado de una comparativa).
- La Vida, el Chakra, los cooldowns y los efectos de cada NPC en combate los lleva el motor; Claude los muestra tras cada turno solo en la medida en que el PJ podría percibirlos (por ejemplo, "está malherido", "jadea agotado").
- Los NPC siguen las mismas reglas que el PJ, y el motor se las aplica igual: 3 acciones y 3 de movimiento por turno, un Hide por turno, cooldowns, coste de chakra, límite de nivel 5 por jutsu y tiradas de Sigilo.

### 16.1 Vínculo

Cada NPC importante tiene un **Vínculo** con el PJ: un número de **-50 a +50** que mide lo que siente por él. Se guarda con el NPC, cambia con la marca `<vinculo>` (1.5) y Claude lo interpreta al narrar.

| Vínculo | Trato |
|---|---|
| -50 | Enemistad total |
| -49 a -30 | Hostil: actúa contra el PJ cuando puede |
| -29 a -10 | Antipatía: no le ayuda y desconfía de él |
| -9 a +9 | Neutral: trato correcto, sin favores |
| +10 a +29 | Aprecio: **un maestro está dispuesto a enseñarle** |
| +30 a +49 | Amistad: se arriesga por el PJ |
| +50 | Mejor amigo o pareja |

- **Valor inicial:** lo pone el motor según el papel del NPC al guardarlo (`packages/motor/src/vinculo.ts`): el **maestro de clan** (sección 17) empieza en **+10**, el **titular de un pacto** en 0, los compañeros de equipo y el maestro del equipo en +5, los villanos en -10 y el resto en 0.
- **Maestro obligatorio:** el titular de un pacto y el maestro de clan (sección 11) solo enseñan con Vínculo **+10 o más**. Por debajo, esa misión de aprendizaje no se puede hacer con él hasta que el Vínculo vuelva a +10.
- **Cómo cambia:** solo por lo que el PJ hace en la historia. Al terminar cada misión, Claude ajusta el Vínculo de los NPC importantes que hayan participado en ella o a los que afecte lo ocurrido, y anuncia los cambios junto a la recompensa:
  - **Trato leve, trato y trato notable (±1, ±2 y ±3):** el trato normal durante la misión (ayudarle, escucharle, cumplir lo prometido; o despreciarle, mentirle, dejarle solo).
  - **Importante (±5):** un acto importante para ese NPC (salvarle la vida o a alguien que quiere; traicionarle o herir a alguien que quiere).
  - **Marca (±10):** un acto que marca la relación para siempre. Como máximo una vez por misión y NPC.
  - Claude elige el tipo de acto y si es bueno; los puntos los pone el motor (`acto` de la marca `<vinculo>`, `packages/motor/src/vinculo.ts`; decisión de Ivan, 13-12-2026), y rechaza una segunda marca en la misma misión.
- **Límite por misión:** el Vínculo de un NPC cambia como máximo 10 puntos en una misión (lo aplica el motor).

### 16.2 Otras aldeas y clanes

El PJ es de una de las cinco grandes aldeas (Konoha, Kiri, Suna, Iwa o Kumo, sección 5), cuyos clanes están en sus archivos de técnicas de clan, pero el mundo incluye más países y aldeas (Gran Cordillera del Oeste, Países del Mar del Norte y del Este, Reinos del Sur, etc.).

- **NPC de las demás aldeas** (aldeas menores y renegados): se crean con las mismas reglas de ficha (sección 16) y pueden usar las técnicas generales (Academia, Yin, Yang y `tecnicas-generales.md`), las de su aldea (`tecnicas-aldeas.md`; las aldeas menores, en `tecnicas-npc.md`), las de su clan (archivos de clan o clanes errantes de `tecnicas-npc.md`) y las de su elemento o elementos (`elemento-<nombre>.md`). Además, `tecnicas-npc.md` reúne los caminos especiales (religiones como la de Jashin, sellos malditos, pseudo jinchūriki, etc.), que puede tener un NPC fuerte (con el límite de uno solo, sección 16). Su elemento suele seguir la tradición de su país (por ejemplo, Iwa con Doton, Kumo con Raiton, Suna con Fuuton), sin ser obligatorio.
- **Ambientación:** para países, aldeas y clanes que no aparecen en `lore.md`, Claude se basa en el canon de Naruto adaptado a la época de la partida (100 años después del final de Naruto, con su propia historia). Si algo choca con `lore.md`, manda `lore.md`.

## 17. La clase, los equipos y los maestros

Siguiendo el canon de Naruto, los estudiantes empiezan juntos en la academia y, al graduarse, se dividen en **equipos de 3 Genin con un maestro**, que es Jōnin como mínimo.

- **La clase del PJ:** el PJ y sus compañeros de academia. Al llegar a Genin, en la primera misión de historia tras la misión de academia (sección 4.1), la clase se divide en **4 equipos de Genin con sus maestros**, más el **equipo del PJ** (el PJ, sus dos compañeros y su maestro). Cada equipo tiene 3 Genin y un maestro, que se asigna junto al equipo.
- **Son todos NPC importantes** (sección 16): los compañeros de equipo del PJ, los alumnos de los otros equipos y todos los maestros. Son **19** de los unos 20 NPC importantes que se preparan al crear al PJ (12 Genin y 4 maestros de los otros equipos, más los 2 compañeros y el maestro del PJ).
- **Se crean después de la ficha del PJ:** sus clanes, técnicas y aldea deben coincidir con la aldea que elija el PJ, así que no se pueden preparar antes. Se preparan al terminar la creación, con el resto de NPC importantes iniciales (sección 16).
- **Los maestros de equipo** son Jōnin como mínimo y tienen la ficha de su rango, con sus técnicas y estadísticas: un Genin nunca le ganaría un combate, aunque el PJ puede llegar a superarlo con la historia. A veces enseñan también a alumnos de otros equipos.
- **Qué enseñan los maestros:** el maestro solo es obligatorio en los dos casos de la sección 11, y es un NPC importante que tiene esas técnicas en su ficha. En el resto de misiones de aprendizaje puede aparecer a nivel narrativo.
- **Evolución de los NPC:** los compañeros de equipo y de clase **suben de nivel** con la historia y **pueden superar al PJ**. También pueden **quedarse atrás**, y uno de ellos puede ser **superior a la media**. Lo decide Claude, a gusto narrativo de la historia, pero **todo queda justificado en la ficha** del NPC (nivel, rango, estadísticas y técnicas).
- **El maestro de clan:** para aprender las técnicas del **clan** del PJ, este tiene **un solo** maestro, un NPC importante del propio clan, con ficha completa y peso en la historia. Puede ser:
  - el **líder del clan**,
  - un **familiar** (padre, tío, etc.),
  - o **ambos a la vez**: el líder del clan que además es el padre o el tío del PJ.

  Se elige **según la historia o las virtudes y defectos** del PJ (por ejemplo, Pasado Influyente, Pasado Oscuro o Contactos son candidatos naturales). Es el maestro de las tres primeras misiones de aprendizaje del árbol del clan (sección 11) y es uno de los NPC importantes que se preparan al crear al PJ.

### 17.1 Cuerpos de clan

Cada clan tiene un cuerpo o especialidad en su aldea (policía, rastreadores, espionaje, etc.). Es parte de la ambientación y se lleva de forma narrativa.

- El PJ puede unirse al cuerpo de **su propio clan** si lo decide en la historia: un Uchiha puede ser policía de Konoha.
- Pertenecer a un cuerpo da pie a escenas e historias propias (patrullar, investigar, rastrear) y cambia cómo tratan al PJ los NPC de la aldea.

## 18. Organizaciones

Esta sección explica cómo trata Claude a las organizaciones del mundo (Ichigan, Kakusei, Yuugure, y las que puedan surgir). Su historia y su papel en el mundo están en `lore.md`, sección 13.6.

### 18.1 Existencia y secreto

- Las organizaciones **existen desde el principio**, pero el PJ **no tiene por qué saberlo**. Claude no las menciona, ni da información sobre ellas, hasta que la historia las revele (rumores, encuentros, misiones).
- Claude decide **cuándo y cómo** aparecen en la historia del PJ y no avisa de antemano.
- Todas las organizaciones las controla Claude. Sus miembros son NPC.
- **Nivel de los miembros:** los miembros de las organizaciones del mundo son shinobi de rango **Jōnin o ANBU**, con **Bingo negativo** de nivel 3 o 4 (−31 o menos, sección 9.2), porque son renegados. Sus **líderes** son de **nivel Kage** (nivel 20 y rango equivalente a Kage, con su mejora de cuerpo) y están predefinidos en `personajes-del-mundo.md` (sección 16).

### 18.2 Unirse a una organización

- El PJ puede unirse a una organización cuando esta se lo ofrece en la historia o la encuentra por sí mismo.
- Unirse implica **dejar su aldea**: se vuelve **renegado** y su Bingo cambia de signo (sección 9.3). Esto se aplica con todas sus consecuencias (el defecto Lealtad, por ejemplo, lo impide salvo causa lógica).
- Si el PJ abandona la organización, Claude decide en la historia qué consecuencias tiene.

### 18.3 Infiltrarse

- El PJ también puede **entrar en una organización solo para obtener información**, sin romper con su aldea.
- Claude narra la infiltración como una misión normal (sección 4.2), con el rango que corresponda a la dificultad.
- El riesgo de ser descubierto depende de las decisiones del PJ y de las tiradas de Sigilo (sección 13.6). Si lo descubren, Claude narra las consecuencias, que pueden incluir persecución o la muerte.
- Mientras dure la infiltración, el PJ **no se vuelve renegado**, salvo que la historia lo exija.

### 18.4 Reputación y misiones de organización

- **Bingo de una organización:** es **solo negativo**, porque la organización es siempre un grupo de renegados, y no tiene tope por rango. Es la **suma del Bingo negativo de todos sus miembros** (incluido el PJ, si es miembro, cuyo Bingo ya cambió de signo al unirse, sección 9.3).
- **Reputación:** sale de ese Bingo, en la columna **Negativo** de la sección 9.2 (Desconocida, Sospechosa, Buscada, Peligrosa o Amenaza mundial). Afecta a cómo reaccionan otros personajes y facciones.
- **Misiones de organización:** funcionan como misiones normales; cada integrante que participa suma un **10% extra** a la recompensa de todos. Normalmente no dan Bingo.
- Una organización puede tener vestimenta propia, solo estética.
- **Fundar una organización propia:** el PJ puede crear una, con miembros NPC que controla Claude. Requisitos:
  1. **Seis NPC como mínimo** que el PJ convenza para unirse. Deben ser personajes con ficha propia (sección 16), capaces de **dejarlo todo** (aldea, familia, rango) para unirse. Deben tener **Bingo negativo de nivel 3 o 4** (−31 o menos, sección 9.2), como los miembros de las demás organizaciones.
  2. **Valores compartidos:** la organización debe promover valores que esos seis NPC comparten de verdad. Claude interpreta a cada NPC y decide si el PJ lo convence según lo que diga y haga en la historia, no por una tirada.
  3. **Conflicto con las aldeas:** los valores de la organización deben tener **algún punto de conflicto** con los de las aldeas que los siguen (las de esos NPC y las del PJ). Si no hay conflicto, no se funda una organización: sería un cuerpo de la aldea o un grupo sin importancia.
  - **Fundar una organización convierte al PJ en renegado**, con las mismas consecuencias que unirse a una (sección 18.2).

---

# Documentos de Claude

## 19. Memoria de la partida

La historia es larga y Claude puede perder el hilo. Para mantener la coherencia (1.10), la app guarda la memoria de la partida en su base de datos y se la da al narrador; Claude no depende de lo que recuerde de la conversación. Si lo que recuerda choca con lo guardado, **manda lo guardado**.

**Qué se guarda y cómo llega a Claude** (`apps/backend/src/memoria.ts`):
- **Diario:** al cerrar cada misión, el resumen de `terminar_mision` (lo ve el jugador en «Historia») y las notas secretas (solo Claude). En `<diario>`, la última misión llega entera, de la 2.ª a la 5.ª en una línea, y las más antiguas en un párrafo de antecedentes que la app rehace sola cada cinco misiones.
- **Hechos:** lo anotado con `<anotar>`. Los generales llegan en `<historia>`; los ligados a NPC salen con `consultar_npc` cuando ese NPC vuelve (los 5 últimos enteros, los anteriores en una línea).
- **NPC importantes:** lo guardado con `guardar_npc` y su Vínculo. En `<npcs>` llega quién es cada uno; la ficha, con `consultar_npc`. Civiles y NPC olvidables no se guardan (16).
- **Personajes del mundo:** `personajes-del-mundo.md`, con `leer_documento`.

**Privacidad:** las fichas, las notas y los secretos de los NPC nunca llegan al jugador; la pantalla «Historia» solo le enseña el diario y los NPC que su PJ conoce. Así no hay riesgo de metarol.

## 20. Estado del trabajo

Normas completas y revisadas, y todos los documentos de técnicas resumidos. Tarea abierta: **blindar las normas** cuando el usuario las dé por cerradas: añadir entonces la norma de que las normas no se pueden cambiar, en `normas-juego-shinobi.md` y en `normas-jugador.md`. `normas-jugador.md` es la versión de este documento que la app muestra en «Normas del juego»: cada cambio de una norma que el jugador ve se copia también allí. Las tareas nuevas se anotan aquí y en el punto 7 de `indice.md`.

Decisión del 29 de diciembre (13.1, de Ivan): el turno se para en cada segundo y enseña el resultado en el mapa, sin preguntar por escrito; lo que declara el rival también se hace en su segundo. El Tsūga sigue hasta que se deshace: deshecho en el segundo 1, en el 2 ya se pueden usar otras técnicas, y mientras se gira valen las del clan. De Claude: deshacerlo no gasta acción y deja el cooldown normal; lo escrito para ese segundo pasa al siguiente; los NPC que declaran después del jugador deciden sus tres segundos de una vez; defenderse con una técnica ocupa el segundo del ataque; un golpe cuerpo a cuerpo sin objetivo va contra el rival más cercano. También de Ivan: aturdir en un segundo quita lo de los siguientes, interrumpir para el Tsūga y lo que dura varios segundos, y un muro corta el paso desde su segundo. De Claude: un Golpe Rápido no para un Tsūga que ya giraba.

Decisión del 29 de diciembre (ventanas del turno, de Ivan: «Opcion no accion»): si el jugador no dice cómo se defiende de un ataque, la app se lo pregunta, y no defenderse es una opción más que no gasta nada; sustituye a la decisión de Claude del 22 de diciembre de que se recibe sin preguntar.

Decisión del 29 de diciembre (guía de combate, de Ivan: «buscaría una manera para que puedas elegir en el motor todo»): lo que el jugador elige en las ventanas lo juega el motor al llegar su mensaje, antes que Claude, y Claude ya no lanza nada más por el PJ. De Claude: el motor lanza las técnicas y resuelve los ataques contra el PJ que se paran con Esquiva, Bloqueo o sin defenderse; lo que se para con una técnica, las herramientas, concentrarse y las órdenes al Ninken siguen siendo de Claude.

Decisión del 28 de diciembre (13.1, de Ivan: «Moverse lo ultimo siempre del segundo»): moverse es lo último de cada segundo, y lo que se lanza en él sale de donde se estaba antes. De Claude: acercarse y golpear cuerpo a cuerpo en el mismo segundo sigue valiendo; lanzar algo que no es del clan deja el Tsūga; un Agarre que no sujeta a nadie se acaba solo y no cobra más Chakra.

Decisión del 26 de diciembre (normas de combate, 13 y 14, de Ivan): bloquear gasta la acción y el movimiento de su segundo, y regenerar Chakra gasta 1 acción y ese segundo no se defiende. El arma en el cuello no tiene regla: es narración y Claude decide. De Claude: la acción que se deja pasar esperando vale para bloquear y para una técnica con la que uno se defiende; con el crítico de iniciativa se puede bloquear en un segundo ya usado, con la acción de más; un grupo y quien tiene menos de 3 acciones solo necesitan que les quede una; en las ventanas, lo que se lanza se coloca en los segundos en que no se bloquea; no se regenera en un segundo en el que ya se ha defendido uno, y la Postura Defensiva tampoco protege en el que se regenera. La sección 13.11 se ha repartido: escenario, movimiento y caídas en la 13.11; alcance y apuntar en la 13.13; hilos, sellos, humo y ceniza en la 13.14; terreno y vuelo en la 13.15. La 14 lleva los apartados de `normas-jugador.md`. Lo que las decisiones de antes citan como 13.11 está hoy en una de esas.

Decisiones del 26 de diciembre (Akimichi, 14.13): cada punto de Gordura invertido es 1 metro de tamaño, también en el mapa; la Gordura invertida solo se pierde si superan el jutsu; con Chō Bubun Baika, los golpes de una extremidad de más de 5 metros son de Gigante, el cuerpo no; con Bubun Sōsa, dos extremidades suman en el mismo golpe y el jutsu no gasta acción; el Chō Mōdo vuela, y con la Gordura en negativo se pierde 1 de Salud por turno; el Nikudan Sensha rueda en línea recta, como el Tsūga, y quien lo bloquea recibe un segundo impacto con la mitad del daño; empuja 1 metro por punto de Gordura, y 1 como poco, y con Chō Nikudan Sensha deja [MFUEx1] de Lesión. De Claude: rodar sin estar en el Baika gasta 2 acciones (1 con Shintai Kanri), cambiar de parte no se vuelve a pagar, la Gordura suma 1 de Velocidad por punto al rodar y, si lo frenan, vuelve al Baika con la Resistencia que le quedaba.

Decisión del 27 de diciembre (alcance de las armas arrojadas, `tecnicas-academia.md`, de Ivan): el Ataque Arrojadizo llega a [MFUEx10] metros, el doble que antes, para que el kunai dé más juego táctico. De Claude: también el Shuriken Kage Bunshin No Jutsu, que lanza igual; las mejoras de Rango no cambian.

Decisión del 27 de diciembre (enjambres de los Aburame, 14, de Ivan): funcionan como los de los Kamizuru. De Claude: llegan a 20 metros como las abejas, tienen tantos como su Tenketsu y [MDESx1] es cuántos mandan a la vez, y crear otro gasta la regeneración de ese turno. De Ivan: cada enjambre que impacta quita 2 de visión en vez de hacer daño, no son armas de Bukijutsu, y Kikaichū No Tate protege solo hasta que se apaga, y únicamente de los golpes que entran sin defensa. Kikaichū No Hōi, de Ivan: los enjambres pegados solo se quitan con ataques de área que hagan daño o con una comparativa y 1 acción; salir del Rango solo sirve antes de que lleguen. De Claude: la comparativa es Fuerza contra Control de Chakra y los sacudidos vuelven vivos; los pegados cuentan entre los que maneja a la vez, y cada técnica con enjambres lleva un solo Bloqueo.

Decisión del 27 de diciembre (trampas de insectos de los Aburame, 13.12, de Ivan): Jumon No Kikai solo se usa en trampas, 45 al ponerlos y 35 al activarla, y se meten en una trampa ya puesta con 1 acción; los enjambres propios de Kikai Hyouji van gratis al ponerla; con Jumon No Kansatsu sigue a quien esté en su zona como un Ninken su rastro, menos cuál es el verdadero entre los clones; el Insecto Explorador, al volver, deja a la vista todo lo escondido en su zona; la Reina se le pone a un rival tocándole, con una tirada de Sigilo, y los enjambres van detrás de ella; el Explorador dentro del cuerpo se paga una vez. Yūdō Mushi: los enjambres esquivan o bloquean con las acciones y el movimiento de su dueño. De Claude: Kogeki Mushi se paga igual, 25 al ponerlos y 15 cada turno que sigan atacando; los insectos no pican a su dueño, sí a sus compañeros; la bajada sube con la Infección; los activadores vigilan [MCCKx1] metros.

Decisión del 27 de diciembre (Fukumimizu No Tsubo de los Aburame, 13.12, de Ivan): las razas nuevas son una lista con efecto propio, Venenosos, Chupadores y Pegajosos, con 1 de Infección, 5 de Chakra o 1 de Velocidad por enjambre. De Claude: la raza se elige la primera vez que se usa la vasija en cada combate, la de la misma raza repone sola los muertos y al cambiar vuelven los que estaban pegados. La vasija es un objeto que se lleva desde que se aprende y ocupa espacio (de Ivan); de Claude: mediano, en Herramientas, entra aunque no quepa y perderla deja sin la especialidad.

Decisión del 27 de diciembre (Rinkaichū de los Aburame, 13.12, de Ivan): se eligen en cada combate; entran con cada golpe de Taijutsu que llega o tocando con 1 acción; hacen un Sangrado nuevo por turno, lleve los que lleve; mueren con un ataque de su propio bando que hiera y que ya exista; crear uno cuesta 1 de Salud; da igual la distancia; con el Hōi activo, Sangrado en el brazo y Lesión en la pierna cada turno; no pasan de un enemigo a otro. De Claude: el toque llega a 2 metros, no quitan visión y no valen para Tate, Yūdō Mushi ni Kikai Hyouji.

Decisión del 27 de diciembre (Akimichi, 14.13, de Ivan): Kuishinbō y Sokuseki cuestan lo que pone su ficha, 10 de Chakra al usarlas; la píldora da solo especialidades del clan, y la Resistencia de comer dura hasta que se gasta. De Claude: Sokuseki solo los cobra al comer sin esperar el cooldown, comer lleno dobla el Chakra también si ya se había regenerado ese turno y, al acabar la píldora, se acaba lo que se mantenía con su especialidad.

Fechas de las decisiones de Ivan que antes iban dentro del texto de la guía de combate y de las secciones 13 y 14: **26 de diciembre:** 13.1 (Moverse y los ataques), 13.4 (1 acción), 13.6 (Quien se mueve oculto / Meterse en el humo), 13.8 (Rango / Se acaba solo), 13.11 (Moverse), 13.14 (En cadena / Pegar un sello explosivo a alguien / Cortar un hilo o anular un sello), 14.3 (Sangrado), 14.13 (Un Terumi con el Dominio De), 14.14 (Tiene su propia Vida, el 20); **25 de diciembre:** guía (Iniciativa / Cada respuesta en combate), 13.1 (un turno son 3 segundos / 3 acciones por turno / Sellos y manos / Brazos y piernas inutilizados), 13.4 (desde el segundo 1 y solo el turno en que se activa / El Bloqueo / Técnicas que interrumpen / Jutsus de 2 segundos o más de preparación), 13.5 (Es una mecánica opcional cuerpo a / Lo resuelve el motor con), 13.6 (Golpe que no se ve venir), 13.7 (Para proteger a otro), 13.8 (Ilusiones / Atrapado en el Kagemane), 13.12 (Emboscada), 13.14 (Sello explosivo suelto), 14.4 (Inmovilización [X]), 14.11 (Desarme»: el rival pierde el arma), 14.14 (Perderlos de vista / Transformado); **24 de diciembre:** 13.4 (El Bloqueo / Golpe Rápido contra un jutsu / Golpe Fuerte), 13.6 (Golpe que no se ve venir), 13.11 (Luz del fuego / Caídas / Lanzan hacia arriba), 13.15 (Agujeros, grietas y cráteres / Barro / Lava / Aceite que arde / Agua y fuego / Bajo tierra y a ras de suelo / Polvo del Shinshoku / Suelo de hielo), 14.4 (Congelado, dormido, sordo, en silencio y ciego / Parálisis / Cayendo / Aturdido / Concentrado), 14.7 (Estados que se anulan), 14.8 (Niebla clara y densa), 14.14 (Clones sólidos / Despistan / Pasa por el original / Al desaparecer, un Kage Bunshin / Zanzo Bunshin y Gōsuto Daibu / Mizukagami / Bunretsu / Sanpō Fūin / Ninken); **23 de diciembre:** 13.11 (Luz del fuego), 13.14 (Hilo metálico / Soltar el hilo / Recoger), 13.15 (Jutsus de terreno / Muros / Cúpulas / Los ataques de quien la hizo / Columna del Ganchūrō / Colina del Tsuchi No Oka / Arena / Satetsu de los Jiki / Por tamaño / Medidas / Gran ola del Kaihō Suishō / Medidas de la ola / Medidas de los dragones / Esfera y cárcel de agua / Raiton en el agua / Vuelo / Ventajas al volar), 14.6 (Ilusiones, miedo y Confusión), 14.8 (Tormenta de arena / Niebla de Kiri); **22 de diciembre:** guía (Crítico / Hide (13.6), de los dos lados / Lo que el jugador elige en las ventanas), 13.1 (3 acciones por turno / 3 acciones de movimiento por turno / Una técnica como defensa / Crítico), 13.6 (Hide de un NPC / Crítico), 13.11 (Sombras / Moverse / Trepar, rodear y subirse), 13.12 (Hilo tendido), 13.13 (Las sombras Nara tienen que llegar / Metros que solo dice el texto / Se apunta a un punto / Final de la trayectoria / Cubrir un sitio / Varios proyectiles a la vez / Un golpe cuerpo a cuerpo), 13.14 (Atar / Herramientas preparadas / Ceniza de los Sarutobi), 14.6 (Técnicas que mandan en el cuerpo o la mente), 14.9 (Clima de los Otenki), 14.11 (Bonos de escena / Materiales de Dōka / Más técnicas de clanes de NPC), 14.14 (Seres creados por técnicas de clan); **21 de diciembre:** 14.9 (Empuje [X]); **20 de diciembre:** 13.5 (Distancia), 13.6 (De frente o por la espalda), 13.11 (Escenario), 13.13 (Una técnica con Radio sale del), 14.11 (Daño con condición que aplica el / Voluntad de Fuego); **19 de diciembre:** 13.11 (Quieto), 13.13 (Enkaku Enshū No Jin), 14.14 (Los clones ilusorios del Bunshin No); **18 de diciembre:** guía (Aliados / Hide (13.6), de los dos lados), 13.1 (3 acciones por turno / estado del combate), 13.4 (Postura Defensiva), 14.8 (Reducción de Visión [X] / La escena también la pone / Todos los dōjutsu ven el chakra / De noche tampoco pierden visión el / Byakugan), 14.10 (Reflejos), 14.11 (cada una / Bonos de escena), 14.13 (Medidores de clan / Las píldoras Akimichi), 14.14 (Clones); **17 de diciembre:** 14.10 (Arrojadiza), 14.11 (Por unidades / cada una); **16 de diciembre:** 14.8 (Reducción de Visión [X]), 14.11 (Daño o Resistencia», «Daño/Resistencia» / Henjinshiki y Ressōshiki), 14.13 (Medidores de clan); **15 de diciembre:** 14.11 (Contraataques / Con una técnica activa); **14 de diciembre:** 14.11 (Daño con condición que aplica el / Por unidades); **13 de diciembre:** 13.1 (3 turnos), 13.3 (Sin Chakra suficiente), 13.10 (Recuperación / Heridas), 14.3 (Infección), 14.11 (Mejoras propias); **12 de diciembre:** 13.6 (Acción sigilosa y búsqueda).

Decisión del 25 de diciembre (interrumpir, 13.4, de Ivan): «interrumpe» significa lo mismo en todas las técnicas, y los jutsus de 2 segundos o más de preparación se pueden cortar. Nanoshibari sujeta (Fuerza contra Control de Chakra); Heddo Batto corta las mantenidas de nivel 2 o menos; en Ni-Iryō (3 turnos) y Reizā Sākasu (1 turno) quien ataca elige brazo o pierna. Decisiones de Claude: Maki No Uzu atrapa 1 turno; los 5 rayos de Reizā Sākasu se reparten entre los rivales a los que llega, y con más de uno queda paralizado del todo; las alas de Hōyō No Suzaku se cortan con cualquier golpe que quite Vida.

Decisión del 25 de diciembre (sellos y brazos, 13.1, de Ivan): los sellos van en la misma acción que el jutsu y necesitan los dos brazos; quien inutiliza una extremidad elige cuál; la amputación de Mimesis es para siempre; las dos de Dōka duran 2 turnos. Decisiones de Claude: Mimesis suma la Lesión de lanzar por la boca y todo el empuje; si no llega a 30, el jutsu sale normal.

Decisión del 25 de diciembre (Choque, 13.1, 13.4 y 13.7, de Ivan): Choque es una técnica en sí, no lo que pasa cuando dos jutsus se encuentran; se lanza antes del ninjutsu que va a chocar, o que se cree que va a chocar, y gasta su propia acción. Decisiones de Claude: basta con que lo lleve uno de los dos; reforzar gasta otra acción y suma solo el Daño de las mejoras; el jugador contesta en su mensaje siguiente; el Golpe Rápido fuera de alcance no hace nada.

Decisión del 25 de diciembre (armas, 14, 15.1 y 15.4, de Ivan): empuñar y arrojar cuestan 0 de Chakra; solo se arrojan las armas arrojadizas y las flechas; quien es desarmado gasta 1 acción en volver a empuñar; las armas que crean las técnicas se usan en el Ataque Empuñado mientras sigan activas; el motor aplica las reglas de armas, Chakura Tō, choques en el aire, Botiquín y analgésicos.

Decisión del 25 de diciembre (clones que se pierden de vista, 14, de Ivan): si el original y sus clones entran en el humo o en algo que no deja ver, los clones que ya se habían delatado vuelven a despistar.

Decisión del 25 de diciembre (Ninken y Kaiten, 13.11 y 14, de Ivan): el Ninken transformado despista como un clon sólido. El Jūken refuerza el Hakkeshō Kaiten: suma su [MDESx1] a la Resistencia, con sus mejoras de nivel de efecto, y cada punto de visión lo alarga 1 segundo; con 3 o más, dura también el turno siguiente.

Decisión del 24 de diciembre (técnicas que no encajaban, segunda parte, y Ninken, 13.11 y 14, de Ivan): el motor aplica doce grupos de técnicas que no hacían lo que dice su texto: daños que faltaban, armaduras mantenidas, barreras y gases en el mapa, quemaduras, penalizaciones, daño que viene después, saltos a otro sitio, el día y la noche de Hiru To Yoru, los seres de Kusari Hebi, Senshi No Neko, Chiouken y Ōkami No Mure, y el daño compartido de Būdo Ūsureddo. Lo que rompe armaduras gasta las que lleve puestas el rival. Fukasaku y Shima usan sus acciones y su Chakra. El Ninken tiene ficha propia desde que se crea la del Inuzuka y lucha a su lado.

Decisión del 23 de diciembre (arena, 13.11 y 14, de Ivan): la arena es un terreno del mapa; Suna y su desierto la tienen siempre en el suelo y en otros sitios hay zonas. Frena una cuarta parte a quien no es de Suna, el fuego dura allí un turno y los jutsus de arena ganan 5 de Control de Chakra. La tormenta de arena solo se da en Suna; en Kiri hay niebla por defecto, que no afecta a los de Kiri. El motor cuenta las Unidades de Satetsu de los Jiki y lleva sus prisiones, muros y cúpulas.

Decisión del 25 de diciembre (sellos sueltos, 13.11, de Ivan): un sello explosivo no se lanza si no va unido a algo; suelto, solo se coloca. Decisiones de Claude: se coloca con Uso De Herramientas, 1 acción, a 2 metros o menos, y se detona o se recoge como un arma clavada con sello; las demás herramientas tampoco se arrojan solas, menos la bomba de humo.

Decisión del 26 de diciembre (meterse en el humo, 13.6, de Ivan): meterse en el humo o en la niebla densa da una tirada de Sigilo sin gastar acción; si no lo descubren, solo pueden apuntarle a donde lo vieron por última vez. De Claude: vale también si la nube le cae encima y para lo que ya le habían lanzado y le llega en un segundo posterior; como al cubrirse, lo del segundo en que entra le alcanza, y la nube tapa desde el siguiente al que se lanza; al salir se le ve, y atacar desde dentro no es un golpe sigiloso.

Decisión del 26 de diciembre (Chakra de los clones, 14, de Ivan): los clones sólidos llevan el 80 % del Chakra de su dueño; la Vida sigue en el 20 %. De Claude: es el 80 % del Chakra máximo; si la técnica dice otra cosa, manda la técnica, y la copia de Mizukagami y el Ninken no cambian.

Decisión del 26 de diciembre (sellos explosivos, `objetos.md`, de Ivan): cada sello hace [CCKx0,75] de Daño en vez de [CCKx1]; la Lesión y el Radio no cambian. Vale atado, clavado, colocado, en trampas y con la Kunai Granada, y para el sello que lleva cada ave de Tori Bakuha. Kyuuzou (Ichigi) sigue con el [CCK/2] de su Efecto.

Decisión del 26 de diciembre (Rango del Kagemane, 13.8, de Ivan): si la sombra necesita más Rango del que tiene, suelta al atrapado. De Claude: se mira al acabar cada segundo y al cerrar el turno, también si lo que cambia son las sombras; el Kōrin sigue contando mientras la sombra toque alguna del mapa; vale para el Kuro Kagemane y los clones.

Decisión del 26 de diciembre (sellos en cadena, 13.11, de Ivan): si estalla un sello y hay más a su alcance, también estallan. De Claude: en cadena y sean de quien sean; los del mismo sitio suman en un solo golpe sin crecer en Radio, cada sello hace el daño de quien lo puso y valen también los de trampas, armas clavadas y los puestos ese turno.

Decisión del 26 de diciembre (pegar sellos, 13.11, de Ivan): un sello explosivo se le puede pegar a una persona a 2 metros o menos y va con ella; 1 acción pegar cada sello, salvo que la técnica de Bukijutsu diga lo contrario. De Claude: el rival puede esquivar que se lo peguen, bloquear no lo evita, no puede esquivar la explosión del que lleva pegado y se lo quita con 1 acción; a los del propio bando y a quien está inconsciente se les pega sin más.

Decisión del 26 de diciembre (Kagemane sin nadie, 13.8, de Ivan): cuando se suelta el último atrapado, se acaba solo. De Claude: no mientras el Kage Nui esté activo, con Kageshibari aguanta un turno más, se van con él las manos de sombra y, si no ha llegado a atrapar a nadie, sigue extendido.

Decisión del 26 de diciembre (cubrirse, 13.1, de Ivan): a quien se pone detrás de algo en el mismo segundo en que le disparan, el disparo le alcanza antes de cubrirse.

Decisión del 26 de diciembre (moverse en cada segundo, 13.11, de Ivan): en las ventanas del turno, el jugador elige en el mapa un destino por cada segundo, aunque no haya escrito que se mueve, y puede dejar segundos quieto. Se elige todo antes de enviar el mensaje. En esas ventanas no se añaden acciones: solo cuentan las que ha escrito. De Claude: en el segundo en que se gasta movimiento en esquivar o bloquear no se puede además andar; los clones y los Ninken que ya están en el mapa se mueven en las mismas ventanas.

Decisión del 26 de diciembre (examen de la academia, 4.1, de Ivan): la misión de academia es el examen de graduación y a la vez el tutorial, contra un muñeco de paja que lanza kunais y con trampas preparadas. Claude sensei guía con frases fijas, sin IA; la IA solo cuenta la parte narrada, y si el jugador no hace lo que el sensei pide, se lo repite. El muñeco empieza lejos y lo primero es acercarse (de Ivan). De Claude: los demás pasos y su orden, los 12 m del principio, los 4 m del resto de la lección y los 10 del examen, los números del muñeco, las dos trampas, los kunais prestados, poder saltarse la lección, la nota de 0 a 5 y que el sensei pare el examen a media Vida.

Decisión del 26 de diciembre (Postura Defensiva, 13.4, de Ivan): deja de gastar 2 acciones. Gasta 1, como las demás técnicas; el resto no cambia.

Decisión del 26 de diciembre (cortar hilos y anular sellos, 13.11, de Ivan): un kunai apuntado a un hilo lo inutiliza y a un sello explosivo hace que no explote; en vuelo, solo se desvía y el sello queda listo. De Claude: vale cualquier arma arrojadiza, de una en una; hay que haber descubierto el hilo o la trampa; ocurre al acabar su segundo; el sello de una trampa también se anula. Además, una detonación sale en el segundo de la acción que gasta, no siempre en el 1.

Decisión del 26 de diciembre (desviar un arma con otra, de Ivan): quien declara antes puede avisar, al arrojar un arma, de que con ella desvía la que le lancen en ese segundo. De Claude: solo desvía una que le llegaría a él y que ve venir, y en Postura Defensiva se desvía antes de esquivar o bloquear. Un arma con sello explosivo desviada cae con su sello sin estallar, y su dueño lo detona desde el turno siguiente (Ivan).

Decisión del 26 de diciembre (Kawamawari, 13.4): el contraataque sigiloso que dice su texto lo aplica el motor. De Claude: el mismo instante es el mismo segundo, solo cuenta contra quien le atacaba y también vale si esquiva la Postura Defensiva.

Decisión del 26 de diciembre (Sangrado, 14, de Ivan): cada Sangrado quita al recibirlo 1 de Salud más que el anterior. De Claude: cuentan los que siguen abiertos, también los de antes del combate, los medios y los críticos; el medio y el crítico quitan lo mismo que antes por turno; cada punto de Salud perdido se sigue llevando uno de Infección.

Decisión del 26 de diciembre (moverse oculto, 13.6, de Ivan): si no descubren a quien se oculta, no saben dónde apuntarle; a ciegas, un Taijutsu le da si está al alcance, y puede defenderse. De Claude, propuesto a Ivan y sin objeción: se apunta al último sitio donde lo vieron, sombras y genjutsus no pueden ir contra él, y sigue oculto hasta que lo descubren o ataca, con otra tirada para moverse. Decisiones de Claude: que le den o tenga que defenderse también lo delata; vale contra los rivales con el mismo Sigilo o menos que el que tira; lo lanzado antes de ocultarse se resuelve como siempre.

Decisión del 25 de diciembre (Kagemane, 13.8, de Ivan): el atrapado solo imita al Nara, con el gesto visto de frente, y el terreno puede impedirle copiar un paso o una esquiva; con un arma en la mano, la lanza cuando el Nara lanza la suya. De Claude: copiar no gasta nada, recorre los mismos metros aunque sea más lento, no pasa a menos de 1 m de nadie, cae en los agujeros, no copia jutsus, con el Kawamawari el atrapado también se libra, y el Kuro Kagemane funciona igual.

Decisión del 25 de diciembre (golpe que no se ve venir, 13.6, de Ivan): no se puede esquivar, bloquear, chocar ni desviar, tampoco en Postura Defensiva. Sustituye a la resta de Esquiva del 18 de diciembre. De Claude: el Kawarimi tampoco vale, y Mugen Hanshoku sigue dejando esquivar porque lo dice su texto.

Decisión del 26 de diciembre (Ninken, 14.14, de Ivan): su Velocidad es la del Inuzuka más su [MDESx1], sin el −3, para que sea más rápido que él, como dice `objetos.md`. Las acciones de cada tamaño se suman al crecer, y su tamaño se calcula con la Destreza más el [MDESx1]. Cada Taijutsu suyo que hace daño añade el [MDESx1] del Inuzuka de Sangrado. El Shikyaku No Jutsu da al Inuzuka esa misma Velocidad y ese mismo Sangrado, aunque no lleve mejoras; a cuatro patas no entabla Taijutsu, pero un golpe no lo desestabiliza. Con Kirisaku No Inuzuka, cambiar de postura gasta 1 acción y solo se paga el Chakra de las mejoras. Para Sōtōrō hay que transformar antes al Ninken, con su acción y su Chakra. El bono de daño de Sōtōrō va a los Taijutsu, no al Gatsūga; el lobo no usa Bukijutsu ni entabla Taijutsu, y un golpe no lo desestabiliza. En Yoshi No Ko, el bono de Velocidad se suma a la del Inuzuka: [MDESx1] con un Ninken mediano y [MDESx2] con uno grande; las «mejoras ofensivas del Ninken» son su Sangrado, que se suma al del Shikyaku; eso y el Daño van solo a los Taijutsu, no a las armas empuñadas. Unido, el Ninken conserva su acción. El rastro ya no da desventaja en una tirada: oler gasta la acción del Ninken y queda listo 2 segundos después; mientras lo sigue, distingue al verdadero de sus clones, lo ve en humo, en niebla y de noche, y al Sigilo del rastreado no se le aplica ningún modificador. Para tener la muestra basta con acercarse a 2 m. En Ōkami No Alfa, la mejora sale de una lista (Velocidad, Sangrado, Rastreo, Mandíbula y Aguante) y el jugador le pone nombre y descripción; ya no la aprueba Claude; le sirve al Alfa y, unidos en Yoshi No Ko, también al Inuzuka. El efecto de Ninken Ikusei es cuántos Ninken lleva a la vez, no su tamaño. En Shuryō Mark, una sola acción del Ninken marca a todos los que estén en el radio, y la marca vale como rastro; su Daño va a los ataques del Ninken y a los que hacen juntos, contra todos los marcados a la vez. En vez de la ventaja contra disfraces, [MDESx1] para descubrir a quien ya conoce cuando se esconde. El Tsūga avanza cada turno todo lo que corre en él. Mantener el Tsūga deja embestir cada turno por 1 acción y el Chakra del turno. Separar la trayectoria del Ninken de la del Inuzuka es solo de Sōretsu Gatsūga. El Tsūga rompe las armas, los jutsus y los muros a los que gana en Daño y sigue con lo que le sobra; si pierde, se para ahí. Su «Nivel de Sangrado» es todo el que tengan los que embisten: mejoras, colmillos, garras y formas; suma al Daño y además hace sangrar. Fundidos en Sōtōrō siempre hacen Gatsūga y cuesta como un Tsūga: 25 de Chakra y 15 por turno. Enshō Tsūga, por su texto: el Ninken lo inicia con lo suyo y otro Ninken puede unirse y paga lo suyo. El Gatsūga se paga a medias, «cada uno lo suyo»; para eso el Ninken pasa del 20 % al 80 % del Chakra del Inuzuka y al 50 % de su Vida. Garōga Kaidō, por su texto: el radio va a cada lado de la línea, y el tercero también paga lo suyo. Con Sōretsu a la vez: separados, sin límite de Ninken y con 2 m de área cada línea; juntos por una sola, tres.

Decisión del 26 de diciembre (Mimesis y Naizai Rensei, 14, de Ivan): Mimesis no se puede usar sin las 3 fuentes de agua que pide, y Naizai Rensei gasta esas mismas fuentes para hacer más daño y cubrir el agua que pida un jutsu. Son las que el Terumi crea dentro de su cuerpo, no las del mapa. Sustituye a «una vez por combate». De Claude: lleva [MCCKx1], empieza el combate con todas y, si Mimesis no llega a la Lesión extrema, no las gasta; las de Naizai Rensei se suman al agua del mapa; el Dominio De La Forma Del Agua suma su Lesión a los ninjutsus que hacen daño y salen por la boca, cobra sus 5 de Chakra en cada uno y sus fuentes también cubren el agua que pidan.

Decisión del 25 de diciembre (combate segundo a segundo, 13.1, 13.4 y 14, de Ivan): un turno son 3 segundos con 1 acción y 1 de movimiento cada uno. Todos tiran iniciativa y declaran de menos a más; después se resuelve el segundo 1, el 2 y el 3. Lo que llega en el mismo segundo se para con una sola defensa. La Postura Defensiva gasta 2 acciones, dura el turno en que se activa y esquiva o bloquea sola. Inmovilizado se pierde el movimiento, no las acciones, salvo que la técnica diga otra cosa. Sustituye a lo decidido el 18 y el 19 sobre el orden del turno y la Postura. De Claude: los empates, que en cada segundo primero se mueva cada uno, que lo cortado se pierda con su acción y su Chakra, y que la Postura pague la Esquiva y el Bloqueo que activa.

Decisión del 25 de diciembre (ilusiones, 13.8 y 14, de Ivan): un genjutsu no se esquiva, bloquea ni choca; se resiste con dado, 1d20 + Control de Chakra contra 1d20 + Inteligencia, y el motor repite la tirada cada turno con 10 más por turno dentro. Los controles físicos y mentales siguen sin dado y con una acción. De Claude: el 20 suma 5, lo que no se va al salir, los +10 del Hoshi Kai y que las instantáneas que dejan quieto duren ese turno y el siguiente.

Decisión del 24 de diciembre (combate, 13.1 a 13.8, de Ivan): todo se resuelve en el orden narrado, sin mirar si es cuerpo a cuerpo ni la Velocidad; se entabla a Velocidad/2 metros; lo que no cambia en combate son la Vida y el Chakra máximos; entablar no gasta el Hide; la Postura Defensiva es un estado con icono; un Golpe Rápido cancela el jutsu a distancia de un rival pegado, y un Golpe Fuerte que da hace sigiloso el siguiente ataque contra él. La sección 13 del jugador se ha vuelto a escribir, con una tabla de lo que gasta cada cosa.

Decisión del 24 de diciembre (Parálisis, 14, de Ivan): si la técnica no dice cuánto dura, 1 turno, como la del Raiton. La de una técnica mantenida dura mientras se mantenga; la del lodo (Tsuchi Nurumashi), mientras siga dentro; la de Namida No Umi, 3 turnos, como su Daño por Turno, y la de Kugiri, los turnos que dice su texto.

Decisión del 24 de diciembre (lava, 13.11, de Ivan): la lava es un terreno del mapa, mezcla de fuego y tierra. Quita un 10 % de la Vida y deja Quemadura una vez por turno, alumbra 5 metros, un Suiton hace roca la de un jutsu y los Kazan ganan 5 de Control de Chakra junto a ella. Hielo y lava levantan 1 turno de niebla por turno de contacto. La Montaña Roja de Iwa pasa a ser un campo de lava.

Decisión del 24 de diciembre (aceite, 13.11, de Ivan): el aceite del suelo se prende con un Katon o con la lava, arde 3 turnos y quema más que un fuego normal. El Senpō: Goemon deja un lago que ya sale ardiendo.

Decisión del 24 de diciembre (agujeros, grietas, cráteres y caídas, 13.11 y 14, de Ivan): el suelo puede bajar. Un cráter es una pendiente, un agujero es ancho y poco hondo y una grieta, larga, estrecha y muy honda; los líquidos llenan los agujeros y caen por las grietas. Caer hace 1 de Daño por metro, tras un turno entero en el estado «Cayendo» (1 acción y 0 de movimiento), en el que vale una técnica: volar, quitar el daño o levantar debajo algo sólido; si aún no ha llegado abajo, en el siguiente agarrarse a la pared gasta 1 de movimiento. Sustituye a «sin daño por caída» y vuelven Mōmoku, Shichishou, Aterrizaje de acero, Aterrizaje seguro y Caída suave como eran. Iwa y Kumo tienen lugares nuevos con montañas, barrancos y hielo (`lore` 8.7).

Decisión del 24 de diciembre (niebla clara, agua y fuego, 13.11 y 14, de Ivan): la niebla natural de Kiri y la que levantan el agua y el fuego son claras (Reducción de Visión 5); la del hielo con la lava, la de los jutsus y el humo siguen densas (10). El agua apaga el suelo ardiendo donde lo toca y deja niebla clara en la zona donde se tocan, con su forma, y 2,5 metros más allá (con el hielo y la lava, igual y 5 metros). Un Katon contra un Suiton sigue siendo un choque.

Decisión del 24 de diciembre (técnicas que no encajaban, 10.1, 11, 13.11 y 14, de Ivan): Shinshoku hace su daño desde el nivel 3 y su polvo es humo denso; Tsuya Akari y Futtosui ciegan; Bachi levanta 5 m y Kara Hasamu lanza a 10 m o sostiene la presa; Shihai No Enshuu se corta sin concentración; la lava y el Shakuton descongelan; bajo tierra solo llega lo que mueve el suelo por dentro, y Raiden no alcanza a quien vuela o cae; Zanzo Bunshin y Gōsuto Daibu despistan con su regla; las copias de Mizukagami y Bunretsu luchan; los clones de Bunshin Meisō meditan en el mapa; Sanpō Fūin admite clones de varias técnicas o aliados que hayan aprendido el pacto.

Decisión del 24 de diciembre (los clones despistan, 14, de Ivan): quien ataca a alguien con clones tira cada turno 1d20 + Sigilo contra el Sigilo del original; cada tirada ganada delata a un clon para siempre, y el ataque va al azar contra el original o uno sin delatar, también las ilusiones del Bunshin No Jutsu. El Sharingan siempre los distingue y el Byakugan no. Los clones de un rival no se marcan hasta que se delatan. Si solo se ve a un clon sin delatar, pasa por el original, dentro y fuera del combate. Al desaparecer, un Kage Bunshin deja 1 m de niebla densa un turno.

Decisión del 24 de diciembre (Aturdido, Concentrado y clones, 14, de Ivan): Aturdido deja 1 acción y 1 de movimiento. Cualquiera puede concentrarse en su turno: no usa técnicas ni se mueve y recupera Chakra por cada segundo; lo cortan las técnicas que rompen la concentración, un golpe fuerte y lo que deja sin poder actuar. Cada clon sólido es un luchador más, con el 20 % de la Vida y el Chakra de su dueño, atributos −5, cuerpo −3, una acción y su movimiento; concentrado, gana Chakra para él, y si su técnica dice otra cosa, manda la técnica.

Decisión del 24 de diciembre (Presencia, de Ivan): la Presencia no es una estadística. Las técnicas que la bajaban quitan Visión y las que la subían suman a la tirada para descubrir (13.6). De Morpheo se libra quien tenga más de 35 de Inteligencia.

Decisión del 24 de diciembre (suelo de hielo, 13.11, de Ivan): el hielo congela el agua que toca y deja suelo de hielo, que solo es agua sólida; el fuego y la lava lo derriten. Kōri Shunpō y Shunshin No Kōri valen con cualquier superficie de hielo, y Kōri No Ryōiki hiela todo el suelo del escenario con 5 estructuras, contando las superficies heladas.

Decisión del 23 de diciembre (Takeo Nara, de Ivan): Genin de Konoha con ficha e historia en `personajes-del-mundo.md` 7, a partir de su partida de prueba; sale cuando el narrador quiera, si encaja en la historia del PJ.

Decisión del 23 de diciembre (jutsus de terreno, 13.11, de Ivan): los muros, suelos, llamas y agua que ponen los jutsus están en el mapa y los lleva el motor. Los muros no chocan, tapan desde que se levantan: el ataque les hace daño a ellos. Lo que rompe un muro sigue con el daño que le sobra; un muro sin duración dura hasta que se rompe (el de agua, un turno); el terreno incendiado por el Gōryūka arde 3 turnos; las llamas de Enryūka, 2 metros si no hay área; la fuente pequeña mide 1 metro; el Rocoso solo suma a los jutsus Doton que ya tienen Resistencia (14).

Decisión del 23 de diciembre (hilo metálico, 13.11, de Ivan): el hilo de un arma clavada se suelta donde está su dueño o se lleva encima, sin gastar nada; al ganar, el PJ recupera sus armas clavadas.

Decisión del 23 de diciembre (luz del fuego, 13.11, de Ivan): a oscuras, el fuego alumbra 10 metros, quita la Reducción de Visión de la noche a quien esté en su luz y echa sombras.

Decisión del 23 de diciembre (muros y niebla en el mapa, 13.11, de Ivan): el Senbon Yoroi, el Suijinchū, el Tentogomi y el Bogo están en el mapa como los demás muros y cúpulas; la niebla y el humo que llenan el campo lo cubren entero en el mapa.

Decisión del 23 de diciembre (Raiton en el agua, 13.11, de Ivan): el agua que toca una técnica Raiton queda electrificada un turno y todo el que está en ella, menos quien la lanza, recibe el ataque por separado, como en un área; la zona es solo el agua.

Decisión del 23 de diciembre (esfera y cárcel de agua, 13.11, de Ivan): el Suiatsu No Ori y el Suirō están en el mapa con el dibujo de la cúpula de agua y los lleva el motor.

Decisión del 23 de diciembre (gran ola, 13.11, de Ivan): la ola del Kaihō Suishō es un muro de agua que avanza por el mapa cada turno.

Decisión del 23 de diciembre (dragones del Suiryū No Haha, 13.11): los dragones menores están en el mapa y cada uno ataca por su cuenta cada turno.

Decisión del 23 de diciembre (agua por tamaño, 13.11, de Ivan): el terreno está inundado con 10 metros de radio de agua, en vez de con 10 fuentes; las aguas que se tocan se suman.

Decisión del 23 de diciembre (cúpulas, columnas y colinas, 13.11, de Ivan): las cúpulas de jutsu cierran por todos lados con el usuario dentro, como una cueva pequeña; el Ganchūrō deja una columna más alta y resistente que un árbol y el Tsuchi No Oka, una colina. Sawarabi No Mai suma [MFUEx1] de Resistencia a los jutsus Kaguya y Doton que ya la tienen, y Tsuchi No Bō, [MCCKx1] a los Doton (14).

Decisión del 23 de diciembre (niveles de rama, de Ivan): el nivel 1 de una rama da solo su jutsu; los niveles 2 y 3, cada uno, 2 mejoras y 1 especialidad de esa rama (máximo 4 mejoras y 2 especialidades por rama); el nivel del personaje ya no limita el de las ramas; la especialidad viene al subir la rama, sin misión aparte; se quita la mejora suelta por nivel; la rama de academia elegida empieza a nivel 2, las de clan y elemento a nivel 1 (8.1, 10, 11 y 12). Las fichas de `personajes-del-mundo.md` no cambian.

Decisión del 23 de diciembre (ilusiones y Confusión, 14): al perder la comparativa se sufren los efectos de la ilusión; Pánico y Decaimiento impiden atacar; el motor pone la Confusión de todas las técnicas que la causan. Onitsuki llega a 30 metros, Senritsu: Menor a 20 y Fuka Kanjou a 10.

Decisión del 23 de diciembre (Shishi Dojo, `tecnicas-aldeas.md`): los guerreros resucitados tienen la mitad de los atributos, el cuerpo, la Vida y el Chakra del usuario, 1 acción y 3 de movimiento por turno, y las técnicas de academia de Taijutsu y defensivas.

Revisión del 2 de diciembre: redacción más clara, tercera persona en todo el documento y lo repetido en un solo sitio (Sannin y Kage en 8.4, efectos de las virtudes del Bingo en 7, ventaja elemental en 12, suelo de −10 en 9.3, maestro obligatorio en 11, límite de camino especial en 16). No se quitó ni cambió ninguna norma.

Revisión del 10 de diciembre: la sección 1 pasa a ser la guía de trabajo del narrador, por tareas, con la herramienta de cada una y remisiones a las demás secciones, sin repetir su contenido. Lo que solo hace falta en un momento (empezar una escena, combate, misión de aprendizaje, examen) va detrás en guías sin número que la app añade solo cuando tocan. En las secciones 2 a 18, lo que ya calcula el motor (recompensas, EXP, Ryos iniciales, topes de Bingo, rangos y contador de aprendizaje, Vida y Chakra, combate, efectos al cuerpo, inventario y Tienda) queda en una línea con la remisión al archivo del motor; las tablas completas siguen en `normas-jugador.md`, con la misma numeración. La sección 19 describe la memoria que guarda la app en lugar de los antiguos archivos de partida, y la 15.6, la Tienda automática. No se quitó ni cambió ninguna norma, ni ningún número de sección.

Decisión del 14 de diciembre (motor): resistencias (14): al Veneno y al Sangrado restan al efecto; al daño recibido y contra ninjutsu elemental paran ese daño antes que la Vida; «[X] de Veneno» es Daño por Turno.
Decisión del 14 de diciembre (motor): técnicas por unidades («por Enjambre», «por Clon», «por Senbon») multiplican daño y Chakra por las que se mandan, hasta el máximo de la ficha; el daño repartido se divide entre los blancos (14).

Decisión del 18 de diciembre (motor, turnos): un turno son dos mensajes; las técnicas contra alguien quedan pendientes hasta que el objetivo reacciona; el motor cierra el turno solo en cada respuesta de Claude (ya no hay `fin_de_turno`), termina el combate si un bando cae o huye y, si gana el PJ la iniciativa, contesta «Empiezas tú» sin Claude. El estado del combate va en el panel de la app, no en el chat. Moverse oculto gasta 1 acción; la Postura Defensiva vale desde el turno siguiente al de activarla; Claude lleva también a los aliados (13.1, 13.4, 13.10 y «Guía: combate»).

Decisión del 19 de diciembre (motor, escenario y posiciones, 13.11): al empezar el combate Claude coloca a todos en un plano en metros y pone el terreno con números (obstáculos que cortan la línea, agua, sombras del sol y de los cuerpos, cuevas sin cielo y oscuras); se mueve hasta Velocidad/2 metros por segundo, 3 segundos por turno, a la vez que se actúa; el motor saca la distancia, el Rango de cada técnica (las sombras Nara, hasta la sombra del objetivo; Kōrin desde una sombra), el cuerpo a cuerpo a 2 metros (decisión de Claude), la espalda, el Empuje y el vuelo.

Decisión del 19 de diciembre (motor, trampas y emboscadas, 13.12): las trampas son puntos del escenario con dueño, zona, carga y activación; ponerlas cuesta un turno (2 segundos con Senryaku No Ura), tantas como munición del Kit; saltan al pisarlas (Sigilo de la víctima contra la trampa) o a distancia desde el turno siguiente, y el golpe es inadvertido; los Tetsubishi se clavan cada turno en la zona. En una emboscada no hay iniciativa: el que llega tira Sigilo contra el oculto.

Cambio del 20 de diciembre (documentos): `normas-jugador.md` 13.11 y 14 al día (técnicas de área, Reducción de Daño, Desarme, Daño a Defensas); `resumen-clanes.md` con Tai Atari / Denkou Sekka por variantes; erratas de Radio en `elemento-katon.md` y `tecnicas-npc.md` para que el motor lea el Radio; el motor lee también «Radio Central», «al Impactar», «de Área» y «Radio/Rango».

Decisión del 20 de diciembre (motor, formas raras de Daño, 14): Yasui reduce Daño, Inteligencia y Visión del objetivo 3 turnos (la Percepción es la Visión) y la Reducción de Daño resta a cada golpe que da · la palabra de Tsubun / Fuyashi cambia en ±[MCCKx1] el Daño (y el Rango) de un jutsu ya lanzado y aún sin resolver, propio, aliado o rival, de nivel igual o menor (`sobre` en `usar_tecnica` y `tecnica_npc`) · el Daño a Defensas cuenta también contra técnicas que crean una defensa física o de chakra · Jigokuzuki por dedos como variantes (Yonhon [CCKx1], Sanbon [CCKx1,33] y Daño a Defensas, Nibon [CCKx1,66] y Lesión grave, Ippon [CCKx2] y Daño a Defensas, Busō Kaijo [CCKx2] y Desarme), cada una con su coste; Tai Atari (20 de Chakra, tras 15 m de sprint ese turno, +1/3 de la Velocidad al siguiente golpe blanco) y Denkou Sekka (35 de Chakra, [CCK/2] de Daño y 5 de Empuje) como variantes; Tentai Kage por el motor (la zona va con quien la lanza) y sin la Presencia de Yoru (Ivan: «quítalo»); Sennin Perfecto dobla el Daño del Senjutsu por el motor; Hakkei da la mitad del Daño a quien esté a 3 m del objetivo; las técnicas de área salen del usuario y caen donde dice `centro` (o a su alrededor), y solo alcanzan a quien esté dentro de su Radio, que el mapa enseña (13.11); los pasos intermedios del daño y el turno del Desarme los decidió Claude.

Decisión del 20 de diciembre (motor, Voluntad de Fuego, 14): Hi No Ishi suma [MCCKx1] al Daño y lo resta a cada golpe recibido al defender Konoha (el doble si protege algo); el Keishō lo extiende a los aliados según el rango, también tras la muerte del Sarutobi contra su asesino; el del Kage, narrado.

Decisión del 20 de diciembre (Sigilo de frente o por la espalda, 13.6): el motor suma o resta el Sigilo de las técnicas que dependen de por dónde se ve al que se oculta (Uso De Herramientas, Kaze No Kage, Reikyori Mizudeppō).

Decisión del 20 de diciembre (lugares y entablar, 13.5 y 13.11): biblioteca de lugares de cada aldea (los mismos de aldea para todas y los propios de cada una) y de fuera, en `lore` 8.7, con su terreno en el motor; al narrador, cada turno, el lugar va por su nombre. Entablar Taijutsu mide la distancia al resolver, tras la reacción del otro (Velocidad/2 de quien entabla), y alejarse lo rompe solo.

Decisión del 21 de diciembre (lugares, 13.11): dos lugares más en `lore` 8.7, aprobados por Ivan: Estadio del examen (arena ovalada de la tercera prueba del examen chūnin, en cualquier aldea) y Llanura (fuera de las aldeas, sin terreno).

Decisión del 21 de diciembre (Katsuyu Bunretsu e Iryō Suraggu, aprobada por Ivan): el motor las aplica. Katsuyu Bunretsu da una babosa a cada uno que nombre Claude en `aliados` (si no, a su bando, empezando por el usuario), una por persona y como mucho [MCCKx1]; cada una para [CCK/4] de daño antes que la Vida hasta gastarse, hasta el final del combate. Con babosas repartidas, Iryō Suraggu solo cura a quien lleva una, una vez a cada uno por lanzamiento, y su curación se divide entre los que las llevan, como mínimo entre 4.

Decisión del 21 de diciembre (Hyaku-Biki No Doku Kumo, aprobada por Ivan): el motor la aplica tal como dice su texto. Cubre de veneno lo que toca el invocador (sus armas cortantes, sus garras, su invocación o el arma de un compañero), a 55 de Chakra por cada arma, durante 5 turnos. Cada corte o clavada de lo cubierto que llega al cuerpo da, por cada otro veneno que ya tenga el golpeado (como mucho 3), [MCCKx1] de Daño por Turno de veneno y [MDESx1] de Reducción de Velocidad durante 3 turnos; se renueva, no se suma. Sin otros venenos no hace nada.

Decisión del 21 de diciembre (Ōkami No Mamori, aprobada por Ivan): el motor la aplica. Mientras se mantiene, el lobo resta [CCK/2] al daño del primer golpe que le llega al usuario cada turno; lo que sobra no pasa al siguiente golpe y los efectos del golpe entran igual. El lobo lo trae la técnica: no hace falta tener un lobo invocado.

Decisión del 21 de diciembre (Dankai-1: Ganbari, aprobada por Ivan): el motor la aplica. Mientras se mantiene, cada golpe de arma que recibe el usuario, empuñada o arrojada (kunai, espadas, mazas, senbon, flechas) o de sello explosivo, hace [MCCKx2] menos de daño, más lo de sus mejoras. No resta a los jutsus, aunque lancen proyectiles. Los efectos del golpe entran igual.

Decisión del 21 de diciembre (Abura Shotto, aprobada por Ivan): el motor la aplica. Requiere la invocación a 2 m o menos del usuario. Cada bola cuesta 35 de Chakra (20 del usuario y 15 de la invocación: con una invocación normal paga el usuario los 35; con un jefe, el jefe paga sus 15 y el usuario 20, la lance quien la lance); hasta 3, o 5 con «Bolas extra». Cada bola es un golpe aparte; la que llega se queda pegada sin hacer daño. Cuando un jutsu Katon le llega al cuerpo, todas las bolas estallan: cada una hace [CCK/2] de Daño a quien esté a 1 m o menos del que las lleva (él incluido). Texto cambiado por Ivan: «explotan al entrar en contacto con cualquier jutsu Katon».

Decisión del 21 de diciembre (invocaciones, de Ivan): la invocación normal sale de una técnica del usuario, así que gasta sus acciones y su Chakra. El jefe de invocación tiene su propia Vida, su propio Chakra (el de su ficha) y sus 3 acciones, y lanza con ellos las técnicas de su ficha. El invocador sigue pagando el coste de invocar y el mantenimiento. Cambia lo del 14 de diciembre para los jefes.

Decisión del 21 de diciembre (Chi No Meiyaku / Kuroyuketsu, SPMU302E, aprobada por Ivan): el motor lo aplica. Chi No Meiyaku: mientras se mantiene, cada golpe del usuario o de sus invocaciones que deja Sangrado drena [MCCKx1] de Chakra al golpeado y, si el golpe es del usuario, este recupera la mitad de ese daño como Vida. Kuroyuketsu: solo sangrando, cuesta 100 sin mantenimiento; el turno en que se lanza es de concentración y el sello dura los 2 siguientes; cada golpe suyo que llega a quien ya sangraba le resta [MDESx1] de Fuerza y de Velocidad y le deja el Chakra máximo a la mitad hasta que se cure el Sangrado.
Decisión del 21 de diciembre (Empuje, 14): el Empuje para contra un obstáculo sólido y hace de daño los metros que faltaban (Ivan); empuja también tras romper el Bloqueo y al ganar el choque (Claude).

Decisión del 21 de diciembre (Gamaguchi Shibari, INGA203E, aprobada por Ivan): el motor la aplica. Mientras se mantiene, la carne es una zona de 10 m de radio alrededor de donde la pone (`centro`; si no, donde está el usuario), que el mapa enseña. Al cerrar cada turno, a cada rival dentro le hace [MCCKx1] de Daño y −1 de Velocidad, que se suma mientras siga dentro (si sale, cuenta de cero y recupera esa Velocidad); al cuarto turno seguido queda encerrado: no se mueve ni ataca a nadie, y sale golpeando la carne ([MCCKx40] de Resistencia) con sus ofensivas (`huir_o_respirar` «romper_encierro»). En una cueva nace cerrada y encierra ya a quien esté dentro. Al usuario y a su bando no les afecta.

Decisión del 22 de diciembre (elemento principal): el PJ empieza con el árbol de un elemento, que elige al crear la ficha entre los de la afinidad del clan (sin él, con Incompatibilidad Elemental); los de esa afinidad son los principales. Los 25 clanes con «Todos» pasan a «Ninguno»: sin principales, y eligen el primero entre todos; los Iburi siguen con «Todos, excepto Fuuton». Los principales abren su árbol y las técnicas elementales de la aldea; los demás, solo su árbol (10.2 y 12). El motor aplica los elementos propios de Jiki, Pakura, Hyouji, Jinsoku, Sarutobi e Iburi, y la ventaja de Ippan No Chikara contra el mismo elemento en los choques.

Decisión del 22 de diciembre (críticos, Ivan): un 20 en 1d20 es un crítico, del PJ o de un NPC. Ataques: el golpe que llega al cuerpo tira 1d20 y con un 20 hace +50 % del daño que entra; Enjō Nōryoku ciega con ese mismo dado (13.1). Iniciativa: una acción más en su primer turno (13.1). Sigilo: +5 al resultado, y el 20 del que busca ya no detecta siempre (13.6). Pruebas fuera de combate: lo logra y se narra como algo muy bien hecho (4.5). Las tiradas de inicio de misión (Despistado, Traicionable) no tienen crítico. No es la Intensidad «crítica» de los efectos (14).

Decisión del 22 de diciembre (sombras Nara, Ivan): el Nara puede usar cualquier sombra del mapa para alargarse, y el Rango de la técnica es lo que se estira fuera de las sombras que ya hay, con Kōrin o sin él. Los hilos metálicos echan sombra, que también le vale; el hilo no pierde por eso su [MINTx1] de Sigilo. Decisiones de Claude: la sombra de un hilo mide 10 cm de ancho, con el hilo tendido a 0,3 m del suelo y la mano a 1 m; en el mapa del jugador no sale la de un hilo rival que no ha visto.

Decisión del 22 de diciembre (Kagemane y obstáculos, Ivan): un obstáculo en medio no corta la sombra Nara: si echa sombra (tiene altura y hay sol, o está en una sombra marcada), se une a ella y sigue recto; si no, lo rodea hasta encontrar sombra o seguir, por su lado más corto, y esos metros de más cuentan para el Rango (el rodeo pegado al obstáculo es decisión de Claude).

Decisión del 22 de diciembre (Hide de los NPC, Ivan): Claude solo deja sin narrar lo que un NPC hace con un Hide y supera la tirada de Sigilo (13.6).

Decisión del 22 de diciembre (trepar y subirse a las cosas, Ivan): los obstáculos no se atraviesan; el motor los trepa, contando los metros de subida y bajada, o los rodea, y se puede quedar uno encima o agarrado a la pared; la altura cuenta en las distancias y en la línea de tiro (13.11).

Decisión del 22 de diciembre (Rango del texto, Ivan): el motor aplica los metros que solo están en la descripción de la técnica y cómo apunta: objetivo, proyectiles, área, alrededor del usuario, cono o línea (13.11). Decisiones de Claude: un área cuadrada cuenta como un Radio de la mitad de su lado; si el texto da dos alcances (con mayor dominio o según la forma), vale el mayor; las cargas (YOTS301E, YOTS302E, JINS202E, TAJU203E) solo salen si el rival está a los metros que recorren. Los metros de altura, tamaño o empuje no son Rango. Un cono cuyo texto no dice los grados ni el ancho es de 70° (Ivan).

Decisión del 22 de diciembre (Rangos nuevos, Ivan): las 59 técnicas que se lanzan contra alguien y no decían a qué distancia llegan ya la dicen en su texto. Escala por nivel: cero, 10 metros; 1, 15; 2, 20; 3, 25; 4, 30; 5, 40; cambia solo cuando la técnica lo pide (látigos, cadenas, hilos, cortes, sellados). Kerumi No Baratsuki y Gama Rinsho siguen sin Rango: una alcanza a quien esté en la nube y la otra es un genjutsu. Los conos de aldea también los mide el motor: Shinkūgyoku a nivel 2 (45°), Chidori Senbon (70°) y Karakusa Seiken (60°), los tres a 20 metros.

Decisión del 22 de diciembre (técnicas de aldea, Ivan): el motor aplica cinco formas que el texto no concretaba. Doton: Kage Bunshin a nivel 4 daña al deshacerse a quien destruya el clon a 2 metros o menos. Koukiaru Taiyou a nivel 2 lanza una llamarada gratis por turno durante 3 turnos, contando el del lanzamiento. Jishin a nivel 5 solo daña barreras y muros de técnicas, no a las personas. Kōtei No Ikari hace el daño entero al primero de la línea, la mitad al segundo (desde nivel 4) y nada a los demás. «Inmovilización de 2 segundos» impide moverse y esquivar durante 2 de los 3 segundos del turno siguiente: queda 1 acción de movimiento para eso (13.1). Bloquear y atacar no cambian.

Decisión del 22 de diciembre (salamandra, tortuga y mono, aprobada por Ivan): el motor las aplica.

Decisión del 22 de diciembre (sapos y serpientes, aprobada por Ivan): el motor aplica cinco técnicas. Los «N turnos» cuentan enteros los siguientes al golpe.
- Yatai Kuzushi (INGA103E): si el golpe llega al cuerpo, el objetivo queda 2 turnos bajo el sapo, sin moverse ni actuar. Se libra antes si el sapo recibe [MCCKx40] de daño: se le ataca con objetivo «sapo de X».
- Tsuba Haki (INGA201E): cada bola es un golpe y alcanza a quien esté a 5 m de donde cae. `centro` admite un punto por bola, separados por «;»; sin separar, todas al mismo sitio.
- Sanhebi (INSE101E): `variante` Embestida o Mordisco. Contra la embestida, un muro u otra defensa física (también el Bloqueo) aguanta la mitad, y una barrera de chakra, de luz, de viento o de rayo no la para.
- Doku Outsu (INSE202E): el turno en que se lanza solo carga; se puede mover y combatir con Taijutsu o armas, no lanzar otro jutsu. El motor lo dispara al empezar el siguiente, sin gastar acción; quien no pueda actuar entonces lo pierde. A quien ya tenía Sangrado y recibe el impacto lo paraliza el turno siguiente y, si no lo cura una técnica sanadora, muere al acabar el tercero, también el PJ. Si el combate termina antes, el veneno sigue: lo corta una técnica sanadora o un hospital, no un vendaje.
- Sen'Eijashu (INSE303E): `cantidad` de 3 a 5 serpientes, cada una un golpe aparte; mantenerlas cuesta 10 por cada una y, mientras se paguen, vuelven a morder cada turno sin gastar acción (las declara el motor; si no puede actuar, ese turno no muerden). El veneno dura 3 turnos y se renueva, no se suma. En un choque valen la mitad.

Decisión del 22 de diciembre (serpientes y babosas): siete técnicas de `tecnicas-invocaciones.md` por el motor, aprobadas por Ivan. Decisiones de Claude: lo que dura la nube de Jūyōna Kenshutsu, el Rango de Yamata y que los clones de Iryo Kage Bushin esquivados sigan en pie. Una técnica que solo cuesta «N de Chakra por turno» paga ese coste también al lanzarla.

- Hachi Hebi (INSE201E): las ocho muerden cada turno mientras se mantengan, sin gastar acción. En resolver_ataque, `tecnica` «INSE201E:3» manda tres a ese objetivo (sin número, todas las que queden): cuentan como un solo golpe de [MCCKx1] por serpiente. El veneno dura 3 turnos y no se suma. En un choque valen la mitad; las que lo pierden, o la que recibe un ataque (objetivo «serpiente de X»), no vuelven hasta repetir el jutsu.
- Yamata (INSE203E): cada turno, un ataque a cada rival, hasta ocho: mordisco o «INSE203E:embestida». El veneno del mordisco empieza el turno siguiente y dura 3. La serpiente recibe la mitad del daño de su usuario hasta gastar [MCCKx60] de Vida; entonces se deshace. Rango 18 m, lo que mide.
- Iryo Kage Bushin (INBA102E): cada clon ataca una vez por turno, sin gastar acción; al tocar hace [CCKx1] y se deshace, y si lo esquivan sigue en pie. Quien lo destruye de cerca recibe lo mismo. Rango 40 m.
- Sansei Ame (INBA201E): nube hasta a 20 m (`centro`), 3 turnos y 2 más en charcos. Cualquier Katon que la toque la enciende: [CCK/2] a todos los que estén dentro, también aliados, y se gasta.
- Jūyōna Kenshutsu (INBA202E): nube hasta a 30 m y 3 m de alto, durante 3 turnos. Quien respire dentro al cerrar el turno queda envenenado, [MCCKx1] por turno, hasta que lo cure una técnica sanadora; con el 20 % de Vida o menos, inconsciente.
- Fushoku-Sei Suraimu (INBA203E): [CCK/2] al impactar y otra vez al acabar el turno siguiente, salvo que se limpie antes (huir_o_respirar «limpiar_baba») en agua o con un Suiton o un Fuuton de ese turno.
- Mugon No Namekuji (INBA301E): con resistir_control (ilusión); quien cae recibe [MCCKx1] al cerrar cada turno mientras siga en ella y, al salir, pierde [MDESx1] de Velocidad 2 turnos. Rango 30 m.

Cambio del 22 de diciembre (técnicas de NPC): el motor aplica 26 efectos más de `tecnicas-npc.md` con patrones que ya existían (tabla en `packages/motor/src/lecturas-npc.ts`), sin cambiar sus Efectos.

Decisión del 22 de diciembre (ceniza de los Sarutobi, de Ivan): Katon: Haisekishō la aplica el motor como humo con sitio que tapa y que explota después, con un Katon, una explosión o el chasquido (13.11). Sus especialidades Fūjin No Jutsu y Honō No Renkei también las aplica el motor, como variantes.

Decisión del 22 de diciembre (más técnicas de clanes de NPC): Rakanken, Shishi Gekko, Bakuonpa, Nagai Kugi, Suto Rakki, Houshoku Bakemono, Koya Kahi, Tenrou, Butou-Ka, Sousai No Ne, los animales pequeños de tinta y Kakusei Seikaku los aplica el motor (14).

Decisión del 23 de diciembre (Gigante, 14): el motor pone y quita solo el estado Gigante de las técnicas que lo dan y de los jefes de invocación de 3 m o más; al moverse, un Gigante destruye los árboles y las rocas que se interponen.

Decisión del 23 de diciembre (vuelo, 13.11): volar es un efecto positivo, «Volando», que dan todas las técnicas que hacen volar; quien vuela pasa por encima de obstáculos, hilos y trampas, y también los jutsus hechos de criaturas que vuelan; los proyectiles corrientes se paran en los obstáculos (decisión de Claude).

Decisión del 22 de diciembre (once técnicas raras de clanes de NPC): petrificaciones, control mental, extremidades incapaces, seres creados, Youkai, Kai Denpa, Koshi Tandan, Niji Shutsugen y Saibou Haishutsu los aplica el motor (14).

Decisión del 22 de diciembre (mecánicas de NPC, Ivan): los agarres de NPC usan la comparativa de su texto; coste extra de Chakra; Nekomata Mode da Vida y Chakra por golpe; materiales de Dōka y clima de los Otenki (14). Lo que se pueda aplicar en el motor no se deja narrado: clima extremo y bruma, daño ambiental −15 de Dōka y los efectos de material que faltaban.

- Transformaciones mantenidas: Neko Iki y sus espíritus, Nekomata Mode, Bai Shuzen y las dos primeras Senninka suben sus estadísticas y su daño; Shachihoko y Senninka (Completo) restan [MCCKx1] a cada golpe recibido (manda la línea de Efecto).
- Con varias formas, `variante`: Hakurai / Amane Dachi (impacto directo, distancia, patada, cuchilla de chakra), Juudan (Normal, Más poder), Tsukamu / Zan, Bogo (Poder 1 a 3) y Nanairo Bogyo (Nivel 2 a 5). Cada una con su coste.
- «N de Kujaku» cuesta ese mismo Chakra. «Inmovilización de 1 turno» en Sumi Nagashi y Shinteki Keimusho son 3 segundos del turno siguiente (13.8).
- El altar de Niji Saidan da su bono al Hyōton hasta el final del combate y deja el terreno con nieve.

Decisión del 22 de diciembre (Koujin y Yukigakure, aprobada por Ivan): dos técnicas de `tecnicas-npc.md` por el motor. Decisiones de Claude: que el reflejo dure hasta el final del turno y que un Suiton, o la lluvia al parar, dejen húmedo todo el campo hasta el final del combate.

- Koujin (DOKA103E): se lanza con el material en `variante` (Kami, Moku, Sekkai, Gomu, Tetsu o Kongou). Con Gomu, de cada golpe de Taijutsu que le llega hasta el final del turno recibe la mitad y el atacante la otra mitad; no choca con el golpe.
- Control de Nieve (HYOT101B): +5 de Control de Chakra sobre nieve o terreno húmedo (14).
- `tecnica_npc` lanza ya por su ID las técnicas de los clanes de `tecnicas-npc.md`, con las mejoras de su rama. El PJ no puede usarlas.

Decisión del 22 de diciembre (murciélagos, gatos, lobos y oso, aprobada por Ivan): cinco técnicas más de `tecnicas-invocaciones.md` por el motor. Decisiones de Claude: la Vida y el cuerpo del Oso Fantasma, que el veneno de los gatos dure mientras se está atrapado y que esos gatos lo suelten si cae quien los llamó.

- Yogyuu (INMU102E): cada turno todos los murciélagos que quedan pueden intentar morder, uno a uno; en cuanto uno lo consigue ([CCK/4]), desaparece y los demás esperan al turno siguiente, por cada rival (Ivan). Una sola llamada a resolver_ataque por rival hace todos los intentos, con la misma defensa mientras pueda pagarla; «INMU102E:N», solo N. El que no muerde sigue vivo; un golpe elimina a uno (objetivo «murciélago de X»). 3 turnos, Rango 20 m.
- Kyūketsu Kōmori (INMU203E): [CCK/2]; el invocador recupera la mitad de la Vida que pierde el objetivo. Rango 25 m.
- Ninpō: Shuryō (INGT103E): trampa de 2,5 m de radio, hasta a 30 m (`centro`), que salta al pisarla si no se ve (Sigilo, como las demás). [CCK/2] y, si llega al cuerpo, inmovilizado y [MCCKx1] por turno. Para soltarse, resistir_control con liberandose: su Fuerza, igual o mayor que el Control de Chakra del usuario −10, que sube 10 por cada turno atrapado.
- Magen: Jinrō (INLO203E): con resistir_control (ilusión); quien cae pierde [CCKx1] de Vida y [CCK/2] de Chakra. Rango 40 m.
- Kuma Kutsemono (INOS102E): el Oso Fantasma entra como invocación normal, con las acciones del invocador, sin mantenimiento, y la Vida y el cuerpo del oso mediano de su tabla. «atacar» es el zarpazo ([CCK/2] y [MCCKx1] por turno 5 turnos) y «mordisco», [CCKx1], a 2 m. No le afectan genjutsus, Taijutsu ni armas, salvo las que llevan elemento o sello explosivo.

Decisión del 22 de diciembre (motor, acciones y ventanas del turno, de Ivan): 3 acciones por turno y, aparte, 3 de movimiento para moverse, esquivar y bloquear; bloquear gasta una de cada y chocar, 2 acciones desde el 25-12-2026 (Choque y el ninjutsu); para el PJ y los NPC; los cooldowns no cambian; Kawamawari no gasta movimiento salvo contra áreas, donde no vale; quieto por una técnica propia se puede bloquear, no esquivar. La app guía cada turno: una ventana enseña las acciones y el mapa, el jugador manda un mensaje con todo lo que quiere hacer, Haiku lo pasa al formulario del motor sin poner números y una ventana pequeña por cada cosa la resuelve antes de que llegue al narrador. Chocar no es un botón de las ventanas: uno se defiende con una técnica suya, y si es de apuntado o usa herramientas se toca en el mapa hacia dónde va, igual que al atacar. Siempre se apunta a un punto: el proyectil va contra todo el que esté en su línea o la cruce, y quien atraviesa un área en línea recta recibe su daño (13.11). Decisiones de Claude: se gasta por cada ataque del que uno se defiende.

Decisión del 22 de diciembre (turno por fases, de Ivan): primero, una ventana con la situación en la que el jugador declara solo la intención: cómo reacciona, qué técnicas lanza y si se mueve; después, una ventana pequeña por cada cosa que haya que resolver: hacia dónde esquiva, a dónde va, con qué mejoras, variante o armas usa cada técnica (las mejoras cambian su Rango y su Radio) y hacia dónde la apunta. Quien se defiende de un ataque con una técnica no lo esquiva después (13.1).

Decisión del 22 de diciembre (acciones que faltan o sobran, de Ivan): si lo que escribe el jugador no cabe en sus acciones o en su movimiento, se queda fuera lo último que ha escrito; lo que no usa se pierde; la app solo le avisa. Un proyectil lanzado a un sitio vacío lo cubre: espera a ver hacia dónde esquiva el rival (13.11). Decisiones de Claude: de lo último escrito se quita solo lo que gasta lo que falta; un ataque sin respuesta en el mensaje se recibe; un NPC que esquiva dice hacia dónde.

Decisión del 22 de diciembre (Ivan): Shuriken Kage Bunshin solo copia shurikens, no otras armas; el Fūma Shuriken cuenta como shuriken (decisión de Claude).

Decisión del 22 de diciembre (Shunkan Riyō, de Ivan): unir sello explosivo e hilo metálico a la misma arma cuesta 1 acción en vez de 3 y gasta el doble de los dos (13.11).

Decisión del 22 de diciembre (herramientas preparadas, de Ivan): con Kōgu No Ketsugō, la ventana de «Empieza el combate» pregunta al jugador si lleva alguna herramienta preparada y le deja elegir las combinaciones; representa que las preparó antes. Unir sello e hilo a la misma arma en pleno combate cuesta el turno completo, como dice Uso De Herramientas (13.11).

Decisión del 22 de diciembre (herramientas de Bukijutsu, de Ivan): atar cuesta 1 acción; el hilo metálico recupera el arma y ataca a la vuelta; el sello estalla al llegar o queda clavado y se detona después, y su explosión alcanza a todos; las armas clavadas se recogen; el humo de la bomba funciona como la niebla; el hilo tendido hace saltar la trampa si no se ve, si se ve se atraviesa sin que salte, y los aliados lo cruzan sin tirar (13.11 y 13.12). Decisiones de Claude: el hilo tendido mide como mucho [MDESx5]; quien no lo ve se queda parado en él; un proyectil no lo activa; a quien solo le llega la explosión no le toca el daño del arma; quien la provoca y está dentro la recibe sin reacción; un arma con hilo o sello que da a alguien cae a sus pies y se puede seguir usando; la recuperada sigue atada; el Radio de la Kunai Granada solo cuenta cuando suelta las hojas o explota.

Decisión del 22 de diciembre (varios proyectiles, de Ivan): salen en cono; se elige su dirección y se reparten por igual en líneas rectas. Un proyectil se queda en el primero que alcanza y, si lo esquiva, sigue (13.11). Decisiones de Claude: el cono es de 20°, más cerrado que el de las áreas (Ivan lo pidió más cerrado); de lo que se reparte, cada uno recibe la parte de los que le llegan; si son pares y se apunta a un personaje, el cono se gira para que uno vaya a él; las que van solas, se colocan o se disparan de una en una no salen en cono.
- Doku Mizumi (INSA002R) y las demás «−[X] de Velocidad N turnos»: Reducción de Velocidad; «Quemadura» la alarga 1 turno.
- Yūdokuna Tatchi (INSA003R): su Daño va a los golpes y taijutsus y, con «Veneno en armas», a las armas que cortan o clavan.
- Doku Heiki No Sakusei (INSA202E): las armas forjadas (shuriken, kunai o senbon) se usan con `objetos` antes que las del inventario y no gastan munición. Cada una suma su Daño; la que llega al cuerpo deja su veneno por turno 3 turnos y no deja moverse hasta el final del turno siguiente, aunque sí atacar.
- Enjō Nōryoku (INSA203E): suma a la siguiente técnica de veneno, una vez. Si es una nube o lluvia (Doku Mizumi, Doku Bunshin, Doku Ame) y llega, ciega siempre. Si es un arma o un golpe que hace daño, ciega si ese golpe es crítico (13.1), sea del PJ o de un NPC. Cegado: 10 de Reducción de Visión hasta el final del turno siguiente.
- Tsume (INTO002R): Daño a golpes y taijutsus; cada zarpazo que llega quita Velocidad y, con «Poro abierto», hace Sangrado; se renuevan, no se suman.
- Hadae (INTO003R): lo que corta o clava no le hace nada; el resto del daño baja un 25 %, o un 35 % si sus Escamas dan más de [MCCKx5] de Resistencia (30 % y 40 % con «Reducción mayor»).
- Kame Tsufu (INTO202E): un solo golpe con todo su Daño. Kame Hasami (INTO203E): el mordido no puede moverse, pero sí atacar. Kongōnyoi (INMO001R): su Daño va a los golpes empuñados, no a los arrojados.
- El Daño escrito en la línea «Daño:» de una invocación, si es simple y la técnica no se mantiene, también lo aplica el motor. Las mejoras «+[X] de Daño» de las invocaciones suman.

Decisión del 20 de diciembre (mapa del combate, 13.11): el panel de combate enseña el mapa (posiciones, terreno, sombras del sol, tus trampas y las vistas; los rivales ocultos no salen) y el jugador mueve a su PJ tocándolo, dentro de su alcance del turno.

Decisión del 19 de diciembre (motor, técnicas que dejan quieto, 13.11): el motor no deja moverse a quien mantiene una técnica que lo exige ni, el resto del turno, a quien usa una que pide estar quieto; Kakuremino se deshace al moverse.

Decisión del 19 de diciembre (motor, turnos): las cosas pasan en el orden en que se narran; los ataques pendientes se resuelven en ese orden y el defensor reacciona a cada uno en ese orden (13.1 y «Guía: combate»).
Decisión del 18 de diciembre: los cuatro atributos empiezan en 1; en el nivel 1 se reparten 14 puntos y en cada nivel siguiente 15 (8.1), también para los NPC (16). Fichas de `personajes-del-mundo.md` ajustadas: 3 puntos más en un atributo, sin cambiar ningún modificador, y su Vida y Chakra recalculados.
Decisión del 17 de diciembre (motor): en las técnicas que cobran cada una y no dicen «repartido» (Kumo Sōka, Hyakuman Reeza, Hinotama, Kajosatsu, flechas, series), cada una hace todo el Efecto y se esquiva o se bloquea aparte (14).
Decisión del 17 de diciembre (motor): los Tajuken tienen Resistencia a Bukijutsu (antes, a Kenjutsu); cortes y clavadas son los golpes que hacen Sangrado y las técnicas y armas que cortan, clavan o perforan (lista en `packages/motor/src/cortes.ts`); los NPC de clan también tienen las resistencias y los contraataques del jutsu base de su clan, por su apellido o por el ID de su jutsu base en las notas; toda arma es empuñada o arrojada, y cada una dice su Uso en `objetos.md` (14 y 15.1).
Decisión del 17 de diciembre (motor): las técnicas que lanzan proyectiles físicos llevan el rasgo Arrojadiza en su ficha y las barreras contra armas las paran como un arma arrojada, sin dejar pasar sus efectos mientras aguanten; Miko Okage pone Resistencia a Efectos Secundarios y la Vida de los bendecidos no baja de 1 (14).
Decisión del 17 de diciembre (motor): «Resistencia a Aliados» (Miko Okage) es Resistencia al daño para su bando con él, o para quienes diga Claude en `aliados` (14); el Umbral de Ugoki lo compara el motor en `resistir_control`, y la Velocidad del Ugoki solo se pierde mientras se mueve bajo el control (13.8).
Decisión del 17 de diciembre (motor): los enjambres Kamizuru del PJ mueren al perder un choque o al recibir un ataque, no al ser bloqueados ni esquivados (Ivan); Hachimitsu No Kaifuku los regenera (14).
Decisión del 18 de diciembre (motor): los NPC de clan también llevan sus medidores (Gordura, Hidratación, Furor y enjambres, al menos 1) y los gastan al usar técnicas (14).
Decisión del 18 de diciembre (motor): los reflejos (Go-Banme, Gyakuten No Kagami) los aplica el motor, solo con el tipo de ataque que dice cada técnica (14).
Decisión del 18 de diciembre (motor): una ofensiva sigilosa que pasa inadvertida resta la diferencia de las tiradas al potencial de Esquiva del objetivo contra ese golpe; la Reducción de Visión ya no baja la Esquiva, solo la tirada para descubrir (13.6, 14).
Decisión del 18 de diciembre (motor): la escena (momento del día y medio) la marca Claude en el combate y el motor aplica los bonos que dependen de ella (Shoku, Hoshigaki) y la Reducción de Visión de la noche (5) y de la niebla o el humo denso (10), salvo con un dōjutsu que vea a través; las técnicas de niebla y humo la ponen solas (14).
Decisión del 18 de diciembre (motor): las píldoras Akimichi (orden, Gordura, bono, especialidad elegida, Gordura a 0 al acabar e inconsciencia tras la roja) y el amortiguar del Suika No Jutsu con Hidratación los aplica el motor (14).
Decisión del 17 de diciembre (motor): los enjambres (Hachi No Jutsu) y las abejas explosivas (Hachikuton) de los Kamizuru empiezan en 1 y ganan 1 más con cada nivel de su árbol, hasta 4 (14).
Cambio del 16 de diciembre (motor): las técnicas que cobran por abeja, esfera, globo, sol, columna o serie cobran cada una, y `blancos` reparte el daño (14); el Hachikuton de los Kamizuru lo dice en su Efecto.
Cambio del 16 de diciembre (motor): el elemento de una técnica se lee también de su nombre y del jutsu de su rama (14); cuenta para la Resistencia contra ninjutsu elemental y a Katon, la ventaja elemental y los bonos de elemento. El Kuroi Kaminari y el Denki-Mizu (Hyouji) son elementales, sin la debilidad de su elemento.
Cambio del 16 de diciembre (motor): bonos que faltaban: mejoras de varias estadísticas y a aliados, Daño o Resistencia del clan y Resistencia a Katon (14); comparativas propias y bonos al liberarse (13.8); la Velocidad permanente de los Jinsoku, en todos los combates.
Decisión del 16 de diciembre (motor): los compañeros NPC luchan en el bando del PJ (`aliado` en `empezar_combate`), con sus invocaciones.
Decisión del 16 de diciembre (motor): los jefes de invocación no tienen mejoras en sus técnicas propias ni en sus Senpō; el Abrazo de Hebi Hime (mordisco, atrapado y asfixia a los 2 turnos) lo aplica el motor con `invocacion`.
Decisión del 16 de diciembre (motor): «Reducción de Visión [X]» resta X al potencial de Esquiva y al Sigilo con el que se busca (14); Henjinshiki y Ressōshiki, con «Sangrado» o «Lesión» en `variante`, duran hasta que el usuario las desactive o acabe el combate (la manta, además, hasta romperse).
Decisión del 16 de diciembre (motor): medidores de clan en el motor (14): Gordura 20 + [MCCKx1] (solo cuenta la invertida, que se gasta), Hidratación = Tenketsu, Furor de los Senritsu y Bis; los dos primeros con `cantidad`.
Decisión del 16 de diciembre (motor): «en modo Sotoro / Santoro» son variantes (`variante`); «Velocidad y Sangrado/Empuje», X a los dos; «Daño o Resistencia» y «Daño/Resistencia» van al Daño si la técnica daña y a la Resistencia si crea o defiende; «Daño y Resistencia», a los dos (14).
Decisión del 15 de diciembre (motor): lo que vale «(con X)» solo cuenta si el usuario mantiene X (patrón 14, Raiton Chakura Mōdo) y «Daño extra al combinar con Katon» suma al siguiente Katon de quien lo combina ese turno (14).
Decisión del 15 de diciembre (motor): contraataques (14, patrón 13): «Daño (Contraataque)», «al Contraatacar», «al Atacante Cuerpo a Cuerpo» y «por Veneno al Agresor» los devuelve el motor al que golpea cuerpo a cuerpo y alcanza (`contraataque` en `resolver_ataque`); el del jutsu base de los Origami vale todo el combate aunque no lo lance.
Decisión del 15 de diciembre (motor): bonos de Daño a otras técnicas (14, patrón 12): «Daño Katon», «al Doton», «Fuuton», «del Clan», «en todos los Jutsus», «Adicional por Ataque», «de Aliados», «en las próximas 3 Ofensivas», «Cuerpo a Cuerpo» y «Katon del Campo» los suma el motor a las técnicas que hacen daño (`aliados` en `usar_tecnica` y `tecnica_npc`); los de las pasivas de la ficha, todo el combate; «Daño Adicional Recibido» deja una marca de 3 turnos. Duraciones leídas del texto (Ivan, 15-12-2026): Kaiki 6 turnos, la jalea real 3; el «Daño al Doton» de los Kazan cuenta desde que lanzan Kaisekifū hasta el final del combate.
Decisión del 14 de diciembre (motor): las invocaciones entran en el combate como un luchador más del bando de su invocador (`tecnicas-invocaciones.md`, reglas generales): las normales con la tabla de su familia y los atributos del invocador, los jefes con su ficha; sus técnicas y su mantenimiento se pagan con las acciones y el Chakra del invocador. Las mejoras de la rama 1 que suman a la invocación se pagan al invocarla, con su coste; las de desbloqueo de tamaño, no.

Decisión del 13 de diciembre: el narrador recibe primero cómo narrar (1.10 y 1.11); la sección 4 solo al empezar una escena, la tabla de orígenes (5.4) con `leer_norma` y los últimos 20 mensajes en vez de 40 (1.2).

Decisión del 13 de diciembre: el ritmo lo marca el jugador (1.11). Cada respuesta del narrador se para en el primer momento en que el PJ puede reaccionar, las conversaciones van intercambio a intercambio, el tiempo no avanza si el jugador no lo dice, nunca se narra ni se decide por el PJ, el largo depende del momento (no del coste) y la narración se escribe una vez, después de las herramientas. Sin turnos fuera de combate.

Decisiones del 12 y 13 de diciembre (motor): al terminar un combate no se recupera nada; una noche de descanso (`pasar_dias`) llena Vida y Chakra y al terminar la misión, todo; Sangrado y Lesión siguen hasta vendaje, técnica sanadora según su nivel u hospital (13.10) · sin Chakra suficiente la técnica se lanza y se cae inconsciente, también los NPC (13.2 y 13.3) · pruebas fuera de combate 1d20 + modificador, como mucho una por respuesta, y el Sigilo siempre aparte (4.5) · iniciativa 1d20 + Velocidad (13.1) · Senjutsu en combate por el motor (10.1) · el motor cuenta las 3 acciones y el Hide de cada turno, los miembros en pie de un grupo, la Restricción, la Infección, la respiración y la huida con Nunca Eludir (13.1, 13.9, 13.10, 14) · puntos de Bingo y de Vínculo por tabla del motor (9.5 y 16.1) · Incompatibilidad Elemental, Yin y Yang aplicadas al crear y aprender (7) · los crímenes contra la propia aldea ya no restan el doble (9.4 y 7) · el motor aplica también Reducción, Chakra drenado, Inmovilización, Empuje, «Daño y Lesión grave» y las mejoras propias de las técnicas mantenidas (14) · se quita el daño por caída (14 y técnicas; vuelve el 24 de diciembre, 13.11) · la mejora «Herramienta o arma extra» es 1 más en ese uso, no espacio (15.1) · los controles Nara se resisten contra el Control de Chakra del usuario (clan-konoha-nara.md) y `resistir_control` admite la comparativa que indique cada técnica (13.8) · el motor aplica las especialidades de cada luchador, solo las que tiene: las que se declaran en cada uso van en `con` de `usar_tecnica` y `tecnica_npc` (Rensoku Dageki, Uke Nagashi, Kaiten una vez por combate, Raikyū «RAIT102E:N» reparte el daño entre las esferas) · normas 1.6, 10.1 y 13.1 (y las del jugador 10, 10.1, 13.1 y 13.8) explican las especialidades en combate, los clones de Bunshin Meisō, el cooldown que quitan algunas especialidades y la resistencia a los controles Nara; el texto de Zanka dice que llega con todo su daño · patrones de daño escrito de otra forma (14) y erratas de Efecto corregidas en Akizu, Fuuton y Raiton · variantes por nombre con `variante` (14) · armas y herramientas en las ofensivas por el motor (15.1) · daño con condición (al chocar, contra defensas, contra heridos, bono a Taijutsu o armas de una mantenida) por el motor (14) · sin daño por caída, las partes que solo protegían de él cambian (decisión de Ivan, 14-12-2026): Shichishou y Jinton: Mōmoku pierden esa parte; las mejoras Aterrizaje de acero, Aterrizaje seguro y Caída suave dan +1 de Velocidad al aterrizar, +[MDESx1] de Velocidad en vuelo y +1 de Sigilo al saltar (deshecho el 24 de diciembre: vuelven como eran). En `normas-jugador.md` solo lo que el jugador tiene que saber.

Combate al motor (decisión del 10 de diciembre): el motor cobra el Daño por Turno (14), aplica Gigante y Diminuto (14), Instinto de Supervivencia y Voluntad Vacilante (7) y resuelve el Entablar Taijutsu (13.5). Los segundos de 13.1 se sustituyen por un orden: cuerpo a cuerpo antes que distancia y, si son del mismo tipo, más Velocidad.

Decisión del 10 de diciembre: al terminar la creación, la app prepara unos 20 NPC importantes (la clase, el maestro de clan, uno de los Sannin de la aldea y, si hace falta, los de los orígenes) con `fichas-npc.md`; los unos 10 restantes los crea Claude sobre la marcha (16 y 17). La guía de escena y la de personajes usan los NPC del PJ y los personajes del mundo, con su Vínculo (1.4). Regenerar Chakra por Tenketsu lo hace el motor (14).

Decisión del 8 de diciembre: al crear la ficha se elige gratis una especialidad de la rama inicial de uno de los cuatro árboles de academia (10). Es un extra que se suma a las que dan los niveles, sin pasar del máximo de 3 por árbol ni del tope por nivel. Ninja Prodigio (7) pasa a dar solo dos especialidades gratis en vez de una, de árboles distintos, y ya no adelanta la misión de aprendizaje: siempre cada 3 misiones normales (11). Las especialidades que desbloquean los niveles del árbol no son gratis: se aprenden con misión de aprendizaje, que no cuenta como compra para el rango de las siguientes (10 y 11). Igual en `normas-jugador.md`.

Decisión del 1 de diciembre: `normas-jugador.md` ya no incluye la sección 5 (creación de personaje: pasos, clanes, plantilla y orígenes), porque el jugador no necesita saberlo todo; la creación la guían los formularios de la app. En estas normas sigue igual.

Decisión del 1 de diciembre: atributos y estadísticas pasan a ser la sección 6 (6.1 a 6.3) y virtudes y defectos la 7, en estas normas y en `normas-jugador.md`; referencias corregidas en los documentos.

Decisión del 1 de diciembre: en `normas-jugador.md` (sección 1, «Fichas acordes al papel del NPC») se quitan el punto del maestro del equipo y el de que los enemigos que superan en número o dividen al grupo tienen menos nivel; en estas normas se mantienen.

Decisión del 9 de diciembre: se quita el defecto Sentencia de Muerte (7).

Decisión del 1 de diciembre: virtudes y defectos sin grados (7). Adinerado, Capacidad Sensorial Aumentada, Contactos, Ninja Prodigio, Pasado Influyente, Rasgo Diferente, Alergia, Comprador Impulsivo, Fobia y Pasado Oscuro quedan en una sola opción con valor medio; Ninja Prodigio conserva solo la misión de aprendizaje cada 2 misiones; la tabla de orígenes de 5.4 usa los valores nuevos; las fichas de `personajes-del-mundo.md` se reajustaron para seguir sumando 0.

Decisión del 21 de noviembre: orígenes del PJ (5.4): uno de cada uno de cinco bloques (Familia, Infancia, Academia, Marca del pasado, Vínculo), compatibles entre sí, cada bloque con opción Normal, de listas cerradas, elegidos antes de virtudes y defectos; quince orígenes fijan virtudes o defectos (tabla de 5.4), el resto son solo narrativos; el gancho es interno de Claude.
 
Decisiones del 18 de noviembre: descuentos y recargos de la Tienda sobre el precio ÷ 4, redondeando hacia arriba (15.5); el fracaso en una misión de aprendizaje no da EXP y reinicia el contador (11); los IDs del clan Senju pasan de SENJ a SNJU para no repetir los del árbol de Senjutsu (`clan-konoha-senju.md`); las técnicas de invocación llevan ID con el prefijo IN y el código de su familia, con la misma numeración que los clanes (`tecnicas-invocaciones.md`).
