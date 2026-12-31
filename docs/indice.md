# Índice y guía de trabajo (documento interno de Claude)

**Léelo el primero en cada sesión**, antes de tocar ningún otro documento. Dice qué hay, dónde está cada cosa, qué convenciones se usan y cómo trabajar con los documentos. No contiene reglas: las reglas están en `normas-juego-shinobi.md`. Si este índice y un documento se contradicen, **manda el documento** y el índice se corrige.

Última revisión: miércoles 2 de diciembre de 2026.

---

## 1. Mapa de documentos

Todos están en la carpeta `docs/` del repositorio `shinobi-gaiden` (fuente común de la app y de la demo; en el proyecto de claude.ai, la carpeta `claude/`). Dentro de los documentos se citan por su nombre, sin la carpeta.

| Documento | Qué contiene | Cuándo leerlo |
|---|---|---|
| `normas-juego-shinobi.md` | **Todas las reglas** (20 secciones, ver punto 3). Fuente de verdad. | Ante cualquier duda de regla; antes de editar otro documento |
| `reglas-motor.md` | Las mecánicas de combate de la sección 13 (desde la 13.2) con todo su detalle, con los mismos números: lo que aplica el motor. Su sección 14 reúne lo propio de cada técnica y de cada clan. Es parte de las normas | Al tocar el motor o una regla de combate; el narrador, solo si duda (`leer_documento`) |
| `lore.md` | Canon de Naruto, aldeas, clanes y sus especialidades, y la época del juego (Kage actuales, organizaciones) | Ambientación, clanes, aldeas, policía de cada aldea |
| `personajes-del-mundo.md` | Situación del mundo, 5 Kage, 12 Sannin, 3 organizaciones con 12 fichas, 6 villanos preparados, 13 fichas de sabios y jefes invocados | Crear historias; fichas de personajes del mundo y bosses |
| `resumen-clanes.md` | Los 45 clanes: afinidad elemental, jutsu base y 3 ramas | Consulta rápida antes de abrir un archivo de clan |
| `clan-<aldea>-<clan>.md` | **Un archivo por clan (45)**: su árbol completo. Lista en el punto 1.1 | Solo el clan del PJ o del NPC que haga falta |
| `tecnicas-academia.md` | Los 4 árboles con los que empiezan todos: Taijutsu (con Entablar Taijutsu), Defensivo, Bukijutsu, Resistencia | Árboles iniciales de cualquier ficha, junto al de clan y el del elemento elegido |
| `elemento-<nombre>.md` | **Un archivo por elemento (7)**: katon, suiton, doton, fuuton, raiton, yin, yang | Solo el elemento que haga falta |
| `tecnicas-aldeas.md` | 8 técnicas por aldea (Ninjutsu, Genjutsu, Taijutsu y los 5 elementos), niveles 1–5, sin árbol. Reglas en normas 10.2 | Técnicas de aldea de un PJ o NPC |
| `tecnicas-generales.md` | 10 técnicas de utilidad para cualquier PJ, niveles 1–5. Reglas en normas 10.3 | Técnicas de utilidad |
| `tecnicas-invocaciones.md` | Las 12 familias de invocación, con reglas generales | Cualquier pacto o técnica de invocación |
| `tecnicas-senjutsu.md` | Árbol de Senjutsu: base, rama Sennin, rama Chakura y la rama 3 de Senpō de cada pacto. Reglas en normas 10.1 | Senjutsu, Modo Sennin, Senpō |
| `tecnicas-npc.md` | Solo para NPC fuertes: 8 caminos especiales y 13 clanes errantes y de aldeas menores. Un NPC tiene un solo camino o clan errante; el PJ no las aprende. Normas 17 | Villanos, bosses, renegados, líderes |
| `fichas-npc.md` | Cómo crear la ficha de un NPC paso a paso: papel, cálculos, compras y cómo guardarla. Lo usan la preparación de los NPC al crear al PJ y el narrador | Al crear un NPC |
| `objetos.md` | Catálogo por categorías con tamaño, precio (se divide entre 4), munición y efectos | Compras e inventario |
| `normas-jugador.md` | Las normas tal como las ve el jugador en «Normas del juego»: versión simplificada, de «tú», con las mismas 7 partes y los mismos números de sección que las normas (con huecos donde se quitó algo). Ver punto 3.1 | Al cambiar una norma que el jugador ve, para copiar el cambio |
| `app.md` | La app: pantalla de inicio, menú de entrada, creación de personaje (formularios y perfil escrito por Claude al final) y qué hace Claude en cada botón (sesión, misión de aprendizaje, ficha con reparto de puntos por formulario, normas, lista de técnicas, tienda) | Para saber dónde ocurre cada cosa y qué se enseña al jugador |

**Memoria de la partida:** la guarda la app en su base de datos (diario, hechos y NPC importantes) y se la da al narrador; ver normas 19.

### 1.1 Archivos de clan

- **Konoha:** `clan-konoha-` aburame, akimichi, hyuga, inuzuka, nara, sarutobi, senju, uchiha, yamanaka.
- **Kiri:** `clan-kiri-` akizu, funato, heizu, hoshigaki, hozuki, kaguya, kodon, terumi, yuki.
- **Suna:** `clan-suna-` amagiri, jiki, jinsoku, maki, pakura, shijin, shoku, tatsumaki, yoichi.
- **Iwa:** `clan-iwa-` iburi, ichigi, kamizuru, kazan, konjiki, kusarizoku, onikuma, origami, ryotenbin.
- **Kumo:** `clan-kumo-` arashi, chinoike, fuuma, hyouji, kido, miroku, tajuken, tokage, yotsuki.

El nombre va en minúsculas y sin acentos ni macrones (Hyūga = `hyuga`, Hōzuki = `hozuki`, Kidō = `kido`).

---

## 2. Guía: «si necesito X, voy a Y»

| Necesito... | Voy a... |
|---|---|
| Una regla (combate, Bingo, rangos, misiones...) | `normas-juego-shinobi.md`, sección según el punto 3 |
| Fórmula de Vida y Chakra | normas 6.3 |
| Estructura de un árbol y topes por nivel | normas 10 |
| Qué es una categoría, qué hace un efecto o qué le pasa a quien tiene un estado | normas 14.2, 14.3 y 14.4 |
| Lo que solo vale para una técnica o un clan (Ninken, clones, Gordura...) | `reglas-motor.md`, sección 14 |
| Cómo se aprende una técnica, un elemento o un pacto, y cuándo hace falta maestro | normas 11 y 12 |
| Qué es una misión y cuándo empieza y termina | normas 4 (inicio) |
| Cuándo un ninja es renegado | normas 9.3 |
| Qué técnicas se pueden copiar | `clan-konoha-uchiha.md` (Sharingan), `clan-konoha-yamanaka.md` (Kioku Tansa), `tecnicas-invocaciones.md` (Ketsuen) |
| Qué Bingo permite presentarse a un examen | normas 8.4 y 9.3 |
| Cuánto cuesta un objeto | `objetos.md` ÷ 4 (normas 15.5) |
| Una virtud o un defecto | normas 7 (listas cerradas) |
| Datos de un clan (historia, especialidad) | `lore.md` 8.3 |
| Técnicas de un clan | `resumen-clanes.md` para lo rápido; `clan-<aldea>-<clan>.md` para el árbol completo |
| Una invocación o su jefe | `tecnicas-invocaciones.md`; ficha del jefe en `personajes-del-mundo.md` sección 6 |
| Un Kage, un Sannin o una organización | `personajes-del-mundo.md` secciones 2, 3 y 4 |
| Un villano ya preparado | `personajes-del-mundo.md` sección 5 |
| Un ninja de aldea ya preparado (Takeo Nara) | `personajes-del-mundo.md` sección 7 |
| Un nombre propio (Kage, líderes, jefes) | punto 6.3 de este índice |
| Qué hace Claude en cada pantalla de la app | `app.md` |
| Qué es on-rol y qué off-rol, consultas en partida, errores de Claude | normas 2 |
| Comprar objetos | normas 15.6 (Tienda) y `objetos.md` |
| El estado del trabajo | punto 7 de este índice y normas 20 |

---

## 3. Mapa de `normas-juego-shinobi.md`

Las normas están ordenadas en 7 partes, siguiendo el camino del jugador, más dos secciones solo de Claude.

