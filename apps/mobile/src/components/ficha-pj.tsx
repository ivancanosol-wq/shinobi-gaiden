import { useRef, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';

import { useCatalogoTecnicas } from '@/api/consultas';
import type { FichaPJ } from '@/api/tipos';
import { ALDEAS } from '@/aldeas';
import { Avatar } from '@/components/avatar';
import { BarraBingo } from '@/components/barra-bingo';
import { BarraRecurso } from '@/components/barra-recurso';
import { Boton } from '@/components/boton';
import {
  CategoriaInventario,
  Dato,
  FilaCuerpo,
  FilaRasgo,
  TarjetaArbol,
  TarjetaAtributo,
  Vacio,
  nombreFama,
} from '@/components/ficha-partes';
import { Icono } from '@/components/iconos';
import { abrirTecnicaEn, entradaDeArbol } from '@/components/tecnicas-partes';
import { Panel } from '@/components/panel';
import { Pergamino } from '@/components/pergamino';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/** Secciones de la ficha, en el orden de la plantilla (normas 5.3). */
const SECCIONES = [
  { id: 'estado', titulo: 'Estado' },
  { id: 'atributos', titulo: 'Atributos' },
  { id: 'origenes', titulo: 'Orígenes' },
  { id: 'rasgos', titulo: 'Virtudes' },
  { id: 'tecnicas', titulo: 'Técnicas' },
  { id: 'inventario', titulo: 'Inventario' },
  { id: 'perfil', titulo: 'Perfil' },
] as const;
type IdSeccion = (typeof SECCIONES)[number]['id'];

/**
 * Ficha completa del PJ (normas 5.3, app.md 6) con el estilo de la aldea:
 * cabecera con medallón, índice de secciones y paneles de papel.
 */
export function FichaPersonaje({ ficha, alRepartir }: { ficha: FichaPJ; alRepartir?: () => void }) {
  const { paleta, texto } = useTema();
  const scroll = useRef<ScrollViewInstance>(null);
  const posiciones = useRef<Partial<Record<IdSeccion, number>>>({});
  const ir = (id: IdSeccion) =>
    scroll.current?.scrollTo({ y: Math.max(0, (posiciones.current[id] ?? 0) - 8), animated: true });
  const marcar = (id: IdSeccion) => (e: { nativeEvent: { layout: { y: number } } }) => {
    posiciones.current[id] = e.nativeEvent.layout.y;
  };

  const sumaRasgos = [...ficha.virtudes, ...ficha.defectos].reduce((s, r) => s + r.valor, 0);
  const { pendientes } = ficha;
  const hayPendientes = pendientes.atributos + pendientes.cuerpo + pendientes.nivelesRama + (pendientes.mejorasSueltas ?? 0) > 0;
  const { data: catalogo } = useCatalogoTecnicas();
  /** Cada técnica de la ficha lleva a su ficha en el catálogo. */
  const abrirDe = (a: FichaPJ['arboles'][number]) => {
    const entrada = entradaDeArbol(catalogo, a);
    return entrada ? (t: string) => abrirTecnicaEn(entrada, t) : undefined;
  };
  const arbolesAcademia = ficha.arboles.filter((a) => a.tipo === 'ACADEMIA');
  const otrosArboles = ficha.arboles.filter((a) => a.tipo !== 'ACADEMIA');

  return (
    <ScrollView ref={scroll} contentContainerStyle={styles.contenido} stickyHeaderIndices={[1]}>
      <Cabecera ficha={ficha} />

      {/* Índice: se queda pegado arriba al bajar. */}
      <View style={[styles.indiceFondo, { backgroundColor: paleta.fondo }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.indice}>
          {SECCIONES.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => ir(s.id)}
              style={({ pressed }) => [
                styles.indiceBoton,
                { borderColor: paleta.borde, backgroundColor: pressed ? paleta.superficieAlta : paleta.superficie },
              ]}
            >
              <Text style={[styles.indiceTexto, { color: paleta.texto }]}>{s.titulo}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {hayPendientes ? (
        <View style={[styles.aviso, { borderColor: paleta.sello, backgroundColor: paleta.superficie }]}>
          <Text style={[styles.avisoTitulo, { color: paleta.sello }]}>Tienes puntos sin repartir</Text>
          <Text style={texto.suave}>
            {[
              pendientes.atributos ? `${pendientes.atributos} de atributos` : null,
              pendientes.cuerpo ? `${pendientes.cuerpo} de cuerpo` : null,
              pendientes.nivelesRama ? `${pendientes.nivelesRama} nivel de rama gratis` : null,
              pendientes.mejorasSueltas ? `${pendientes.mejorasSueltas} mejora suelta` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
            .
          </Text>
          {alRepartir ? <Boton titulo="Repartir ahora" onPress={alRepartir} /> : null}
        </View>
      ) : null}

      <Seccion id="estado" marcar={marcar}>
        <Panel titulo="Vida, Chakra y Bingo">
          <BarraRecurso etiqueta="Vida" actual={ficha.vida} maximo={ficha.vidaMax} color={paleta.vida} />
          <BarraRecurso etiqueta="Chakra" actual={ficha.chakra} maximo={ficha.chakraMax} color={paleta.chakra} />
          <BarraBingo valor={ficha.bingo} />
          <View style={styles.filaResumen}>
            <Resumen
              etiqueta="Bingo"
              valor={`${ficha.bingo > 0 ? '+' : ''}${ficha.bingo}`}
              nota={nombreFama(ficha.bingo)}
            />
            <Resumen
              etiqueta="Ryos"
              valor={ficha.ryos.toLocaleString('es-ES')}
              nota={ficha.ryos < 0 ? 'Deuda' : 'En la bolsa'}
            />
          </View>
        </Panel>
        <Panel titulo="Datos">
          <View>
            <Dato etiqueta="Edad" valor={`${ficha.edad} años`} />
            <Dato etiqueta="Cumpleaños" valor={ficha.estacionCumpleanos} />
            <Dato etiqueta="Sexo / género" valor={ficha.sexo} />
            <Dato etiqueta="Estatura / peso" valor={`${ficha.estatura} · ${ficha.peso}`} />
            <Dato etiqueta="Fecha del mundo" valor={ficha.fechaMundo} />
          </View>
        </Panel>
      </Seccion>

      <Seccion id="atributos" marcar={marcar}>
        <Panel titulo="Atributos">
          <View style={styles.rejilla}>
            <TarjetaAtributo sigla="FUE" nombre="Fuerza" valor={ficha.atributos.FUE} />
            <TarjetaAtributo sigla="DES" nombre="Destreza" valor={ficha.atributos.DES} />
            <TarjetaAtributo sigla="CCK" nombre="Control de Chakra" valor={ficha.atributos.CCK} />
            <TarjetaAtributo sigla="INT" nombre="Inteligencia" valor={ficha.atributos.INT} />
          </View>
          <Text style={texto.suave}>
            {Object.values(ficha.atributos).reduce((s, v) => s + v, 0)} puntos repartidos · 15 por nivel
          </Text>
        </Panel>
        <Panel titulo="Cuerpo">
          <FilaCuerpo
            nombre="Salud"
            valor={ficha.cuerpo.salud}
            deRango={ficha.cuerpoRango.salud}
            ayuda="Da Vida y mejora las curaciones"
          />
          <FilaCuerpo
            nombre="Velocidad"
            valor={ficha.cuerpo.velocidad}
            deRango={ficha.cuerpoRango.velocidad}
            ayuda={`${numero(ficha.cuerpo.velocidad / 2)} m/s · salta ${numero(ficha.cuerpo.velocidad / 4)} m`}
          />
          <FilaCuerpo
            nombre="Tenketsu"
            valor={ficha.cuerpo.tenketsu}
            deRango={ficha.cuerpoRango.tenketsu}
            ayuda={`Regenera ${4 * ficha.cuerpo.tenketsu} de Chakra por turno`}
          />
          <FilaCuerpo
            nombre="Sigilo"
            valor={ficha.cuerpo.sigilo}
            deRango={ficha.cuerpoRango.sigilo}
            ayuda="Lo difícil que es descubrir sus acciones ocultas"
          />
        </Panel>
      </Seccion>

      <Seccion id="origenes" marcar={marcar}>
        <Panel titulo="Orígenes">
          {ficha.origenes.map((o) => (
            <View key={o.bloque} style={styles.origen}>
              <Text style={[styles.bloque, { color: paleta.textoSuave }]}>{o.bloque.toUpperCase()}</Text>
              <Text style={[styles.origenNombre, { color: o.nombre === 'Normal' ? paleta.textoSuave : paleta.texto }]}>
                {o.nombre}
              </Text>
              <Text style={texto.suave}>{o.significado}</Text>
            </View>
          ))}
        </Panel>
      </Seccion>

      <Seccion id="rasgos" marcar={marcar}>
        <Panel titulo="Virtudes y defectos">
          <Text style={[styles.subtitulo, { color: paleta.texto }]}>Virtudes</Text>
          {ficha.virtudes.length ? (
            ficha.virtudes.map((r) => <FilaRasgo key={r.nombre} rasgo={r} />)
          ) : (
            <Vacio>Ninguna</Vacio>
          )}
          <Text style={[styles.subtitulo, { color: paleta.texto }]}>Defectos</Text>
          {ficha.defectos.length ? (
            ficha.defectos.map((r) => <FilaRasgo key={r.nombre} rasgo={r} />)
          ) : (
            <Vacio>Ninguno</Vacio>
          )}
          <View style={[styles.suma, { borderTopColor: paleta.borde }]}>
            <Text style={texto.suave}>Suma total</Text>
            <Text style={[styles.sumaValor, { color: sumaRasgos === 0 ? paleta.texto : paleta.error }]}>
              {sumaRasgos === 0 ? '0 ✓' : sumaRasgos}
            </Text>
          </View>
        </Panel>
      </Seccion>

      <Seccion id="tecnicas" marcar={marcar}>
        <Panel titulo="Árboles de habilidad">
          {otrosArboles.map((a) => (
            <TarjetaArbol key={a.nombre} arbol={a} nivelPJ={ficha.nivel} abrirTecnica={abrirDe(a)} />
          ))}
          <Text style={[styles.subtitulo, { color: paleta.texto }]}>Árboles de la academia</Text>
          {arbolesAcademia.map((a) => (
            <TarjetaArbol key={a.nombre} arbol={a} nivelPJ={ficha.nivel} abrirTecnica={abrirDe(a)} />
          ))}
        </Panel>
        {ficha.pasivas?.length ? (
          <Panel titulo="Pasivas">
            {ficha.pasivas.map((p) => (
              <View key={p.id} style={styles.origen}>
                {/* El árbol solo si se llama distinto que la técnica (Bukijutsu, Katon… no se repiten). */}
                <Text style={[styles.origenNombre, { color: paleta.texto }]}>
                  {p.nombre}
                  {p.arbol.toLowerCase() !== p.nombre.toLowerCase() ? (
                    <Text style={[texto.cuerpo, { color: paleta.textoSuave, fontWeight: '400' }]}>{` · ${p.arbol}`}</Text>
                  ) : null}
                </Text>
                {p.resumen ? <Text style={texto.cuerpo}>{p.resumen}</Text> : null}
                <Text style={[texto.cuerpo, { fontWeight: '700' }]}>{p.efecto}</Text>
              </View>
            ))}
          </Panel>
        ) : null}
        <Panel titulo="Elementos e invocación">
          <Dato etiqueta="Elementos" valor={ficha.elementos.length ? ficha.elementos.join(', ') : 'Ninguno todavía'} />
          <Dato etiqueta="Pacto de invocación" valor={ficha.invocacion ?? 'Ninguno'} />
        </Panel>
        <Panel titulo="Técnicas de aldea y generales">
          <ListaTecnicas titulo={`De ${ALDEAS[ficha.aldea].nombre}`} lista={ficha.tecnicasAldea} />
          <ListaTecnicas titulo="Generales" lista={ficha.tecnicasGenerales} />
        </Panel>
      </Seccion>

      <Seccion id="inventario" marcar={marcar}>
        <Panel titulo="Inventario">
          <CategoriaInventario
            titulo="Armas arrojadizas"
            objetos={ficha.inventario.arrojadizas}
            capacidad={ficha.capacidad}
          />
          <CategoriaInventario
            titulo="Armas empuñadas"
            objetos={ficha.inventario.empunadas}
            capacidad={ficha.capacidad}
          />
          <CategoriaInventario
            titulo="Herramientas"
            objetos={ficha.inventario.herramientas}
            capacidad={ficha.capacidad}
          />
          {ficha.equipo?.length ? (
            <Text style={texto.suave}>Equipo de rango (no ocupa espacio): {ficha.equipo.join(', ')}.</Text>
          ) : null}
        </Panel>
      </Seccion>

      <Seccion id="perfil" marcar={marcar}>
        <Pergamino>
          <BloquePerfil titulo="Psicología" texto={ficha.perfil.psicologia} />
          <BloquePerfil titulo="Apariencia" texto={ficha.perfil.apariencia} />
          <BloquePerfil titulo="Historia" texto={ficha.perfil.historia} />
        </Pergamino>
        {ficha.extras.length ? (
          <Panel titulo="Extras">
            {ficha.extras.map((e, i) => (
              <Text key={i} style={texto.cuerpo}>
                • {e}
              </Text>
            ))}
          </Panel>
        ) : null}
      </Seccion>
    </ScrollView>
  );
}

/** Número con coma decimal española. */
const numero = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 2 });

/** Banda de tela de la aldea con el medallón, el nombre, el rango y la EXP. */
function Cabecera({ ficha }: { ficha: FichaPJ }) {
  const { paleta, renegado } = useTema();
  const aldea = ALDEAS[ficha.aldea];
  const desde = ficha.expSiguiente ? ficha.exp : 1;
  const hasta = ficha.expSiguiente ?? 1;
  return (
    <View style={[styles.cabecera, { backgroundColor: paleta.cabecera }]}>
      <View style={styles.cabeceraFila}>
        <Avatar url={ficha.avatarUrl} tamano={92} />
        <View style={styles.cabeceraTextos}>
          <Text style={[styles.nombre, { color: paleta.cabeceraTexto }]}>{ficha.nombre}</Text>
          {ficha.apodo ? <Text style={[styles.apodo, { color: paleta.cabeceraTexto }]}>«{ficha.apodo}»</Text> : null}
          <Text style={[styles.linea, { color: paleta.cabeceraTexto }]}>
            Clan {ficha.clan} · {renegado || ficha.renegado ? `Renegado de ${aldea.nombre}` : aldea.nombreCompleto}
          </Text>
        </View>
      </View>
      <View style={styles.sellos}>
        <Sello texto={ficha.rango} />
        <Sello texto={`Nivel ${ficha.nivel}`} />
      </View>
      <View style={styles.exp}>
        <View style={styles.expCabecera}>
          <Text style={[styles.expTexto, { color: paleta.cabeceraTexto }]}>EXP</Text>
          <Text style={[styles.expTexto, { color: paleta.cabeceraTexto }]}>
            {ficha.expSiguiente ? `${ficha.exp} / ${ficha.expSiguiente}` : 'Nivel máximo'}
          </Text>
        </View>
        <View style={[styles.expPista, { borderColor: paleta.cabeceraTexto }]}>
          <View
            style={[
              styles.expRelleno,
              { width: `${Math.min(100, (desde / hasta) * 100)}%`, backgroundColor: paleta.cabeceraTexto },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

/** Sello de tinta roja con texto (rango y nivel). */
function Sello({ texto }: { texto: string }) {
  const { paleta } = useTema();
  return (
    <View style={[styles.sello, { backgroundColor: paleta.sello, borderColor: paleta.cabeceraTexto }]}>
      <Text style={[styles.selloTexto, { color: paleta.cabeceraTexto }]}>{texto}</Text>
    </View>
  );
}

function Seccion({
  id,
  marcar,
  children,
}: {
  id: IdSeccion;
  marcar: (id: IdSeccion) => (e: { nativeEvent: { layout: { y: number } } }) => void;
  children: ReactNode;
}) {
  return (
    <View onLayout={marcar(id)} style={styles.seccion}>
      {children}
    </View>
  );
}

function Resumen({ etiqueta, valor, nota }: { etiqueta: string; valor: string; nota: string }) {
  const { paleta } = useTema();
  return (
    <View style={[styles.resumen, { borderColor: paleta.borde, backgroundColor: paleta.fondo }]}>
      <Text style={[styles.resumenEtiqueta, { color: paleta.textoSuave }]}>{etiqueta}</Text>
      <Text style={[styles.resumenValor, { color: paleta.texto }]}>{valor}</Text>
      <Text style={[styles.resumenEtiqueta, { color: paleta.textoSuave }]}>{nota}</Text>
    </View>
  );
}

function ListaTecnicas({ titulo, lista }: { titulo: string; lista: { nombre: string; nivel: number }[] }) {
  const { paleta } = useTema();
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.listaCabecera}>
        <Icono nombre={titulo === 'Generales' ? 'generales' : 'aldeas'} tamano={18} color={paleta.acento} />
        <Text style={[styles.subtitulo, { color: paleta.texto }]}>{titulo}</Text>
      </View>
      {lista.length ? (
        lista.map((t) => <Dato key={t.nombre} etiqueta={t.nombre} valor={`Nivel ${t.nivel}`} />)
      ) : (
        <Vacio>Aún ninguna. Se aprenden con misiones de aprendizaje.</Vacio>
      )}
    </View>
  );
}

function BloquePerfil({ titulo, texto: contenido }: { titulo: string; texto: string }) {
  const { paleta, texto } = useTema();
  return (
    <View style={{ gap: 4 }}>
      <Text style={[styles.perfilTitulo, { color: paleta.sello }]}>{titulo}</Text>
      <Text style={texto.cuerpo}>{contenido}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: espacio.l, paddingBottom: espacio.xxl, gap: espacio.l },
  cabecera: { borderRadius: radio.m, padding: espacio.l, gap: espacio.m },
  cabeceraFila: { flexDirection: 'row', alignItems: 'center', gap: espacio.l },
  cabeceraTextos: { flex: 1, gap: 2 },
  nombre: { fontFamily: fuentes.titulo, fontSize: 22, lineHeight: 28 },
  apodo: { fontSize: 15, fontStyle: 'italic', opacity: 0.85 },
  linea: { fontSize: 14, opacity: 0.9 },
  sellos: { flexDirection: 'row', gap: espacio.s, flexWrap: 'wrap' },
  sello: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radio.s,
    borderWidth: 1,
    transform: [{ rotate: '-2deg' }],
  },
  selloTexto: { fontFamily: fuentes.titulo, fontSize: 14 },
  exp: { gap: 4 },
  expCabecera: { flexDirection: 'row', justifyContent: 'space-between' },
  expTexto: { fontSize: 13, opacity: 0.9 },
  expPista: { height: 6, borderRadius: radio.redondo, borderWidth: 1, overflow: 'hidden', opacity: 0.9 },
  expRelleno: { height: '100%' },
  indiceFondo: { marginHorizontal: -espacio.l, paddingVertical: espacio.s },
  indice: { paddingHorizontal: espacio.l, gap: espacio.s },
  indiceBoton: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radio.redondo, borderWidth: 1 },
  indiceTexto: { fontSize: 14, fontWeight: '600' },
  aviso: { borderWidth: 1.5, borderRadius: radio.s, padding: espacio.m, gap: 4 },
  avisoTitulo: { fontSize: 15, fontWeight: '700' },
  seccion: { gap: espacio.l },
  filaResumen: { flexDirection: 'row', gap: espacio.m },
  resumen: { flex: 1, borderWidth: 1, borderRadius: radio.s, padding: espacio.s, alignItems: 'center' },
  resumenEtiqueta: { fontSize: 12 },
  resumenValor: { fontSize: 20, fontWeight: '700' },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
  origen: { gap: 2 },
  bloque: { fontSize: 11, letterSpacing: 1.2, fontWeight: '700' },
  origenNombre: { fontSize: 16, fontWeight: '700' },
  subtitulo: { fontSize: 15, fontWeight: '700' },
  suma: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: espacio.s,
  },
  sumaValor: { fontSize: 16, fontWeight: '800' },
  listaCabecera: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  perfilTitulo: { fontFamily: fuentes.titulo, fontSize: 15 },
});
