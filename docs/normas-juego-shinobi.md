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

La app la añade mientras hay un combate en curso; para empezarlo, Claude la lee con `leer_norma`. Aquí está lo que hace Claude; lo que pasa en el juego, en las secciones 13 y 14.

1. Decir claramente que empieza el combate y llamar a `empezar_combate` en ese mismo mensaje, antes de resolver nada.
   - **Iniciativa**: el motor tira 1d20 + Velocidad por cada uno. **Quien menos saca declara primero y quien más saca, el último**: ve lo que han declarado los demás y puede reaccionar. Empate: declara después quien tenga más Velocidad y, si también empatan, el PJ. Claude narra la escena y dónde está cada uno (13.1, turno 1) antes de llamar a `empezar_combate`. Si el PJ declara el primero, el motor cierra la respuesta con la tirada y «Empiezas tú», sin que Claude escriba más. Si no, Claude enseña la tirada, lanza solo lo de los NPC que declaran antes que el PJ, le cuenta al jugador lo que ve venir sin resolverlo y le pregunta cómo reacciona y qué hace.
2. Guardar con `guardar_npc`, con `combate`, a los NPC importantes que luchen; después, `empezar_combate` (los olvidables iguales pueden ir como grupo, 13.9). Los compañeros NPC que luchan con el PJ van con `aliado: true`: son de su bando (no persiguen al PJ si huye, y les llegan los bonos a aliados).
   - Justo después de `empezar_combate`, el **escenario** (13.11) con `escenario`: dónde está cada uno en metros (el PJ en 0, 0; delante es el norte), los obstáculos con su altura (sin ella, 3 m), el agua, las cuevas, las sombras que no sean del sol (una antorcha) y hacia dónde está el sol. Se vuelve a usar si alguien cambia de sitio sin moverse por su pie o si cambia el terreno; lo demás se narra. Sin escenario el motor no resuelve ataques ni controles. Para acercarse o alejarse, `mover` (`hacia` admite el nombre de un obstáculo para subirse; 13.11), o `mover` dentro de `usar_tecnica` o `tecnica_npc` (hacia o alejarse_de; ahorra una llamada): se declara, y el motor lo mueve al llegar a cada segundo. Si la escena está en un lugar de `lore` 8.7, `lugar` en `escenario` pone el terreno, también el suelo de arena de Suna (en un lugar que vale para todas, la aldea delante si no es la del PJ: «Suna: Academia»). En `de_suna` y `de_kiri`, los olvidables que sean de allí. El motor saca de ahí las distancias, el Rango, los obstáculos en medio, la espalda y el Empuje.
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
     - Reparte sus 3 segundos: qué lanza en cada uno, a dónde se mueve y con qué se defenderá. Si declara antes que el jugador y espera ataques, puede gastar 1 acción en la Postura Defensiva (13.4), porque ya no podrá reaccionar.
     - **Rival al que no ve** (oculto o en el humo, 13.6): apunta a donde lo vio por última vez, golpea a ciegas si puede tenerlo al lado, lo busca al final del turno o se pone a cubierto. Contra él no sirven sombras ni genjutsus, y Claude no usa el sitio donde está de verdad.
     - **Atrapado en el Kagemane:** solo gasta acciones en liberarse, y repite los golpes del Nara (13.16).
     - **Con un sello explosivo pegado:** quitárselo cuesta 1 acción (13.14). Se aparta de los suyos y de otros sellos, porque estallan en cadena.
     - **A merced del rival** (un arma en el cuello, atrapado y sin salida): no hay regla, es narración. Claude decide según su carácter si se rinde, negocia, calla o se la juega.
   - **Aliados:** Claude lleva también a los NPC del bando del PJ y gasta sus acciones en ayudarle (cubrirle, atacar a quien le amenaza, curarle), con su ficha y su carácter.
   - **Hide (13.6), de los dos lados:** el Sigilo es una mecánica central. Lo que el jugador marca como [HIDE] no existe para los NPC hasta que se revela: no lo usan para decidir ni para reaccionar. Los NPC también actúan ocultos: lo que hacen con un Hide y supera la tirada es lo único que Claude no narra, ni insinúa, hasta que se resuelve; todo lo demás que hacen a la vista lo cuenta. Cada acción oculta, del PJ o de un NPC, se resuelve con `tirada_sigilo` contra el rival al que va; si falla, se revela en ese momento. Un Hide por personaje y turno, cuenta como una de sus 3 acciones y su Chakra se paga al declararlo; moverse oculto, sin técnica, va con `moverse` y gasta 1 acción.
4. Lanzar las técnicas con `usar_tecnica` y `tecnica_npc` (con `objetos` si usa armas o herramientas, 15.1; `variante` si su Efecto tiene varias formas, `cantidad` si se manda por unidades o reparte su daño y `aliados` si da Daño a otros, 14.1; `con` para las especialidades que se declaran, 1.6), en el orden en que se hacen, y enfrentar cada una con `resolver_ataque` en su segundo, una vez por objetivo (enfrenta el primer ataque pendiente del atacante; `tecnica` con su ID si tiene varios), o una por cada red, haz, sol, flecha o serie si se mandan varias (14) (la reacción del PJ es la que declara el jugador). Controles y genjutsus (también los que hacen daño): `resistir_control`, y nunca `resolver_ataque` con un genjutsu; curaciones: `aplicar_curacion`; Sigilo: `tirada_sigilo`; regenerar Chakra: `regenerar_chakra` (14.6); pasar a Gigante o Diminuto (o volver): `cambiar_tamano`; Entablar Taijutsu: `entablar_taijutsu`; apagar una técnica mantenida: `desactivar_tecnica`; huir, aguantar la respiración, volver a respirar o salir de una zona en llamas: `huir_o_respirar`; Modo Sennin (meditar, convertir, entrar, salir, recargar, potenciar): `senjutsu`, que solo aparece si alguien en el combate lo tiene (10.1). Cada técnica, salvo Esquiva, Bloqueo y mantener, gasta una de las 3 acciones; el motor rechaza la cuarta. Esquivar gasta el movimiento de su segundo, y bloquear, el movimiento y la acción; lo que llega en el mismo segundo se para con una sola defensa (13.1). Para chocar con un ninjutsu se lanza antes Choque (DEFE003R), con su propia acción y sus mejoras, y después el jutsu con `reaccion` y su acción: 2 acciones y nada de movimiento (13.7). Lo mismo los NPC. Si el choque sigue, quien va perdiendo lo refuerza volviendo a lanzar ese jutsu con `reaccion` y mejoras, y se resuelve con otro «choque».
   - **Lo que el jugador elige en las ventanas**: el jugador manda en su mensaje todo lo que quiere hacer y, antes de que llegue a Claude, la app se lo hace concretar con ventanas: cómo reacciona a cada uno, hacia dónde esquiva, a dónde se mueve y qué técnicas lanza, con qué mejoras y hacia dónde. Al llegar el mensaje, antes de que conteste Claude, lo juega el motor con las mismas herramientas: lanza en su orden las técnicas que eligió, para defenderse o para atacar (Choque delante del ninjutsu con el que choca), con su variante, sus mejoras, sus herramientas y el punto que tocó, y resuelve los ataques contra el PJ con la reacción elegida, activando antes la Esquiva o el Bloqueo. En `<combate>` llega lo que ha hecho, con sus resultados, y lo que no le ha dejado, con el motivo. Claude no lo repite ni lanza nada más por el PJ, y el motor no le deja; tampoco lo mueve con `mover`, porque lo mueve el motor. Claude resuelve lo que quede: las defensas de los NPC ante los ataques del PJ, lo que el PJ para con una técnica suya (chocar, un muro, el Kawarimi), lo que todavía no tocaba resolver y lo que no es una técnica (herramientas, concentrarse, órdenes al Ninken), y lo narra todo. Si el mensaje dice otra cosa, manda lo elegido en las ventanas.
   - **Invocaciones:** con `invocacion` (invocar, atacar con el golpe de su tabla, abrazo de Hebi Hime, caparazón, desinvocar). Entran en el bando de su invocador; sus técnicas van con `tecnica_npc` y su nombre. Lo que gastan está en los estados Invocado y Jefe invocado (14.4). Si es un jefe, Claude decide antes si acude; solo lanza las técnicas asociadas a su ficha (ramas y especialidades de sus árboles, técnicas propias y Senpō de su familia, estos dos sin mejoras), que `invocacion` devuelve en `tecnicas`. El Abrazo de Hebi Hime lo lleva el motor: mordisco [CCKx1], atrapado hasta liberarse (Fuerza contra su Control de Chakra, +10 por turno) e inconsciente por asfixia si no lo logra en 2 turnos.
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

Desde la 13.2, aquí va lo que decide Claude y cómo se lo dice al motor. Las mecánicas con todo su detalle, con los mismos números, están en `reglas-motor` (`leer_documento`): léelas si dudas de cómo funciona algo.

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
- **3 acciones por turno** (4 en el primero para quien sacó un crítico en la iniciativa). Las cuenta el motor y las repone al cerrar el turno: cada técnica gasta una, salvo la Esquiva, el Bloqueo y mantener una técnica activa; Choque también es una técnica y gasta la suya, aparte de la del ninjutsu con el que se choca, así que chocar son 2 acciones y nada de movimiento; **bloquear gasta la acción de su segundo** (activar el Bloqueo, ninguna): quien bloquea en el 2 puede lanzar algo en el 1 y en el 3, pero nada en el 2, y quien ya ha usado su acción de ese segundo no puede bloquear en él. La acción que se deja pasar esperando sí vale para bloquear; regenerar Chakra gasta una (14.6); moverse oculto con un Hide gasta una. Las cadenas de una especialidad (Ichi-Ni, Rensoku Dageki, etc.) cuentan como una, y cada golpe paga su Chakra.
- **3 acciones de movimiento por turno**, aparte de las otras: moverse un segundo a la vista gasta una; esquivar o bloquear gasta la de ese segundo, una sola vez aunque lleguen varios ataques en él. No sirven para nada más, y los cooldowns siguen igual. Sin lo que cuesta la defensa, el ataque se recibe.
  - **Una técnica como defensa**: quien se defiende de un ataque con una técnica no puede esquivar después ese mismo ataque; lo que la técnica no pare, lo recibe. Vale para el PJ y para los NPC, y lo comprueba el motor.
  - Lo que se puede hacer con cada estado (Inmovilizado, Aturdido…) está en 14.4. Quieto por una técnica propia (13.11), se puede bloquear, pero no moverse ni esquivar.
  - **Kawamawari** (DEFE103E) esquiva sin moverse: no gasta movimiento y vale estando quieto. Contra ataques de área no funciona: hace falta la Esquiva normal, que gasta 1 y saca de toda el área.
- Todos los jutsus tienen **1 turno de cooldown**, salvo el Bukijutsu, que usa armas con munición (jutsu base del árbol), y lo que una especialidad deja sin él (los sellos Senju, los Golpes Rápidos encadenados con Rensoku Dageki). Los jutsus mantenidos pueden mantenerse todo el tiempo que se quiera; al desactivarlos entran en cooldown de 1 turno. Mientras están activos se puede subir o bajar su nivel pagando cada cambio.
- **Moverse y saltar** se mide en m/s (Velocidad/2 por segundo, 6.2) y puede hacerse mientras se ejecuta un jutsu: cada segundo gasta 1 acción de movimiento, hasta 3 por turno (13.11). Desenvainar o sacar un objeto va junto con la acción que lo usa.
- **Sellos y manos**: los sellos van en la misma acción que el jutsu, no gastan otra, y piden las dos manos, salvo que la técnica diga que no los necesita. Con un brazo inutilizado, o mientras una técnica ocupa las manos (Zenwan O Kiru, Hagane Kurokuzoku, los aguijones de Yochu, Tsume, Suchīrukurō, Hikaku), el motor no deja lanzar los de los cinco elementos, los que en su texto llevan sellos ni invocar.
- **Brazos y piernas inutilizados** (estados Brazo inútil y Pierna inútil, 14.4): los dejan así Kansetsu Dageki (el resto de la misión), Hebikimo, Kouseitani Soeki con Tetsu y Supotto Denki con Gomu, este los dos brazos (2 turnos), y Ai Samui (1 turno); quien ataca elige la extremidad. **Mimesis** la amputa para siempre: el motor la guarda en la ficha, del PJ o del NPC, y ni el hospital ni una técnica sanadora la devuelven.
- **Respiración:** aguantarla o volver a respirar se dice con `huir_o_respirar`. Quedarse sin aire, bajo el agua o en una nube de veneno, es el estado Asfixiado (14.4).
- **Impacto:** un ataque impacta siempre, salvo que el objetivo lo esquive, lo bloquee, lo choque (13.7), lo pare con una técnica defensiva o quede fuera de su alcance.
- **Crítico**: cada golpe que llega al cuerpo con daño tira 1d20, sea del PJ o de un NPC. Con un 20, hace un 50 % más del daño que entra (40 pasan a 60, hacia abajo); los efectos no cambian. Si se esquiva o se para entero, no hay dado; si rompe el Bloqueo o gana un choque, cuenta solo lo que pasa. No tienen crítico el Daño por Turno, los contraataques ni las explosiones que siguen a un golpe. Lo tira y lo suma el motor; Claude lo narra cuando sale. No es la Intensidad «crítica» de los efectos (14).
- **Efectos:** si un jutsu impacta, sus efectos se aplican automáticamente y se calculan con las estadísticas de quien lo lanzó.
- **Vida y Chakra máximos:** se fijan al empezar el combate y no cambian aunque un efecto baje un atributo o una estadística, que sí bajan (si una de cuerpo llega a 0, ver 13.2).
- **Turno 1:** Claude describe la posición de cada participante según la escena (emboscada, encuentro, duelo) y la pone en el escenario (13.11). El usuario indica dónde está su PJ si la escena lo permite.
- **Recursos:** las cuentas (daño, efectos, chakra, cooldowns y nivel máximo) del PJ y de los NPC las lleva el motor.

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

Golpe Rápido, Golpe Fuerte, Agarre, Esquiva, Bloqueo, Postura Defensiva, Choque (13.7) y Ataque Arrojadizo: todo PJ y todo NPC ninja las conoce (`tecnicas-academia.md`). El motor cobra, gasta el potencial y la Resistencia y lleva los cooldowns; la Esquiva y el Bloqueo se dicen como defensa en `resolver_ataque`.

- **Postura Defensiva**: 1 acción y, ese turno, esquiva o bloquea sola cada ataque, desde el segundo en que se activa; para cubrir el turno entero, va la primera. Es lo que usa un NPC que declara antes que el jugador y espera ataques. No sirve inmovilizado ni contra genjutsus.
- **Golpe Fuerte** que da sin que lo paren: el siguiente ataque contra ese rival es sigiloso; el motor tira el Sigilo.
- **Golpe Rápido**: puede cancelar un jutsu a distancia de un rival pegado (13.7).

Detalle: `reglas-motor` 13.4.

### 13.5 Entablar Taijutsu

- Es opcional, cuerpo a cuerpo, y no se esquiva ni se bloquea (salvo con Uke Nagashi). Piedra, papel o tijera: Golpe Rápido vence a Agarre, Agarre a Golpe Fuerte y Golpe Fuerte a Golpe Rápido.
- Cada uno lanza antes su maniobra con `usar_tecnica` o `tecnica_npc` (la del NPC, sin saber la del PJ) y se resuelve con `entablar_taijutsu`. Las elecciones son secretas y no gastan el Hide. En el turno que se juega segundo a segundo lo resuelve el motor: dos golpes, uno contra otro, en el mismo segundo. Si el rival no había lanzado ninguno, el golpe va como un ataque normal, con su esquiva o su bloqueo.
- El motor mide la distancia, compara y rompe el entablado si se separan.

Detalle: `reglas-motor` 13.5.

### 13.6 Sigilo y Hide

Cómo se pasa de Visible a Oculto, quién tira y hasta cuándo dura está en 14.5; lo que calla Claude, en «Guía: combate». Aquí, cómo se dice:

- **Tiradas**: `tirada_sigilo`. Las reducciones de Sigilo del rival que no estén mantenidas en el combate (dōjutsu, técnicas sensoriales) se le pasan; las demás las suma el motor. En el turno que se juega segundo a segundo, la tirada la hace el motor.
- **Moverse oculto**: `tirada_sigilo` con `moverse`. No pongas en `centro` un punto que ese rival no puede saber. Las sombras y los genjutsus no pueden ir contra quien está Oculto. Buscarlo gasta 1 acción, con `buscar`, y se suma a la tirada de cada turno.
- **Meterse en el humo** o en la niebla densa: la tirada la hace el motor, no llames a `tirada_sigilo`.
- **Ataque de quien está Oculto**: la defensa es «ninguna».

Detalle (de frente o por la espalda, Kawamawari): `reglas-motor` 13.6.

### 13.7 Choque e interrupciones