**Parte 1: Cómo se juega**
1. Guía del narrador (siempre en el prompt), por tareas y con la herramienta de cada una: 1.1 quién narra qué, 1.2 qué tiene delante, 1.3 mediar con las normas (qué hace el motor y qué decide Claude), 1.4 conseguir personajes, 1.5 guardar cambios, 1.6 comprobar la ficha del PJ, 1.7 cerrar la misión, 1.8 fecha y tiempo (`pasar_dias`), 1.9 cuando el jugador sale del rol, 1.10 cómo se cuenta la historia, 1.11 el ritmo lo marca el jugador. Detrás, sin número, las guías de cada momento, que la app añade solo cuando tocan: «Guía: empezar una escena», «Guía: combate», «Guía: misión de aprendizaje» y «Guía: examen de rango» (esta, con `leer_norma`)
2. La app: dentro y fuera de la sesión (en la sesión solo se juega, chats off-rol, reparto de puntos en la Ficha, errores de Claude)
3. Normas generales (metarol, godmode, prohibiciones)
4. Sesiones y misiones: el rango se decide antes, puede cambiar y se cobra el final; 4.1 misión de academia; 4.2 misiones normales (dificultad real, rango por encima del nivel, fracaso relativo); 4.3 calendario; 4.5 pruebas fuera de combate (1d20 + modificador, Sigilo aparte); 4.4 cronología

**Parte 2: Tu personaje**
5. Creación de personaje: 5.1 pasos (formularios y perfil escrito por Claude), 5.2 clanes disponibles (afinidades en `resumen-clanes.md`) y dōjutsu de un ojo, 5.3 plantilla de ficha, 5.4 orígenes del PJ (cinco bloques, gancho para Claude)
6. Atributos y estadísticas, Vida y Chakra (fórmula 6.3)
7. Virtudes (26) y defectos (35), con sus reglas (las que aplica el motor, dichas en 7)

**Parte 3: Progresar**
8. Progresión: niveles y EXP (8.1), Ryos (8.2), rangos y líder de clan (8.3), exámenes en varias sesiones con 30 días intermedios, y las tres pruebas del de Chūnin (8.4)
9. Bingo (la fama del PJ): funcionamiento, niveles, tope por rango y renegados (9.3), efectos, tabla de puntos por alcance y gravedad que aplica el motor (9.5)

**Parte 4: Aprender técnicas**
10. Árboles de habilidad: sin límite de árboles (de clan, solo el propio, más las ramas de un ojo trasplantado), ramas de 3 niveles (1: el jutsu; 2 y 3: 2 mejoras y 1 especialidad cada uno), tope de técnicas según el nivel (10.1 Senjutsu, que en combate lleva el motor; 10.2 técnicas de aldea; 10.3 técnicas generales)
11. Misiones de aprendizaje: contador, rango según lo avanzado del árbol y quién necesita maestro
12. Elementos (cómo se consiguen, ventaja elemental, macro-efectos)

**Parte 5: Combate**
13. Combate: turno (iniciativa, 3 acciones, 3 de movimiento y un Hide, respiración), inconsciencia y muerte (nada automático), niveles de jutsu, técnicas básicas, Entablar Taijutsu, Sigilo y Hide, 13.7 Choque e interrupciones, 13.8 Ventajas, comparativas e ilusiones, 13.9 Grupos, 13.10 Después del combate (recuperación de Vida y Chakra, heridas y tratamientos, huir y rendirse), 13.11 Escenario, movimiento y caídas, 13.12 Trampas y emboscadas, 13.13 Alcance y apuntar, 13.14 Hilos, sellos y humo, 13.15 Terreno; lo que vale solo para algunas técnicas: 13.16 Sombras de los Nara, 13.17 Insectos de los Aburame, 13.18 Jutsus que levantan, abren o tapan el terreno, 13.19 Jutsus de arena, lava, fuego, hielo, agua y vuelo
14. Categorías, efectos y estados: 14.1 Cómo se lee una técnica, 14.2 Categorías, 14.3 Efectos, 14.4 Estados (también los de la escena: noche y clima), 14.5 Reglas que valen para varios, 14.6 Acciones que no son técnicas, 14.7 Recursos de clan

**Parte 6: Objetos y Tienda**
15. Inventario y objetos, precios en Ryos (15.5), Tienda (15.6)

**Parte 7: El mundo**
16. NPC y personajes del mundo: tipos, los 30 importantes, villanos preparados, cuántas compras tiene un NPC según su nivel y su rango (técnicas raras de NPC fuertes en `tecnicas-npc.md`); 16.1 Vínculo con el PJ de -50 a +50, con los puntos por tipo de acto que aplica el motor; 16.2 otras aldeas y clanes
17. La clase, los equipos y los maestros (maestro obligatorio solo en el pacto de invocación y en las tres primeras misiones del árbol del clan); 17.1 cuerpos de clan (narrativos)
18. Organizaciones: 18.1 existencia y secreto, 18.2 unirse, 18.3 infiltrarse, 18.4 reputación y misiones

**Documentos de Claude**
19. Memoria de la partida (lo que guarda la app y cómo llega al narrador)
20. Estado del trabajo

### 3.1 `normas-jugador.md`

Es la versión para el jugador (revisada el 2 de diciembre): escrita de «tú», sin instrucciones para Claude y con lo repetido en un solo sitio. Tiene las mismas 7 partes y conserva los números de sección de las normas, con huecos: no tiene la sección 5 (creación) ni 9.4, 9.5, 13.9, 16.2 y 17.1 enteras. Las 13.16 a 13.19 van juntas en «Técnicas con reglas propias», después de «El mapa del combate». Las secciones 19 y 20 son solo de Claude.

- Empieza con **«Empieza aquí»** (lo esencial y un glosario) antes de la Parte 1.
- **«Invocaciones y Senjutsu»** es una sección propia sin número al final de la Parte 4 (pactos de invocación y 10.1 Senjutsu); 10 y 11 remiten allí.
- Convenciones que la app interpreta: `> frase` al principio de una sección es su resumen; `> **Importante:**` y `> **Ejemplo:**` son cajas; `<!-- dibujo: nombre -->` pide un dibujo; el glosario va como `- **Término, Alias:** definición`.
- Al cambiar una norma que el jugador ve, se cambia también aquí, con su redacción.

---

## 4. Mapa de `personajes-del-mundo.md` y `tecnicas-invocaciones.md`

**`personajes-del-mundo.md`:** 1 Situación del mundo · fichas con árboles, técnicas de aldea y técnicas generales, revisadas con las reglas actuales · 2 Cinco Kage (fichas) · 3 Sannin (12 fichas) y tabla de titulares · 4 Organizaciones (Ichigan, Kakusei, Yuugure: ideal, origen, ganchos y 4 fichas cada una) · 5 Villanos preparados (6 fichas con el detalle de sus árboles) · 6 Sabios invocados (13 fichas: Fukasaku, Shima, Hebi Hime, Katsuyu, Nekomata Shiori, Jorōgumo Kinuyo, Yamikōmori Kurohane, Makami, Hayabusa, Gozan, Hanzaki, Genbu, Enma) · 7 Ninjas de aldea (Takeo Nara, con su historia, su gente y sus hilos abiertos).

**`tecnicas-invocaciones.md`:** reglas generales (líneas ~9–28) y 12 familias, cada una con tabla de tamaños, jutsu base, 3 ramas (jutsu, 6 mejoras, 3 especialidades) y boss. Orden: Gama, Serpientes, Babosas, Gatos, Arañas, Murciélagos, Lobos, Aves, Osos, Salamandras, Tortugas, Monos.

---

## 5. Cómo leo durante la partida

Leer un documento lo trae entero, así que se lee lo mínimo y en este orden:

1. La ficha del PJ, la fecha, la misión, los NPC y el diario llegan ya en el prompt del narrador (normas 1.2 y 19).
2. Lo que pida la escena, y nada más: la ficha de un NPC con `consultar_npc` antes de narrarlo; el archivo del clan o del elemento solo del personaje que va a actuar.
3. Las normas no se releen enteras en cada sesión. Para una duda concreta se usa `project_search` con el nombre de la regla; se lee el documento completo solo si la búsqueda no basta.
4. Para una sola técnica basta `project_search` con su nombre. Para montar una ficha se lee el archivo del clan entero.

Al terminar cada misión, `terminar_mision` guarda el resumen y las notas secretas; los NPC y los hechos se guardan durante la misión con `guardar_npc` y las marcas `<vinculo>` y `<anotar>`.

---

## 6. Convenciones

### 6.1 Estado de lo escrito
Todo lo que está en los documentos está acordado con el usuario. Lo nuevo que invento se marca **[PROPUESTO]** y se lo presento antes de usarlo; cuando lo confirma, se quita la marca.

