# App de Las Crónicas Shinobi — contexto para Claude Code

App móvil (iOS y Android) para jugar a un rol narrativo de ninjas en el que
Claude, a través de la API de Anthropic, hace de narrador y Staff, y el jugador
lleva a su PJ. Interfaz y comentarios en español.

Nombre (Ivan, 23-12-2026): la app se llama «Las Crónicas Shinobi»; antes, «Shinobi Gaiden». Los identificadores que
no se ven siguen igual para no romper actualizaciones ni enlaces: repo, `slug`, esquema `shinobigaiden://`,
`appId` y carpeta de datos de Windows, y los nombres del APK y del instalador. El título (azul y naranja, con
brillo) es `components/titulo-juego.tsx`; sus trazos los genera `apps/mobile/scripts/titulo.py`.

## Documentos de referencia (`docs/`)

- `app.md`: pantallas y qué hace Claude en cada una. Manda en el diseño.
- `normas-juego-shinobi.md`: reglas completas, las que lee el narrador. La sección 1 es su guía de
  trabajo por tareas (herramientas y remisiones); lo que calcula el motor queda en una línea con
  la remisión al archivo. Las tablas de esos cálculos están en `normas-jugador.md` (misma
  numeración) y en `packages/motor`.
- `normas-jugador.md`: lo que la app enseña en «Normas del juego».
- Técnicas (`clan-*`, `elemento-*`, `tecnicas-*`), `objetos.md`,
  `resumen-clanes.md`, `personajes-del-mundo.md` (casos de prueba), `lore.md`.

Si el código choca con las normas, mandan las normas. No inventes reglas: si
falta una, pregunta. Si `docs/` está vacío, pide al usuario que descargue los
documentos del proyecto «App De Shinobi Gaiden» de claude.ai y los ponga ahí.

## Arquitectura