- **Choque** (DEFE003R) es una técnica: se lanza **antes** del ninjutsu que va a chocar, con su propia acción. Sin Choque de ninguno de los dos, dos ninjutsus no chocan. Para responder a un jutsu: Choque y luego el ninjutsu con `reaccion`; también se puede lanzar por adelantado.
- **Reforzar**: el motor avisa en `resolver_ataque` de que siguen empujando. Si pierde un NPC, Claude decide en esa misma respuesta si refuerza; si pierde el PJ, cuenta cómo va y termina la respuesta. Se acaba con otro `resolver_ataque` y «choque».
- **Proteger a un compañero**: Choque y un ninjutsu que lleguen hasta él; en `resolver_ataque`, «objetivo» es el compañero y la defensa, «choque».
- **Contra Taijutsu o armas** hace falta además Kōgeki Sakidori. Golpe contra golpe es Entablar (13.5).
- **Cancelar un jutsu sin Choque**: un Golpe Rápido contra un jutsu a distancia de un rival pegado, o una técnica que interrumpe (Senkou, Nanoshibari, Maki No Uzu, Mecanismo Elemental con Suiton), lanzados como respuesta con la defensa «choque». Cortan también los jutsus de 2 segundos o más de preparación si rompen la concentración.

Detalle: `reglas-motor` 13.7.

### 13.8 Ventajas, comparativas e ilusiones

Con qué se resiste cada cosa y cómo se sale está en 14.5.

- **Controles**: `resistir_control`; para liberarse, con `liberandose`.
- **Ilusiones**: todo genjutsu, también los que hacen daño, con `resistir_control` (ilusion). El motor repite la tirada cada turno y quita la ilusión al salir. Solo deja quieto si lo dice.
- **Atrapado en el Kagemane**: 13.16.

Detalle (bonos al liberarse, Ugoki): `reglas-motor` 13.8.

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

- **Escenario**: cómo se pone, en «Guía: combate». Se marca lo que tiene números: obstáculos con su altura, agua, cuevas, sombras y sol.
- **Moverse**: hasta Velocidad/2 metros por segundo, con `mover` (también dentro de `usar_tecnica` y `tecnica_npc`). Gasta las mismas 3 de movimiento que esquivar y bloquear. Al PJ lo mueve el motor con lo que eligió en las ventanas: no lo repitas con `mover`.
- **Altura**: cuenta en la distancia, el Rango y el cuerpo a cuerpo; el motor trepa, rodea y salta por lo más corto.
- **Caídas**: las lleva el motor (1 de Daño por metro, un turno entero cayendo). Para recoger a quien cae con algo sólido que se levanta, `centro` en él.
- **Quieto**: el motor no deja moverse a quien está inmovilizado, atrapado o mantiene una técnica que lo deja quieto.

Detalle (luz del fuego, sombras, caídas, quién se queda quieto): `reglas-motor` 13.11.

### 13.12 Trampas y emboscadas

- Las trampas se ponen, mueven y quitan con `trampa`. Saltan solas, sin gastar acción, desde el turno siguiente a ponerlas: con un sello, en cuanto hay un enemigo dentro de su Radio; con un hilo, en cuanto lo cruzan en el mapa; sin ninguno de los dos, al pisarlas. Ponerla en combate gasta el turno entero; las preparadas antes entran justo después del escenario, sin gastar nada.
- Lo que lleva una trampa al saltar no se ve venir: no hay defensa.
- **Emboscada**: `emboscada` en `empezar_combate` (quién estaba oculto) en lugar de iniciativa. El que llega tira Sigilo contra el oculto.
- Insectos de los Aburame en las trampas: 13.17.

Detalle (hilo tendido, Sigilo de la trampa, Tetsubishi): `reglas-motor` 13.12.

### 13.13 Alcance y apuntar

El motor mide las distancias y no deja llegar más allá del Rango ni dar fuera del Radio.

- **Se apunta a un punto**, nunca a una persona. Lo del PJ lo pone el motor con lo que tocó en las ventanas; lo de un NPC, `centro` en `usar_tecnica` o `tecnica_npc` (un personaje o «x, y»), dentro de su Rango. Sin `centro`, el primer objetivo.
- **Formas**: si una técnica reúne dos (Kakushi Sureddo, Ookakeami, Kawazu Naki…), di cuál en `variante`. Yadama: `centro` dice hacia dónde mira.
- **Proyectiles** siguen su línea y dan a quien esté en ella, de cualquier bando; varios a la vez salen en cono. El motor dice contra quién falta resolver.
- **Cubrir un sitio**: un proyectil a donde no hay nadie cubre por donde podría esquivar el rival, y así se narra. Por eso un NPC que esquiva dice hacia dónde (`hacia` en `resolver_ataque`), según lo que ve: no tiene en cuenta lo que va con un Hide que no ha descubierto.
- **Cuerpo a cuerpo**: 2 metros o menos, salvo que la técnica diga otra distancia.
- Si una técnica no dice su Rango en ningún sitio, a qué distancia llega lo decide Claude.
- Sombras de los Nara: 13.16.

Detalle (proyectiles, conos, áreas en línea, por la espalda): `reglas-motor` 13.13.

### 13.14 Hilos, sellos y humo

Todo con `herramienta` y lo aplica el motor; lo de cada objeto, en `objetos.md`.

- **Atar** a un arma: «atar» (1 acción, salvo con Kōgu No Ketsugō o si ya iba atado). Un NPC con Kōgu No Ketsugō ya trae sus armas preparadas.
- **Sello explosivo**: `sello` en `usar_tecnica` o `tecnica_npc` dice si estalla al llegar o se queda clavado. Un sello suelto no se lanza: se coloca o se pega con `centro` (a 2 metros o menos). Estallan en cadena.
- **Hilo**: «soltar_hilo», «coger_hilo»; tirar del hilo, 1 acción. **Recoger** un arma clavada: «recoger».
- **Cortar un hilo o anular un sello**: un Ataque Arrojadizo con `centro` «hilo 3», «sello 3», «hilo de trampa 2» o «sello de trampa 2».
- **Bomba de humo**: humo denso 2 turnos; meterse dentro da la tirada de Sigilo gratis (13.6).
- Ceniza de los Sarutobi: 13.18.

Detalle: `reglas-motor` 13.14.

### 13.15 Terreno

Lo que un jutsu levanta o deja en el suelo lo pone, desgasta y quita el motor, y sale en el mapa. Con `centro` se dice dónde o hacia qué lado.

- **Muros y cúpulas** tapan lo que tienen detrás desde que se levantan y reciben el daño del ataque; lo que los rompe sigue con lo que sobra. No son Choque. Se atacan aposta con objetivo «muro de X».
- **Huecos y lava del escenario**: `escenario` con tipos `agujero`, `grieta`, `crater` (`altura` es la profundidad) o `lava`. Suna tiene el suelo de arena.
- **Suelos**: arena, barro, lava, aceite, llamas, hielo y agua hacen lo que dicen la técnica y `reglas-motor`; el motor frena, quema, apaga, congela y electrifica.
- **Vuelo**: el motor pone «Volando» con toda técnica que haga volar; en `aliados`, a quién lleva.
- Lo propio de cada jutsu: 13.18 y 13.19.

Detalle: `reglas-motor` 13.15.

### 13.16 Sombras de los Nara

- Las sombras llegan a la sombra del objetivo y avanzan gratis por las del mapa; el motor busca el camino.
- **Enkaku Enshū No Jin**: sin `centro`, alrededor del Nara; con `centro`, desde el extremo del Kagemane.
- **Atrapado en el Kagemane**: solo imita al Nara y solo gasta acciones en liberarse. Si el Nara arroja un arma o golpea y él puede hacer lo mismo, lánzaselo con la misma técnica (`hacia`, a donde diga el jugador si esquiva el Nara). El motor copia los pasos y las esquivas y suelta al atrapado si la sombra no llega.

Detalle: `reglas-motor` 13.16.

### 13.17 Insectos de los Aburame

- **Insectos en las trampas** (Jumon No Kikai, Kogeki Mushi): en una trampa suya ya puesta, 1 acción; sola, «Insectos» en `trampa`; moverla, «mover». Con Kikai Hyouji, los enjambres que deja dentro van en `enjambres`.
- **Explorador**: `centro` en la zona; varias, separadas por «;». **Reina**: `centro` en quien la lleva, a 2 metros, con tirada de Sigilo.
- **Vasija**: `variante` dice qué lleva; si se la quitan, `cambiar_inventario` «perder». **Rinkaichū**: con `usar_tecnica` (ABUR303E) en el primer turno. Un NPC listo infectado se hiere a sí mismo o a su compañero para librarse.

Detalle: `reglas-motor` 13.17.

### 13.18 Jutsus que levantan, abren o tapan el terreno

- **Cúpulas**: alrededor del usuario, de un aliado (`aliados` o `centro`) o de un rival, según la técnica.
- **Doton**: Enkei Keisei y Tsuchi No Oka con `con` (DOTO101E, DOTO202E); quien levanta la colina dice dónde quedan los suyos (`en_montana`). Kōzō Sōzō y Kajūgan, `variante` «Agujero» o «Grieta».
- **Ceniza de los Sarutobi**: `centro` dice hacia dónde; se detona con un Katon, una explosión o `herramienta` «chasquido». Fūjin No Jutsu y Honō No Renkei, en `variante` (el compañero, en `aliados`).

Detalle (medidas, Moguragakure, Shinshoku): `reglas-motor` 13.18.

### 13.19 Jutsus de arena, lava, fuego, hielo, agua y vuelo

- **Satetsu de los Jiki**: el motor cuenta las Unidades. Sabaku No Yoroi, una forma por `variante`; Sabaku Kyū, `cantidad` de Unidades de más; Sabaku Kesshū, «Arma de arena» o «Proyectiles de arena». Objetivos «clon de X» y «plataforma de X». Se sale de la prisión o la ola con `liberandose`.
- **Choetsu**: `centro` dice dónde reaparece.
- **Gran ola del Kaihō Suishō**: `variante` «Ola frontal» (`centro`, hacia dónde) u «Ola en todas direcciones». Golpea a todos a su paso, aliados incluidos: el motor dice a quién falta.
- **Dragones del Suiryū No Haha**: `variante` dice en cuántos se divide («1 mediano y 2 pequeños»); el motor dice cuáles faltan; se dejan con `desactivar_tecnica` TERU203E.
- **Suirō**: `resistir_control` (control físico); se rompe desde fuera con objetivo «presa de X».

Detalle (lava de los jutsus, Goemon, hielo de los Yuki, agua, vuelo): `reglas-motor` 13.19.

## 14. Categorías, efectos y estados

La **categoría** dice qué clase de técnica es, el **efecto** es lo que hace y el **estado** es cómo queda quien lo recibe. Los números los pone cada técnica; aquí está lo que vale para todas. Si una técnica dice otra cosa, manda ella. Los cálculos los hace el motor.

### 14.1 Cómo se lee una técnica

1. Mira sus **categorías** (14.2): dicen cómo se responde a ella, a quién alcanza, qué la corta y en qué grupo de 14.3 están sus efectos.
2. Haz lo que dice la fila de cada **efecto** (14.3).
3. Si la fila deja un **estado**, todo lo que le pasa a quien lo recibe está en ese estado (14.4) y en ningún otro sitio.

- [X] es el número que pone la técnica: «Sangrado 3», «Armadura destructible 30».
- − y +: el efecto dice qué cambia y cuánto. El motor saca primero el número y luego lo resta o lo suma. La técnica lo escribe así: −[MFUEx2] de Vida, −[X] de Chakra, +[X] de Fuerza. Con 30 de MFUE, −[MFUEx2] de Vida es −60 de Vida. Daño es el nombre de toda −Vida que lleva Ataque: antes de restarla se mira lo que la para (14.5). Los efectos que dejan un estado, como Veneno o Sangrado, se escriben por su nombre.
- Duración: la que diga la técnica. Si no dice nada, la de la tabla. Si la tabla tampoco, la de su categoría: Instantáneo o Mantenido.
- Categorías: el efecto o el estado las nombra y vale para toda técnica que las lleve. Todo engloba a todas, Elemental a los cinco elementos y cada clan tiene la suya, como Clan Nara.
- «y»: basta con llevar una de las dos. «+»: hay que llevar las dos a la vez.
- Condición: se escribe detrás del efecto: «de noche», «con Fuego», «hasta que ataque», «mientras se mantenga». La comprueba el motor con la escena, el clima y la hora. Si cambia, el efecto empieza o deja de valer solo.
- Fuego y Katon no son lo mismo: Fuego es la categoría e incluye las mezclas, como la lava o el Shakuton. Katon es solo el elemento puro. Los efectos nombran siempre la categoría. Igual con Agua y Suiton, Viento y Fuuton, Rayo y Raiton, Tierra y Doton.

Si una técnica se puede esquivar, bloquear o chocar no es un efecto: lo dicen sus categorías (14.2).

#### Las preguntas que contesta toda técnica

Son las de las categorías, y se contestan con categorías. Todas contestan a todas: si no lleva ninguna de esa pregunta, se dice «Ninguna». Vale igual para las acciones, las armas y las herramientas.

| Pregunta | Categorías con las que se contesta |
|---|---|
| Qué es | Técnica, Acción, Objeto, Arma, Herramienta, Trampa |
| Arte | Ninjutsu, Taijutsu, Genjutsu, Bukijutsu, Dōjutsu, Senjutsu, Senpō, Invocación |
| Puesto en su árbol | Base, Rama, Especialidad |
| Si pide algo | Requisito |
| Si se activa | Activable |
| Naturaleza | Yin, Yang, Fuego, Agua, Tierra, Rayo, Viento, Elemental |
| Para qué sirve | Ataque, Defensa, Movimiento, Control, Debilitar, Apoyo, Curación, Terreno, Sigilo, Visión, Creación |
| Cómo afecta | Físico, Mental, Chakra |
| Tiempo | Instantáneo, Canalizado, Concentración, Mantenido, Pasiva |
| Distancia | Melee, Rango |
| Forma | Objetivo único, Proyectil, Área, Círculo, Cono, Línea |
| A quién | Usuario, Aliados, Enemigos, Amigable |
| Con qué se hace | Boca, Voz, Sellos, Ojos, Brazos, Piernas |
| Por dónde entra | Vista, Oído, Suelo |
| Cómo hiere | Corte |
| Clan | La de su clan |
| Qué deja | Estado, Buff, Daño por Turno |

En «Con qué se hace», «Brazos y Piernas» quiere decir que basta con una: el motor usa la que esté sana, sin preguntar al jugador. Lo que va con otra técnica se hace con lo mismo que ella. «Dónde da» solo se contesta si el sitio cambia el efecto («Cabeza», en Zutsū Uchi).

Lo que no es una categoría son sus datos: con qué técnica va, qué pide, nivel, Chakra, acciones, movimiento, cooldown, cuántas veces se usa, si tiene tope, y, si lleva Rango, sus metros. El movimiento que gasta solo se escribe si no es 0; «1 por segundo» es 1 en cada segundo en que la usa. Cómo se responde y qué la corta no se escribe: sale de la norma de sus categorías.

Cada efecto contesta además cuándo, qué hace, a quién (Usuario, Aliados o Enemigos) y cuánto dura. Si pasa y termina, «Al momento»; si deja un estado que hay que curar, «Hasta que se cure».

#### Las preguntas de los objetos

Solo las contestan las armas y las herramientas, las que llevan Objeto.

| Pregunta | Respuestas |
|---|---|
| ¿Qué Tamaño tiene? | 1 pequeño, 2 mediano, 3 grande. 0 si no ocupa |
| ¿Cuántos trae? | Los que da cada compra |
| ¿Cuántas manos pide? | 0, 1 o 2 |
| ¿Cuántos metros suma? | Los que añade al alcance de la técnica con que se usa |
| ¿Qué le pasa al usarlo? | Nada: sigue contigo. Se gasta: 1 menos. Si se arroja, se clava: cae donde acaba su línea y se puede recoger. Si no da a nadie, vuelve: regresa a la mano en línea recta y puede dar a quien esté en medio; si da o lo bloquean, cae ahí |

#### Cuándo se aplica cada efecto

El cuándo sale siempre de esta tabla, y las filas de una técnica van en este orden.

| Cuándo | Qué quiere decir |
|---|---|
| Siempre | Vale sin hacer nada |
| Al empezar el combate | Una vez, antes del primer turno |
| Al lanzarla | En cuanto se usa, dé o no dé |
| En respuesta | Al usarla contra un ataque que te llega |
| Al cruzarse | Tu golpe y el del rival, uno contra otro en el mismo segundo |
| Al ganar | Ganas la comparativa o la tirada de esa técnica |
| Al perder | La pierdes, o vas perdiendo el Choque |
| Al dar | El ataque llega al objetivo, aunque le paren una parte |
| Al dar limpio | Llega sin que nada lo pare |
| Al defenderse | Tu Bloqueo para todo el Daño, o tu Esquiva lo evita |
| Al recibir [qué] | Te da lo que nombra |
| Mientras dure | Desde que se aplica hasta que acaba |
| Cada turno | Al acabar cada turno mientras dure |
| Al librarse el rival | Justo cuando se iba a soltar |
| Al acabar | Cuando termina la técnica o el estado que nombra |