### 6.2 Notación y números
- El jugador juega **sesiones**; «misión» es cómo Claude mide cada sesión: le pone un rango antes de empezar, el rango puede cambiar según lo que ocurra y la recompensa es la del rango final (normas 4). **«Misión»** significa siempre una sesión de juego: una historia completa que Claude dirige y que da recompensa al terminar, haya o no encargo de la aldea (normas 4). El encargo dentro del mundo se llama «encargo de la aldea».
- Modificadores: [MFUE], [MDES], [MCCK], [MINT] valen 1 + atributo÷25 (máx. 5). Daño con fórmulas como [CCKx1], [CCK/2] o [MCCKx5]. El significado de cada efecto está en normas 14.
- **Costes de chakra:** nivel 1 = 15–25; nivel 3 = 35–45; nivel 5 = 55–65. Boss invocado = 90 + 45 por turno.
- Fórmulas de ficha: atributos desde 1, con 14 puntos en el nivel 1 y 15 por nivel siguiente; cuerpo 9 + nivel + mejoras de rango acumuladas (Chūnin +1 Salud y Tenketsu; Jōnin +1 Velocidad y Sigilo; ANBU +1 a todo; Sannin +2 a todo; Kage +3 a todo); Vida = 10×Salud+5×Vel+5×Sig+2×FUE+DES+CCK+2×INT; Chakra = 10×Tenketsu+5×Vel+5×Sig+FUE+2×DES+2×CCK+INT. Virtudes y defectos suman 0.
- «Vínculo» es lo que un NPC importante siente por el PJ, de -50 a +50 (normas 16.1); un maestro obligatorio enseña con +10 o más. «Afinidad» se reserva para los elementos.
- Ningún jutsu pasa de nivel 5. Maestro obligatorio solo en dos casos: el pacto de invocación con su jutsu base (el titular) y las tres primeras misiones de aprendizaje del árbol del clan (el maestro de clan); después su presencia es narrativa.
- Moneda única: Ryos. Precio de objeto = `objetos.md` ÷ 4. Ryos iniciales: 1500.

### 6.3 Nombres que no deben cambiar
- **Kage:** Hokage Rikuo Shirakawa (13º) · Mizukage Kaede Mizushima (9ª) · Kazekage Tsubasa Sabaku (11º) · Tsuchikage Gōrō Ishizuka (9º) · Raikage Raijin Ōtori (10º).
- **Organizaciones y líderes:** Ichigan (Renji Yamanaka), Kakusei (Akane Hōzuki), Yuugure (Tōma Jiki). Todos ANBU o Jōnin renegados, Bingo ≤ −31.
- **Pactos de invocación (12 titulares):** Hokage–Monos · Mizukage–Tortugas · Kazekage–Arañas · Tsuchikage–Osos · Raikage–Lobos · Sannin de Konoha–Gama · Sannin de Kiri–Salamandras · Sannin de Suna–Murciélagos · Sannin de Iwa–Aves · Sannin de Kumo–Gatos · Akane Hōzuki–Babosas · Sannin renegado–Serpientes. Hay **12 Sannin** (2 por aldea y 2 renegados); los 6 sin invocación tienen un camino especial de `tecnicas-npc.md`.
- **Sannin:** Konoha: Tetsuya Akimichi (Gama) y Ren Uchiha (Tensai) · Kiri: Shizuku Hoshigaki (Salamandras) y Fuyumi Yuki (Juinjutsu) · Suna: Yoru Shijin (Murciélagos) y Akira Maki (Yobidashi) · Iwa: Tsubame Origami (Aves) y Ganseki Kazan (Pseudo Jinchuuriki) · Kumo: Nao Miroku (Gatos) y Takeru Arashi (Tokubetsu) · Renegados: Akeno Chinoike (Serpientes, antes de Kumo) y Jūzō Kusarizoku (Jashin, antes de Iwa).
- **Clan de los Kage:** Hokage Senju · Mizukage Terumi · Kazekage Tatsumaki · Tsuchikage Onikuma · Raikage Yotsuki.
- **Villanos preparados:** Hibari Suzume (nivel 6), Shigure Higasa (7), Gōken Rakan (11), Mujina Dōka (13), Jinpachi Kuzuhara (16, Jiongu) y Sōma Kaguya con su gemelo Rōma (18, Kazoku).
- **Takeo Nara y su gente:** Takeo «Tak» Nara (Genin, nivel 2), Shikaro Nara, Kagemaru Nara, Senzō, Tsubaki Yamanaka, Haruki Uchiha, su madre Natsume, Chōta Akimichi y Riku.
- **Bosses:** Fukasaku y Shima (Gama), Hebi Hime, Katsuyu, Nekomata Shiori, Jorōgumo Kinuyo, Yamikōmori Kurohane, Makami, Hayabusa, Gozan, Hanzaki, Genbu, Enma.

### 6.4 Reglas de diseño que ya están fijadas
- Un animal = un árbol de invocación. Solo un pacto a la vez, y es permanente. Solo lo enseña su titular.
- Las técnicas Senpō (Modo Sennin) **no** van en las invocaciones: están en `tecnicas-senjutsu.md`.
- Los bosses no acuden por capricho y pueden irse; tienen ficha propia, con su Vida, sus acciones y su Chakra (Ivan, 21-12-2026).
- El jugador narra solo a su PJ; Claude narra el mundo, los NPC y los resultados.
- **Redacción de las normas:** solo se escribe lo que existe. Si algo no existe en el juego (una regla, un objeto, un rasgo), no se menciona ni se explica que no existe. Esto vale para todos los documentos.

---

## 7. Estado del trabajo

**Hecho:** normas completas y revisadas · 45 clanes, 7 elementos, academia, técnicas de aldea, generales, invocaciones, Senjutsu y técnicas de NPC · fichas del mundo (5 Kage, 12 Sannin, 3 organizaciones, 6 villanos preparados, 13 jefes invocados), todas con el detalle de sus árboles · catálogo de objetos.

**Pendiente:**

- **Blindar las normas** cuando el usuario las dé por cerradas: añadir entonces la norma de que las normas no se pueden cambiar, en `normas-juego-shinobi.md` y en `normas-jugador.md`.

Todos los documentos de técnicas están resumidos al mismo estilo.

**Decisión del 31 de diciembre (sección 14 nueva, de Ivan):** la 14 de las normas son tablas de categorías, efectos y estados; lo propio de cada técnica pasa a `reglas-motor.md`, sección 14, y lo repetido con la «Guía: combate» queda en un solo sitio. Las reglas que cambian, en normas 20. Pendiente: la sección 14 de `normas-jugador.md`, que sigue como estaba, y revisar cada técnica.

**Decisión del 24 de diciembre (técnicas que no encajaban, de Ivan):** diez arreglos en el motor y Sanpō Fūin con clones de cualquier técnica o aliados que hayan aprendido el pacto (normas 10.1, 11, 13.11 y 14). Queda leer enteras, con el mismo criterio, las técnicas de los clanes, Suiton, Yin, Yang, academia, invocaciones, Senjutsu y NPC.

**Decisión del 25 de diciembre (interrumpir, de Ivan):** las técnicas que interrumpen cancelan el jutsu recién lanzado y rompen la concentración; los de 2 segundos o más de preparación se pueden cortar (normas 13.4).

**Decisión del 27 de diciembre (alcance de las armas arrojadas, de Ivan):** el Ataque Arrojadizo y el Shuriken Kage Bunshin llegan a [MFUEx10] metros, el doble que antes.

**Decisión del 26 de diciembre (examen de la academia, de Ivan):** la misión de academia es el examen y el tutorial, contra un muñeco de paja y con trampas. Claude sensei da la lección con frases fijas, sin IA; el narrador cuenta la presentación y el examen (normas 4.1 y «Guía: examen de la academia», `normas-jugador.md` 4.1 y `app.md` 4).

**Decisión del 26 de diciembre (normas de combate, de Ivan):** bloquear gasta la acción y el movimiento de su segundo, y regenerar Chakra gasta 1 acción y ese segundo no se defiende uno; un arma en el cuello es narración, sin regla. La 13.11 de las normas se reparte en 13.11, 13.13, 13.14 y 13.15, la 14 lleva los mismos números que `normas-jugador.md` y las fechas de las decisiones están en la sección 20. En `normas-jugador.md`, la 13.1 empieza con el turno en tres pasos y tiene la tabla «Cómo defenderte».

**Decisión del 29 de diciembre (entablar, de Ivan: «Tu golpe va como ataque normal»):** si alguien entabla y el rival no había preparado maniobra, su golpe es un ataque normal (normas 13.5). Con ella, los textos de Bloqueo, Choque, Ataque Arrojadizo, Uso De Herramientas, Kōgu No Ketsugō y la bomba de humo dicen ya lo mismo que las normas.

**Decisión del 29 de diciembre (sección 13 partida, de Ivan: «lo que consideres más óptimo teniendo en cuenta rendimiento y saldo»):** desde la 13.2, las normas solo llevan lo que decide Claude y cómo se lo dice al motor; el detalle de las mecánicas, con los mismos números, pasa a `reglas-motor.md`, que el narrador lee con `leer_documento` si lo necesita. Antes, las dos normas ordenadas sin cambiar reglas: lo que vale solo para algunas técnicas pasa a 13.16 (Nara), 13.17 (Aburame), 13.18 y 13.19 (jutsus del terreno); cancelar un jutsu sin Choque, de 13.4 a 13.7. En las del jugador, esas cuatro van al final, en «Técnicas con reglas propias». Las decisiones anteriores citan los números de antes.

**Decisión del 26 de diciembre (sellos explosivos, de Ivan):** cada uno hace [CCKx0,75] de Daño, el 75 % que antes; Lesión y Radio, igual (`objetos.md`).