- `packages/motor`: reglas deterministas en TypeScript puro, con pruebas
  (Vitest). Cada regla cita su sección de las normas en un comentario.
  El combate (`combate.ts`) solo reexporta: el código está en `src/combate/`, un archivo por
  mecánica (base, preparar, medidores —recursos, escena, píldoras—, tecnicas, ataque,
  comparativas —sigilo, reflejos—, turno, entablar, despues, senjutsu, acciones, invocaciones,
  herramientas —atar, hilo, sello explosivo, Kunai Granada, bomba de humo y armas clavadas—, aldea —técnicas de aldea con mecánica propia: llamaradas por turno, Jishin, Kōtei No Ikari, inmovilización de N segundos—, resistencias, posiciones —escenario, mover, Rango, sombras, vuelo—, trampas —trampas y emboscadas—, sangre —Chi No Meiyaku y Kuroyuketsu—, venenos —Hyaku-Biki No Doku Kumo—, aceite —Abura Shotto—, pactos —salamandra y tortuga—, suelos —Gamaguchi Shibari—, sapos-serpientes —Yatai Kuzushi, Sanhebi, Doku Outsu, Sen'Eijashu, Hachi Hebi, Yamata—, babas —nubes, clones y venenos de las babosas—, murcielagos —Yogyuu, Kyūketsu Kōmori—, cascabeles —Ninpō: Shuryō—, oso-fantasma —Kuma Kutsemono—, goma —Koujin con Gomu—, agarres —los de clanes de NPC, «presa de X»—, materiales —Dōka—, clima —Otenki, `costeEnCombate`—, hielo —lluvia, nieve y terreno húmedo para Yukigakure—, ceniza —Haisekishō de los Sarutobi y sus variantes Fūjin No Jutsu y Honō No Renkei (`formasDeCeniza`, `conVariante` con las especialidades)—, clanes-npc —Rakanken, Shishi Gekko, Bakuonpa, Suto Rakki, Tenrou, Sousai No Ne…; Kakusei Seikaku, en materiales—, cuerpo-ajeno —petrificaciones, control mental, posesión, amnesia, dolor compartido, brazos y piernas incapaces, Koshi Tandan—, seres —los que crea una técnica de clan (`DatosInvocacion.ser`): leones, dragones y gigantes de tinta, Kujaku, Aokuchinawa, Doki; órdenes con `ordenarASer`; Youkai; los guerreros de Shishi Dojo, con su acción y su Chakra (`acciones`, `mitad`)—, vuelo —efecto «Volando» (`DE_VUELO`, `enVuelo`): por encima de obstáculos, hilos y trampas; jutsus de criaturas que vuelan (`vuelaSola`), también; Ivan, 23-12-2026—, gigante —estado Gigante automático (`hacerseGigante`, `motivoGigante`, `giganteAlFinal`), jefes de 3 m o más, `arrasa` y `derribarAlPasar`: destruye árboles y rocas (`derribable`, en ruta.ts) al moverse; Ivan, 23-12-2026—, virus —Gaidoku Kanshou y Akumu Kansen—, sueltas-npc —aturdimiento con crítico, Ai Samui, Sumigasumi, Chakura No Saisei, Bakuretsu Hyouzankuzushi, Kekkaimon Gofuu Jutsu—, kaigan —inmunidad de los Tenrō a miedo y emociones; tabla `DE_SENTIMIENTOS`; Pánico y Decaimiento (`motivoNoAtaca`) y la Confusión de Kiriri Kyōsatsu, en cuerpo-ajeno.ts; Fuka Kanjou, `calmar`—, terreno —jutsus en el mapa: muros con Resistencia (`ElementoMapa.jutsu`, `chocarConMuros`, objetivo «muro de X»), suelos, llamas con sitio (`Combate.zonas[].sitios`), lagos; cúpulas (`tipo: "cupula"`, `cupulaEntre`, `conCupulas` para la ruta), columna del Ganchūrō y colina del Tsuchi No Oka; un jutsu nuevo que cambie el terreno va en sus tablas `MUROS`, `SUELOS_AL_LANZAR`, `SUELOS_AL_CAER`, `CUPULAS` o `INCENDIA`, y todos los colores del mapa en `apps/mobile/src/components/mapa-skin.ts`, los dibujos (skin ilustrada: se eligen por el nombre, el tipo o el aspecto, y el suelo por el lugar) en `mapa-dibujos.tsx` y lo que se mueve (olas, llamas, burbujas de veneno, humo y niebla, ritmos en `RITMOS`; muros y cúpulas vivos, `conVida`; los estados de cada uno, `MapaPanel.posiciones[].estados`) en `mapa-efectos.tsx`; la niebla o el humo de todo el campo, `MapaPanel.velo`; cada arma y herramienta, su dibujo en `dibujos-objetos.tsx` —el mismo en la Tienda y en el mapa, quieto; un objeto nuevo va en `FORMAS` y `POR_NOMBRE`; el hilo de un rival sale si el PJ lo descubre, `descubrirHilo`—; las cúpulas, con su elemento en espiral que gira hacia el centro (`EspiralDeCupula`, `Remolino`) y motas que se traga (`EfectosDeCupula`; Ivan, 23-12-2026); los muros, con volumen (`Muro`, `relieve`) y el de agua en cascada, para no confundirlos con ríos o charcos; las armas, a proporción de la ficha de una persona (`MEDIDAS` en `dibujos-objetos.tsx`); todo muro es el de tierra con su skin (`MURO` en `mapa-skin.ts`; sin medidas en su texto, `anchoDeTierra`); Ivan, 23-12-2026—, luz —a oscuras, el fuego alumbra `LUZ_FUEGO` metros, quita la Reducción de Visión de la noche y echa sombras (`sombrasDelFuego`, dentro de `sombrasDelSol`); `MapaPanel.noche`; Ivan, 23-12-2026—, electricidad —el Raiton electrifica el agua que toca: `aguaElectrica`, `porElAgua` (a quién falta resolvérselo), `Pendiente.tocaAgua`; Ivan, 23-12-2026—, agua —Suiatsu No Ori (`Participante.esfera`, `esferasDeAgua`) y la cárcel del Suirō (`carcelDe`, un agarre de agarres.ts); en el mapa, `areas` con `burbuja`, dibujadas como la cúpula de agua; Ivan, 23-12-2026—, fuentes —el agua por tamaño: 1 fuente = 1 m de radio, se suman si se tocan, inundado con 10 (`verterAgua`, `tamanoDelAgua`, `motivoAgua`); Ivan, 23-12-2026—, confusion —Confusiones que solo dice el texto y efectos de las ilusiones al perder la comparativa (`caerEnSusEfectos`, en `resistir_control`)—; 19-12-2026).
- `apps/mobile`: Expo SDK 58, Expo Router (`src/app` solo rutas), React Query,
  tema único en `src/theme.ts`, Neon Auth (correo y Google) con `@neon/neon-js`.
  Instala paquetes con `npx expo install`. Lee `apps/mobile/AGENTS.md`.
- `apps/backend`: Node + TypeScript + Prisma 6 sobre Neon (Postgres, Frankfurt,
  proyecto `shinobi`, id `divine-hill-17278380`). El esquema está en
  `prisma/schema.prisma` y la migración `inicio` ya está aplicada.
  Servidor Fastify en `src/` (`npm run dev`, puerto 3000): `servidor.ts`
  (rutas), `auth.ts` (JWT con jose), `datos.ts` (Prisma), `estado.ts` y
  `ficha-texto.ts` (puros, con pruebas). Una sola partida viva por jugador;
  si el PJ muere se crea otra.
- La clave de Anthropic vive solo en `apps/backend/.env`, nunca en la app.
- La app no habla con Claude: llama al backend, que monta el prompt, llama a la
  API y guarda el resultado. El backend verifica el JWT de Neon Auth con
  `NEON_AUTH_JWKS_URL`.

## Reparto entre código y Claude

- Código: dados, Vida y Chakra, modificadores, puntos por nivel, EXP y Ryos,
  máximos de rama y tope de técnicas, contador de aprendizaje, Tienda, virtudes y
  defectos (suman 0).
- Claude: historia, NPC, rango de cada misión, resultado de las acciones y lo
  que las normas dejan a su criterio. Cambia el estado solo con herramientas
  (tool use) que el backend valida: tirar_dado, aplicar_daño, gastar_chakra,
  dar_recompensa, cambiar_bingo, empezar_mision,
  terminar_mision, guardar_npc… El backend rechaza lo que incumpla una norma y
  devuelve el motivo.
- Fichas de PJ y NPC en JSON con esquema fijo (normas 5.3). Las de NPC nunca se
  envían a la app.

## Demo web (para probar en el móvil sin instalar nada)

- La versión **web** de la app es la demo: `src/api/cliente.web.ts`, `auth.web.ts` y
  `sesion.web.tsx` sustituyen al backend y a Neon Auth por `src/api/demo/demo.ts`
  (backend simulado en memoria). Android usa los `.ts` normales y nunca carga la demo.
- Los datos de la demo (normas, técnicas, objetos, opciones de creación) salen de
  `docs/` con `cd apps/backend && npx tsx scripts/datos-demo.ts` →
  `apps/mobile/src/api/demo/datos-demo.json`. Regenéralo si cambian los docs.
- Publicar: `cd apps/mobile && npx expo export -p web` y meter el JS y los PNG/TTF
  en un solo HTML (con `history.replaceState(null,'','/')` en el head).
  La demo publicada se borró el 23-12-2026 (Ivan); no volver a publicarla salvo que la pida.

## App de escritorio (Windows)

- `escritorio/`: Electron (fuera de los workspaces) que abre la web **de verdad**:
  `EXPO_PUBLIC_WEB_REAL=1` (`src/api/modo.ts`) hace que los `.web.ts` usen
  `cliente-real.ts`, `auth-real.ts` y `sesion-real.tsx` en vez de la demo. Sin esa
  variable la web sigue siendo la demo.
- `servidor.js` sirve la web en `http://localhost:47321` (puerto fijo) y reenvía
  `/neon-auth` a Neon Auth para que la cookie de sesión sea de localhost (Neon Auth
  tiene «allow localhost»). Google no deja entrar dentro de Electron: se abre en el
  navegador del PC, Neon vuelve a `localhost:47321/vuelta-google?neon_auth_session_verifier=…`
  y `main.js` carga la app con ese verifier, que se canjea por la sesión gracias a la
  cookie `session_challenge` guardada por el proxy.
- Google en Android (11-12-2026): `sesion-real.tsx` pide la URL con `disableRedirect`, la abre con
  `WebBrowser.openAuthSessionAsync`, Neon vuelve a `GET /vuelta-google` del backend (dominio de Render
  en los de confianza de Neon Auth), que redirige a `shinobigaiden://vuelta-google?neon_auth_session_verifier=…`;
  el verifier se canjea con `get-session`. Hermes no trae `crypto`: `apps/mobile/index.ts` carga
  `src/polyfills.ts` (crypto con expo-crypto, `Response.json`, `structuredClone`, `AbortSignal.timeout`) antes de Expo Router.
- Pantalla ancha (Ivan, 23-12-2026): en las ventanas del combate el mapa va entero a un lado y las opciones al otro, sin bajar
  (`components/junto-al-mapa.tsx`: `JuntoAlMapa`, `Mapa`, `useLadoDelMapa`; en el móvil, uno debajo de otro). Minimizar y cerrar la
  app los dibuja `preload.js` arriba a la derecha: no pongas ahí nada que se toque (`botonesDeLaApp` en `components/escritorio.ts`).
- `.github/workflows/escritorio.yml` compila el instalador en Windows y lo publica en
  Releases: `releases/download/escritorio-ultima/shinobi-gaiden-instalador.exe`.

## Modos y prompts

Cada botón abre un chat con su prompt de sistema. On-rol: Creación, Sesión,
Misión de aprendizaje, Tienda. Off-rol: Ficha y Normas (Claude nunca narra ni
pregunta si se empieza a jugar). Cada prompt lleva solo lo que su modo
necesita; usa caché de prompt para la parte fija (normas y técnicas).

## Contrato app ↔ backend (ya usado por la app)

- `GET /partida/estado` → `EstadoPartida` (`apps/mobile/src/api/tipos.ts`)
- `GET /chat/:modo/mensajes` → `MensajeChat[]`
- `POST /chat/:modo/mensajes` `{ contenido }` → `{ mensajes, estado }`
- `GET /ficha` → `{ texto }` · `GET /normas` → `{ texto }`
- `GET /tecnicas` → `{ categorias }` y `GET /tecnicas/:documento?parte=` → `DocumentoTecnicas` (`src/tecnicas.ts`): Lista de técnicas (app.md 8) leída de los docs de técnicas, sin `tecnicas-npc.md`. La app la enseña en `tecnicas.tsx` (pestañas «Mis técnicas» y «Catálogo»), `tecnicas-lista.tsx` y `tecnicas-documento.tsx`; es solo consulta.
- `GET /jugador/clave` → `InfoClave` (saldo y gasto). Todos juegan con la clave del servidor
  (decisión del usuario, 23-12-2026): ya no hay clave propia ni pantalla `/clave`; las guardadas
  antes se ignoran. Sin saldo, `POST /chat` devuelve 402 y `EstadoPartida.tieneClave` es false
  (el menú lo avisa). El administrador también tiene tope (se recarga a sí mismo). Clave cifrada con `CLAVE_CIFRADO`. Saldo por jugador (decisión del
  usuario, 23-12-2026: Ivan paga la API y cobra aparte a sus amigos): con `ANTHROPIC_API_KEY` en
  el servidor, quien no tiene clave propia juega con ella mientras `Jugador.saldoMicro` > 0 (cada
  gasto lo descuenta en `sumarGasto`; sin saldo, 402 «sin saldo»); los ids de
  `CLAVE_SERVIDOR_PARA` y los marcados `Jugador.sinTope`, sin tope. Euros (Ivan, 23-12-2026): `saldoMicro` va en
  millonésimas de euro y `gastoMicro` sigue en dólares; el gasto se descuenta por `euros_por_dolar` (tabla `Ajuste`,
  `POST /admin/cambio { eurosPorDolar }`, 0,86 si no hay) y la app enseña todo en € (`saldoEuros`, `gastoEuros`, `POST /admin/saldo { codigo, euros }`). `InfoClave` lleva `saldoDolares`,
  `hayClaveServidor`, `codigo` (8 primeros caracteres del id; solo lo usa la pantalla de Administración para identificar a cada uno, la app ya no lo enseña: Ivan busca por correo, 23-12-2026), `administrador`
  y `bloqueado`. Administración (decisión del usuario, 23-12-2026; `app/admin.tsx`, botón en Ajustes
  para los ids de `ADMINISTRADORES`): `GET /admin` → `PanelAdmin` (clave del servidor, usuarios de
  `neon_auth.user` con su correo unidos a `Jugador`, totales); `POST /admin/saldo { codigo, euros }`
  (negativo para quitar, máximo 200), `POST /admin/jugador { codigo, sinTope?, bloqueado?, quitarClave? }`
  (`Jugador.bloqueado`: no juega, 403; a un administrador no se le pausa; administrador = `Jugador.administrador`, puesto en la base de datos, o `ADMINISTRADORES`; va por cuenta, no por PJ) y `PUT|DELETE /admin/clave`:
  la clave del servidor puesta desde la app se guarda cifrada en la tabla `Ajuste` y manda sobre
  `ANTHROPIC_API_KEY` (`claveDelServidor`).
- `EstadoPartida` lleva también `aldea`, `renegado` (normas 9.3, de `datos.renegado` de la ficha) y `temaLibre` (recompensa off-rol: un PJ llegó a nivel 10; columna `Jugador.temaLibre`, se conserva aunque el PJ muera).
- `DELETE /partida` → `EstadoPartida`: borrar personaje (Ajustes). La partida pasa a `terminada` (no se borra de la base de datos) y la siguiente vez empieza la creación.
- `POST /chat/SESION/iniciar` → `{ mensajes, estado }`: si no hay misión en curso, el narrador abre la escena sin que el jugador escriba (la app lo llama al entrar en Sesión). Narrador: `chat.ts` (peticionSesion, Opus 5.5 por decisión del usuario, 04-12-2026), `prompts.ts` (sistemaSesion), `herramientas/sesion.ts` (tirar_dado, cambiar_vida_chakra, empezar/terminar_mision, cambiar_rango_mision, guardar_npc, cambiar_bingo, consultar_npc, muerte_del_pj, cambiar_inventario: gastar/perder/recibir con `packages/motor/src/inventario.ts`, decisión del usuario 12-12-2026), `datos-sesion.ts`.
- `GET /ficha/reparto` → `OpcionesReparto` y `POST /ficha/reparto` `PedidoReparto` → `{ ficha, texto }`: reparto al subir de nivel con formulario, sin IA (decisión del usuario, 2-12-2026). Reglas en `packages/motor/src/reparto.ts`; ramas, mejoras y especialidades leídas de los docs en `apps/backend/src/reparto.ts`; pantalla `components/formulario-reparto.tsx` (botón «Repartir ahora» de la Ficha). Se sube de nivel entre sesiones: con puntos sin repartir (`EstadoPartida.puntosSinRepartir`) no se empieza sesión ni aprendizaje (409), pero una misión a medias sí se sigue (decisión del usuario, 2-12-2026). `terminar_mision` deja Vida y Chakra al máximo (normas 13.10). Chat de Ficha («Preguntar», decisión del usuario, 4-12-2026): Haiku 5.5, solo explica (técnicas, cálculos, qué aprender al subir) con leer_norma/leer_documento/leer_tecnica; no cambia la ficha (`peticionFicha` en `chat.ts`, `sistemaFicha` en `prompts.ts`).
- Mini tutorial (4-12-2026): `components/tutorial.tsx` sale en el menú la primera vez (marca `tutorial-visto` en `almacen`); el guía ninja es `components/guia-ninja.tsx` y pone la cara en los chats de Normas y Ficha (`Chat` con `saludo`).
- Historia entre sesiones (decisión del usuario, 4-12-2026): `terminar_mision` exige el resumen (para el jugador) y admite `notasSecretas` (solo narrador); se guardan en `Mision.resumen`, `Mision.recompensa` y `Mision.estado.notasSecretas`. El narrador lee al empezar solo el diario (mini resumen de cada misión), la lista de NPC con su Vínculo y lo anotado en la misión en curso, y pide la ficha de un NPC con `consultar_npc` antes de sacarlo. `GET /historia` → `HistoriaPJ` (pantalla `app/historia.tsx`): diario y NPC con `ficha.conocido`, sin secretos. La sesión la cierra siempre el narrador. Hechos por personaje: el narrador los anota en su texto con `<anotar personajes="A, B">…</anotar>` (`guardarNotas` en `herramientas/sesion.ts`; sustituye a la herramienta anotar_historia para no gastar una ronda, decisión del usuario 19-12-2026), que el servidor guarda y quita del texto (columna `EntradaHistoria.personajes`); un hecho ligado a NPC guardados no se lee al empezar, sale en `consultar_npc` (campo `hechos`) cuando ese NPC vuelve; si ningún nombre tiene ficha, queda como hecho general. El Vínculo también va en el texto (decisión del usuario, 20-12-2026; sustituye a la herramienta cambiar_vinculo): `<vinculo npc="Ren" acto="trato" bueno="si">motivo</vinculo>` lo aplica `cambiarVinculo` con las mismas comprobaciones, y lo rechazado va al turno siguiente en `<avisos_marcas>` (`Mision.estado.avisosMarcas`). Fichas en escena (decisión del usuario, 19-12-2026; `src/npcs-escena.ts`): los NPC nombrados en el mensaje del jugador o en la última narración (nombre completo, nombre de pila —el apellido solo no, porque es el clan—, `ficha.alias` que guarda `guardar_npc`, parentesco «padre de <PJ>» en la descripción, papel como «sensei») llegan solos con su ficha, Vínculo y hechos en `<npcs_en_escena>` (parte `escena` del contexto por cambios; como mucho 4 nuevos por turno y 8 en total); `consultar_npc` queda para los demás. En la demo, la Historia se rellena con la sesión de ejemplo.
- Técnicas y combate por el motor (decisión del usuario, 8-12-2026): la IA decide lo que hacen los NPC sin saber lo que hará el PJ y narra; los números salen de los docs y las normas. `usar_tecnica` (PJ) y `tecnica_npc` (con la ficha del NPC) cobran el Chakra (técnica + mejoras − pasiva Yin/Yang), calculan nivel (13.3) y efectos (`packages/motor/src/pasivas.ts`, `apps/backend/src/uso-tecnica.ts`). Combate en `Mision.estado.combate` (`packages/motor/src/combate.ts`, `herramientas/combate.ts`): empezar_combate, resolver_ataque (impacto, esquiva, bloqueo, choque, ventaja elemental), resistir_control, aplicar_curacion, tirada_sigilo, desactivar_tecnica, cambiar_escena, terminar_combate. `guardar_npc` admite `combate` (atributos y cuerpo). Pasivas de los jutsu base con números en `GET /ficha` (`pasivas`, `apps/backend/src/pasivas.ts`) y en la ficha que lee el narrador.
- Invocaciones en combate (decisión del usuario, 14-12-2026): herramienta `invocacion` (exige pacto: `Participante.pacto`). Motor `packages/motor/src/invocaciones.ts` lee la tabla de cada familia de `tecnicas-invocaciones.md` y las fichas de los jefes (`personajes-del-mundo.md` 6); la invocación es un `Participante` con `invocador`, en su bando (`delBandoPJ`), con las acciones y el Chakra del invocador si es normal; el jefe, con los suyos (`quienGasta`, `reservaPropia`; Ivan, 21-12-2026); su dueño con `quienPaga`, mantenimiento como mantenida `INVOCACION:<nombre>` y `retirarInvocaciones` a 0 de Vida o sin mantener. Sus técnicas, con `tecnica_npc` y su nombre (`motivoTecnicaDeInvocacion`). Mejoras de rama 1 a la invocación por patrón (`bonoDeMejora`). Babosas de Katsuyu (21-12-2026; `combate/babosas.ts`): Katsuyu Bunretsu reparte escudos `Babosa` (`canalDe`) y `aplicar_curacion` con Iryō Suraggu cura por ellas dividido (`curaPorCanal`). Hyaku-Biki No Doku Kumo (INAR201E; `combate/venenos.ts`): efecto «Veneno que escala» en quienes nombre `aliados` (si no, el que la lanza) y `golpeDeVeneno` tras cada corte o clavada (`otrosVenenos`). Ōkami No Mamori (INLO303E): `guardiaDe` en `recibir` resta al primer golpe del turno (`Participante.guardiaUsada`). Dankai-1: Ganbari (INOS003R): `pielDe` en `recibir` resta a golpes de arma o con sello explosivo (`TecnicaLanzada.explosivo`). Abura Shotto (INSA001R; `combate/aceite.ts`): `motivoAbura` (invocación a 2 m), 35 por bola (`DEL_USUARIO_Y_INVOCACION`, `extraPorUso`), bolas pegadas («Aceite inflamable») que `golpeDeAceite` hace estallar con un Katon. Salamandra, tortuga y mono (22-12-2026; `combate/pactos.ts`): armas forjadas de Doku Heiki (`usarForja`, `TecnicaLanzada.forjadas`), Enjō (`ciega`, con el crítico del golpe), Tsume, Hadae (`conHadae`); `lecturas.ts` lee las líneas «Daño:» simples (`efectoDeLineaDeDaño`) y las formas propias de una técnica (`lecturaDe`). Sapos y serpientes (22-12-2026; `combate/sapos-serpientes.ts`): Yatai Kuzushi deja «Aplastado» (objetivo «sapo de X» para quitarlo), Tsuba Haki con varias áreas (`TecnicaLanzada.centros`, puntos separados por «;» en `centro`), Sanhebi con variantes (`aguanteContra`; defensas no físicas en `DEFENSA_NO_FISICA`), Doku Outsu carga un turno (`Participante.carga`, `dispararCargas` en `cerrarTurno`, `motivoCargando`) y a quien sangraba le deja «Paro cardíaco» (`Secuelas.paro` tras el combate), Sen'Eijashu manda de 3 a 5 (`VARIAS_A_LA_VEZ`) y, mantenida, muerde cada turno (`Participante.serpientes`, `serpientesDelTurno`). Serpientes y babosas (22-12-2026; `combate/babas.ts`): Hachi Hebi y Yamata reparten sus cabezas con «ID:forma» en `tecnica` de resolver_ataque (`conCabezas`, `TecnicaLanzada.manada`; `compartirConYamata`), Iryo Kage Bushin en `Participante.clones` (`corrosivo`; pendiente `opcional` si es del jugador), nubes en `Combate.babas` (`encenderBabas`, `babasAlFinal`), «Daño por Turno» que empieza el turno siguiente (`reciente`), `limpiar_baba` e ilusión de Mugon (`caerEnIlusion`, `salirDeIlusion`). Yogyuu (`Participante.bandada`): `ataqueDeBandada` encadena los intentos hasta que uno muerde. Shuryō es una `Trampa` con carga «gatos» (`TecnicaLanzada.suelta`: sin Rango ni obstáculos). Oso Fantasma: `DatosInvocacion.fantasma` (`atraviesaAlFantasma`) y `mordisco`.
- Bonos de Daño a otras técnicas (patrón 12, 15-12-2026; `BONOS` en `packages/motor/src/combate.ts`): propios de una mantenida, de pasivas de la ficha (`bonosDeFicha`), de aliados (`aliados` en `usar_tecnica`/`tecnica_npc`; se guardan como `EfectoActivo` con `bono`, `usos`), del campo (`Combate.campo`) y la marca de «Daño Adicional Recibido» (`Participante.marca`). Contraataques (patrón 13, `CONTRAATAQUES`): `EfectoActivo` «Contraataque» con `contra`; los del jutsu base del PJ con `contraataquesDeFicha` y `basesDelPJ` (`apps/backend/src/pasivas.ts`). «(con X)» solo con X mantenida (patrón 14, `aplicarModos`). «Daño o Resistencia» según la técnica (`dañoOResistencia` en `pasivas.ts`); los Efectos de `tecnicas-npc.md` con forma propia se leen con la tabla `EFECTO_NPC` (`packages/motor/src/lecturas-npc.ts`; `tecnica_npc` las busca con `tecnicasSoloNPC`); «en modo X» como variante. Medidores de clan (16-12-2026): `Participante.recursos` (Gordura, Hidratación, Furor), `prepararRecursos`, `usarRecursos`, `recursosAlFinal`; gasto con `cantidad` en `usar_tecnica`.
- Misión de aprendizaje (decisión del usuario, 8-12-2026): formulario y requisitos por el motor (`packages/motor/src/aprendizaje.ts`; backend `src/aprendizaje.ts`). `GET /aprendizaje/opciones` → `OpcionesAprendizaje` (lo que puede aprender: árbol nuevo de Yin/Yang o del elemento tirado, rama nueva, nivel de rama con sus mejoras y su especialidad elegidas antes, la especialidad que le falte a una rama de academia, técnica de su aldea o general; con rango de normas 11, maestro de clan con Vínculo +10 y motivo de bloqueo). `POST /aprendizaje/tirar-elemento` (normas 12, se guarda en `datos.elementoPendiente`), `POST /aprendizaje/empezar { objetivo }` (crea la misión APRENDIZAJE con `Mision.objetivoAprendizaje`) y `POST /chat/APRENDIZAJE/iniciar`. El narrador es el de Sesión (`peticionSesion` con modo APRENDIZAJE); `terminar_mision` da media EXP sin Ryos, pone el contador a 0 (éxito o fracaso) y con éxito aplica lo aprendido (`compras` por árbol en `datos.arboles`; la especialidad no cuenta como compra). La primera compra en un árbol de la creación es de entrenamiento, E (decisión del usuario, 9-12-2026). `usar_tecnica` respeta el tope de nivel de técnica de normas 10 (`nivelMaxTecnica`). Técnicas de aldea y generales (decisión del usuario, 9-12-2026): `usar_tecnica` y `tecnica_npc` las reconocen por ID (`packages/motor/src/sueltas.ts`, `apps/backend/src/tecnicas-sueltas.ts`) con `nivel` y `variante` (solo las aprendidas, guardadas en `variantes`); la variante se elige en el formulario al aprender un nivel. Cada misión de aprendizaje terminada (no abandonada) avanza la fecha 30 días con el motor (`calendario.ts`, normas 4.3 y 11), y si entra la estación del cumpleaños sube la edad. Pactos (normas 11): los 12 salen en el formulario; los enseña el NPC `titular_pacto` guardado con `pacto` (familia) y Vínculo +10; solo uno. Senjutsu (10.1): con pacto, nivel 15 y rango A siempre; el árbol se guarda como «Senjutsu (Gama)» y su rama 3 es la Senpō del pacto.
- Memoria que envejece (decisión del usuario, 10-12-2026; `src/memoria.ts`): el narrador lee la última misión entera, de la 2.ª a la 5.ª en una línea y las más antiguas en un párrafo de antecedentes (`Partida.antecedentes`, `antecedentesHasta`) que Haiku rehace cada cinco misiones viejas. En `consultar_npc`, los 5 últimos hechos del NPC enteros y los anteriores en una línea.
- NPC importantes iniciales (decisión del usuario, 10-12-2026; normas 16 y 17): `POST /creacion/terminar` hace, a la vez que el perfil, otra llamada a Sonnet (`npcs-iniciales.ts`, instrucciones de `docs/fichas-npc.md`) que prepara unos 20 NPC (la clase de 19, el maestro de clan, uno de los Sannin de su aldea con la ficha de `personajes-del-mundo.md` y, si hace falta, los de los orígenes); el código comprueba las fichas y los guarda tras la ficha del PJ. Si falla, la creación sigue. Los unos 10 restantes los crea el narrador con `guardar_npc`.
- Guías del narrador (10-12-2026): la sección 1 de las normas va siempre; «Guía: empezar una escena», «Guía: combate» y «Guía: misión de aprendizaje» se añaden solo cuando tocan (`guiasDelMomento` en `chat.ts`). `regenerar_chakra`, `cambiar_tamano` (normas 14) y `entablar_taijutsu` (13.5) en las herramientas de combate; el motor cobra el Daño por Turno al cerrar el turno y aplica Instinto de Supervivencia y Voluntad Vacilante (`atributosEnCombate`, `motivoSoloDefensa`).
- Ritmo del narrador (decisión del usuario, 13-12-2026): normas 1.11 (va siempre en el prompt) y una línea en `ROL_NARRADOR`: cada respuesta se para en el primer momento en que el PJ puede reaccionar, conversaciones intercambio a intercambio, el tiempo no avanza solo, nunca se narra por el PJ, largo según el momento y una sola narración por respuesta (la app junta el texto de todas las rondas de herramientas). Ejemplos de bien y mal en la 1.11 y recordatorio `RECORDATORIO_RITMO` (`prompts.ts`) al final del contexto de cada turno, detrás del mensaje del jugador y sin guardarse en `enviado`; lo que escribe el jugador no se repite ni se reescribe (19-12-2026). Modo conversación (decisión del usuario, 19-12-2026; `src/conversacion.ts`): el narrador llama a `empezar_conversacion` { personajes, otros?, escena, sentido, objetivo } (en `Mision.estado.conversacion`); mientras dura, `peticionSesion` devuelve `peticionConversacion` (Sonnet 5.5, esfuerzo low, prompt pequeño con los NPC presentes, el PJ en breve y normas 1.10-1.11; solo la herramienta `terminar_conversacion` { motivo objetivo|despedida|accion, resumen }) y no toca la caché viva del narrador. Con «accion» (o réplica vacía) el mismo mensaje lo contesta el narrador; a las 12 réplicas (`MAX_REPLICAS`) se cierra sola. El resumen se guarda como hecho de los NPC y va una vez al narrador en `<conversacion_terminada>` (`Mision.estado.conversacionTerminada`). Prompt aligerado (13-12-2026): el bloque fijo empieza por `<como_narrar>` (1.10 y 1.11) y lleva el resto de la 1, la 3, la 13.2 y el índice; la 4 solo con «Guía: empezar una escena» (`SECCIONES_DE_GUIA`); la 5.4 con leer_norma. Caché (18-12-2026): el system del narrador solo lleva el bloque fijo; lo que cambia (ficha, misión, combate, NPC, diario, guía) va en `contexto`, un mensaje `system` detrás del último del jugador, que lleva su punto de caché (`conCacheAlFinal` en `claude.ts`); el historial se recorta por bloques (`ventanaDeHistorial`, entre 15 y 24 mensajes) para no reescribir la caché en cada turno. Caché viva (decisión del usuario, 19-12-2026; `src/cache-viva.ts`): la app manda `POST /presencia` cada minuto en primer plano (`components/presencia.tsx`); a los 4:30 del inicio del último turno, si la app sigue abierta, el servidor repite la primera petición del turno hasta el mensaje del jugador con `max_tokens: 0` (`mantenerCache`), que solo lee la caché; como mucho 5 avisos seguidos, y su gasto se apunta al jugador. Contexto por cambios (decisión del usuario, 19-12-2026; `src/contexto-narrador.ts`): fecha, ficha, orígenes, misión, NPC, diario, historia y guía se mandan enteros una vez y se guardan con la respuesta (`interno.enviado` del mensaje; `Datos.enviados`); `historialConContexto` los vuelve a poner, como mensaje `system`, delante de esa respuesta, y cada turno solo se añaden las líneas que cambian (o la parte entera si Claude no la tiene en la ventana). El estado del combate va aparte en `<combate>`, el último y sin guardarse; en combate la ficha se queda quieta.
- Herramientas del narrador (decisión del usuario, 18-12-2026; sustituye a las fases del 12-12-2026): van siempre todas, para no reescribir la caché al cambiar la lista (`herramientasNarrador` en `chat.ts`). Solo las de `STRICT` llevan strict; el resto se comprueba con `validar-entrada.ts`. Cada herramienta rechaza el uso fuera de su momento (de combate sin combate, empezar_combate o pasar_dias con uno en curso, aplicar_curacion sin cura lanzada). Límites de la API (20 strict, 24 opcionales, gramática ≤ 60 nodos) vigilados en `limites-api.test.ts`.
- Recursos y combate (decisiones del usuario, 13-12-2026; PR 61): al terminar un combate no se recupera nada; `pasar_dias` (misiones normales y de academia) avanza la fecha y, con `descansa`, una noche llena Vida y Chakra (también de los NPC); al terminar la misión, todo. Sangrado y Lesión siguen tras el combate (`Mision.estado.secuelasPJ`; los NPC en `heridasNPC` y vuelven así al siguiente combate de la misión) hasta vendaje (leves) u hospital (`cambiar_vida_chakra` con `tratamiento`) o una técnica sanadora con `aplicar_curacion`, que cura según su nivel por Intensidad (Curación = Salud ×1/×5/×10 en PV, Vida curada = PV directos, Salud Curada) (la herramienta exige una cura lanzada). Sin Chakra suficiente la técnica se lanza igual y se cae inconsciente (PJ y NPC). `prueba_atributo`: 1d20 + modificador contra 10/15/20/25, como mucho una por respuesta (el Sigilo aparte). Iniciativa al empezar el combate: 1d20 + Velocidad (`tirarIniciativa`). Críticos (decisión del usuario, 22-12-2026; `esCritico` en `dados.ts`): un 20 da una acción más en el primer turno (`Participante.accionExtra`, en el panel `acciones.extra`), +5 en Sigilo (`tiradaSigilo`) éxito seguro en `prueba_atributo` y, en `recibir`, +50 % del daño que entra (`ResultadoAtaque.dado`, `critico`); PJ y NPC. En las pruebas, `src/pruebas-sin-critico.ts` evita el 20 al azar. Senjutsu en combate con `senjutsu` (`accionSenjutsu` en el motor).
- Turnos por el motor (decisión del usuario, 18-12-2026; `packages/motor/src/turnos.ts`): un turno son dos mensajes. Cada técnica ofensiva queda en `Combate.pendientes` hasta que su objetivo reacciona; `resolver_ataque` y `resistir_control` enfrentan los pendientes en el orden en que se narraron (`conPendiente`, opción `tecnica`; Ivan, 19-12-2026) y un NPC no resuelve contra el PJ lo que declaró en la misma respuesta (`RespuestaEnCurso` en el contexto de herramientas). No hay `fin_de_turno`: el motor cierra el turno solo (`antesDeDeclarar` en la primera acción nueva de un NPC o aliado, o `cerrarAlTerminar` al acabar la respuesta, que pide a Claude lo que falte con `antesDeTerminar` de `claude.ts`) y termina el combate si un bando cae o huye (`motivoFin`); el cambio de escena va en `cambiar_escena`. Mapa en el panel (`mapaPanel`, `components/mapa-combate.tsx`) y `POST /combate/mover { x, y }` → `{ resumen, estado }` (decisión del usuario, 20-12-2026): el jugador mueve a su PJ tocando el mapa (`components/mover-pj.tsx`, a pantalla completa con su alcance) con `moverPJ` del motor; el narrador lo recibe en `Combate.movidoPJ` hasta que se cierra el turno. Zoom del mapa (Ivan, 23-12-2026; `components/mapa-zoom.tsx`): pellizcar (rueda en el PC), arrastrar ampliado y «Ver todo» dentro del mapa, sin lupas; lo que se dibuje en píxeles va con `pxX`/`pxY`. Biblioteca de lugares (20-12-2026; `packages/motor/src/escenarios.ts`, descripciones en `lore.md` 8.7): `lugar` en `escenario` pone su terreno (`Mapa.lugar`, `delLugar`) y al narrador cada turno solo va el nombre (`describirEscenario` breve). `mover` { hacia | alejarse_de, segundos } también dentro de `usar_tecnica` y `tecnica_npc` (`conMovimiento` en `herramientas/sesion.ts`), después de lanzarla. En el mismo envoltorio, `sobre` (Tsubun / Fuyashi, ICHI301E; `palabraIchigi` del motor) cambia un jutsu lanzado y sin resolver. Coste por variante con `costeDeVariante` (Jigokuzuki); «Desarme» deja «Desarmado» 1 turno (`motivoDesarmado`). Trepar, rodear y quedarse encima (Ivan, 22-12-2026; `combate/ruta.ts`, geometría pura que usa también la app): `pos.z` es la altura, `rutaEntre` elige lo más corto, `asentar` deja encima o agarrado a la pared, y `distanciaEntre` cuenta la altura (`distanciaPlana`, no). Tai Atari exige 15 m recorridos ese turno (`Participante.metrosMovidos`, `motivoTaiAtari`, `cargarTaiAtari`). Técnicas de área: `centro` en el envoltorio (`fijarCentro`), `TecnicaLanzada.centroUsuario` si su texto dice «a su alrededor» (`CENTRO_USUARIO`), `resolverAtaque` rechaza a quien esté fuera del Radio y `MapaPanel.areas` las enseña. Rango, Radio, cono y línea que solo dice el texto de la técnica: tabla `ALCANCES` en `packages/motor/src/alcances.ts` (22-12-2026; `conAlcance` en `usoDeTecnica`, `TecnicaLanzada.forma`); una técnica nueva con metros en el texto va ahí (`resto`: la forma por defecto si reúne varias; `atras`, `salvoCono`: Aian Tēru y Yadama; las de aldea, por variante o «nivel N», `formaDeSuelta`; su daño, escrito dentro de una frase, lo pasa `comoPatron` de `sueltas.ts` a los patrones de siempre); los golpes a 2 m, en `GOLPES`. El mapa los dibuja con `dibujoDe` (proyectil = línea, área en recta = franja, cono cortado en recto) y la sombra del Kagemane con `franjasDeSombra` (`combate/sombras.ts`; `Participante.enSombraDe`, a quién atrapa), por el camino de `caminoDeSombra` (Ivan, 22-12-2026; `combate/camino-sombra.ts`): avanza gratis por cualquier sombra del mapa, también la de los hilos (`sombrasDeHilos`), y solo gasta Rango fuera de ellas; `alcanceDeSombra` suma el Kōrin. Hide de un NPC (Ivan, 22-12-2026): solo se calla lo que supera la tirada de Sigilo (`pasaInadvertido`, `Participante.inadvertido`). Chi No Meiyaku / Kuroyuketsu (SPMU302E, 21-12-2026; `combate/sangre.ts`): drenaje y Vida por Sangrado de la mantenida (`golpeDeSangre` tras cada golpe), sello tras un turno de concentración con efectos `mientras: "Sangrado"` (se van al curarse) y `porTurnoDeVariante` (una variante con coste propio no hereda el mantenimiento). Gamaguchi Shibari (INGA203E, 21-12-2026; `combate/suelos.ts`): `Combate.suelos` (zona fija de 10 m, `centro` la mueve, en el mapa), `suelosAlFinal` (daño, −1 Velocidad acumulado, Encerrado al 4.º turno) y `huir_o_respirar` «romper_encierro» (`romperEncierro`). Tentai Kage (SHOK203E): `Combate.auras` que van con quien las lanza (`aurasSobre`, `delatadoPorAstros`, `aurasAlFinal` en `medidores.ts`). Entablar mide la distancia al resolver (Velocidad/2 de quien entabla) y `mover` lo rompe si se separan. Si gana el PJ la iniciativa, `cortarTras` acaba la respuesta con «Empiezas tú». El estado no va en el chat: `EstadoPartida.combate` (`panelCombate`) y `components/panel-combate.tsx` (barra «Estado del combate» con lo que queda y «Ver mapa», que abre mapa y estado de cada uno; de los rivales, Vida y Chakra en tanto por ciento, también en las ventanas del turno con `EstadoDeOtros`; Ivan, 23-12-2026). Acciones y ventanas del turno (Ivan, 22-12-2026; `combate/plan.ts`): 3 acciones (`ACCIONES`) y 3 de movimiento (`MOVIMIENTOS`, `movimientosLibres`) para moverse, esquivar y bloquear (`gastarDefensa` en `resolverAtaque`; bloquear gasta también 1 acción; chocar, solo la de la técnica, al lanzarla); Kawamawari no gasta (`esquivaEnElSitio`). Turno por fases (Ivan, 22-12-2026): `components/guia-turno.tsx` abre sola cada turno una ventana que solo enseña acciones y mapa (`Situacion`); lo que el jugador manda en el `Chat` pasa por `onEnviar` → `guia.empezar`, y sale una ventanita por cada `Paso`: primero lo que falta por saber (reaccion, duda, aMano), después un `aviso` sin nada que elegir (lo que se queda fuera porque no llega, lo último escrito: `loQueNoLlega` del motor con `LecturaTurno.orden`; lo que no usa y pierde; el ataque sin respuesta, que se recibe) y luego lo que se concreta (esquiva, mover, ajustar, apuntar). Las mejoras se eligen con `POST /combate/opciones` `{ id, mejoras, prestadas }` → esa técnica con su Chakra, Rango y Radio (`tecnicaConMejoras`; `LanzaPlan.mejoras`). Quien se defiende de un ataque con una técnica no lo esquiva después (`Pendiente.conTecnica`, `defendidoConTecnica`). El mensaje lo lee Haiku (`src/leer-turno.ts`): `POST /combate/leer` `{ texto }` → `LecturaTurno` (redactor con `esfuerzo` low y `limiteMs`); `rellenarFormulario` convierte lo que el PJ no tenga o no pueda en preguntas (`DudaTecnica`, `sinReaccion`); no guarda nada. Resuelto todo, guarda el plan y el mensaje vuelve al `Chat` (`mensaje`, `MensajePreparado`), que lo envía. Manda `POST /combate/plan` `{ reacciones, mover?, cuando?, acciones? }` → `{ resumen, estado }` (`planearPJ` lo comprueba; `Combate.planPJ`); el narrador lo lee con `describirPlan` y `seguirPlan` mueve al PJ al resolverse los ataques o al cerrar el turno. Técnicas en las ventanas (defenderse con una o lanzarlas): `GET /combate/opciones` → `OpcionesDeTurno` (`src/tecnicas-combate.ts`; `apunta` si es de apuntado o usa herramientas), en `components/elegir-tecnica.tsx`, `ElegirTecnica` la declara, `AjustarTecnica` pide variante, mejoras, armas y cantidad, y `ApuntarTecnica` pregunta hacia dónde en el mapa y `lanzarDelPlan` pone nombre y alcance sin fiarse de la app. Se apunta siempre a un punto (`TecnicaLanzada.tiro`, `combate/trayectoria.ts`): un proyectil va contra todo el que esté en su línea (`enSuCamino`) o la cruce al moverse (`cruzar`, `Pendiente.cruzan`), y `faltaPorResolver` lo exige; el que va a un sitio vacío lo cubre (`cubre`): no se resuelve ni hace esperar a otros hasta que alguien pasa por ahí, y un NPC que esquiva dice `hacia` (`motivoEsquivaHacia`); al cerrar el turno, el arma arrojada que no dio a nadie se clava al final de su línea (`finDeTrayectorias`, `Combate.clavadas`, `TecnicaLanzada.arrojadas`); herramientas de Bukijutsu (Ivan, 22-12-2026; `combate/herramientas.ts`, herramienta `herramienta` del narrador): `sello` en `usar_tecnica`/`tecnica_npc`, `Participante.atadas`, explosiones con `Pendiente.alcanza`, armas clavadas en las ventanas como técnicas `CLAVADA:uso:n` (`idDeClavada`), nubes con sitio (`Nube.centro` y `radio`, `enNube`) y trampas con `Trampa.hilo` (`cruzarHilos`); el hilo de un arma clavada se suelta o se vuelve a coger gratis en la ventana del turno (`soltarHilo`, `ArmaClavada.suelto`, `POST /combate/hilo` `{ numero, suelta }`) y al ganar el PJ recupera sus clavadas (`armasAlGanar`, `recuperarArmas` en `acabarCombate`; Ivan, 23-12-2026); con Kōgu No Ketsugō, la ventana de «Empieza el combate» pregunta qué llevaba preparado (`PanelCombate.preparar`, `components/preparar-herramientas.tsx`, `POST /combate/preparar` `{ armas }` → `{ resumen, estado }`, `prepararAntes`), y sello + hilo en la misma arma cuesta 3 acciones (`accionesDeUnir`; 1 con Shunkan Riyō, BUKI301E, gastando dos de cada uno: `dobles`); `puntoDelPlan` pone el punto que tocó el jugador. Varios proyectiles salen en cono (`enCono`, `lineasDeCono`, `tiro.cono`; `TecnicaLanzada.proyectiles` o `golpes`; excepciones en `SIN_CONO`): `resolverCono` da a cada uno la parte de los que le llegan. `POST /combate/mover` queda para elegir a dónde ir si se libera. Postura Defensiva (`posturaVale`, `motivoKawarimi`) y moverse oculto (`tirada_sigilo` con `moverse`).
- Errores: `{ motivo }` con el código HTTP adecuado.

## Decisiones tomadas

- Tienda: precio de `objetos.md` ÷ 4 hacia abajo; Adinerado y Comprador
  Impulsivo se aplican después y se redondea hacia arriba (normas 15.5).
- Tienda automática, sin IA (decisión del usuario, 6-12-2026; sustituye a la del
  vendedor con Claude del 2-12-2026). La pantalla (`app/tienda.tsx`) tiene mostrador,
  estanterías con buscador y, abajo, lo que dice el vendedor con frases fijas
  (`saludoVendedor`, `fraseVenta`, `fraseRechazo` del motor). «Comprar» llama a
  `POST /tienda/comprar` `{ objeto, cantidad }` → `{ compra, tienda, estado }`; no hay
  chat de Tienda (modo TIENDA sin conectar: 503). Lo acumulable (arrojadizas y
  herramientas con munición > 1) se compra con cantidad; cada compra ocupa su tamaño.
  Reglas en `packages/motor/src/tienda.ts` (las usan el servidor y la demo; la app las
  importa con `@shinobi/motor` gracias a `apps/mobile/metro.config.js`). Servidor:
  `apps/backend/src/tienda.ts` (`GET /tienda` y `comprarEnTienda`). Las compras se
  guardan en `datos.inventario` como `{ nombre, categoria, tamano, municion }`; el
  equipo por rango (normas 15.2) va aparte (`FichaPJ.equipo`) y no ocupa espacio.
- Niveles de rama (decisión del usuario, 23-12-2026; sustituye a las especialidades por árbol del
  8-12-2026; `packages/motor/src/arboles.ts` y `reparto.ts`): 3 niveles por rama. El 1 da solo su
  jutsu; el 2 y el 3, cada uno, 2 mejoras y 1 especialidad de esa rama (`especialidadesAlSubirRama`),
  elegidas en el mismo formulario (reparto o aprendizaje), sin misión aparte. Máximo 4 mejoras
  (`MEJORAS_MAX_POR_RAMA`) y 2 especialidades por rama. El nivel del PJ no
  limita el de las ramas; el tope de nivel de técnica sigue. La mejora suelta por nivel (8-12-2026) se quitó. Al crear: la rama elegida de cada árbol
  de academia a nivel 2 con 2 mejoras, y especialidad solo en uno (2 con Ninja Prodigio); a las otras
  les falta la suya y se aprende en misión (`especialidadesQueFaltan`). Clan y elemento, a nivel 1.
  Lo que cuenta niveles del árbol (enjambres Kamizuru, descuento Yin/Yang) no cuenta el primero
  (`nivelesDeArbol`). `quedaPorRepartir`: lo que no cabe en ninguna rama no bloquea jugar. Las fichas
  de `personajes-del-mundo.md` siguen con la norma anterior (nivel 0 a 3, 6 mejoras) por decisión suya.
- Elemento principal (decisión del usuario, 22-12-2026; `packages/motor/src/elementos.ts`): se elige
  al crear la ficha (paso «Elemento», `datos.eleccionElemental`) salvo con Incompatibilidad Elemental y el PJ
  empieza con su árbol (jutsu base y una rama, `ramasIniciales.Elemento`, a nivel 1; los Hyouji, con el primero de sus dos caminos); los principales (`elementosPrincipales`: los de la
  afinidad del clan; ninguno si dice «Ninguno») son los únicos que abren las técnicas elementales de aldea. `elementosSinTirada` lleva los elementos propios de cada clan; las ramas con
  camino (Hyouji) exigen haber elegido ese elemento (`caminoDeRama`).
- Fracaso en misión de aprendizaje: sin EXP ni Ryos, vuelve a empezar y el
  contador se reinicia (normas 11).
- Neon en vez de Supabase; Prisma como ORM; Neon Auth gratis (60.000 MAU).
- Nada de servicios de pago de EAS (Hosting, Simulator…). Probar con Expo Go
  o el emulador de Android Studio (el usuario usa Windows).
- No ejecutar `npm audit fix --force` (bajaría Expo). Las vulnerabilidades
  restantes son de herramientas de compilación de Expo/Metro y de Prisma 6.
- npm 11 exige aprobar scripts: `npm install-scripts approve <paquete>`.

## Calidad

- Pruebas unitarias para cada fórmula y regla, con casos de las normas y de
  `personajes-del-mundo.md`.
- Antes de dar algo por terminado: compila (`npm run typecheck`), pasan las
  pruebas (`npm test`) y se ha probado en el móvil o el emulador.

## Forma de trabajar

- Di en una frase qué vas a hacer y trabaja sin pedir permiso para los pasos
  intermedios. Pregunta solo si la decisión cambia mucho el resultado o no se
  puede deshacer (esquema de datos, proveedor, coste).
- Al terminar: qué está hecho, qué has decidido tú y qué necesitas del usuario.

## Siguiente paso

1. ~~Servidor del backend~~ hecho (18-11-2026). `POST /chat` devuelve 503
   hasta el paso 2.
2. Llamada a Claude con herramientas validadas y caché de prompt. Hecho el
   chat de Normas (`claude.ts`, `prompts.ts`, `chat.ts`; Haiku 5.5 por decisión del usuario; el resto Opus 5.5, esfuerzo
   medium, caché del bloque fijo comprobada). Hecho Creación: apertura fija
   con la ficha vacía al abrir el chat, herramientas `calcular_ficha`,
   `comprobar_virtudes` y `leer_clan` (`herramientas/creacion.ts`). Falta
   guardar la ficha (paso 4) y los demás modos.

Regla 8.1 decidida por el usuario (19-11-2026): 1 punto de cuerpo también en
el nivel 1, al crear la ficha; cuerpo = 9 + nivel + mejoras de rango.
3. ~~Script que convierte las técnicas de Markdown a JSON para «Lista de técnicas»~~ hecho
   (01-12-2026) sin script aparte: `src/tecnicas.ts` trocea los docs al vuelo.
4. ~~Esquema JSON de la ficha y catálogo de virtudes y defectos~~ hecho
   (19-11-2026): `herramientas/ficha.ts` (guardar_ficha, comprueba todo con el
   motor; si falla, Claude corrige solo y reintenta), `rasgos.ts` (catálogo
   leído de normas 6). Normas a demanda: `documentos.ts` y
   `herramientas/documentos.ts` (leer_norma, leer_documento, leer_tecnica).
5. ~~Clave propia de cada jugador~~ hecho (19-11-2026): pantalla `/clave`
   antes de jugar y `/ajustes`. La app es gratis.
6. ~~Creación barata~~ hecho (19-11-2026): formularios sin IA
   (`components/asistente-creacion.tsx`, rutas `/creacion/opciones`,
   `/creacion/comprobar`, `PUT /creacion/borrador`, columna
   `Partida.borradorCreacion`). El final ya no es un chat: paso «Tu ninja»
   (`components/formulario-datos.tsx`: datos básicos, rasgos de personalidad,
   imagen propia o retrato de Claude) y `POST /creacion/terminar`
   (`creacion-final.ts` + `redactor.ts`): una sola llamada a Sonnet 5.5 con
   salida JSON escribe el perfil y el SVG; unos 2 céntimos por creación.
   Elección de elementos para Hyouji, Jiki y Pakura (`afinidad.ts`); al menos
   una virtud y un defecto (decisión del usuario).
7. ~~Ficha: repartir puntos~~ hecho (02-12-2026, formulario). Siguiente: chat de Ficha para corregir errores, Tienda en el backend y Sesión/Historia (misión de academia,
   memoria de NPC y Vínculo, comparar Sonnet y Opus).