- Se le suma con «+» lo que haga falta: Con [estado], Sin [estado], Con ventaja, Con un rival a X metros, Sin un rival a X metros (ninguno a esa distancia o menos), Dentro del Umbral (le ganan por X o menos), Con [X] [acumulados], Con una sola arma, Con varias armas, Con un arma pequeña, mediana o grande, Con el mismo Tamaño o Con más Tamaño que el arma del rival, Con una mano libre, Requisito [X] de [atributo], de noche… Tienen que cumplirse todas.
- **Sin un Ataque en camino:** ningún rival tiene declarado contra él un Ataque que aún no se ha resuelto.
- **Requisito [X] de [atributo]:** hay que tener X o más de ese atributo, o de su modificador si lo dice. El motor lo mira antes de lanzar y, si no llegas, no te deja usarla. Si vale para toda la técnica, va en «Qué pide»; si es solo para una parte, en el «Cuándo» de esa fila.
- **Afinidad elemental:** los elementos de la afinidad de su clan que ya ha aprendido (sección 12). Si su clan tiene afinidad con Katon y aprende Katon, lo tiene con afinidad; si no lo aprende, o su clan pone «Ninguno», no. Con el mismo elemento: su jutsu y el del rival son del mismo.
- **Técnica vencida:** el jutsu que pierde un Choque.
- «En lugar de»: el usuario elige entre esa fila y la que nombra.
- Base, Rama y Especialidad, dichas en un efecto, son siempre las suyas: su base, su rama y las especialidades de su rama, nunca las de otro árbol. Una mejora que sirve en toda su rama dice «Rama y Especialidad».
- «Va con»: la técnica no se lanza sola. Se declara con la que nombra, en su misma acción, y se pagan las dos.
- Cómo va con ella: «Además», se suman las dos; «En lugar de sus efectos», los efectos son los de esta; «En lugar de sus categorías», la técnica nombrada conserva su Daño, sus efectos y su Naturaleza, y en lo demás lleva las categorías y los metros de esta: se responde a ella como dicen esas.

#### Con qué matiz

Un efecto puede llevar uno o varios, unidos con «+». El número del efecto no cambia: el matiz dice cómo se usa.

| Matiz | Qué quiere decir |
|---|---|
| Opcional | El jugador elige si lo usa |
| Contra quien lo retiene | Solo le afecta a quien sostiene el jutsu que retiene al usuario (control físico, control mental o ilusión), no a otro que lo ataque |
| A ciegas | El jugador elige en qué segundo lo usa, sin que la app le avise de si le llega algo. Si no llega nada, solo pierde el movimiento de ese segundo |
| Baja 1 por turno | La X del estado que deja baja 1 al acabar cada turno, en vez de quedarse o subir. A 0, se va |
| Misma estadística | La que se eligió en la otra fila |
| Hasta [X] | Lo que sube no pasa de X: «Hasta nivel 5» |
| Acumulable | Se suma a lo que ya haya de ese efecto |
| A elegir | El jugador elige cuál de los que nombra |
| Solo una | De todas las filas que lo llevan, el jugador elige una cada vez que la usa |
| En lugar de [efecto] | Sustituye a ese efecto |
| En Rango, En Área | En un Aumento de alcance: alarga solo la distancia, o agranda solo el área |
| En [técnica o efecto] | Solo cuenta para lo que nombra |
| En el siguiente Ataque, En la siguiente acción, En el segundo siguiente | Vale para eso, no para lo de ahora |
| En el mismo segundo | Solo vale para lo que haga en ese segundo |
| Contra [categorías, nivel o efecto] | Solo contra lo que las lleve, lo que sea de ese nivel o lo que cause ese efecto: «Contra nivel 0», «Contra Golpe sigiloso» |
| Salvo [categoría o efecto] | Vale para todo menos eso |
| Mismo objetivo | Solo contra el mismo |
| Misma técnica | Solo con la que ya había lanzado |
| Sin comparativa, Sin reintento, Sin mejoras | No se compara, no se repite el intento o no se le añaden mejoras |
| Solo mejoras | Solo cuentan las mejoras, no el Daño base |
| Igual que el primero | Repite armas, nivel y mejoras |
| Por cada arma | Una vez por cada arma que use. También: de más, pequeña, mediana o grande |
| Por cada [objeto] encima | Una vez por cada uno que lleve pegado o clavado: «Por cada Tetsubishi encima» |
| Con manos libres | Solo entran las armas que quepan en sus manos |
| Única en el turno | Si la usa así, no repite esa técnica en el turno |
| Solo de 1 acción | Vale si la acción gasta 1 |
| X vez por [turno, técnica, estado, combate o misión] | No se usa más veces |

#### Niveles: básico, medio y crítico

Solo van por niveles Sangrado, Lesión, Confusión, Restricción y Curación. En los demás, X es la cantidad.

| Nivel | X |
|---|---|
| Básico | De 1 a 14 |
| Medio | De 15 a 22 |
| Crítico | 23 o más |

- Lo que suma al mismo efecto en un mismo ataque se junta antes de mirar el nivel.
- Con 0 o menos, no hace nada.
- «Grave» es siempre crítico.

#### Nombres que aún llevan las técnicas

| En la técnica pone | Se lee como |
|---|---|
| Quemadura sin turnos, la de todo Katon | Lesión |
| Quemadura con turnos (Juudan Kakki, Chakra Negro, Katon: Onidoro, Tenrou Kaken) | Quemadura |
| Ráfaga | Sangrado |
| Electro | Parálisis, 1 turno |
| Presión | Empuje |
| Decaimiento | Miedo |
| Bloqueo, el que cierra Tenketsu | Bloqueo de Tenketsu |
| «Pasiva» en Hachi No Jutsu, Sakon No Chigiri, Kikaichu y Byakugō | Instantáneo o Mantenido, según lo que haga |

#### Cómo se lo dice Claude al motor

- `variante`: qué forma usa, si la técnica tiene varias. `cantidad`: cuántas unidades manda, o cuánto invierte. `blancos`: entre cuántos se reparte. `aliados`: a quién da su efecto. `con`: la especialidad que se suma. `centro`: a qué punto apunta (13.13).
- Una técnica que manda varias unidades se resuelve con un `resolver_ataque` por cada una.
- Lo que solo vale para una técnica o para un clan está en `reglas-motor` (`leer_documento`), con el nombre del clan o del tema: «Cómo lee el motor el texto de una técnica», «Detalles de los estados y efectos generales», «Controles, ilusiones y petrificaciones», «Ver y no ver», «Elementos, clima y luz», «Protecciones y reflejos», «Gigante», «Akimichi: Gordura, Baika, Nikudan Sensha y píldoras», «Hōzuki: Hidratación», «Terumi: fuentes de agua», «Shijin: Furor», «Sarutobi: Voluntad de Fuego», «Kamizuru y Aburame: enjambres», «Clones», «Inuzuka: Ninken, rastro, Tsūga y formas», «Seres creados por técnicas de clan», «Otras técnicas».

### 14.2 Categorías

Cada técnica lleva todas las que cumpla.

| Categoría | Qué significa | Su norma |
|---|---|---|
| Ataque | Causa Daño, u otro efecto del grupo Ataque | No se usa con los estados Asustado ni En pánico |
| Defensa | Evita o para un ataque | Es con lo que se responde a un Ataque |
| Movimiento | Cambia de sitio a quien la usa | No se usa con el estado Inmovilizado |
| Control | Decide o impide lo que hace el rival | Sin Ataque, no se responde con Defensa ni Choque: se comparan atributos y el empate es de quien se resiste |
| Debilitar | Baja algo al rival |   |
| Apoyo | Ayuda a quien la usa o a un aliado | No se responde con Defensa ni Choque: llega siempre |
| Curación | Devuelve Vida o Salud, o revive | Quita los estados Infectado, Sangrando y Lesionado |
| Terreno | Cambia el mapa | Su efecto va a todo el que entre, también a los aliados |
| Sigilo | Oculta | Da el estado Oculto a quien la usa o a lo que esconde, o Disfrazado a quien se transforma |
| Visión | Descubre a quien se oculta | Cambia el estado Oculto a Visible, o pone Reducción de Sigilo |
| Creación | Crea un clon, un ser o un arma | A un clon o un ser le da el estado Clon sólido, Clon ilusorio o Invocado |
| Ninjutsu | Usa chakra | Su Ataque se responde con Defensa o Choque |
| Taijutsu | Técnica física | Su Ataque se responde con Defensa, no con Choque. Contra otro Taijutsu se puede entablar |
| Bukijutsu | Usa un arma o una herramienta | Su Ataque se responde con Defensa, no con Choque. Si es Melee, no se usa con un arma Desarmada |
| Genjutsu | Ilusión | No se responde con Defensa ni Choque: se resiste con una tirada. Da el estado En una ilusión |
| Trampa | Se deja puesta y salta sola | Quien no la descubre no puede usar Defensa ni Choque |
| Herramienta | Objeto que se gasta | Cada uso gasta 1 de munición |
| Instantáneo | Se lanza, hace su efecto y termina | Interrumpir la corta solo en el segundo en que se lanza. El estado que deja dura 1 turno, si no se dice otra cosa |
| Canalizado | Quien la usa sigue ocupado en ella | La cortan Interrumpir y los estados Inmovilizado, Congelado, Dormido, Petrificado, Aturdido e Inconsciente |
| Concentración | No puedes perder la concentración mientras dura | La corta lo mismo que a Canalizado, el estado Cayendo y un Daño del 20 % de la Vida máxima |
| Mantenido | Se activa y sigue en marcha | La cortan no pagar su coste, deshacerla y el estado Inconsciente. El estado que deja dura mientras se mantenga, si no se dice otra cosa |
| Pasiva | Funciona sola, sin activarla ni gastar | No se responde y nada la corta |
| Melee | Cuerpo a cuerpo | Llega a 2 metros |
| Rango | A distancia | Llega a los metros que diga la técnica |
| Objetivo único | Va contra uno | Solo le llega a ese |
| Proyectil | Se lanza en línea recta | Le llega al primero de su línea que no lo esquive, del bando que sea |
| Área | Cubre una zona | Les llega a todos los de dentro, también a los aliados |
| Círculo | Área redonda | Les llega a todos los que estén dentro de su Radio |
| Cono | Área que se abre desde quien la usa | Les llega a todos los de dentro |
| Línea | Cubre una franja recta | Les llega a todos los de la franja |
| Amigable | Sin fuego amigo | No les llega a los aliados |
| Usuario | Quien la usa | El efecto va a quien la usa |
| Aliados | Su bando | El efecto va a los aliados |
| Enemigos | El bando rival | El efecto va a los enemigos |
| Boca | Sale de la boca | No se usa ni se mantiene con el estado Mudo |
| Voz | Hay que hablar o cantar | No se usa ni se mantiene con el estado Mudo |
| Sellos | Se hacen sellos con las manos | No se usa con el estado Brazo inútil |
| Ojos | Se hace con la mirada | No se usa con el estado Ciego |
| Brazos | Se hace con los brazos | No se usa con el estado Brazo inútil en los dos brazos |
| Piernas | Se hace con las piernas | No se usa con el estado Pierna inútil en las dos piernas |
| Vista | Genjutsu que entra por los ojos | No afecta a quien tiene el estado Ciego |
| Oído | Genjutsu que entra por el oído | No afecta a quien tiene el estado Sordo |
| Suelo | Llega por el suelo | No afecta a quien tiene el estado Volando. Si solo la lleva un efecto, vale para ese efecto y no para el resto de la técnica. También la lleva el terreno del escenario |
| Físico | Actúa sobre el cuerpo | Afecta al cuerpo. Su Control se resiste con Fuerza |
| Mental | Actúa sobre la mente | Afecta a la mente. Su Control se resiste con Destreza |
| Fuego | Elemento fuego | En un Choque tiene ventaja contra Viento |
| Viento | Elemento viento | En un Choque tiene ventaja contra Rayo |
| Rayo | Elemento rayo | En un Choque tiene ventaja contra Tierra |
| Tierra | Elemento tierra | En un Choque tiene ventaja contra Agua |
| Agua | Elemento agua | En un Choque tiene ventaja contra Fuego |
| Estado | Deja a alguien en un estado | Si no lleva Buff, el estado es malo |
| Buff | Da un estado bueno o una mejora | Solo la quita el efecto Quitar Buff o que acabe la técnica |
| Daño por Turno | Daño que se repite | Quita Vida al acabar cada turno |
| Elemental | Cualquiera de los cinco elementos | Entran todas las técnicas de Fuego, Viento, Rayo, Tierra y Agua |
| Yin | Naturaleza Yin | Entran todas las técnicas de tipo Yin |
| Yang | Naturaleza Yang | Entran todas las técnicas de tipo Yang |
| Chakra | Actúa sobre el Chakra | Afecta al Chakra o a los Tenketsu. Puede ir con Físico, como el Puño Suave |
| Corte | Corta, se clava o perfora |   |
| Clan | Es de ese clan, como Clan Nara |   |
| Base | La primera técnica de un árbol | Si es Pasiva funciona sola; si no, hay que activarla. Nombrada en un efecto, es la de su mismo árbol |
| Rama | El jutsu de una rama | Aplica siempre la Base de su árbol. Nombrada en un efecto, es la de su misma rama |
| Especialidad | Mejora el jutsu de su rama o le da otra forma | Va con la Rama de la que cuelga. Nombrada en un efecto, son las de su misma rama |
| Requisito | Pide algo para usarse: un atributo, un estado u otra técnica | Dice en «Qué pide» lo que necesita. Si no se cumple, no se usa |
| Dōjutsu | Técnica de los ojos de un clan | Entran las que llevan Ojos + Clan + Técnica |
| Senjutsu | Usa la energía natural | Entran las que reúnen o usan chakra natural. Solo las usa quien tiene un pacto |
| Senpō | Técnica del modo Sennin | Solo se usa con un estado Sennin |
| Invocación | Trae a un animal de un pacto | Entran todas las técnicas que invocan. Da el estado Invocado o Jefe invocado al animal |
| Técnica | Jutsu, golpe o especialidad | Entra todo lo que no es una Acción ni un Objeto |
| Arma | Un objeto que se empuña o se arroja, o una técnica que crea armas | Entran todas las que se empuñan o se lanzan. Una Acción no la lleva |
| Activable | Objeto que, una vez puesto, su dueño activa cuando quiere | Se activa con la Acción Activar un objeto |
| Objeto | Se lleva encima o en la mano | Entra todo lo que no es una Técnica ni una Acción. Ocupa el inventario según su Tamaño |
| Acción | Se hace en combate sin ser una técnica | Entra todo lo que no es una Técnica ni un Objeto |
| Todo | La llevan todas |   |

### 14.3 Efectos

Cada efecto está una sola vez. Una técnica con varias categorías se mira en cada grupo.

- Categorías: las que lleva sí o sí una técnica que causa ese efecto. Si unas la llevan y otras no, no está aquí: el Veneno puede ser Melee o Rango. Solo cuenta si lo causa ella. Si hace que lo causen otras técnicas, es de Apoyo. Si el efecto malo cae sobre el propio usuario, no pone categoría.
- A quién: lo dicen las categorías de la técnica (Usuario, Aliados, Enemigos, Objetivo único, Área, Amigable…). Aquí solo se escriben las excepciones, en «Qué hace».
- Da: el estado que deja. Lo que pasa, con sus números, está en ese estado.
- Quita: el estado que se va, sin poner otro en su lugar.
- Cambia: pasa de un estado a su pareja, o modifica el que ya tenía.

#### Ataque