**Decisión del 26 de diciembre (Mimesis y Naizai Rensei, de Ivan):** Mimesis no se puede usar sin 3 fuentes de agua, las que el Terumi crea dentro de su cuerpo; Naizai Rensei gasta esas mismas para hacer más daño (normas 14 y `normas-jugador.md` 14.13).

**Decisión del 25 de diciembre (sellos y brazos, de Ivan):** los sellos van en la misma acción que el jutsu y piden los dos brazos; quien inutiliza una extremidad elige cuál; la amputación de Mimesis es para siempre (normas 13.1).

**Decisión del 25 de diciembre (Choque, de Ivan):** es una técnica en sí; se lanza antes del ninjutsu que va a chocar, o que se cree que va a chocar, y gasta su propia acción, así que chocar son 2 acciones; dos ninjutsus sin Choque no chocan; contra Taijutsu y armas hace falta Kōgeki Sakidori; quien va perdiendo puede reforzar su jutsu (normas 13.1, 13.4 y 13.7; `tecnicas-academia.md`).

**Decisión del 25 de diciembre (armas, de Ivan):** empuñar y arrojar a 0 de Chakra, solo se arrojan arrojadizas y flechas, el Desarme dura hasta gastar 1 acción en volver a empuñar, y armas creadas por técnicas, Chakura Tō, choques en el aire, Botiquín y analgésicos por el motor (normas 14, 15.1, 15.4 y 20; `tecnicas-academia.md` y `objetos.md`).

**Decisión del 28 de diciembre (moverse, de Ivan):** moverse es lo último de cada segundo: lo que se lanza en él sale de donde se estaba antes (normas 13.1 y 20).

**Decisión del 25 de diciembre (combate segundo a segundo, de Ivan):** un turno son 3 segundos con 1 acción y 1 de movimiento cada uno; se declara de menos a más iniciativa y se resuelve segundo a segundo; la Postura Defensiva gasta 1 acción, dura ese turno y esquiva o bloquea sola; inmovilizado se pierde el movimiento, no las acciones (normas 13.1, 13.4, 14 y 20).

**Decisión del 25 de diciembre (clones, de Ivan):** si el original y sus clones se pierden de vista en el humo o tras algo que los tape, los delatados vuelven a despistar (normas 14 y 20).

**Decisión del 25 de diciembre (Ninken y Kaiten, de Ivan):** el Ninken transformado despista como un clon y el Jūken refuerza y alarga el Hakkeshō Kaiten (normas 14 y 20).

**Decisión del 24 de diciembre (técnicas que no encajaban, segunda parte, y Ninken, de Ivan):** doce grupos de arreglos en el motor y el Ninken de los Inuzuka con ficha propia, en combate y en la pantalla de Ficha (normas 14 y 20); textos corregidos en `tecnicas-academia.md`, `elemento-yang.md`, `clan-kumo-arashi.md` y `tecnicas-invocaciones.md`.

**Decisión del 24 de diciembre (normas del jugador, de Ivan):** la sección 14 se ha vuelto a escribir, efecto por efecto y con los iconos del mapa, y hay una sección nueva, «El mapa del combate», que lleva dentro la 13.11.

**Decisión del 24 de diciembre (combate, 13.1 a 13.8, de Ivan):** todo se resuelve en el orden narrado, sin mirar si es cuerpo a cuerpo ni la Velocidad; se entabla a Velocidad/2 metros; lo que no cambia en combate son la Vida y el Chakra máximos; entablar no gasta el Hide; la Postura Defensiva es un estado con icono; un Golpe Rápido cancela el jutsu a distancia de un rival pegado, y un Golpe Fuerte que da hace sigiloso el siguiente ataque contra él. La sección 13 del jugador se ha vuelto a escribir, con una tabla de lo que gasta cada cosa.

**Decisión del 24 de diciembre (Parálisis, 14, de Ivan):** si la técnica no dice cuánto dura, 1 turno, como la del Raiton. La de una técnica mantenida dura mientras se mantenga; la del lodo (Tsuchi Nurumashi), mientras siga dentro; la de Namida No Umi, 3 turnos, como su Daño por Turno, y la de Kugiri, los turnos que dice su texto.

**Decisión del 23 de diciembre (Takeo Nara, de Ivan):** Genin de Konoha con ficha e historia en `personajes-del-mundo.md` 7; sale cuando el narrador quiera.

**Decisión del 14 de diciembre (motor, resistencias):** al Veneno y al Sangrado restan al efecto; al daño recibido y contra ninjutsu elemental paran ese daño antes que la Vida (normas 14).
**Decisión del 14 de diciembre (motor, unidades):** lo que va «por Enjambre», «por Clon» o «por Senbon» se multiplica por las que se mandan, hasta el máximo de la ficha; el daño repartido se divide entre los blancos (normas 14).

**Decisión del 18 de diciembre (motor, turnos):** un turno son dos mensajes; lo que se lanza contra alguien queda pendiente hasta que reacciona; el motor cierra el turno solo en cada respuesta (sin `fin_de_turno`), termina el combate si un bando cae o huye y contesta «Empiezas tú» si gana el PJ la iniciativa; el estado va en el panel de combate de la app; moverse oculto gasta 1 acción; Postura Defensiva desde el turno siguiente; Claude lleva a los aliados (normas 13). 19-dic: las cosas pasan en el orden en que se narran; los ataques pendientes se resuelven y se reaccionan en ese orden.

**Decisión del 18 de diciembre (atributos):** los cuatro atributos empiezan en 1; en el nivel 1 se reparten 14 puntos y 15 en cada nivel siguiente, para PJ y NPC (normas 8.1 y 16). Fichas de `personajes-del-mundo.md` con 3 puntos más en un atributo (sin cambiar modificadores) y Vida y Chakra recalculados.

**Decisión del 17 de diciembre (motor, golpes aparte):** redes, haces, soles, flechas y series hacen cada una todo su Efecto y se esquivan o se bloquean una a una; el Kajosatsu escribe su reducción como «Reducción de Fuerza y Velocidad» (normas 14).

**Decisión del 17 de diciembre (motor, armas):** cada arma dice su Uso en `objetos.md` (empuñar, arrojar, Taijutsu); Tajuken pasa a Resistencia a Bukijutsu, los cortes y clavadas de Konjiki son los golpes con Sangrado y los que cortan, clavan o perforan, y Maki para todas las armas (normas 14 y 15.1).

**Decisión del 17 de diciembre (motor, Miroku y Ugoki):** «Resistencia a Aliados» (Miko Okage) para el daño de todo su bando, él incluido, antes que la Vida; con Ugoki, un control físico que gana por no más que su Umbral no es total: se mueve con torpeza y pierde la Velocidad de la técnica (normas 13.8 y 14).

**Decisión del 19 de diciembre (motor, clones):** el motor cuenta los clones ilusorios del Bunshin No Jutsu; atacar a uno lo deshace y da su Confusión al atacante; el Sharingan activo no se equivoca de objetivo (normas 14).

**Decisión del 18 de diciembre (motor, dōjutsu y visión):** todos los dōjutsu activos ven el chakra a bastantes metros y no pierden visión de noche ni con niebla o humo (la niebla de chakra de los Heizu no tapa a ninguno); el Hi No Me (Pakura) y el Taka No Me (aves) ven de noche (normas 14).

**Decisión del 18 de diciembre (motor, reflejos por tipo):** cada reflejo solo refleja el tipo de ataque que dice su técnica; el Shidan Kagami refleja ninjutsu hasta su número y puede desviarlo contra otro (normas 14).

**Decisión del 18 de diciembre (motor, mejoras en varios golpes):** en las técnicas de varios golpes, las mejoras de Daño de la rama van en uno solo, el que elija el jugador o, si no, el narrador (normas 14).

**Decisión del 17 de diciembre (motor, rasgo Arrojadiza):** las técnicas que lanzan proyectiles físicos llevan «Arrojadiza» en su ficha; las barreras contra armas (Butsuri Yohishi, Kinuzu, Henkyaku) paran su daño y, mientras aguantan, todos sus efectos. Con Miko Okage los efectos necesitan más daño para entrar y la Vida no baja de 1 (normas 14).

**Decisión del 17 de diciembre (motor, enjambres vivos):** el motor lleva los enjambres Kamizuru vivos del PJ; mueren al perder un choque o al recibir un ataque (no al ser bloqueados ni esquivados) y Hachimitsu No Kaifuku los regenera (normas 14).

**Decisión del 17 de diciembre (motor, Kamizuru):** empiezan con 1 enjambre y 1 abeja explosiva y ganan 1 más con cada nivel de su árbol, hasta 4 (normas 14).

**Cambio del 16 de diciembre (motor, unidades):** las técnicas que cobran por abeja, esfera, globo, sol, columna o serie cobran cada una que se manda y reparten el daño entre los blancos (normas 14).