| Efecto | Categorías | Qué hace | Estado que da | Estado que quita | Estado que cambia |
|---|---|---|---|---|---|
| Daño [X] | Ataque, Enemigos | −X de Vida |  | Dormido. Concentrado, si quita el 20 % de la Vida máxima o más. Si es de Fuego, también Congelado y Aceitado, que estalla. Si es de Agua, también Quemado | Oculto a Visible. También al usuario, por atacar |
| Daño contra heridos [X] | Ataque, Enemigos | −X de Vida más, si el objetivo está Sangrando o Lesionado |  |  |  |
| Daño contra defensas [X] | Ataque, Enemigos | −X más, solo a la Resistencia de muros, escudos y armaduras |  |  |  |
| Daño por Turno [X] | Ataque, Daño por Turno, Enemigos | −X de Vida al acabar cada turno, 3 turnos. La Resistencia no lo para. La misma técnica no se suma; técnicas distintas, sí |  |  |  |
| Quemadura [X] | Ataque, Daño por Turno, Estado, Físico, Enemigos | Quema: −X de Vida cada turno | Quemado [X] |  |  |
| Veneno [X] | Ataque, Daño por Turno, Estado, Físico, Enemigos | Envenena: −X de Vida cada turno | Envenenado [X] |  |  |
| Corrosión [X] | Ataque, Daño por Turno, Estado, Físico, Enemigos | Corroe: −X de Vida cada turno y gasta la armadura | Corroído [X] |  | Protegido con armadura: baja X cada turno |
| Infección [X] | Ataque, Daño por Turno, Estado, Físico, Enemigos | Infecta: quita Vida cada turno, y cada vez más | Infectado [X] |  |  |
| Sangrado [X] | Ataque, Corte, Estado, Físico, Enemigos | Abre una herida que quita Salud | Sangrando, del nivel de X |  |  |
| Lesión [X] | Ataque, Estado, Físico, Enemigos | Hiere y baja la Velocidad. Con «acumulable», se suma a la que ya le causó esa técnica | Lesionado, del nivel de X |  | Lesionado: si es acumulable, su X sube |
| Derribar | Ataque, Estado, Físico, Enemigos | Tira al suelo: levantarse gasta movimiento | Derribado |  | Volando a Cayendo |
| Lanzar al aire | Ataque, Estado, Físico, Enemigos | Lo levanta del suelo y lo deja caer |  | Concentrado | En el suelo a Cayendo |
| Empuje [X] | Ataque, Físico, Enemigos | Lo lanza X metros. Si choca, recibe de Daño los metros que faltaban |  |  | En el suelo a Cayendo, si se queda sin suelo |
| Cargas | Ataque, Daño por Turno, Estado, Físico, Enemigos | Deja 1 carga de toxina, o las que diga la técnica. Máximo 10 a la vez | Cargado, con la primera carga |  | Cargado: otra carga se suma y vuelve a empezar la cuenta |
| Robar Vida [X] | Ataque, Enemigos, Usuario | −Vida al objetivo y +Vida al usuario, la parte que indica (ver 14.5) |  |  |  |
| Perforar [X] | Ataque, Enemigos | Ignora X en total de todo lo que pare el golpe: Bloqueo, muros, armaduras y Resistencia a… |  |  |  |
| Golpe sigiloso | Ataque, Enemigos | Si gana la tirada de Sigilo, contra este golpe el objetivo no usa: Defensa ni Choque. Con «mismo objetivo», solo vale contra el rival al que dio el golpe anterior |  |  |  |
| Entablar | Taijutsu, Físico, Estado, Usuario, Enemigos | Se enzarza cuerpo a cuerpo con el objetivo y comparan sus golpes (13.5) | Entablado, los dos |  |  |
| Ventaja de Velocidad o Destreza | Ataque, Enemigos | Gana el empate en quién llega antes, y esquivarlo gasta 1 más de Esquiva |  |  |  |
| Pegar [qué] | Ataque, Físico, Enemigos | Le pone encima lo que nombra, sin Daño. Bloquearlo no lo evita. Cuando actúa, quien lo lleva no puede esquivarlo, pero sí bloquearlo |  |  |  |

#### Debilitar

| Efecto | Categorías | Qué hace | Estado que da | Estado que quita | Estado que cambia |
|---|---|---|---|---|---|
| Reducción de una estadística o atributo [X] | Debilitar, Estado, Enemigos. Si baja el Sigilo para descubrir a alguien, Visión en vez de Debilitar | −X a lo que nombra | Debilitado [X]; si es Velocidad, Ralentizado [X] |  |  |
| Daño aumentado [X] % de [categoría] | Debilitar, Estado, Enemigos | Los golpes que recibe le quitan un X % más | Vulnerable [X] |  | Vulnerable: otro se suma |
| Daño reducido [X] | Debilitar, Enemigos | Hace X menos de Daño |  |  |  |
| Extremidad incapacitada | Debilitar, Estado, Físico, Enemigos | Deja inútil un brazo o una pierna | Brazo inútil o Pierna inútil |  |  |
| Bloqueo de Tenketsu [X] | Debilitar, Chakra, Estado, Enemigos | Cierra X Tenketsu: regenera menos Chakra | Tenketsu bloqueados [X] |  |  |
| Restricción [X] | Debilitar, Chakra, Estado, Enemigos | Limita el nivel de los jutsus que puede lanzar | Restringido, del nivel de X |  |  |
| Chakra drenado [X] | Debilitar, Chakra, Enemigos | −X de Chakra, y nadie lo gana |  |  |  |
| Robar Chakra [X] | Debilitar, Chakra, Enemigos, Usuario | −X de Chakra al objetivo y +X al usuario (ver 14.5) |  |  |  |
| Coste de Chakra [X] | Debilitar, Chakra, Enemigos | +X de Chakra al coste de sus técnicas, hasta el turno siguiente o hasta que acabe la técnica |  |  |  |
| Mareo [X] | Debilitar, Estado, Enemigos | −X de Sigilo; a 0, lo deja Inconsciente | Mareado [X] |  |  |
| Confusión [X] | Debilitar, Estado, Enemigos | Baja el Sigilo según su nivel | Confundido, del nivel de X |  |  |
| Reducción de Visión [X] | Debilitar, Estado, Enemigos | Le cuesta X más descubrir a quien se oculta | Visión reducida [X] |  |  |
| Cegar | Debilitar, Estado, Enemigos | Le quita la vista | Ciego |  |  |
| Ensordecer | Debilitar, Estado, Enemigos | Le quita el oído | Sordo |  |  |
| Mudez [X] | Debilitar, Estado, Enemigos | Le quita la voz X turnos | Mudo, X turnos |  |  |
| Aceite [X] | Debilitar, Estado, Físico, Enemigos | Lo cubre de aceite, que estalla con Fuego | Aceitado [X] |  |  |
| Robar objeto [cuál] | Debilitar, Físico, Enemigos | El objetivo pierde el objeto que nombra y lo gana el usuario |  |  |  |
| Olvidar técnica | Debilitar, Mental, Enemigos | No puede usar una técnica, la que elija el usuario, mientras se mantenga |  |  |  |

#### Control

| Efecto | Categorías | Qué hace | Estado que da | Estado que quita | Estado que cambia |
|---|---|---|---|---|---|
| Inmovilización [X] | Control, Estado, Enemigos | Lo retiene en el sitio: no se mueve, pero actúa | Inmovilizado [X] | Concentrado, Girando |  |
| Parálisis [X] | Control, Estado, Enemigos | Baja X la Velocidad; a 0, no se mueve ni actúa | Paralizado [X] |  |  |
| Congelar | Control, Estado, Físico, Enemigos | Lo encierra en hielo: no puede hacer nada | Congelado | Concentrado, Girando | Volando a Cayendo |
| Dormir | Control, Estado, Enemigos | Lo duerme: no puede hacer nada hasta que reciba daño o despierte | Dormido | Concentrado, Girando | Volando a Cayendo |
| Petrificar | Control, Estado, Enemigos | Lo vuelve piedra poco a poco, de las piernas a todo el cuerpo | Petrificado | Concentrado, Girando | Volando a Cayendo |
| Aturdir | Control, Estado, Enemigos | Le quita lo que le queda del turno y casi todo el siguiente | Aturdido | Concentrado, Girando | Volando a Cayendo |
| Dejar inconsciente | Control, Estado, Enemigos | Solo si se cumple lo que pide la técnica | Inconsciente | Concentrado, Asustado, En pánico, Confundido | Volando a Cayendo |
| Asfixia | Control, Estado, Físico, Enemigos | Lo deja sin aire: si dura, pierde Vida | Asfixiado |  |  |
| Control | Control, Estado, Enemigos | Maneja su cuerpo: hace lo que decide el usuario | Controlado |  |  |
| Imitación | Control, Estado, Enemigos | El objetivo copia los pasos, las esquivas y los golpes del usuario, como en un espejo, salvo que una pared se lo impida. Acaba también si la sombra ya no llega | Controlado |  |  |
| Ilusión | Control, Genjutsu, Mental, Estado, Enemigos | Lo mete en un genjutsu y sufre lo que diga la técnica | En una ilusión |  |  |
| Miedo | Control, Mental, Estado, Enemigos | Lo asusta: no puede atacar. En pánico, tampoco moverse | Asustado, o En pánico si lo dice |  |  |
| Atraer | Control, Físico, Enemigos | Lo trae en línea recta hasta quedar a 1 metro del usuario, o los que diga la técnica. Un obstáculo lo para |  |  |  |
| Sujetar | Control, Estado, Físico, Enemigos | No lo deja alejarse, pero hace todo lo demás | Sujetado |  |  |
| Llevar consigo | Control, Físico, Enemigos | Al moverse, arrastra con él a quien tiene retenido |  |  |  |
| Interrumpir | Control, Enemigos | Anula el jutsu que lanza en ese segundo. Se corta: Canalizado y Concentración. El Golpe Rápido lo lleva solo si respondes con él a un jutsu |  | Concentrado, Girando |  |
| Desarme | Control, Estado, Físico, Enemigos | Le quita el arma de las manos. Volver a empuñarla le cuesta 1 acción | Desarmada |  | Empuñada a Desarmada |

#### Defensa

| Efecto | Categorías | Qué hace | Estado que da | Estado que quita | Estado que cambia |
|---|---|---|---|---|---|
| Resistencia [X] | Defensa, si protege a alguien | Para hasta X de Daño antes de romperse; lo que sobra pasa con sus efectos. Lo gastado no vuelve hasta que acabe el cooldown, aunque se pague otra vez |  |  |  |
| Dejar pasar [X] | Ninguna: es el precio de la técnica | De un golpe que bloquea, X de Daño le quita Vida en vez de gastar la Resistencia del Bloqueo. No trae los efectos del golpe, y el Bloqueo cuenta como que lo ha parado |  |  |  |
| Esquivar [nivel X] | Defensa, Usuario | Un ataque de nivel X o menos no le da |  |  |  |
| Chocar | Defensa, Usuario o Aliados | El siguiente Ninjutsu con Daño que lance en el turno choca con el que le llegue a él, o a un aliado que tenga a su alcance: gana el mayor y la diferencia sigue (13.7). Si la técnica dice «Contra Arma», también choca así un arma con otra, sin lanzar Choque antes |  |  |  |
| Rocoso | Defensa, Físico, Tierra | Suma [CCK/2] a la Resistencia de la estructura, que se queda en el campo |  |  |  |
| Armadura [X] | Defensa, Buff, Estado, Físico, Usuario o Aliados | Cubre el cuerpo: cada golpe quita X menos | Protegido con armadura [X] |  |  |
| Armadura destructible [X] | Defensa, Buff, Estado, Físico, Usuario o Aliados | Cubre el cuerpo y para X de Daño en total antes de romperse | Protegido con destructible [X] |  | Protegido con destructible: otra se suma |
| Resistencia a [categoría] [X] | Defensa, Buff, Usuario o Aliados | Resta X al Daño que recibe de esa categoría: Elemental, Fuego, Bukijutsu, Corte… Una mezcla de elementos la resta una sola vez |  |  |  |
| Resistencia a [efecto] [X] | Defensa, Buff, Usuario o Aliados | Resta X a ese efecto al recibirlo: Veneno, Sangrado… |  |  |  |
| Inmunidad a [categoría o efecto] | Defensa, Buff, Estado, Usuario o Aliados | Lo que nombra no le hace nada | Inmune a eso | El que cause lo que nombra |  |
| Desviar [qué ataques] | Defensa | El ataque sigue de largo y puede dar a otro. Nombra los ataques por nivel (nivel 3 o menos), por Daño o por categoría (Arma); si no nombra nada, vale contra todos. Lo que no nombra entra completo. No desvía los de categoría Área |  |  |  |
| Absorber | Defensa | El ataque desaparece. Lo que gana el usuario se escribe como otro efecto: Recuperar Chakra 20, Recuperar Vida 30… Vale contra cualquier ataque, salvo que la técnica ponga hasta qué nivel o Daño; lo que lo supera entra completo |  |  |  |
| Sellar | Defensa | El ataque queda guardado en un objeto. Vale contra cualquier ataque, salvo que la técnica ponga hasta qué nivel o Daño; lo que lo supera entra completo |  |  |  |
| Reflejo | Defensa, Buff, Usuario, Enemigos | El ataque del tipo que dice la técnica vuelve contra quien lo lanzó. Se quita tras ese golpe |  |  |  |
| Contraataque [X] | Defensa, Ataque, Buff, Usuario, Enemigos | Quien alcanza cuerpo a cuerpo a quien lo lleva recibe X de Daño. Se quita tras ese golpe o al acabar la técnica |  |  |  |
| Postura Defensiva | Defensa, Buff, Estado, Usuario | Esquiva o bloquea sola durante el turno | En Postura Defensiva |  |  |

#### Apoyo

| Efecto | Categorías | Qué hace | Estado que da | Estado que quita | Estado que cambia |
|---|---|---|---|---|---|
| Curación [X] | Apoyo, Curación, Físico, Usuario o Aliados | Devuelve Vida según la Salud: × 1 la básica, × 5 la media y × 10 la crítica |  | Infectado; Sangrando y Lesionado de su nivel o menos; Inconsciente, si era por la Vida a 0 |  |
| Salud Curada [X] | Apoyo, Curación, Físico, Usuario o Aliados | +X de Salud |  | Infectado; Sangrando y Lesionado de su nivel o menos; Inconsciente, si era por la Salud a 0 |  |
| Recuperar Vida [X] | Apoyo, Curación, Físico, Usuario o Aliados | +X de Vida, sin pasar del máximo |  | Infectado; Sangrando y Lesionado de su nivel o menos; Inconsciente, si era por la Vida a 0 |  |
| Recuperar Chakra [X] | Apoyo, Chakra, Usuario o Aliados | +X de Chakra, sin pasar del máximo |  | Inconsciente, si era por el Chakra a 0 |  |
| Recuperar una estadística [X] | Apoyo, Físico, Usuario o Aliados | +X a la que nombra, sin pasar del máximo. Si es Salud, es Salud Curada |  |  |  |
| Concentrarse | Apoyo, Buff, Estado, Chakra, Concentración, Usuario | Se queda quieto reuniendo Chakra | Concentrado |  |  |
| Chakra natural [X] | Apoyo, Senjutsu, Chakra, Usuario | +X de chakra natural, 10 como mucho |  |  |  |
| Revivir | Apoyo, Curación, Físico, Aliados | Devuelve a alguien caído o muerto hace poco, con la Vida y el Chakra que diga la técnica |  | Inconsciente, Sangrando y Lesionado |  |
| Quitar [estado o cantidad] | Apoyo, Usuario o Aliados, y Enemigos si lo dice la técnica | Si en vez de un estado pone un número, quita esa cantidad de estados malos, los que llevan Estado sin Buff |  | Los que nombra la técnica |  |
| Quitar Buff [cantidad] | Debilitar, Enemigos | Quita esa cantidad de Buff: estados buenos o efectos positivos |  | Los que llevan Buff |  |
| Aumento de una estadística o atributo [X] | Apoyo, Buff, Usuario o Aliados | +X a lo que nombra. También «+[X] de Nivel»: sube el nivel de esa técnica al lanzarla |  |  |  |
| Daño adicional [X] de [categoría] | Apoyo, Buff, Usuario o Aliados | +X al Daño de sus ataques de esa categoría |  |  |  |
| Aumento de alcance [X] | Apoyo, Buff, Usuario o Aliados | +X metros al Rango o al Radio de sus técnicas |  |  |  |
| Aumento de duración [X] | Apoyo, Buff, Usuario o Aliados | La técnica que nombra dura X turnos más |  |  |  |
| Ventaja en comparativa [X] | Apoyo, Buff, Usuario o Aliados | +X a su comparativa al retener, liberarse o entablar, según diga la técnica |  |  |  |
| Umbral [X] | Apoyo, Buff, Usuario | Si quien lo retiene le gana por X o menos: sabe que lo retienen, no obedece ni revela nada y solo hace lo que la técnica permita. En una ilusión, conserva además lo que el genjutsu le deje hacer |  |  | Inmovilizado, Controlado o En una ilusión: no es total |
| Comparativa [X] | Ninguna: es el número con el que compara la técnica | Lo que pone al retener, resistir o entablar, en lugar de lo de 14.5 |  |  |  |
| Abaratar técnicas [X] | Apoyo, Buff, Chakra, Usuario o Aliados | −X de Chakra al coste de sus técnicas, o de las que nombre |  |  |  |
| Ahorrar acciones [X] de [qué] | Apoyo, Usuario | Lo que nombra gasta X acciones, en vez de las suyas. 0 es gratis |  |  |  |
| Encadenar [técnica] [X] | Apoyo, Usuario | Justo después lanza lo que nombra, X veces como mucho, sin gastar otra acción. Cada una paga su Chakra. Con «solo mejoras», no hace su efecto base, pero sí el de sus mejoras |  |  |  |
| Acumular [X] de [qué] | Apoyo, Usuario | Guarda X puntos de lo que nombra, para otra fila de la técnica |  |  |  |
| Gastar [X] de [qué] | Ninguna: es el precio de la técnica | Quita X puntos de los que guardó Acumular, o de los que nombra. Si no le quedan bastantes, no puede usarla |  |  |  |
| Renunciar a [categoría] | Ninguna: es el precio de la técnica | El usuario no usa lo que lleve esa categoría, durante el tiempo que diga la técnica |  |  |  |
| Romper [qué] | Ninguna: es el precio de la técnica o del arma | El arma que usa deja de hacer lo que nombra: un efecto, o Todo | Roto [qué] |  |  |
| Permitir [qué] | Apoyo, Usuario | Usa lo que nombra aunque su estado no le deje |  |  |  |
| Quitar cooldown [de qué] | Apoyo, Usuario | Lo que nombra se puede volver a usar ya |  |  |  |
| Manejar armas [X] | Bukijutsu | Usa a la vez las armas cuyos Tamaños sumen X como mucho: 1 la pequeña, 2 la mediana y 3 la grande |  |  |  |
| Cambiar Tamaño [X] | Apoyo, Buff, Usuario | Su arma cuenta como si tuviera otro Tamaño: el doble, la mitad o X más. Cambia con él su Daño adicional, cuántas caben y qué armas desvía, salvo lo que excluya la técnica |  |  |  |
| Usar objetos [X] | Bukijutsu | Usa X Herramientas o Armas en la misma acción, solas o unidas. Con Acumulable, X más |  |  |  |
| Colocar [qué] | Apoyo, Físico, Usuario | Deja puesto en un sitio lo que nombra: un sello, una trampa o la punta de un hilo |  |  |  |
| Unir [qué] | Apoyo, Físico, Usuario | Ata lo que nombra a un arma o a otro objeto, y desde entonces van juntos |  |  |  |
| Recoger [qué] | Apoyo, Físico, Usuario | Coge lo que nombra, sea de quien sea, si está clavado, caído, puesto o pegado al usuario |  |  |  |
| Ocultar [qué] | Apoyo, Sigilo, Buff, Estado, Usuario | Tira Sigilo para que el rival no vea lo que nombra: un arma, un hilo, una trampa o una acción. El usuario no cambia de estado |  |  | Lo que nombra: Visible a Oculto, si gana la tirada |
| Sumar efectos [de qué] | Apoyo, Usuario | Su ataque causa además los efectos que nombra. Con un número, solo esa cantidad |  |  |  |
| Agotar | Ninguna: es el precio de la técnica | Al acabar, no puede atacar en el turno siguiente | Agotado, a quien la usa |  |  |
| Crecer | Apoyo, Buff, Estado, Físico, Usuario | Aumenta el tamaño y la fuerza del cuerpo | Gigante |  |  |
| Encoger | Apoyo, Buff, Estado, Físico, Usuario | Reduce el tamaño: más Sigilo y menos fuerza | Diminuto |  |  |
| Modo Sennin | Apoyo, Buff, Estado, Usuario | Entra en un modo Sennin si tiene los puntos de chakra natural que pide. Entrar no los gasta | Sennin Inicial, Imperfecto o Perfecto |  |  |
| Copiar [qué técnicas] | Apoyo, Usuario | Usa una técnica que ha visto entera, pagando su Chakra. Solo las que nombra, y durante los turnos que nombra |  |  |  |
| Deshacer [qué] | Apoyo, Usuario | Acaba lo que nombra, si es suyo y sigue activo: una técnica, un modo o una invocación. Deja de pagar su Chakra por turno |  | Los que daba lo que deshace |  |