**Cambio del 16 de diciembre (motor, ninjutsu elemental):** cuentan también las técnicas de clan o aldea que llevan el elemento en el nombre o en el jutsu de su rama (Yōton, Kōton, Jinton, Ranton, Hyōton…), para las resistencias, la ventaja elemental y los bonos (normas 12 y 14).

**Cambio del 16 de diciembre (motor, bonos):** el motor suma los bonos que faltaban: mejoras de varias estadísticas (Tokage, Shiryokugan, Hi No Tsuyosa), a aliados (Presto, jalea real), Daño o Resistencia del clan, defensas Jiton, Resistencia a Katon, Velocidad permanente Jinsoku (normas 14), comparativas propias (Agarre, Hakke…) y bonos al liberarse (normas 13.8).

**Decisión del 16 de diciembre (motor, compañeros):** los compañeros NPC luchan en el bando del PJ (`aliado` en `empezar_combate`): no cuentan para la iniciativa ni persiguen al huir, y reciben los bonos a aliados.

**Decisión del 16 de diciembre (motor, jefes de invocación):** las técnicas de cada jefe van asociadas a su ficha (`personajes-del-mundo.md`, sección 6): ramas, mejoras y especialidades de sus árboles, técnicas propias y los Senpō de su familia (sin mejoras); ninguna más. El Abrazo de Hebi Hime lo aplica el motor. Si la ficha lo dice, tiene también el golpe de la invocación grande de su familia.

**Decisión del 16 de diciembre (motor, visión y Yang):** la Reducción de Visión resta su valor al potencial de Esquiva y al Sigilo con el que se busca; una técnica sin mantenimiento ni duración (Ressōshiki, Henjinshiki) dura hasta que el usuario la desactive o acabe el combate; la manta de Henjinshiki, además, hasta que se rompa (normas 14).

**Cambio del 16 de diciembre (motor, efectos a elegir):** «Reducción de Fuerza o Destreza» (Nikutaishihai de los Yamanaka y sus mejoras) y los tres cortes del Sutoraiki de los Tajuken (Repartidos, Pierna o Brazo) son variantes: Claude dice cuál y el motor la aplica (normas 14).

**Decisión del 18 de diciembre (motor, reflejos):** Go-Banme refleja Taijutsu de su nivel o menor (desde nivel 3) y armas arrojadas al doble (desde nivel 4); Gyakuten No Kagami devuelve una ilusión de la que se libra pagando su coste (normas 14).

**Decisión del 18 de diciembre (motor, sigilo):** una ofensiva sigilosa inadvertida resta la diferencia de tiradas a la Esquiva del objetivo contra ese golpe; la Reducción de Visión solo baja la tirada para descubrir (normas 13.6 y 14).

**Decisión del 18 de diciembre (motor, escena):** el combate lleva el momento del día y el medio (aire, agua, niebla, humo); el motor aplica los bonos de escena (Shoku, Hoshigaki) y la Reducción de Visión de noche (5) o con niebla o humo (10), salvo con un dōjutsu que vea a través; las técnicas de niebla y humo la ponen solas (normas 14).
**Decisión del 18 de diciembre (motor, medidores de clan):** las píldoras Akimichi y el amortiguar del Suika No Jutsu (Hidratación) los aplica el motor (normas 14).

**Decisión del 16 de diciembre (motor, medidores de clan):** el motor lleva la Gordura (Akimichi, 20 + [MCCKx1]; suma 1 de Daño por punto invertido), la Hidratación (Hōzuki, su Tenketsu) y el Furor (Shijin, cargas de los Senritsu que consume Bis) (normas 14).

**Decisión del 16 de diciembre (motor, Daño o Resistencia y modos):** «Daño o Resistencia» y «Daño/Resistencia» suman al Daño si la técnica daña y a la Resistencia si crea o defiende; «Daño y Resistencia», a los dos; «en modo Sotoro / Santoro» de los Inuzuka son variantes; «Velocidad y Sangrado/Empuje», X a los dos (normas 14).

**Decisión del 15 de diciembre (motor, con una técnica activa):** lo que lleva «(con X)» solo cuenta si el usuario mantiene X (Raiton Chakura Mōdo de los Yotsuki); «Daño extra al combinar con Katon» suma al siguiente Katon de quien lo combina, ese turno (normas 14).

**Decisión del 15 de diciembre (motor, contraataques):** «Daño (Contraataque)», «al Contraatacar», «al Atacante Cuerpo a Cuerpo» y «por Veneno al Agresor» los aplica el motor al que golpea cuerpo a cuerpo y alcanza (normas 14; `contraataque` en `resolver_ataque`); el de los Origami, todo el combate por su jutsu base.

**Decisión del 15 de diciembre (motor, bonos de Daño):** los bonos de Daño a otras técnicas (Katon, Doton, Fuuton, del Clan, todos los jutsus, de Aliados, próximas 3 ofensivas, cuerpo a cuerpo, del campo) y la marca de «Daño Adicional Recibido» los aplica el motor (normas 14; `aliados` en `usar_tecnica` y `tecnica_npc`). Duraciones (Ivan, 15-12-2026): Kaiki 6 turnos, jalea real 3, «Daño al Doton» de los Kazan desde Kaisekifū hasta el final del combate.

**Decisión del 14 de diciembre (motor):** las invocaciones van por el motor en combate (`tecnicas-invocaciones.md`, reglas generales; guía de combate de las normas): las normales con la tabla de su familia y los atributos del invocador, los jefes con su ficha; las técnicas de las normales gastan las acciones y el Chakra del invocador y las de los jefes, los suyos (Ivan, 21-12-2026). Las mejoras de la rama 1 que suman a la invocación se pagan al invocarla; las de desbloqueo de tamaño, no.

**Decisión del 13 de diciembre (prompt del narrador):** primero cómo narrar (normas 1.10 y 1.11); la sección 4 solo al empezar una escena; la tabla de orígenes (5.4) con `leer_norma`; los últimos 20 mensajes en vez de 40 (normas 1.2).

**Decisión del 13 de diciembre (narrador):** el ritmo lo marca el jugador (normas 1.11 y `normas-jugador.md` 1): cada respuesta se para en el primer momento en que el PJ puede reaccionar, conversaciones intercambio a intercambio, el tiempo no avanza solo, nunca se narra ni se decide por el PJ, largo según el momento y una sola narración por respuesta.

**Decisión del 22 de diciembre (motor, trepar y subirse a las cosas):** los obstáculos no se atraviesan: se trepan contando los metros de subida y bajada o se rodean, lo más corto, y uno se queda encima o agarrado a la pared; la altura cuenta en distancias y línea de tiro (normas 13.11).

**Decisión del 22 de diciembre (turno por fases):** una ventana para declarar (reacciones, técnicas y si se mueve) y después una pequeña por cada cosa que resolver (esquiva, movimiento, mejoras y armas, apuntar); quien se defiende de un ataque con una técnica no lo esquiva después (normas 13.1 y 20, `app.md`).

**Decisión del 22 de diciembre (varios proyectiles):** salen en un cono de 20° hacia donde se elige, repartidos por igual en líneas rectas; cada uno se queda en el primero que alcanza y, si lo esquiva, sigue (normas 13.11 y 20).

**Decisión del 22 de diciembre (herramientas preparadas):** con Kōgu No Ketsugō, al empezar el combate se pregunta qué armas llevaba ya con herramientas atadas; unir sello e hilo en combate, el turno completo (con Shunkan Riyō, 1 acción gastando dos de cada uno).

**Decisión del 22 de diciembre (sombras Nara):** avanzan gratis por cualquier sombra del mapa, también la de los hilos metálicos, y el Rango solo se gasta fuera de ellas; el hilo conserva su Sigilo.

**Decisión del 22 de diciembre (Shuriken Kage Bunshin):** solo copia shurikens, no otras armas; el Fūma Shuriken también vale.

**Decisión del 22 de diciembre (herramientas de Bukijutsu):** atar hilo, sello o bomba de humo a un arma cuesta 1 acción; tirar del hilo, detonar lo clavado y recoger, 1 acción cada uno; el sello estalla al llegar o queda clavado; la bomba de humo es una zona que funciona como la niebla; trampas con un hilo tendido, que salta si no se ve y que los aliados cruzan sin tirar (normas 13.11, 13.12 y 20).

**Decisión del 22 de diciembre (acciones y ventanas del turno):** 3 acciones por turno y 3 de movimiento aparte, que se gastan en moverse, esquivar y bloquear; bloquear gasta una de cada (normas 13.1; chocar, 2 acciones desde el 25 de diciembre); Kawamawari no gasta, salvo contra áreas, donde no vale; la app guía cada turno con ventanas (reacciones, movimiento y técnicas, con su dirección en el mapa), que resuelven una a una lo que el jugador manda en su mensaje (lo lee Haiku); si no llegan las acciones se queda fuera lo último escrito y las que sobran se pierden; se apunta a un punto (también a uno vacío, para cubrirlo), el proyectil va contra todo el que esté en su línea y quien atraviesa un área en línea recta recibe su daño (normas 13.11); el motor comprueba lo elegido (normas 13.11 y «Guía: combate»).