#### Movimiento

| Efecto | Categorías | Qué hace | Estado que da | Estado que quita | Estado que cambia |
|---|---|---|---|---|---|
| Avanzar [X] | Movimiento, Físico, Usuario | Se mueve X metros, andando, trepando o saltando |  |  |  |
| Volar | Movimiento, Buff, Estado, Usuario | Se eleva y pasa por encima del suelo y los obstáculos. Vale también para quien lleve la técnica |  |  | En el suelo o Cayendo a Volando |
| Reaparecer [X] | Movimiento, Usuario | Pasa a un sitio a X metros como mucho, también a través de muros y sin gastar movimiento. Lo libra de lo que llega en ese segundo, salvo un área que cubra el sitio nuevo. |  |  |  |
| Enterrarse | Movimiento, Buff, Estado, Tierra, Usuario | Se mete bajo tierra, donde casi nada le alcanza |  |  | En el suelo a Bajo tierra |
| Tsūga | Movimiento, Ataque, Buff, Estado, Físico, Clan Inuzuka, Usuario, Enemigos | Gira en línea recta y golpea a quien se cruza. Puede seguir girando cada turno | Girando |  |  |
| Escapar | Movimiento, Usuario | Sale del combate |  |  |  |

#### Sigilo y Visión

| Efecto | Categorías | Qué hace | Estado que da | Estado que quita | Estado que cambia |
|---|---|---|---|---|---|
| Sigilo | Sigilo, Buff, Estado, Usuario | Tira Sigilo al cambiar de estado |  |  | Visible a Oculto, si gana la tirada |
| Disfrazarse | Sigilo, Buff, Estado, Usuario | Toma otro aspecto | Disfrazado |  |  |
| Detectar | Visión, Enemigos | Descubre sin tirada a todos los enemigos dentro del radio. No lo evitan la cobertura ni el humo |  |  | Oculto a Visible |
| Buscar | Visión, Enemigos | Tira Sigilo para descubrir a un enemigo |  |  | Oculto a Visible, si gana la tirada |
| Rastrear | Visión, Estado, Enemigos | Sigue a un enemigo: no puede ocultarse ni engañar con clones | Rastreado |  | Oculto a Visible |
| Ver a través | Visión, Buff, Usuario | No le afecta: Visión reducida por la noche, la niebla o el humo |  |  | A los enemigos que se oculten ahí: Oculto a Visible, para el usuario y su bando |

#### Creación y Terreno

| Efecto | Categorías | Qué hace | Estado que da | Estado que quita | Estado que cambia |
|---|---|---|---|---|---|
| Clones | Creación, Usuario | Crea copias del usuario, que luchan o solo engañan | Al usuario, Original. A cada copia, Clon sólido o Clon ilusorio |  |  |
| Invocar | Creación, Físico | Trae una criatura que lucha por el usuario | Invocado, o Jefe invocado si es un jefe |  |  |
| Crear arma | Creación, Arma, Físico, Usuario | Empuña el arma que dice la técnica, mientras siga activa |  |  |  |
| Terreno: lava | Terreno, Suelo, Estado, Físico | Quita el 10 % de la Vida máxima, una vez por turno, y causa Lesión: media si es del escenario, [MCCKx1] si es de un jutsu | Lesionado | Congelado |  |
| Terreno: llamas | Terreno, Suelo, Estado, Físico | Al acabar el turno causan Lesión: la que diga la técnica o, si no, [MCCKx1]. Duran 3 turnos, 1 sobre arena. Con aceite, Lesión [MCCKx2], o 30 si lo prende el escenario | Lesionado | Congelado |  |
| Terreno: arena | Terreno, Suelo, Físico | Se avanza una cuarta parte menos. No afecta a los de Suna |  |  |  |
| Terreno: barro | Terreno, Suelo, Físico | Se avanza una cuarta parte menos, si la técnica no dice otra cosa. No afecta a quien lo hizo |  |  |  |
| Terreno: agua | Terreno, Estado, Físico | Se anda por encima. Apaga las llamas que toca | Asfixiado, mientras siga debajo | Quemado |  |
| Terreno: hielo | Terreno, Físico | Congela el agua que toca y se anda por encima. El fuego y la lava lo derriten |  |  |  |
| Terreno: hueco | Terreno, Suelo, Estado, Físico | Agujero o grieta: quien queda encima cae, con 1 de Daño por metro. En un cráter se baja andando, sin caer |  |  | En el suelo a Cayendo, salvo en un cráter |
| Muro [X] | Defensa, Terreno | Para lo que pasa por él hasta recibir X de Daño; lo que sobra sigue. Se rompe, se trepa o se rodea |  |  |  |
| Cúpula [X] | Defensa, Terreno | Como un Muro, pero cierra por todos lados: nadie entra ni sale sin romperla, salvo quien la hizo, y tampoco salen los ataques de este |  |  |  |
| Humo o Niebla [X] | Terreno, Debilitar, Estado, Enemigos | X es 10 si es densa y 5 si es clara. Afecta a quien esté dentro o mire a través, salvo a quien tenga Ver a través. La natural de Kiri tampoco afecta a los de Kiri | Visión reducida [X], mientras siga ahí |  |  |
| Cambiar la escena | Terreno, Físico | Pone el clima, el día o la noche que dice la técnica |  |  | El momento o el clima de la escena, al que nombra la técnica |

### 14.4 Estados

Todas las tablas tienen las mismas columnas. «No usa» son las categorías de técnica que no puedes usar en ese estado; «se corta», las que tenías en marcha y pierdes; «no le afecta», las de los demás que no te hacen nada. «No usa: Todo» incluye también moverse, esquivar, bloquear y las acciones que no son técnicas.

#### Pierdes Vida o Salud

| Estado | Qué te pasa | Categorías | Qué lo quita |
|---|---|---|---|
| Quemado [X] | Pierdes X de Vida al acabar cada turno |  | 3 turnos, un ataque de Agua o estar bajo el agua |
| Envenenado [X] | Pierdes X de Vida al acabar cada turno |  | 3 turnos |
| Corroído [X] | Pierdes X de Vida al acabar cada turno, y tu armadura normal baja X hasta romperse |  | 3 turnos. La armadura perdida no vuelve sola |
| Sangrando | Pierdes Salud: 1 por el primer Sangrado, 2 por el segundo y 3 por el tercero. El medio quita 1 más por turno; el crítico, cada turno 1 más que el anterior |  | Vendaje, técnica de Curación de su nivel u hospital. No se va solo |
| Infectado [X] | Pierdes X de Vida al acabar cada turno, y X sube 1. Varias se juntan |  | Cualquier técnica de Curación. Cada punto de Salud perdido por Sangrado quita 1 |
| Asfixiado | Sin aire: bajo el agua, en una cárcel de agua o en un agarre que ahoga. Aguantas 3 turnos, o 6 con Pulmón de Buceador; después pierdes cada turno la décima parte de tu Vida máxima |  | Volver a respirar |

#### No puedes moverte o actuar

| Estado | Qué te pasa | Categorías | Qué lo quita |
|---|---|---|---|
| Inmovilizado [X] | 0 de movimiento, también para esquivar y bloquear. X ayuda a quien te retiene | No usa: Movimiento. Se corta: Canalizado y Concentración | Ganar la comparativa de 14.5, o que te suelten. Si es de un Agarre, también acertarle un Golpe Fuerte a quien te sujeta |
| Sujetado | No puedes alejarte de quien te sujeta. Lo demás lo haces igual, también esquivar en el sitio y bloquear |  | El final del turno siguiente |
| Paralizado [X] | X menos de Velocidad. A 0, inmóvil y sin usar ni las manos |  | El turno siguiente |
| Congelado | No puedes liberarte solo | No usa: Todo. Se corta: Canalizado y Concentración | Sus turnos, un ataque de Fuego, o tocar llamas o lava |
| Dormido | Estás dormido: no haces nada ni te defiendes | No usa: Todo. Se corta: Canalizado y Concentración | Sus turnos o cualquier daño |
| Petrificado | Un paso por turno: las piernas al recibirlo, el torso al turno siguiente y todo el cuerpo al otro | No usa: con el torso, Movimiento, Taijutsu y Bukijutsu; al final, Todo | Liberarte, si es una ilusión, o lo que diga la técnica |
| Aturdido | Pierdes lo que te queda del turno; después, 1 acción y 1 de movimiento por turno | Se corta: Canalizado y Concentración | Sus turnos |
| Derribado | Levantarte gasta 1 de movimiento en el turno siguiente |  | Levantarte |
| Entablado | Tú y un rival estáis enzarzados y comparáis vuestros golpes. Qué hace ahí cada Taijutsu, en la tabla de debajo | Contra el golpe que gana la comparativa, no usas: Defensa | Alejarse más de lo que el otro avanza en un segundo. Entablar tiene entonces 1 turno de cooldown para los dos |
| Inconsciente | También llegas aquí con la Vida o el Chakra a 0, o con una estadística de cuerpo a 0, salvo por Paralizado | No usa: Todo. Se corta: Canalizado y Concentración | Que se quite la causa. El primer turno despierto estás Aturdido |
| Controlado | Otro decide tus acciones y tu movimiento y gasta tu Chakra, también contra los tuyos. Si intenta hacerte daño, se activa tu Instinto De Supervivencia. Ver 14.5. Por tu cuenta solo puedes intentar liberarte |  | Ganar la comparativa de 14.5, o que te suelten |

**Entablado: los golpes de Taijutsu**

Estando Entablado, estas técnicas hacen lo que dice esta tabla en lugar de lo suyo. Cuestan el mismo Chakra. Solo hace efecto el golpe que gana la comparativa. Cada uno elige su golpe en secreto, sin gastar su Hide, y se ven al resolver.

| Golpe | Comparativa | Vence a | Al ganar |
|---|---|---|---|
| Golpe Rápido | [MDESx2] | Agarre | −[FUE/2] de Vida |
| Golpe Fuerte | [MFUEx2] | Golpe Rápido | −[FUEx1] de Vida |
| Agarre | [MFUE+MDES] | Golpe Fuerte | Sujetar, hasta el final del turno siguiente, y +[MFUEx1] a la comparativa de tu siguiente golpe. Se paga una vez, no cada turno |

- Ventaja: quien usa el golpe que vence al otro tiene +[MFUEx1] a su comparativa.
- Golpes distintos y empate: se anulan los dos.
- Mismo golpe: gana el que hace más Daño; con dos Agarres, quien tiene más Fuerza. No cuentan las mejoras de comparativa.
- Ninguno de los tres tiene cooldown. Lo demás (armas, jutsus, objetos) se usa como siempre.

Las especialidades dicen ellas mismas si piden estar Entablado y qué hacen entonces.

#### Estás más débil

| Estado | Qué te pasa | Categorías | Qué lo quita |
|---|---|---|---|
| Lesionado | Menos Velocidad: 1 la básica, 3 la media y 5 la crítica o «grave» |  | Vendaje, técnica de Curación de su nivel u hospital. No se va solo |
| Brazo inútil | 1 acción menos por turno | No usa: Sellos. Con los dos inútiles, tampoco Brazos | Lo que diga la técnica. Amputado, nada |
| Pierna inútil | 1 de movimiento menos por turno | Con las dos inútiles, no usa: Piernas | Lo que diga la técnica. Amputada, nada |
| Tenketsu bloqueados [X] | X menos de Tenketsu, así que regeneras menos Chakra |  | Lo que diga la técnica |
| Restringido | Solo jutsus hasta nivel 4 la básica, 3 la media y 1 la crítica. Cada nivel de más bloquea 1 Tenketsu |  | Lo que diga la técnica |
| Debilitado [X] | X menos en la estadística o el atributo que nombra |  | Fin de la técnica; si es instantánea, el final del turno siguiente |
| Ralentizado [X] | X menos de Velocidad |  | Igual que Debilitado |
| Vulnerable [X] | Cada golpe te quita un X % más, de Todo o de la categoría que nombra. Varios se suman |  | Fin de la técnica |
| Cargado [X] | Llevas X cargas, 10 como mucho. Cada una te quita su Daño al acabar cada turno. Otra carga se suma y vuelve a empezar la cuenta de turnos |  | Sus turnos: se van todas a la vez |
| Agotado | Has forzado el cuerpo o la mente para liberarte | Solo usa: Defensa, Movimiento y Acción, sin Ataque ni Choque | El final del turno siguiente |
| Aceitado [X] | El siguiente ataque de Fuego que te dé hace estallar el aceite: X de Daño más |  | Al estallar |

#### Mente y sentidos

| Estado | Qué te pasa | Categorías | Qué lo quita |
|---|---|---|---|
| Mareado [X] | X menos de Sigilo. A 0, Inconsciente |  | Lo que diga la técnica |
| Confundido | Menos Sigilo: 5 la básica, 7 la media y 10 la crítica |  | Recuperas 1 por turno |
| Visión reducida [X] | Restas X a la tirada para descubrir a quien se oculta |  | Fin de la técnica |
| Ciego | Además, 10 de Visión reducida | No usa: Ojos. No le afecta: genjutsus de Vista | Sus turnos |
| Sordo | No oyes | No le afecta: genjutsus de Oído | Sus turnos |
| Mudo | No puedes hablar | No usa ni mantiene: Boca y Voz | Sus turnos |
| En una ilusión | Sufres lo que diga el genjutsu |  | Ganar la tirada de 14.5, que se repite sola cada turno, o que la dejen de mantener |
| Asustado | Tienes miedo: no puedes atacar | Solo usa: Defensa, Movimiento y Acción, sin Ataque ni Choque | Fin de la técnica o caer Inconsciente |
| En pánico | El miedo te bloquea: no puedes atacar ni moverte del sitio | Solo usa: Defensa y Acción, sin Ataque, Movimiento ni Choque | Fin de la técnica o caer Inconsciente |

#### Parejas: siempre estás en uno de los dos

| Estado | Qué te pasa | Categorías | Qué lo quita |
|---|---|---|---|
| Visible | El otro bando te ve |  | Pasar a Oculto |
| Oculto | Ningún rival te ve. Lo lleva también una cosa escondida: un arma, un hilo, una trampa o una sombra. Ver 14.5 | Contra tu ataque, el rival no usa: Defensa ni Choque | Pasar a Visible |
| Rastreado | Eres Visible siempre para el bando que te rastrea, y sabe que eres el Original aunque tengas clones |  | Que deje de rastrearte |
| Disfrazado | El rival te ve con otro aspecto y no sabe que eres tú |  | Que te descubra con su tirada de Sigilo, o el fin de la técnica |
| En el suelo | El de siempre. Te frenan los obstáculos y el terreno, y te afecta lo que lleva Suelo |  | Pasar a Volando, a Cayendo o a Bajo tierra |
| Volando | Pasas por encima de los obstáculos | No le afecta: Suelo | Fin de la técnica, o un efecto de Volando a Cayendo |
| Cayendo | Entre Volando y En el suelo. 1 acción y 0 de movimiento, salvo 1 para agarrarte. Si llegas abajo, 1 de Daño por metro |  | Agarrarte, volar o llegar abajo |
| Bajo tierra | Te alcanzan también el Raiden No Jutsu, un Terreno: hueco y quien también esté Bajo tierra | No le afecta: Todo, salvo Tierra | Salir, o el fin de la técnica |
| Empuñada | La lleva un arma: la tienes en la mano. Es la que cuenta cuando una técnica dice «Arma empuñada», y ocupa tu mano, o las dos si las pide |  | Guardarla, arrojarla o que te desarmen |
| Desarmada | La lleva un arma: la llevas encima, pero no en la mano | No usa: Bukijutsu + Melee con esa arma | Empuñarla. Si te la quitó un Desarme, cuesta 1 acción |
| Roto [qué] | Lo lleva un arma: no causa el efecto que nombra, y lo demás sigue igual. Roto [Todo]: no hace nada | Con Roto [Todo], no usa: Todo con esa arma | Acabar el combate |

#### Te ayudan

| Estado | Qué te pasa | Categorías | Qué lo quita |
|---|---|---|---|
| Concentrado | Recuperas Chakra cada segundo | No usa: Todo | Dejarlo, Interrumpir, un golpe que te quite el 20 % de la Vida máxima, o quedar Aturdido, Inmovilizado, Congelado, Dormido, Petrificado, Inconsciente o Cayendo |
| En Postura Defensiva | Contra cada Ataque, el motor usa por ti la Esquiva de nivel 1, sin mejoras; si no puede, el Bloqueo. No gastas más acciones ni movimiento, pero pagas el Chakra de las dos |  | Acabar el turno |
| Girando | Sigues en el Tsūga: embistes otra vez con 1 acción y pagas su Chakra cada turno | Solo usa: Clan Inuzuka | Deshacerlo, Interrumpir, o quedar Aturdido o Inmovilizado |
| Protegido con armadura [X] | Cada golpe te quita X menos. No se gasta con los golpes; solo la baja Corroído. Ver 14.5 |  | Fin de la técnica o llegar a 0 |
| Protegido con destructible [X] | Para el daño antes que tu Vida y se va gastando. Ver 14.5 |  | Fin de la técnica o llegar a 0 |
| Inmune | Lo que nombra no te hace nada | No le afecta: lo que nombre | Fin de la técnica |
| Gigante | +5 a las estadísticas de cuerpo, +1 a los modificadores y un Escudo de [FUE+CCK] que se rehace cada turno. No esquivas a quien no es gigante y solo entablas con otro gigante |  | Fin de la técnica |
| Diminuto | +5 de Sigilo y −5 al resto del cuerpo; +1 a MDES y MINT, −1 a MFUE y MCCK. Haces la mitad de daño, esquivas sin cooldown y no bloqueas a quien no es diminuto |  | Fin de la técnica |
| Sennin Inicial | Entras con 3 puntos de chakra natural y ganas 1 por turno. Tus jutsus de pacto suman [MCCKx2] de Daño sin gastar puntos. Reserva extra de 100 de Chakra | Puedes usar: Senpō, solo los de tu pacto | Salir. Con más de 7 puntos no puedes, salvo que tengas Sennin Perfecto |
| Sennin Imperfecto | Entras con 5 puntos. +5 a las estadísticas de cuerpo, sin límite. Reserva extra de 200 de Chakra. Se junta con Sennin Inicial | Puedes usar: Senpō, solo los de tu pacto | Salir. Con más de 7 puntos no puedes |
| Sennin Perfecto | Entras con 10 puntos y gastas 5 por turno. +10 a las estadísticas de cuerpo, sin límite, y el doble de Daño del Senjutsu. Reserva extra de 300 de Chakra. Se junta con Sennin Inicial | Puedes usar: Senpō, solo los de tu pacto | Salir, o no poder pagar los 5 puntos al acabar el turno |

#### Qué eres

Los que luchan aparte tienen 1 acción y 3 de movimiento propios. Los números valen si la técnica no dice otros.

| Estado | Quién lo lleva | Qué tiene | Qué lo quita |
|---|---|---|---|
| Original | Quien ha creado clones | Un ataque contra ti puede ir a un Clon. Ver 14.5 | Que no quede ningún Clon sin descubrir |
| Clon sólido | Cada copia que puede luchar | Parece el Original. 20 % de su Vida, 80 % de su Chakra, 5 menos en los atributos y 3 menos en las estadísticas de cuerpo | Quedar Aturdido, Inconsciente o sin Vida ni Chakra, él o su Original |
| Clon ilusorio | Cada copia que solo engaña | Parece el Original. No actúa, no hace daño y no tiene Vida. Quien lo ataca gasta el ataque y sufre lo que diga la técnica | Que lo ataquen, el fin de la técnica, o que su Original quede Inconsciente o sin Vida ni Chakra |
| Ninken | Solo el perro de un Inuzuka | 50 % de la Vida y 80 % del Chakra de su dueño, 5 menos en los atributos, 3 menos en las estadísticas de cuerpo y la Velocidad de su dueño más su [MDESx1] | Nada: lo lleva siempre |
| Invocado | Invocaciones y seres creados por una técnica | Solo sabe la técnica para la que lo invocan. Invocarlo gasta 1 acción y el Chakra de su dueño, y eso ya paga su acción de ese turno. Cada turno siguiente que actúe se vuelve a pagar. Quedarse sin actuar no cuesta | Quedar sin Vida, el fin de la técnica, que su dueño lo retire, o que este quede Inconsciente o sin Chakra |
| Jefe invocado | Los jefes de invocación | Su propia ficha, con su Vida, su Chakra y 3 acciones. Invocarlo gasta 1 acción y el Chakra de su dueño; tenerlo en el campo no cuesta, y él paga lo que lanza. Acude y se marcha si quiere: lo decide Claude según su carácter | Quedar sin Vida, marcharse, que su dueño lo retire, o que este quede Inconsciente o sin Chakra |

#### Estados de la escena

No los lleva un personaje: los lleva la escena y afectan a todos los que están en el mapa, de los dos bandos, también clones, Ninken e invocaciones. La escena tiene siempre un estado de momento y, si lo hay, uno de clima, los dos a la vez. Si varios dan Visión reducida, solo cuenta la mayor.

**Momento**

| Estado | Qué les pasa a todos | A quién no | Qué lo cambia |
|---|---|---|---|
| De día | Valen los efectos con la condición «de día» |  | Que pase el tiempo |
| De noche | Visión reducida 5. Valen los efectos «de noche» | Quien esté a 10 metros de un fuego o a 5 de la lava, o tenga Ver a través | Que pase el tiempo |
| Amanecer o anochecer | Valen los efectos «de día» y «de noche» |  | Que pase el tiempo |
| Sin cielo | Cueva o interior cerrado: Visión reducida 5. No valen «de día» ni «de noche», y el clima no entra | Quien esté a 10 metros de un fuego o a 5 de la lava, o tenga Ver a través | Salir |

**Clima**

| Estado | Qué les pasa a todos | A quién no | Qué lo quita |
|---|---|---|---|
| Despejado | Nada |  | Otro clima |
| Lluvia | El suelo queda Húmedo |  | Que pare u otro clima |
| Nieve | El suelo queda Húmedo |  | Que pare u otro clima |
| Niebla | Visión reducida 5 si es clara y 10 si es densa. Kiri empieza siempre con niebla clara | Quien tenga Ver a través. En la natural de Kiri, los de Kiri | Que se levante u otro clima |
| Tormenta de arena | Visión reducida 10. Solo en Suna y su desierto | Quien esté en una cueva o tenga Ver a través | Que pare o irse de allí |
| Húmedo | Se puede usar Hyōton de Yukigakure, y los de Yukigakure tienen 5 más de Control de Chakra |  | Acabar el combate |

Húmedo también lo deja un ataque de Agua, y se suma a cualquier clima.

**Clima de los Otenki**

Lo pone una técnica de Clan Otenki y sustituye al clima que haya. Acaba con sus turnos, con otro clima o si el Otenki queda Inconsciente.

| Estado | 25 % más de Daño | 25 % menos de Daño | Cuesta 10 menos | Cuesta 10 más | Además, a todos |
|---|---|---|---|---|---|
| Soleado | Fuego | Agua | Tierra | Viento |  |
| Nublado | Rayo | Tierra | Agua | Fuego |  |
| Lluvioso | Rayo | Fuego | Agua | Tierra | El suelo queda Húmedo |
| Brumoso | Agua | Tierra | Viento | Rayo | Visión reducida 10, y no se ve a más de 15 metros |
| Nevado | Viento | Rayo | Agua | Tierra | El suelo queda Húmedo |
| Ventoso | Rayo | Tierra | Viento | Fuego | Ralentizado [MDESx1], o [MDESx2] con menos de 60 de Fuerza |
| Caluroso | Tierra | Viento | Fuego | Agua | Chakra drenado 5 por turno. El agua y la nieve se secan a los 3 turnos |
| Tormentoso | Rayo | Fuego | Viento | Tierra | El suelo queda Húmedo. Los ataques de Rayo llegan 5 metros más lejos |

Las técnicas que potencian el clima o lo vuelven extremo dicen en su texto lo que cambian.

### 14.5 Reglas que valen para varios

#### Oculto y Visible

Cada bando comparte lo que ve: si un solo rival te ve, eres Visible para todos los suyos. Vale igual para el jugador y para los enemigos. Clones, Ninken e invocaciones también ven para su bando.

| Cómo te ocultas | Tirada | Hasta cuándo |
|---|---|---|
| Sin línea de visión: detrás de un árbol, una roca o un muro | Ninguna | Hasta que un rival tenga línea hasta ti |
| Con Sigilo, a la vista o detrás de algo | Una por bando al ocultarte, y otra cada turno | Hasta que te descubran, ataques o te den |
| Dentro del humo o la niebla densa | Una por bando al entrar, y otra cada turno, gratis | Hasta que salgas, se disipe, te descubran, ataques o te den |

- Quién tira: por cada bando, solo el que mejor descubre, con su Sigilo, su visión y sus dōjutsu.
- La tirada: 1d20 + Sigilo de quien se oculta, contra 1d20 + Sigilo de quien busca, menos su Visión reducida. Un 20 suma 5 más. Si empatan, lo descubren.
- La marca: los rivales solo pueden apuntar a donde te vieron por última vez. Si no te han visto en todo el combate, no hay marca.
- Salir de detrás de algo: de Oculto a Visible en cuanto un rival tenga línea hasta ti. Con el efecto Sigilo ganado, sigues Oculto.
- Ver no es alcanzar: si te ve un compañero suyo, el árbol sigue parando el ataque del rival.

#### Clones

- Una tirada cada turno; si la gana el rival, descubre un Clon, que sale en el mapa con los ojos en X.
- Si lo pierde de vista, vuelve a engañarlo.
- El Sharingan los distingue sin tirar.

#### Qué para un golpe

- Si se para todo el daño con una armadura, no entra ningún efecto. Si pasa algo de daño, entran.
- Orden: primero Esquiva, Bloqueo, Choque y muros. A lo que pasa se le suma el Daño aumentado. Después restan, por orden, la Resistencia a su categoría, la Armadura destructible y la Armadura. Lo que queda quita Vida.
- Varias destructibles se suman. De las normales solo cuenta la mayor.
- Resistencia a… no es una armadura: es el propio cuerpo, que aguanta mejor solo lo que nombra.

#### Robar Vida y Chakra

- Cuánto: solo lo que el objetivo pierde de verdad, después de armaduras y defensas. Si no pierde nada, no se roba nada.
- Al máximo: si quien roba ya está lleno, el objetivo lo pierde igual y lo que sobra se desperdicia.
- Cuándo: al acertar, o al cerrar cada turno mientras siga el contacto o la técnica.
- A dónde va: a quien roba, salvo que la técnica diga otra cosa.
- Robar Salud es distinto: pasa puntos de la estadística, no de Vida.

#### Varios estados a la vez

Los que te dejan quieto no se suman, manda el más fuerte: Petrificado, Congelado, Dormido, Inmovilizado y Aturdido, en ese orden. Los demás conviven. Al acabar el combate solo siguen Sangrando y Lesionado, hasta que se curen.

#### Lo que causa cada elemento

Lo que causa todo jutsu de un elemento puro va en su jutsu base, no aquí: Katon causa Lesión; Fuuton, Sangrado; Raiton, Parálisis 1 turno; Suiton, Empuje; y Doton, Rocoso. Si la técnica pone además otro efecto, se aplican los dos: un Katon con «Quemadura 3 turnos» deja Lesionado y Quemado.

#### Resistir y liberarse

| Te hacen | Resistes con | Contra |
|---|---|---|
| Inmovilización o Control del cuerpo | Fuerza, sin dado | Inteligencia, sin dado |
| Control de la mente | Destreza, sin dado | Inteligencia, sin dado |
| Ilusión | 1d20 + Control de Chakra | 1d20 + Inteligencia |

- Las técnicas de Clan Nara usan Control de Chakra en vez de Inteligencia. Si la técnica dice otra comparativa, vale la suya.
- Si empatan, gana quien resiste.
- Liberarse gasta 1 acción y repite la misma comparativa. Suma 10 por cada turno atrapado; en Inmovilizado [X], quien retiene suma X.
- En una ilusión, la tirada se repite sola al acabar cada turno, sin gastar acción, desde el turno siguiente a caer. También suma 10 por turno, y un 20 suma 5 más. Con 1 acción se puede tirar otra vez.
- Al salir de una ilusión se va todo lo que hacía, menos Sangrando, Lesionado, Infectado y Mareado.
- Instinto De Supervivencia: si un jutsu Yin te tiene Inmovilizado, Controlado o En una ilusión y quien te tiene intenta hacerte daño, o percibes un ataque contra ti, pierde [MINTx5 tuyo] de Inteligencia ese turno para retenerte.

#### Lo que salta solo

No son efectos de una técnica: el motor los aplica en cuanto se cumplen sus condiciones, sin gastar nada más. Son dos golpes enfrentados, que entablan Taijutsu (13.5), dos armas arrojadas que se cruzan en el aire (15.1) y las trampas, desde el turno siguiente a ponerlas (13.12).

### 14.6 Acciones

Van en la misma lista que las técnicas y se leen igual. Llevan la categoría Acción en vez de Técnica.