**Decisión del 19 de diciembre (motor, escenario y posiciones):** al empezar el combate Claude coloca a todos en un plano en metros con el terreno que tiene números (obstáculos, agua, sombras del sol y de los cuerpos, cuevas); moverse, Velocidad/2 metros por segundo, hasta 3 segundos por turno; el motor saca distancias, Rango (Kagemane hasta la sombra del objetivo, Kōrin), cuerpo a cuerpo a 2 metros, espalda, Empuje y vuelo (normas 13.11).

**Decisión del 19 de diciembre (motor, trampas y emboscadas):** trampas en el escenario con dueño, zona, carga y activación (al pisar o a distancia); un turno para ponerlas, tantas como munición del Kit; Sigilo de la víctima contra la trampa y golpe inadvertido; Tetsubishi que se clavan cada turno; emboscada sin iniciativa, con Sigilo del que llega contra el oculto (normas 13.12).

**Cambio del 20 de diciembre (documentos afectados):** normas del jugador 13.11 y 14, resumen de clanes (Tai Atari), erratas de Radio en Katon y técnicas de NPC (normas 20).

**Decisión del 20 de diciembre (formas raras de Daño):** Yasui (Reducción de Daño, Inteligencia y Visión 3 turnos), Tsubun / Fuyashi sobre un jutsu lanzado sin resolver (`sobre`), Daño a Defensas también contra técnicas que crean defensas, Jigokuzuki con un dedo por variante y coste por variante, Desarme 1 turno, Tai Atari / Denkou Sekka como variantes con su coste y el sprint de 15 m por el motor, Tentai Kage como zona que va con quien la lanza y sin Presencia, Sennin Perfecto dobla el Daño del Senjutsu, Hakkei la mitad a 3 m del objetivo, las técnicas de área con su centro (`centro` o a su alrededor) y solo dentro de su Radio, visibles en el mapa (normas 13.11, 14 y 20).

**Decisión del 20 de diciembre (motor, Voluntad de Fuego):** Hi No Ishi (Sarutobi) suma [MCCKx1] al Daño y resta [MCCKx1] a cada golpe recibido defendiendo Konoha, el doble protegiendo algo; Hi No Ishi No Keishō, a los aliados según el rango, también tras su muerte contra el asesino; el del Kage, narrado (normas 14).

**Decisión del 20 de diciembre (Sigilo de frente o por la espalda):** el motor aplica el Sigilo de Uso De Herramientas, Kaze No Kage y Reikyori Mizudeppō según por dónde ve al oculto el que busca (normas 13.6).

**Decisión del 20 de diciembre (lugares y entablar):** lugares de cada aldea y de fuera en lore 8.7 (aprobados por Ivan), con su terreno en el motor (`lugar` en `escenario`); entablar Taijutsu mide la distancia al resolver, tras la reacción del otro, y alejarse lo rompe (normas 13.5 y 13.11).

**Decisión del 21 de diciembre (lugares):** Estadio del examen (en cualquier aldea) y Llanura (fuera) en lore 8.7, aprobados por Ivan.

**Decisión del 21 de diciembre (babosas de Katsuyu):** por el motor (normas 20): una babosa por aliado que para daño; Iryō Suraggu cura por ellas, dividida (mínimo 4).
**Decisión del 21 de diciembre (invocaciones):** el jefe tiene su Vida, su Chakra y sus 3 acciones; la normal gasta las del invocador (normas 20).
**Decisión del 21 de diciembre (Abura Shotto):** por el motor (normas 20): 35 por bola; se pegan y estallan con cualquier Katon.
**Decisión del 21 de diciembre (Dankai-1: Ganbari):** por el motor (normas 20): resta a cada golpe de arma o sello explosivo, no a jutsus.
**Decisión del 21 de diciembre (Ōkami No Mamori):** por el motor (normas 20): resta [CCK/2] al primer golpe de cada turno mientras se mantiene.
**Decisión del 21 de diciembre (Hyaku-Biki No Doku Kumo):** por el motor (normas 20): cubre lo que toca, 55 por arma; por cada otro veneno del golpeado, hasta 3, Daño por Turno y −Velocidad.

**Decisión del 21 de diciembre (Chi No Meiyaku / Kuroyuketsu):** por el motor (normas 20): drenaje y Vida por Sangrado; sello de sangre tras un turno de concentración, hasta curar el Sangrado.
**Decisión del 21 de diciembre (Empuje):** contra algo sólido se para y hace de daño los metros que faltaban (normas 14).

**Decisión del 23 de diciembre (arena, 13.11 y 14):** terreno de arena en Suna y su desierto y por zonas en otros sitios; tormenta de arena solo en Suna; niebla en Kiri que no afecta a los de Kiri; Unidades de Satetsu de los Jiki por el motor.

**Decisión del 24 de diciembre (barro, 13.11, de Ivan):** el barro de los jutsus solo frena a quien lo pisa, menos a quien lo hizo; ningún elemento lo cambia y queda debajo de lo que le echen.

**Decisión del 24 de diciembre (lava, 13.11):** terreno que quema (10 % de Vida y Quemadura por turno), alumbra 5 metros y refuerza a los Kazan; la dejan cuatro de sus jutsus; con hielo levanta niebla; Montaña Roja con ríos de lava.

**Decisión del 24 de diciembre (niebla clara, 13.11 y 14):** la natural de Kiri y la del agua con el fuego dan Reducción de Visión 5; las demás y el humo, 10. El agua apaga el suelo ardiendo donde lo toca y deja 2,5 metros de niebla clara; Katon contra Suiton sigue siendo un choque.

**Decisión del 24 de diciembre (suelo de hielo, 13.11):** el hielo congela el agua que toca; el fuego y la lava lo derriten. Los Yuki usan cualquier superficie de hielo, y Kōri No Ryōiki hiela todo el suelo con 5 estructuras.

**Decisión del 23 de diciembre (jutsus de terreno, 13.11):** los muros, suelos, llamas y agua que ponen los jutsus están en el mapa y los lleva el motor; los muros tapan, no chocan.

**Decisión del 23 de diciembre (hilo metálico, 13.11):** el hilo de un arma clavada se suelta donde está su dueño (queda clavado ahí) o se lleva encima, sin gastar nada; al ganar, el PJ recupera sus armas clavadas.

**Decisión del 23 de diciembre (luz del fuego, 13.11):** a oscuras alumbra 10 metros, quita la Reducción de Visión de la noche y echa sombras, el triple de largas que la altura de lo que alumbra.

**Decisión del 23 de diciembre (muros en el mapa, 13.11):** Senbon Yoroi, Suijinchū, Tentogomi y Bogo, también en el mapa.

**Decisión del 23 de diciembre (Raiton en el agua, 13.11):** el agua que toca un Raiton queda electrificada un turno y quien está en ella recibe el ataque por separado. También alcanza a los aliados.

**Decisión del 23 de diciembre (gran ola, 13.11):** la ola del Kaihō Suishō es un muro de agua que avanza por el mapa cada turno y golpea a todo el que pilla.

**Decisión del 23 de diciembre (dragones del Suiryū No Haha, 13.11):** los dragones menores están en el mapa y cada uno ataca por su cuenta cada turno.

**Decisión del 23 de diciembre (agua por tamaño, 13.11):** el terreno está inundado con 10 metros de radio de agua, no con 10 fuentes; cada fuente es 1 metro y las aguas que se tocan se suman.

**Decisión del 23 de diciembre (cúpulas, columnas y colinas, 13.11):** las cúpulas cierran por todos lados con el usuario dentro, el Ganchūrō deja una columna y el Tsuchi No Oka una colina; Sawarabi No Mai y Tsuchi No Bō suman al Rocoso (14).

**Decisión del 23 de diciembre (niveles de rama):** nivel 1, solo el jutsu; niveles 2 y 3, 2 mejoras y 1 especialidad cada uno; sin tope por nivel del personaje; sin mejora suelta; las fichas de `personajes-del-mundo.md` no cambian (normas 8.1, 10, 11 y 16). Sustituye lo que se dijo el 8 de diciembre sobre especialidades desbloqueadas.

**Decisión del 22 de diciembre (elemento principal):** el PJ empieza con el árbol del elemento que elige al crear la ficha (jutsu base y una rama a nivel 0); solo los de la afinidad del clan abren las técnicas elementales de la aldea; los demás dan solo su árbol; la afinidad «Todos» pasa a «Ninguno» (normas 10.2 y 12).

**Decisión del 22 de diciembre (Rango del texto):** el motor aplica el Rango, el Radio y la forma (área, cono, línea) que solo dice la descripción de la técnica (normas 13.11 y 20; tabla en `packages/motor/src/alcances.ts`). Los golpes cuerpo a cuerpo que no dicen «Taijutsu» llegan a 2 metros. En el mapa, un proyectil es una línea, un área en línea recta es una franja y el cono acaba en recto; así se miden. Un cono cuyo texto no dice los grados es de 70°. El Kagemane va con las sombras y, fuera de ellas, se ve como una franja desde el Nara hasta la sombra del objetivo, también mientras lo atrapa.

**Decisión del 22 de diciembre (Rangos nuevos):** las 59 técnicas ofensivas que no decían a qué distancia llegan ya la dicen en su texto, con una escala por nivel (normas 20).

**Decisión del 22 de diciembre (Hide de un NPC):** el narrador solo calla lo que un NPC hace con una acción de Hide que supera la tirada de Sigilo; todo lo demás lo cuenta (normas 13.6).
**Cambio del 22 de diciembre (técnicas de NPC):** 26 efectos más de `tecnicas-npc.md` por el motor con patrones que ya existían (normas 20).

**Decisión del 22 de diciembre (ceniza de los Sarutobi):** Haisekishō por el motor: nube de humo delante, sin daño al lanzarla; explota con un Katon, una explosión o el chasquido; Fūjin No Jutsu y Honō No Renkei, como variantes (normas 13.11).

**Decisión del 24 de diciembre (los clones despistan, 14):** quien ataca a alguien con clones, sólidos o ilusorios, tira cada turno 1d20 + Sigilo contra el Sigilo del original; cada tirada ganada delata a un clon y, mientras, ataca al azar. Si solo se ve a un clon sin delatar, pasa por el original, dentro y fuera del combate. Al desaparecer, un Kage Bunshin deja 1 m de niebla densa un turno. El Sharingan siempre los distingue; el Byakugan no; el Sumi Bunshin, con Control de Chakra para quien detecte su chakra.

**Decisión del 24 de diciembre (Aturdido, Concentrado, clones y Presencia, 14):** Aturdido, 1 acción y 1 de movimiento; Concentrado, sin técnicas ni moverse y recuperando Chakra por segundo; cada clon sólido es un luchador más (20 % de Vida y 80 % de Chakra desde el 26 de diciembre, atributos −5, cuerpo −3, su acción y su movimiento) y, concentrado, gana Chakra para su dueño; si su técnica dice otra cosa, manda la técnica. La Presencia pasa a ser Visión o tirada para descubrir.

**Decisión del 24 de diciembre (agujeros, grietas, cráteres y caídas, 13.11 y 14):** el suelo puede bajar y caer hace 1 de Daño por metro, con un turno para librarse. Vuelven las técnicas que protegen de caídas y hay lugares nuevos en Iwa y Kumo.

**Decisión del 23 de diciembre (ilusiones y Confusión, 14):** al perder la comparativa se sufren los efectos de la ilusión; Pánico y Decaimiento impiden atacar; el motor pone la Confusión de todas las técnicas que la causan. Onitsuki llega a 30 metros, Senritsu: Menor a 20 y Fuka Kanjou a 10.

**Decisión del 23 de diciembre (Shishi Dojo, `tecnicas-aldeas.md`):** los guerreros resucitados tienen la mitad de los atributos, el cuerpo, la Vida y el Chakra del usuario, 1 acción y 3 de movimiento por turno, y las técnicas de academia de Taijutsu y defensivas.

**Decisión del 23 de diciembre (Gigante, 14):** el motor pone y quita solo el estado Gigante (Chō Harite, Tate Eboshi, Sōtōrō y Santōrō, Raijinga y los jefes de invocación de 3 m o más); un Gigante que se mueve destruye los árboles y las rocas que se interponen.

**Decisión del 23 de diciembre (vuelo, 13.11):** volar es un efecto positivo, «Volando», que dan todas las técnicas que hacen volar; quien vuela pasa por encima de obstáculos, hilos y trampas, y también los jutsus hechos de criaturas que vuelan; los proyectiles corrientes se paran en los obstáculos (decisión de Claude).

**Decisión del 22 de diciembre (once técnicas raras de clanes de NPC):** petrificaciones, control mental, extremidades incapaces, seres creados, Youkai, Kai Denpa, Koshi Tandan, Niji Shutsugen y Saibou Haishutsu, por el motor (normas 14).

**Decisión del 22 de diciembre (más técnicas de clanes de NPC):** Rakanken, Shishi Gekko, Bakuonpa, Nagai Kugi, Suto Rakki y Houshoku Bakemono, Koya Kahi, Tenrou, Butou-Ka, Sousai No Ne, animales pequeños de tinta y Kakusei Seikaku, por el motor (normas 14).

**Decisión del 22 de diciembre (mecánicas de NPC, Ivan):** los agarres de NPC usan la comparativa de su texto; coste extra de Chakra; Nekomata Mode da Vida y Chakra por golpe; materiales de Dōka y clima de los Otenki, también extremo (normas 14).
**Decisión del 22 de diciembre (Koujin y Yukigakure):** el cuerpo de goma de Koujin devuelve la mitad del Taijutsu, y la lluvia y la nieve son condiciones de la escena que dan a Yukigakure su +5 de Control de Chakra (normas 14 y 20).
**Decisión del 22 de diciembre (murciélagos, gatos, lobos y oso):** cinco técnicas más por el motor (normas 20): Yogyuu, Kyūketsu Kōmori, Ninpō: Shuryō, Magen: Jinrō y Kuma Kutsemono, con su Rango.
**Decisión del 22 de diciembre (serpientes y babosas):** siete técnicas más por el motor (normas 20): Hachi Hebi, Yamata, Iryo Kage Bushin, Sansei Ame, Jūyōna Kenshutsu, Fushoku-Sei y Mugon No Namekuji, con su Rango.
**Decisión del 22 de diciembre (sapos y serpientes):** cinco técnicas por el motor (normas 20): Yatai Kuzushi, Tsuba Haki, Sanhebi, Doku Outsu y Sen'Eijashu.
**Decisión del 22 de diciembre (salamandra, tortuga y mono):** nueve técnicas por el motor (normas 20): armas de veneno forjadas, Enjō ciega con un 20 en 1d20, Tsume, Hadae y las líneas «Daño:» simples.
**Decisión del 21 de diciembre (Gamaguchi Shibari):** por el motor (normas 20): carne de 10 m que daña, frena y encierra al cuarto turno; se rompe con ofensivas.

**Decisión del 20 de diciembre (mapa del combate):** el panel de combate enseña el mapa (sin los rivales ocultos) y el jugador mueve a su PJ tocándolo, dentro de su alcance del turno; Claude lo recibe ya hecho (normas 13.11).

**Decisión del 19 de diciembre (motor, técnicas que dejan quieto):** el motor no deja moverse a quien mantiene una técnica que lo exige ni, el resto del turno, a quien usa una que pide estar quieto (Kagemane sin Junbi, meditar con Senjutsu…); Kakuremino se deshace al moverse (normas 13.11).

**Decisión del 19 de diciembre (ritmo del narrador):** la 1.11 lleva cinco ejemplos de bien y mal sacados de una partida real, y el narrador recibe un recordatorio corto de la 1.11 detrás del último mensaje del jugador. Lo que escribe el jugador no se repite ni se reescribe (se sigue desde ahí) y no se inventa nada del PJ.

**Decisión del 19 de diciembre (modo conversación):** el narrador abre las conversaciones largas con `empezar_conversacion` (NPC presentes, sentido y objetivo con su final). Mientras dura, contesta Sonnet con un prompt pequeño (los NPC, el PJ en breve, la escena y normas 1.10 y 1.11), sin normas de juego. Se cierra al cumplirse o fallar el objetivo, con una despedida, si el PJ hace algo que no es hablar (lo contesta el narrador) o a las 12 réplicas; el resumen queda como hecho de los NPC y el narrador lo lee al volver.