| Acción | Categorías | Efecto | Estado que da, quita o cambia | Qué gasta | Herramienta |
|---|---|---|---|---|---|
| Moverse | Acción, Movimiento, Físico, Instantáneo, Usuario | Avanzar [Velocidad/2] |  | 1 de movimiento por segundo | `mover` |
| Levantarse | Acción, Requisito, Apoyo, Físico, Instantáneo, Usuario | Quitar Derribado | Quita Derribado | 1 de movimiento |  |
| Agarrarse a la pared | Acción, Requisito, Apoyo, Físico, Instantáneo, Usuario, Brazos | Parar la caída, desde el turno siguiente a empezar a caer | Cayendo a En el suelo | 1 de movimiento |  |
| Huir | Acción, Movimiento, Físico, Instantáneo, Usuario | Sale del combate si al acabar el turno es más rápido que quienes lo persiguen |  | 1 acción | `huir_o_respirar`, «huir» |
| Ocultarse | Acción, Sigilo, Buff, Estado, Físico, Instantáneo, Usuario | Sigilo | Visible a Oculto, si gana la tirada | 1 acción | `tirada_sigilo`; al moverse, con `moverse` |
| Buscar | Acción, Visión, Físico, Instantáneo, Rango, Objetivo único, Enemigos | Buscar | Oculto a Visible, si gana la tirada | 1 acción. Se suma a la tirada de cada turno (14.5) | `tirada_sigilo` con `buscar` |
| Rastrear (Ninken) | Acción, Requisito, Visión, Estado, Físico, Instantáneo, Rango, Objetivo único, Enemigos | Rastrear | Da Rastreado. Oculto a Visible | La acción del Ninken | `herramienta`, «olfatear» |
| Marcar (Ninken) | Acción, Requisito, Visión, Estado, Amigable, Físico, Instantáneo, Rango, Área, Círculo, Enemigos | Rastrear, hasta a [MDESx1] rivales | Da Rastreado. Oculto a Visible | La acción del Ninken | `herramienta`, «marcar» |
| Mordisco | Acción, Requisito, Ataque, Taijutsu, Corte, Estado, Físico, Instantáneo, Melee, Objetivo único, Enemigos | −[X] de Vida y Sangrado [X]. El Ninken: −[FUE/2] de Vida y Sangrado [MDESx1 de su dueño] | Da Sangrando | 1 acción y 5 de Chakra de quien muerde | `tecnica_npc` |
| Concentrarse | Acción, Apoyo, Buff, Estado, Chakra, Concentración, Usuario | Concentrarse. +Chakra: lo normal el primer segundo y +[2 × Tenketsu] cada segundo más | Da Concentrado | 1 acción por segundo | `concentrarse` |
| Regenerar Chakra | Acción, Apoyo, Chakra, Instantáneo, Usuario | +[4 × Tenketsu] de Chakra |  | 1 acción. Ese segundo no usa: Defensa | `regenerar_chakra` |
| Meditar | Acción, Senjutsu, Apoyo, Chakra, Concentración, Usuario | +[1] de chakra natural |  | El turno | `senjutsu` |
| Liberarse | Acción, Requisito, Apoyo, Físico, Mental, Instantáneo, Usuario | Quitar el estado que lo retiene, si gana la comparativa de 14.5 | Quita Inmovilizado, Controlado o En una ilusión, y Petrificado si es una ilusión | 1 acción | `resistir_control` con `liberandose` |
| Quitarse algo de encima | Acción, Requisito, Apoyo, Físico, Instantáneo, Usuario, Brazos | Se quita un sello explosivo pegado o un Tetsubishi clavado |  | 1 acción cada uno | `herramienta`, «recoger» |
| Limpiarse | Acción, Requisito, Apoyo, Físico, Instantáneo, Usuario | Se quita la baba de Fushoku-Sei Suraimu | Quita Corroído | Agua, un Suiton o un Fuuton | `huir_o_respirar`, «limpiar_baba» |
| Empuñar un arma | Acción, Requisito, Apoyo, Físico, Instantáneo, Usuario, Brazos | La lleva a la mano, para atacar o bloquear con ella | Desarmada a Empuñada | Nada |  |
| Volver a empuñar | Acción, Requisito, Apoyo, Físico, Instantáneo, Usuario, Brazos | Llevar el arma a la mano, si te la quitó un Desarme | Desarmada a Empuñada | 1 acción |  |
| Guardar un arma | Acción, Requisito, Apoyo, Físico, Instantáneo, Usuario, Brazos | Deja la mano libre | Empuñada a Desarmada | Nada |  |
| Recoger un arma | Acción, Requisito, Apoyo, Físico, Instantáneo, Melee, Usuario, Brazos | Recupera un arma clavada o caída a 2 m o menos |  | 1 acción | `herramienta`, «recoger» |
| Combinar objetos | Acción, Herramienta, Bukijutsu, Apoyo, Físico, Instantáneo, Usuario, Brazos | Une un hilo, un sello o una bomba de humo a un arma o a otro objeto |  | 1 acción | `herramienta`, «atar» |
| Combinar sello e hilo | Acción, Herramienta, Bukijutsu, Apoyo, Físico, Instantáneo, Usuario, Brazos | Une un sello explosivo y un hilo a la misma arma |  | 3 acciones | `herramienta`, «atar» |
| Colocar un sello | Acción, Herramienta, Bukijutsu, Apoyo, Físico, Instantáneo, Melee, Usuario, Brazos | Lo deja en un sitio a 2 m o menos, listo para detonarlo |  | 1 acción | `usar_tecnica` con BUKI003R |
| Pegar un sello a un rival | Acción, Herramienta, Bukijutsu, Ataque, Físico, Instantáneo, Melee, Objetivo único, Enemigos, Brazos | Sin Daño: si no lo esquiva, lleva el sello encima |  | 1 acción por sello | `usar_tecnica` con BUKI003R |
| Activar un objeto | Acción, Requisito, Herramienta, Bukijutsu, Ataque, Estado, Físico, Instantáneo, Rango, Área, Círculo, Aliados, Enemigos, y Corte si lo lleva el objeto | Hace saltar un objeto suyo que lleve Activable: el sello estalla y la Kunai Granada con hilo suelta las hojas, sin límite de metros. Daño y efectos del objeto | Los del objeto | 1 acción, desde el turno siguiente a dejarlo | `herramienta`, «detonar» |
| Tirar del hilo | Acción, Requisito, Bukijutsu, Ataque, Físico, Instantáneo, Rango, Línea, Enemigos, y Corte y Estado si los lleva el arma, Brazos | El arma vuelve a la mano y golpea a quien esté en medio: Daño y efectos del arma | Los del arma | 1 acción | `herramienta`, «tirar_hilo» |
| Soltar o coger el hilo | Acción, Requisito, Herramienta, Bukijutsu, Apoyo, Físico, Instantáneo, Usuario, Brazos | Deja la punta del hilo en el suelo, o la vuelve a coger a 2 m o menos |  | Nada | `herramienta`, «soltar_hilo» y «coger_hilo» |
| Lanzar una bomba de humo | Acción, Herramienta, Bukijutsu, Terreno, Control, Debilitar, Estado, Físico, Instantáneo, Rango, Área, Círculo, Aliados, Enemigos, Brazos | Llega a [MFUEx10] metros. Humo [10], 2 turnos. Inmovilización, 2 segundos, a quien tenga menos Destreza que quien la lanza | Da Visión reducida [10], mientras siga ahí, e Inmovilizado | 1 acción | `usar_tecnica` con BUKI003R |
| Colocar una trampa | Acción, Trampa, Herramienta, Bukijutsu, Apoyo, Físico, Instantáneo, Usuario, Brazos | Deja puesta la trampa, que salta sola (14.5). Lo que hace al saltar es del objeto o la técnica que lleva |  | 3 acciones | `trampa`, «colocar» |
| Usar el Botiquín | Acción, Herramienta, Bukijutsu, Apoyo, Buff, Curación, Físico, Instantáneo, Melee, Objetivo único, Usuario, Aliados, Brazos | A uno mismo o a alguien a 2 m, una cosa: Curación [MDESx2], +[MDESx1] de Salud, +[MDESx1] de Velocidad o Quitar Sangrando | Quita Infectado; Sangrando y Lesionado de su nivel o menos | 3 acciones | `herramienta`, «botiquin» |
| Usar analgésicos | Acción, Herramienta, Bukijutsu, Apoyo, Buff, Físico, Instantáneo, Melee, Objetivo único, Usuario, Aliados, Brazos | A uno mismo o a alguien a 2 m: +[MINTx1] de una estadística de cuerpo | Da Infectado [MINTx1] | 3 acciones | `herramienta`, «analgesico» |
| Tomar una píldora | Acción, Herramienta, Apoyo, Físico, Instantáneo, Usuario | Lo que diga la píldora |  | Lo que diga la píldora | `usar_tecnica` |
| Invocar | Acción, Invocación, Creación, Físico, Instantáneo, Usuario, Sellos | Invocar | Da Invocado o Jefe invocado a la criatura | 1 acción y el Chakra de la técnica | `invocacion`, «invocar» |
| Dejar una técnica | Acción, Requisito, Apoyo, Chakra, Instantáneo, Usuario | Acaba una técnica Mantenido suya, sale del modo Sennin o retira a su invocación | Quita el estado que daba | Nada | `desactivar_tecnica`; `senjutsu`, «salir»; `invocacion`, «desinvocar» |
| Reforzar el Choque | Acción, Requisito, Ninjutsu, Apoyo, Chakra, Instantáneo, Usuario | Si vas perdiendo un Choque, vuelves a lanzar el mismo jutsu: solo suman sus mejoras. No vale en un Choque para proteger a un aliado |  | 1 acción y otra vez todo el Chakra del jutsu, una vez por turno | `usar_tecnica` o `tecnica_npc` |
| Cortar un jutsu | Acción, Requisito, Taijutsu, Control, Físico, Instantáneo, Melee, Objetivo único, Enemigos | Interrumpir, si el Golpe Rápido da en respuesta a un jutsu a distancia. Sin Entablado |  | Va con Golpe Rápido, sin gastar más |  |
| Llevar al agarrado | Acción, Requisito, Taijutsu, Control, Físico, Instantáneo, Melee, Objetivo único, Enemigos | Llevar consigo. Sin Entablado |  | Va con Agarre, sin gastar más |  |
| Tirar al agarrado | Acción, Requisito, Taijutsu, Ataque, Apoyo, Estado, Físico, Instantáneo, Melee, Objetivo único, Enemigos | Derribar y Quitar Inmovilizado, si el Golpe Fuerte da. Sin Entablado | Da Derribado. Quita Inmovilizado | Va con Agarre y Golpe Fuerte, sin gastar más |  |

Cortar un hilo o anular un sello es un Ataque Arrojadizo (13.14), no una acción.

### 14.7 Recursos de clan

No son efectos ni estados: son contadores que lleva la ficha y que gastan las técnicas de ese clan.

| Recurso | Clan | Para qué sirve | Cómo se gana y se gasta |
|---|---|---|---|
| Gordura | Akimichi | Cada punto invertido en un jutsu del clan suma 1 de Daño o Resistencia y 1 metro de tamaño | Empieza en 20 + [MCCKx1]. Vuelve al acabar el jutsu; si se lo superan, la pierde y la recupera comiendo |
| Hidratación | Hōzuki | Hace daño por punto, o amortigua un golpe físico con el Suika No Jutsu | Empieza en su Tenketsu. Se gasta al usarla y vuelve al regenerar Chakra |
| Furor | Shijin | Con 6 cargas Bis hace más daño, y desde la 10.ª crece con cada una | Una por Senritsu. Un turno sin Senritsu las pierde todas; Bis las consume |
| Fuentes de agua | Terumi | Cubren el agua que pide un jutsu; cada una vale por 1 metro de radio | Empieza con [MCCKx1] y se gastan al usarlas |
| Satetsu | Jiki | Cada técnica ocupa sus Unidades mientras dura | Dos, y una más por turno de Sabakuha en el mismo sitio. Si faltan, se sueltan las más antiguas |
| Enjambres | Aburame | Cada uno que llega quita 2 de visión, y todos juntos hacen un solo Bloqueo de Tenketsu | Tantos como su Tenketsu, [MDESx1] a la vez. Mueren si pierden un choque o los atacan |
| Rinkaichū | Aburame | Un Sangrado al entrar y otro cada turno, aunque se aleje | Mueren cuando quien los lleva recibe Sangrado o Lesión de su bando |
| Enjambres | Kamizuru | Cada uno es un golpe aparte | Empieza con 1 y gana 1 por nivel de su árbol, hasta 4 |
| Chakra natural | Cualquiera con Senjutsu | Cada punto gastado en un jutsu suma [MCCKx2] de Daño. También sirve para entrar en los modos Sennin | 1 por turno meditando, hasta 10. Quien se pasa del límite queda petrificado. |

El motor lleva la cuenta, también la de los NPC de clan, y la enseña en `estado`. El detalle de cada uno está en `reglas-motor`, con el nombre de su clan.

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
- **Botiquín y Kit de Analgésicos** (herramienta `herramienta`, «botiquin» y «analgesico»): piden el turno entero, 3 acciones (1 con Shunkan Riyō y dos usos), en uno mismo o en alguien a 2 metros, sin estar entablado ni con un ataque encima. El Botiquín da una cosa: Vida ([MDESx2] de Curación), Salud o Velocidad ([MDESx1]), o quitar el Sangrado, sea del nivel que sea (Ivan, 1-1-2027). Los analgésicos devuelven [MINTx1] de una estadística de cuerpo a cambio de los mismos puntos de Infección controlada, que resta Vida al final de cada turno y baja 1; mientras dura, cada segundo que se recupera Chakra devuelve 1 punto más.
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

Decisión del 31 de diciembre (Bukijutsu, efectos nuevos, de Ivan): Cambiar Tamaño, para las armas que cuentan como más grandes o más pequeñas; y Usar objetos, cuántas herramientas o armas se usan en la misma acción; cada una gasta 1 de munición. Un aumento puede ser también «de Nivel»: cada arma de más de un Ataque Arrojadizo sube 1 el suyo. También cada shuriken de más en Shuriken Kage Bunshin. Chocar vale también entre dos armas.

Decisión del 31 de diciembre (Base, Rama y Especialidad, de Ivan): cuando un efecto las nombra, remiten a su propia base, rama o especialidades. Así, las mejoras que sirven en toda su rama dicen «Rama y Especialidad» y no alcanzan a otras técnicas. Un ninjutsu canalizado por el arma (Ōgata No Kiryū) cambia sus categorías por las del golpe: llega a 2 metros, se esquiva o bloquea como un arma y conserva su Daño y su Naturaleza. Combinar objetos se parte en dos acciones, según lo que cuestan: Combinar objetos, 1, y Combinar sello e hilo, 3.

Decisión del 31 de diciembre (matices, de Ivan): lista cerrada de matices en 14.1, con los nueve que pedía Bukijutsu.

Decisión del 31 de diciembre (condiciones de arma): se añaden a la lista de 14.1 las que ya pedía el texto de Bukijutsu: cuántas armas, su Tamaño, una mano libre, una estadística y Al empezar el combate. Ivan dejó a criterio de Claude añadirlas.

Decisión del 31 de diciembre (Ocultar, de Ivan): lo que escondes queda Oculto si ganas la tirada, y tú sigues como estabas.

Decisión del 31 de diciembre (Henge, de Ivan): efecto Disfrazarse y estado Disfrazado, para Henge Yang, Henge Yin y Henka Busōshiki.

Decisión del 31 de diciembre (manejar objetos, de Ivan): efectos nuevos Colocar, Unir, Recoger y Pegar. Pegar es un Ataque que se puede esquivar; los otros tres, Apoyo. Escapar, «sale del combate», para Huir; cuándo lo consigue lo dice la acción, como hasta ahora (13.10). Deshacer, para Dejar una técnica, que es gratis. Renunciar a [categoría], el precio de Regenerar Chakra: ese segundo, sin Defensa. «Detonar un sello» se llama Activar un objeto y pide uno con la categoría Activable, que llevan el Sello explosivo y la Kunai Granada. «¿Qué pide?» nombra también lo que el usuario tiene cerca, encima, unido o puesto («Con una pared a 2 metros»). Un objeto Activable se activa desde cualquier distancia, y una bomba de humo suelta se lanza hasta [MFUEx10] metros, como el Ataque Arrojadizo. «Con Desarmada por Desarme»: un estado que dejó ese efecto; así Volver a empuñar solo se usa si te quitaron el arma.

Decisión del 31 de diciembre (categorías de las acciones, de Ivan): llevan Requisito las que piden algo, Brazos las que se hacen con las manos (con los dos brazos inútiles no se pueden usar) y Buff el Botiquín y los analgésicos.

Decisión del 31 de diciembre (lo que pagas con el cuerpo, de Ivan): el combate tiene que ir desgastando, así que los Tenketsu que cierra Hoshi Kai siguen cerrados todo el combate. El Mareo de Ranhansha dura 2 turnos. De Claude: se suman si se repiten, y Hoshi Kai solo activa el Instinto si cierra Tenketsu en ese uso.

Decisión del 31 de diciembre (Jihi, de Ivan): la autolesión es una Lesión básica, 1 menos de Velocidad hasta que se cure. Sustituye a perder [7-MFUE] de Velocidad, que es lo que aún dicen el texto de la técnica y el motor.

Decisión del 31 de diciembre (Instinto De Supervivencia, de Ivan): salta con cualquier jutsu Yin, también si deja Inmovilizado. Un agarre que no es Yin no lo activa.

Decisión del 31 de diciembre (Jihi y Ranhansha, de Ivan): no gastan acción propia; van con el intento de liberarse, que gasta 1.

Decisión del 31 de diciembre (Hoshi Kai, de Ivan): rompe las ilusiones de gran nivel porque activa el Instinto De Supervivencia antes de intentarlo, sin ningún número más. Sustituye a los +10 que aún suma el motor (de Claude).

Decisión del 31 de diciembre (matiz «Contra quien lo retiene», de Ivan): lo llevan Instinto De Supervivencia, que baja la Inteligencia de quien controla al usuario, y Meikaku, que busca a quien sostiene la ilusión.