**Decisiones del 12 y 13 de diciembre (motor):** al terminar un combate no se recupera nada; una noche de descanso (`pasar_dias`) llena Vida y Chakra y al terminar la misión, todo; Sangrado y Lesión siguen hasta vendaje, técnica sanadora según su nivel u hospital (13.10) · sin Chakra suficiente la técnica se lanza y se cae inconsciente, también los NPC (13.2 y 13.3) · pruebas fuera de combate 1d20 + modificador, como mucho una por respuesta, y el Sigilo siempre aparte (4.5) · iniciativa 1d20 + Velocidad (13.1) · Senjutsu en combate por el motor (10.1) · el motor cuenta las 3 acciones y el Hide de cada turno, los miembros en pie de un grupo, la Restricción, la Infección, la respiración y la huida con Nunca Eludir (13.1, 13.9, 13.10, 14) · puntos de Bingo y de Vínculo por tabla del motor (9.5 y 16.1) · Incompatibilidad Elemental, Yin y Yang aplicadas al crear y aprender (7) · los crímenes contra la propia aldea ya no restan el doble (9.4 y 7) · el motor aplica también Reducción, Chakra drenado, Inmovilización, Empuje, «Daño y Lesión grave» y las mejoras propias de las técnicas mantenidas (14) · se quita el daño por caída (14 y técnicas) · la mejora «Herramienta o arma extra» es 1 más en ese uso, no espacio (15.1) · los controles Nara se resisten contra el Control de Chakra del usuario (clan-konoha-nara.md) · Zanka sigue con todo su daño al ganar un choque y Enryūka deja la zona en llamas (elemento-raiton y elemento-katon, por el motor) · las especialidades que se declaran en cada uso las aplica el motor si el usuario las tiene (`con` en `usar_tecnica` y `tecnica_npc`): Rensoku Dageki, Uke Nagashi, Kaiten (una vez por combate) y Raikyū (reparte el daño entre las esferas); Kansetsu Dageki y Bunshin Meisō funcionan solas · normas 1.6, 10.1 y 13.1 (y las del jugador 10, 10.1, 13.1 y 13.8) explican las especialidades en combate, los clones de Bunshin Meisō, el cooldown que quitan algunas especialidades y la resistencia a los controles Nara; el texto de Zanka dice que llega con todo su daño · patrones de daño escrito de otra forma (14) y erratas de Efecto corregidas en Akizu, Fuuton y Raiton · variantes por nombre con `variante` (14) · armas y herramientas en las ofensivas por el motor (15.1) · daño con condición (al chocar, contra defensas, contra heridos, bono a Taijutsu o armas de una mantenida) por el motor (14) · sin daño por caída, las partes que solo protegían de él cambian (decisión de Ivan, 14-12-2026): Shichishou y Jinton: Mōmoku pierden esa parte; las mejoras Aterrizaje de acero, Aterrizaje seguro y Caída suave dan +1 de Velocidad al aterrizar, +[MDESx1] de Velocidad en vuelo y +1 de Sigilo al saltar. En `normas-jugador.md` solo lo que el jugador tiene que saber.

**Revisión del 10 de diciembre:** la sección 1 de las normas pasa a ser la guía de trabajo del narrador, por tareas; en las secciones 2 a 18 lo que calcula el motor queda en una línea con la remisión al archivo que lo hace (las tablas completas siguen en `normas-jugador.md`); la 19 describe la memoria real de la app. Sin cambiar ninguna norma ni ningún número de sección.

**Decisión del 8 de diciembre:** especialidad de academia gratis al crear la ficha, de la rama inicial de uno de los cuatro árboles; es un extra sin pasar del máximo de 3 ni del tope por nivel (normas 10) · Ninja Prodigio da dos especialidades gratis, de árboles distintos, y ya no adelanta la misión de aprendizaje (normas 7 y 11) · las especialidades que desbloquean los niveles se aprenden con misión de aprendizaje (normas 10 y 11). Igual en `normas-jugador.md`.

**Decisiones del 2 de diciembre:** la creación de personaje va con formularios y Claude solo escribe al final el perfil y el retrato (normas 5.1, `app.md` 3) · los puntos y el nivel de rama gratis se reparten en la Ficha con un formulario sin IA, y no se puede empezar otra sesión ni una misión de aprendizaje sin repartirlos (normas 2, `app.md` 4 y 6) · `normas-jugador.md` simplificada (punto 3.1) · si un documento de técnicas choca con las normas en un tema concreto, mandan las normas.

**Revisión del 2 de diciembre:** las normas pulidas (redacción, tercera persona y lo repetido en un solo sitio), sin quitar ni cambiar ninguna norma; detalle en la sección 20.

**Decisión del 1 de diciembre:** virtudes y defectos sin grados (normas 7 y `normas-jugador.md` 7). Adinerado, Capacidad Sensorial Aumentada, Contactos, Ninja Prodigio, Pasado Influyente, Rasgo Diferente, Alergia, Comprador Impulsivo, Fobia y Pasado Oscuro quedan en una sola opción con valor medio; Ninja Prodigio conserva solo la misión de aprendizaje cada 2 misiones; la tabla de orígenes de 5.4 usa los valores nuevos; las fichas de `personajes-del-mundo.md` se reajustaron para seguir sumando 0.

**Decisión del 21 de noviembre:** orígenes del PJ (normas 5.4 y `normas-jugador.md` 5.4): uno de cada uno de cinco bloques (Familia, Infancia, Academia, Marca del pasado, Vínculo), compatibles entre sí, con opción Normal en cada uno, de listas cerradas, elegidos antes de virtudes y defectos; quince fijan virtudes o defectos, el resto son solo narrativos; el gancho es interno de Claude y asoma en la misión de academia.
 
**Decisiones del 18 de noviembre:** descuentos y recargos de la Tienda sobre el precio ÷ 4, redondeando hacia arriba (15.5); el fracaso en una misión de aprendizaje no da EXP y reinicia el contador (11); los IDs del clan Senju pasan de SENJ a SNJU para no repetir los del árbol de Senjutsu; las técnicas de invocación llevan ID con el prefijo IN y el código de su familia (INGA, INSE, INBA, INGT, INAR, INMU, INLO, INAV, INOS, INSA, INTO, INMO) y la misma numeración que los clanes.

**Revisión con las normas del jugador (15 de noviembre):** el jugador juega sesiones y la misión es la medida de Claude (rango previo que puede cambiar, se cobra el final) · la dificultad de cada rango es real · examen de Chūnin en tres pruebas (información, supervivencia, combates), · todos los exámenes se pueden jugar en varias sesiones y tienen 30 días intermedios en los que cabe otra misión · las sesiones de examen dan recompensa y cuentan para el aprendizaje · el árbitro es opcional · el jugador nunca ve la ficha de un NPC · el PJ puede dar órdenes o pedir ayuda a un NPC, que decide · maestro de equipo Jōnin como mínimo, superable · líder de clan con puesto libre y elección del clan · el nivel gratis solo en una rama que ya se tenga · el rango marca el nivel recomendado, no un límite · el fracaso es relativo: sobrevivir ante enemigos muy superiores se paga como misión superada · los cuerpos de clan son narrativos, sin sueldo extra · el Bingo es la fama del PJ · las técnicas de área golpean a los miembros de un grupo dentro de su alcance · matar a quien se rinde cambia el Bingo según quién era y quién se entera · las normas y `normas-jugador.md` reordenados en las mismas 7 partes, siguiendo el camino del jugador, con la misma numeración; todas las referencias de los demás documentos actualizadas.

**Normas del jugador (14 de noviembre):** `normas-jugador.md` sale de las normas y se mantiene a la par: cada cambio de una norma que el jugador ve se copia también allí.

**Diseño de la app (14 de noviembre, `app.md`):** en la sesión solo se juega y las consultas van a «Normas del juego» · chats off-rol de Ficha y Normas · los puntos y ramas se reparten en el chat de la Ficha · la misión de aprendizaje tiene botón propio y se juega · Tienda on-rol, solo comprar, bloqueada con misión a medias, única excepción a «todo se juega dentro de una misión» · la muerte del PJ termina la partida · una pérdida permanente por error de Claude se arregla desde la historia · la creación de personaje es por chat · en la sesión se ven el avatar y las barras de Vida, Chakra y Bingo (roja, con el 0 en el centro).

**Decisiones de la última revisión (13 de noviembre):** «misión» es una sesión de juego y todo se juega dentro de una · sin sección de viajes · renegado por incumplir normas, desobedecer órdenes o ir contra la aldea · maestro obligatorio solo para el pacto de invocación con su jutsu base y las tres primeras misiones de aprendizaje del árbol del clan (14 de noviembre) · Vínculo de -50 a +50 de los NPC importantes con el PJ (normas 16.1, 4 de noviembre) · sin estilos ni Clan Híbrido: las técnicas de un clan no se enseñan a otros clanes, salvo las ramas de un ojo trasplantado · ningún jutsu pasa de nivel 5 · nada automático, salvo con condiciones evitables · reparto de la copia de técnicas entre Uchiha, Yamanaka y murciélagos · el coste de regeneración de los Senju se cuenta en misiones.

Las tareas nuevas se añaden aquí y en la sección 20 de las normas.

---

## 8. Cómo edito los documentos del proyecto

1. Leer el documento con `project_read` y guardarlo en un archivo local.
2. Editar la copia local con código (`replace` con `assert` de que el texto existe) y comprobar con código todo lo que sea cálculo antes de publicar.
3. Publicar con `project_write` con `local_path`; el mismo `path` reemplaza el documento. Se escribe siempre el documento completo.
4. Todos los documentos, también los nuevos, van en `claude/`.
5. Si se cambia una norma que el jugador ve, el mismo cambio se hace en `normas-jugador.md`. Allí van solo las reglas: sin nombres propios de quien decide, fechas de decisiones, menciones al motor ni a los documentos, ni paréntesis con aclaraciones que el jugador no necesita.
6. Al terminar cada sesión de trabajo: actualizar el punto 7 de este índice y la sección 20 de las normas.