Decisión del 31 de diciembre (Umbral, de Ivan): el efecto dice ya qué pasa si aguanta. No cambia Ugoki, Futatsu ni Meikaku. De Claude: el nombre de la condición «Dentro del Umbral».

Decisión del 31 de diciembre (árbol Resistencia, de Ivan): ninguna de sus 13 técnicas lleva Defensa, ni la pone el efecto Umbral, porque Defensa responde a un Ataque y aquí uno se suelta de un control. Instinto De Supervivencia lleva Debilitar y Enemigos.

Decisión del 31 de diciembre (Esquivar, de Ivan): el efecto ya no dice lo que gasta; lo dice la técnica, con Gastar y con su movimiento. La Esquiva no cambia.

Decisión del 31 de diciembre (Resistencia, de Ivan): el efecto dice ya lo que hace el Bloqueo con lo que sobra y con la Resistencia gastada. El Bloqueo no cambia. Si el texto de otra técnica dice otra cosa, manda el suyo.

Decisión del 31 de diciembre (En Postura Defensiva, de Ivan): el estado dice ya todo lo que hace. No cambia ninguna regla.

Decisión del 31 de diciembre (Mugen Hanshoku, de Ivan): la app no avisa del golpe que no se ve venir: el jugador elige a ciegas en qué segundo esquiva. Si ahí llega uno, se paga siempre la diferencia de Sigilo, que se pierde el resto del combate. Sustituye a pagarla solo si no llega el potencial (25 de diciembre, de Claude), que es lo que aún hace el motor. Se escribe con el matiz nuevo «A ciegas».

Decisión del 31 de diciembre (Kawarimi No Jutsu, de Ivan): paga los 20 de Chakra de la Esquiva, si no estaba ya activa ese turno. El motor de hoy no los cobra.

Decisión del 31 de diciembre (Defensivo, de Ivan): Kawarimi No Jutsu es Taijutsu y la Esquiva no lleva Apoyo. Entran el nombre «Técnica vencida», la condición «Sin un rival a X metros» y el matiz «En el mismo segundo». No cambian ninguna regla.

Decisión del 31 de diciembre (Ippan No Chikara, de Ivan): vale con los elementos de la afinidad de su clan que haya aprendido, no con el primero que obtuvo; sin afinidad, no se puede usar.

Decisión del 31 de diciembre (Reforzar el Choque, de Ivan): es una acción aparte. La regla no cambia. Con ella entran el cuándo «Al perder» y el matiz «Misma técnica».

Decisión del 31 de diciembre (Kōgeki No Kōtai, de Ivan): el jugador elige en cada golpe si deja pasar parte del daño para que el Bloqueo dure más; antes pasaba siempre. Efecto nuevo: Dejar pasar.

Decisión del 31 de diciembre (Aumento de duración, de Ivan): efecto nuevo, como Aumento de alcance pero con turnos. Con Mugen Hanshoku, la Esquiva dura 1 turno más.

Decisión del 31 de diciembre (Contra, de Ivan): el matiz «Contra» nombra también un nivel o un efecto.

Decisión del 31 de diciembre (Gastar, de Ivan): efecto nuevo, el contrario de Acumular. La Esquiva guarda sus puntos al activarla y los gasta al esquivar. No cambia ninguna regla.

Decisión del 31 de diciembre (movimiento, de Ivan): toda técnica puede decir cuánto movimiento gasta. Esquivar, 1 por segundo; bloquear, 1 de movimiento y 1 acción por segundo. No cambia ninguna regla.

Decisión del 31 de diciembre (categoría Requisito, de Ivan): la lleva toda técnica o acción que pide algo para usarse, para que nada quede fuera de categorías, efectos y estados. Lo que ya pone otra categoría (Ojos, Sellos, Boca, Voz) no lo repite.

Decisión del 31 de diciembre (requisitos, de Ivan): «Requisito [X] de [atributo]» para lo que pide un atributo. Kōshoku No Sōjutsu, 25 o 75 de Fuerza. Ryūha No Chūkei, el Tamaño del arma en Modificador de Fuerza, como en el Ataque Empuñado.

Decisión del 31 de diciembre (mejoras de Rango, de Ivan): las del Ataque Arrojadizo alargan solo la distancia y no agrandan el área de Shuriken Kage Bunshin. Llevan el matiz «En Rango».

Decisión del 31 de diciembre (herramientas a escondidas, de Ivan): usar una herramienta a la vista ya no cambia el Sigilo según se vea de frente o por la espalda; se quita «[MINT-10] de Sigilo al usarlo de frente» de Uso De Herramientas. Golpe Rápido y Golpe Fuerte van con Brazos o Piernas, sin que el jugador elija.

Decisión del 31 de diciembre (brazos y piernas, de Ivan): categorías Brazos y Piernas, con las que se hace un golpe. Con un solo Brazo inútil se golpea con el sano; con los dos, no se usan técnicas de Brazos. Con las piernas, igual.

Decisión del 31 de diciembre (arma empuñada, de Ivan): cada arma está Empuñada o Desarmada, siempre en uno de los dos, como Volando y En el suelo; la cambian empuñar, guardar, lanzar y que te desarmen. Empuñarla es gratis, salvo si te la quitaron. Las técnicas dicen «Arma empuñada» o «Arma arrojada», y en el sitio de una técnica se puede nombrar también una categoría. De Claude: guardar es gratis; el estado Desarmado pasa a llamarse Desarmada, porque lo lleva el arma.

Decisión del 1 de enero de 2027 (armas y herramientas, de Ivan): categoría Objeto con sus cinco preguntas; efecto Romper y estado Roto; matices Solo una, Hasta X, Baja 1 por turno, Misma estadística y Por cada objeto encima; condición «Sin un Ataque en camino». El Efecto Diminuto es un Golpe sigiloso, con su tirada. El Boomerang vuelve si no da a nadie, y puede dar a la vuelta. Las dos Espadas Kunai (y las dos de Ōishi no ha) suman sus efectos dos veces. El Botiquín quita cualquier Sangrado. Con un hilo, el Agarre llega [MDESx5] metros más. El sello explosivo no lleva mecha. La píldora soldado gasta 1 acción y da [4 x Tenketsu] de Chakra o una Curación básica. El Kit de Trampas puesto en el cuerpo da un Ataque Arrojadizo por sorpresa, una vez. Cambiar un arma de dirección con el hilo ya lo cubre su +1 de nivel. Quien lleva algo pegado no puede esquivarlo cuando actúa, pero sí bloquearlo (14.3, Pegar).

Decisión del 31 de diciembre (acciones y trampas, de Ivan): las acciones van con las técnicas y llevan la categoría Acción en vez de Técnica. Las trampas saltan solas, sin gastar acción: las de sello, con un enemigo a su alcance; las de hilo, al cruzarlo. Desaparece la acción Activar una trampa. El Agarre no cambia si es por la espalda: quien está agarrado puede actuar igual.

Decisión del 31 de diciembre (academia, primer grupo revisado; de Claude): efectos nuevos Entablar, Esquivar, Chocar, Umbral, Ahorrar acciones, Quitar cooldown, Sumar efectos, Agotar, Comparativa, Llevar consigo, Permitir, Manejar armas, Ocultar, Encadenar y Acumular; estados nuevos Entablado y Agotado. Golpe sigiloso pide ganar la tirada de Sigilo. Lo que da cada técnica está en `docs/revision/`.

Decisión del 31 de diciembre (cómo lee el motor una técnica, de Ivan): cada técnica va en filas con su «cuándo», de una lista cerrada (14.1). Entablar Taijutsu es la base del árbol, no algo que se lanza: es Pasiva y da Entablado cuando dos golpes se cruzan. Lo que cambia estando entablado lo establece el estado Entablado, no cada técnica: lleva en 14.4 lo que hacen ahí los tres golpes (Ivan). Lo que hace cada especialidad está en ella, con su «Con Entablado», no en el estado (Ivan). De Claude: el Agarre se paga una sola vez estando entablado.

Decisión del 31 de diciembre (Taijutsu cerrado, de Ivan): lo que elige el jugador es una fila con el matiz «Opcional», y el motor pregunta; Kōsoku Shime se parte en la Lesión, que se paga, y una pasiva aparte (TAIJ303P) que aguanta un turno más, se activa sola y se aprende con ella; Quitar vale también para Enemigos si lo dice la técnica, como al tirar al agarrado. Las acciones Cortar un jutsu, Llevar al agarrado y Tirar al agarrado, también suyas, están en 14.6. Los datos, en `docs/revision/motor/taijutsu.md`.

Decisión del 31 de diciembre (cierre de Taijutsu, de Ivan): el Golpe Fuerte de Ichi-Ni no se compara, el rival se defiende de él; efecto Sujetar y estado Sujetado, para el Agarre estando entablado; Encadenar puede decir «solo mejoras», Golpe sigiloso «mismo objetivo» y Lesión «acumulable»; cada técnica contesta también cuántas veces se usa. Los nombres son de Claude.

Decisión del 31 de diciembre (puesto en el árbol, de Ivan): categorías Base, Rama y Especialidad, y cada Rama aplica siempre su Base. De Claude: una Base que se lanza, como el Byakugan, sigue activándose. Las de aldea y las generales no llevan ninguna.

Decisión del 31 de diciembre (efectos con − y +, de Ivan): el Daño se lee como «−60 de Vida», ya calculado, para que el motor aplique un efecto claro. La técnica lo escribe ya así: «−[MFUEx2] de Vida» (Ivan). De Claude: los que dejan un estado siguen por su nombre.

Decisión del 31 de diciembre (acciones, 14.6): a quién va un efecto lo dicen las categorías, sin columna aparte (Ivan). De Claude: categorías en todas las acciones; acciones que faltaban en la tabla (levantarse, huir, quitarse algo de encima, sellos, hilo, bomba de humo, trampas, píldoras, invocar y dejar una técnica); efectos nuevos Avanzar, Buscar, Concentrarse, Chakra natural y Recuperar una estadística; colocar un sello o una trampa no es Ataque, lo es que estalle o salte; liberarse es Apoyo, no Defensa. Buscar gasta 1 acción, además de la tirada que se repite sola cada turno (Ivan). Con miedo se pueden usar todas las acciones que no sean Ataque (Ivan); En pánico, tampoco moverse ni huir (Claude, porque ya solo dejaba defenderse).

Decisión del 31 de diciembre (sección 14 nueva, de Ivan): la 14 pasa a ser tres tablas, categorías, efectos y estados, con las reglas que valen para varios, las acciones que no son técnicas y los recursos de clan. El motor nuevo sale de ellas. Lo que solo vale para una técnica o un clan pasa a `reglas-motor.md`, sección 14, hasta que se escriba en cada técnica. Cambian estas reglas, de Ivan: la Quemadura con turnos es Daño por Turno, y lo que causa todo Katon es Lesión; sin aire se está Asfixiado, sin Infección; uno se oculta de todo el bando rival, también detrás de un obstáculo, y tira cada turno; contra quien ataca Oculto no hay defensa, tampoco desde el humo; con miedo o en pánico tampoco se choca; quien vuela cae también al aturdirlo, derribarlo o dejarlo inconsciente; Interrumpir corta lo Canalizado y lo que pide Concentración; una invocación tiene su propia acción y solo se paga cuando actúa; el Mordisco es una acción con Daño y Sangrado; la noche y el clima son estados de la escena; un estado sin duración escrita dura 1 turno si la técnica es Instantánea y mientras se mantenga si es Mantenida. Lo repetido entre la «Guía: combate», la 13 y la 14 queda en un solo sitio: la guía dice qué hace Claude; la 13 y la 14, qué pasa en el juego. Pendiente al revisar cada técnica: los nombres antiguos de la tabla de 14.1, las cuatro «Pasiva» que no lo son y las reglas de `tecnicas-invocaciones.md`.

Decisión del 1 de enero de 2027 (empate con el mismo golpe, 13.5, de Ivan: «Se anulan los dos»): igual que con golpes distintos.

Decisión del 1 de enero de 2027 (Ichi-Ni, 13.5, de Ivan: «En el turno siguiente»): si rompe el entablado, ese turno ya no se entabla y en el siguiente sí; el turno de cooldown queda para cuando alguien se aleja.

Decisión del 1 de enero de 2027 (Postura Defensiva, 13.4, de Ivan: «En el orden que escribo»): sale en el segundo que le toca según lo escrito y protege desde ahí; antes salía siempre en el segundo 1.

Decisión del 1 de enero de 2027 (Uke Nagashi, 13.5, de Ivan: «Paras y luego golpeas»): en el entablado primero para el golpe del rival y después su Golpe Rápido se compara contra él con +[MDESx1]. De Claude: si no puede pararlo entero, no hay contraataque y se compara como siempre, sin la ventaja.

Decisión del 30 de diciembre (14.5 y 14.10, de Ivan): Armadura, Armadura destructible y Daño aumentado son efectos generales. Si una armadura para todo el daño, no entran efectos; primero la destructible y después la que resta; las destructibles se suman y de las que restan cuenta la mayor. Daño aumentado va siempre en tanto por ciento y varios se suman; Ryōshi No Rakuin, Bakuonpa y Kami No Ame, [MCCKx3] % (perder Resistencia es Daño aumentado). De Claude: se aplica tras el Bloqueo y antes de las armaduras; las Resistencias del cuerpo restan antes que ellas; la Tela Blindada no cubre la espalda; Nenkin No Yoroi se quita con `desactivar_tecnica`.

Decisión del 30 de diciembre (14.4, de Ivan: «Agarre ya es inmovilizar»): agarrar o atrapar no es un efecto aparte, es Inmovilización. Supaidāshiruku, Kurosutorappu, Kasugai Saru y Gomurōpu, que solo lo decían en su texto, la llevan ya en su Efecto y la aplica el motor. De Claude: Gomurōpu se lanza para golpear o para atrapar; quien está atrapado suma +10 por turno, como en la 13.8.

Decisión del 29 de diciembre (entablar, 13.5, de Ivan: «Tu golpe va como ataque normal»): si alguien entabla y el rival no había preparado maniobra, su golpe se resuelve como un ataque normal. De Claude, al llevar las técnicas de academia a las ventanas del turno: Rensoku Dageki sale si no han entablado e Ichi-Ni si sí, y se pueden pedir las dos; Kensei No Mōi no se junta con otra; Uke Nagashi se declara con el golpe y, sin entablado, no hace nada; Zutsū Uchi no marea si el golpe acaba en entablado; el Kawarimi no lleva las mejoras de la Esquiva; intentar liberarse gasta 1 acción en total, con la Resistencia que lleve.

Decisión del 29 de diciembre (13.1, de Ivan): el turno se para en cada segundo y enseña el resultado en el mapa, sin preguntar por escrito; lo que declara el rival también se hace en su segundo. El Tsūga sigue hasta que se deshace: deshecho en el segundo 1, en el 2 ya se pueden usar otras técnicas, y mientras se gira valen las del clan. De Claude: deshacerlo no gasta acción y deja el cooldown normal; lo escrito para ese segundo pasa al siguiente; los NPC que declaran después del jugador deciden sus tres segundos de una vez; defenderse con una técnica ocupa el segundo del ataque; un golpe cuerpo a cuerpo sin objetivo va contra el rival más cercano. También de Ivan: aturdir en un segundo quita lo de los siguientes, interrumpir para el Tsūga y lo que dura varios segundos, y un muro corta el paso desde su segundo. De Claude: un Golpe Rápido no para un Tsūga que ya giraba; en ese turno, dos golpes de Taijutsu uno contra otro en el mismo segundo se entablan solos; el Hide se tira al lanzarla o al empezar a moverse; y Kage Shuriken sale en dos segundos seguidos, y el segundo se pierde si en él se bloquea o se usa una técnica para defenderse.

Decisión del 29 de diciembre (sección 13 partida, de Ivan): desde la 13.2, aquí solo va lo que decide Claude y cómo se lo dice al motor; el detalle de cada mecánica, con los mismos números, está en `reglas-motor.md`, que sigue siendo norma. Antes (de Ivan: «Ordena las dos»), la sección 13 se ordenó en las dos normas sin cambiar ninguna regla. Lo que vale solo para algunas técnicas sale de las secciones generales a cuatro nuevas: 13.16 Sombras de los Nara (antes en 13.8 y 13.13), 13.17 Insectos de los Aburame (antes en 13.12), 13.18 Jutsus que levantan, abren o tapan el terreno (antes en 13.14 y 13.15) y 13.19 Jutsus de arena, lava, fuego, hielo, agua y vuelo (antes en 13.15). Cancelar un jutsu sin Choque (Golpe Rápido, técnicas que interrumpen y jutsus que se preparan) pasa de 13.4 a 13.7, y el contraataque de Kawamawari, de 13.4 a 13.6. En las decisiones anteriores, 13.4, 13.8, 13.12, 13.13, 13.14 y 13.15 son los números de antes. La 13.1 se ordena aparte.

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
