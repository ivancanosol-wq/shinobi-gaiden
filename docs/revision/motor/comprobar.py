"""Lee una sección como lo haría el motor: cada respuesta tiene que salir entera de las listas.
Uso: python3 comprobar.py taijutsu  ->  errores, o el .json y el .md de la sección."""
import re, sys, json, os, importlib
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
MOD = importlib.import_module(sys.argv[1]); S = MOD.SECCION
N = open(D + '/../../normas-juego-shinobi.md').read()
sec = lambda a, b: N[N.index(a):N.index(b)]
filas = lambda t: [[c.strip() for c in l.split('|')[1:-1]] for l in t.splitlines() if l.startswith('| ')]
base = lambda e: re.sub(r' ?\[.*', '', e)
CATS = {f[0] for f in filas(sec('### 14.2 ', '### 14.3 '))}
EFE = {base(f[0]): f for f in filas(sec('### 14.3 ', '### 14.4 ')) if len(f) == 6 and f[0] != 'Efecto'}
EST = {base(f[0]) for f in filas(sec('### 14.4 ', '### 14.5 ')) if len(f) == 4}
CUANDO = ['Siempre','Al empezar el combate','Al lanzarla','En respuesta','Al cruzarse','Al ganar','Al perder','Al dar','Al dar limpio','Al defenderse','Mientras dure','Cada turno','Al librarse el rival','Al acabar']
HASTA = ['Al momento','Este turno','Final del turno siguiente','Siguiente comparativa','Mientras dure','Siempre','Lo dice el estado','El combate','La misión']
MATIZ = ['Ninguno','Opcional','Acumulable','Solo mejoras','Mismo objetivo','Misma técnica','Sin comparativa','Sin reintento','A ciegas','Contra quien lo retiene','A elegir','Solo una','Repartido','Baja 1 por turno','Misma estadística','En el siguiente Ataque','En la siguiente acción',
 'Con manos libres','Única en el turno','Sin mejoras','Igual que el primero','En el segundo siguiente','En el mismo segundo','Solo de 1 acción']
FUN = ['Ataque','Defensa','Movimiento','Control','Debilitar','Apoyo','Curación','Terreno','Sigilo','Visión','Creación','Buff']
TEC = {t['nombre'] for _, ts, _ in S for t in ts} | {'Esquiva', 'Bloqueo'} | {f[0] for f in filas(sec('### 14.6 ', '### 14.7 ')) if len(f) == 6}
# y las de las secciones ya hechas
for j in ('taijutsu', 'bukijutsu', 'defensivo', 'resistencia', 'acciones'):
    if os.path.exists(f'{D}/{j}.json'): TEC |= {t['nombre'] for r in json.load(open(f'{D}/{j}.json')) for t in r['tecnicas']}
# Cualquier técnica de los documentos vale en «Tener X»
import glob
TEC |= {m for d in glob.glob(D + '/../../clan-*.md') + [D + '/../../tecnicas-academia.md'] for m in re.findall(r'^- \*\*(.+?)\*\* \(', open(d).read(), re.M)}
# y el nombre de cualquier objeto
COSAS = {m.strip() for m in re.findall(r'^### (.+)$', open(D + '/../../objetos.md').read(), re.M)}
CUERPO = {'Vida','Chakra','Fuerza','Destreza','Inteligencia','Control de Chakra','Velocidad','Salud','Sigilo'}
fm = r'\[[^\[\]]+\]'
num = lambda x: re.fullmatch(r'\d+', x) or re.fullmatch(fm, x)
tec = lambda x: re.sub(' encadenado$', '', x) in TEC
cats = lambda x: all(c in CATS for c in x.split(', '))
# Donde se nombra una técnica vale también una categoría, y el arma dice si va en la mano o lanzada (Ivan, 31-12-2026)
ARMAS = {'Arma empuñada', 'Arma arrojada'}
nombra = lambda c: c in CATS or c in ARMAS
# Lo que se coloca, pega, une o recoge (Ivan, 31-12-2026)
OBJETOS = {'Arma', 'Herramienta', 'Trampa', 'Sello explosivo', 'Hilo metálico', 'Tetsubishi'}
def cond(p):
    # Lo que tiene cerca, encima, unido o puesto (Ivan, 31-12-2026)
    if p in ('Con una técnica en marcha', 'Sin un Ataque en camino') or re.fullmatch(r'Con (una pared|agua|un arma) a \d+ metros', p): return True
    m = re.fullmatch(r'Con un (.+) (?:encima|unido|colocado|clavada)(?: a \d+ metros| en un turno anterior)?', p)
    if m and all(o in OBJETOS or o in CATS for o in m[1].split(' o ')): return True
    m = re.fullmatch(r'(Con|Sin) (?:un rival )?(.+?)( en un turno anterior)?', p)
    if m and all(e in EST for e in m[2].split(' o ')): return True
    # Un estado que dejó un efecto concreto (Ivan, 31-12-2026)
    if m and ' por ' in m[2] and m[2].split(' por ')[0] in EST and m[2].split(' por ')[1] in EFE: return True
    if p in ('Con una sola arma', 'Con varias armas', 'Con una mano libre', 'Con el mismo Tamaño', 'Con más Tamaño') or re.fullmatch('Con un arma (pequeña|mediana|grande)', p): return True
    if p in ('Con ventaja', 'Dentro del Umbral') or re.fullmatch(r'(Con|Sin) un rival a \d+ metros', p): return True
    # Requisito de un atributo (Ivan, 31-12-2026): sin él no se puede usar
    m = re.fullmatch('Requisito ' + fm + ' de (?:Modificador de )?(.+)', p)
    if m: return m[1] in CUERPO
    m = re.fullmatch('Con ' + fm + ' de (.+)', p)
    if m: return m[1] in CATS or m[1] in EFE or m[1] in CUERPO
    # Afinidad elemental: los elementos de la afinidad de su clan que ya ha aprendido (Ivan, 31-12-2026)
    if p == 'Con el mismo elemento': return True
    return p.startswith('Tener ') and (p[6:] in TEC | COSAS or p[6:] == 'Afinidad elemental')
def al(p): return p in CUANDO or (p.startswith('Al recibir ') and all(e in EFE or e in CATS for e in p[11:].split(' o ')))
def cuando(x): return all(al(p) or cond(p) for p in x.split(' + ')) and any(al(p) for p in x.split(' + '))
def efecto(x):
    if re.fullmatch('[−+]' + fm + ' a su comparativa', x): return 'Ventaja en comparativa'
    m = re.fullmatch('([−+])' + fm + ' de (.+)', x)
    if m and m[2] in CUERPO | {'Nivel'}: return 'Daño' if (m[1], m[2]) == ('−', 'Vida') else 'Aumento de una estadística o atributo' if m[1] == '+' else 'Reducción de una estadística o atributo'
    b = re.sub(' ?' + fm + '$', '', x)
    if b in EFE: return b
    for pre, vale, e in [('Encadenar ', tec, 'Encadenar'), ('Permitir ', lambda y: tec(y) or y in CATS, 'Permitir'), ('Quitar cooldown de ', tec, 'Quitar cooldown'),
                         ('Sumar efectos de ', lambda y: y in EFE, 'Sumar efectos'), ('Quitar ', lambda y: y in EST, 'Quitar')]:
        if b.startswith(pre) and vale(b[len(pre):]): return e
    if b.startswith('Resistencia a ') and (b[14:] in CATS or b[14:] in EFE): return 'Resistencia a'
    if b.startswith('Recuperar ') and b[10:] in CUERPO - {'Vida', 'Chakra', 'Salud'}: return 'Recuperar una estadística'
    if b.startswith('Inmunidad a ') and lista(b[12:]): return 'Inmunidad a'
    if b.startswith('Ocultar ') and b[8:] in TEC: return 'Ocultar'
    if b.startswith('Encadenar ') and b[10:] in CATS: return 'Encadenar'
    if b.startswith('Deshacer ') and (b[9:] in CATS or b[9:] in TEC): return 'Deshacer'
    if b.startswith('Renunciar a ') and b[12:] in CATS: return 'Renunciar a'
    m = re.fullmatch('(Colocar|Pegar|Unir|Recoger) (.+)', b)
    if m and m[2] in OBJETOS: return m[1]
    if b.startswith('Desviar ') and nombra(b[8:]): return 'Desviar'
    if b.startswith('Ocultar ') and b[8:] in CATS | COSAS: return 'Ocultar'
    if b.startswith('Quitar cooldown de ') and b[19:] in CATS: return 'Quitar cooldown'
    m = re.fullmatch('(Acumular|Gastar|Ahorrar acciones|Daño adicional) ' + fm + ' de (.+)', x)
    if m and all(nombra(c) or c in TEC or c == 'Afinidad elemental' for c in re.split(r' \+ | y ', m[2])): return m[1]
    m = re.fullmatch('Sumar efectos( ' + fm + ')? de (.+)', x)
    if m and (nombra(m[2]) or m[2] == 'Técnica vencida'): return 'Sumar efectos'
def lista(x): return all(all(c in CATS or c in TEC or c in COSAS for c in p.split(' + ')) for p in x.split(' y '))
# «Contra» nombra también un nivel o un efecto (Ivan, 31-12-2026)
contra = lambda x: lista(x) or x in EFE or re.fullmatch(r'nivel \d+', x)
def matiz(x):
    def uno(p):
        if p in MATIZ or re.fullmatch(r'\d+ vez por (turno|combate|misión)', p): return True
        m = re.fullmatch(r'\d+ vez por (.+)', p)
        if m: return m[1] in TEC or m[1] in EST or m[1] in COSAS
        if re.fullmatch('Por cada arma( de más| pequeña| mediana| grande)?', p): return True
        if p in ('Por cada proyectil', 'Por cada proyectil de más'): return True
        if re.fullmatch(r'Hasta (nivel )?\d+', p): return True
        m = re.fullmatch('Por cada (.+) encima', p)
        if m: return m[1] in OBJETOS | COSAS
        if p.startswith('Salvo '): return p[6:] in CATS or p[6:] in EFE or p[6:] in TEC
        if p.startswith('En lugar de '): return p[12:] in EFE
        return p.startswith('En ') and (tec(p[3:]) or p[3:] in EFE or p[3:] in CATS | COSAS)
    x = re.sub(r' \+ Contra quien lo retiene$', '', x)
    if x == 'Contra quien lo retiene': return True
    if ' + Contra ' in x: a, b = x.split(' + Contra '); return matiz(a) and contra(b)
    if x.startswith('Contra '): return contra(x[7:])
    return all(uno(p) for p in x.split(' + '))
veces = lambda x: x == 'Sin tope' or (x.split()[0].isdigit() and matiz(x))
P = {'¿Qué es?': cats, '¿Cómo afecta?': cats, '¿Cuánto dura?': cats, '¿Qué alcance tiene?': cats,
 '¿Cuántos metros?': lambda x: x in ('Ninguno', 'Sin límite') or num(re.sub(r', \d+ como poco$', '', x)), '¿Cuánto Chakra?': num, '¿Cuánto Chakra por turno?': num,
 '¿Con qué se hace?': lambda x: x == 'Nada' or lista(x), '¿Dónde da?': lambda x: x in ('Donde sea', 'Cabeza'),
 '¿Cuánto tarda en prepararse?': lambda x: x == 'Nada' or re.fullmatch(r'\d+ segundos?', x), '¿Cuántas acciones?': lambda x: num(x) or x == '1 por segundo',
 # Solo se escribe si no es 0 (Ivan, 31-12-2026)
 '¿Cuánto movimiento gasta?': lambda x: num(x) or x == '1 por segundo', '¿Qué nivel?': lambda x: x in ('Cero', 'Ninguno') or num(x), '¿Con qué técnica va?': lambda x: x == 'Ninguna' or lista(x),
 '¿Cómo va con ella?': lambda x: x in ('Ninguno', 'Además', 'En lugar de sus efectos', 'En lugar de sus categorías'), '¿Qué pide?': lambda x: x == 'Nada' or all(map(cond, x.split(' + '))),
 '¿Cooldown?': lambda x: x in ('Ninguno', 'Lo dice el estado') or re.fullmatch(r'\d+ turnos?', x), '¿Cuántas veces?': veces}
# Preguntas que trae cada categoría (aprobadas por Ivan, 31-12-2026): solo las contesta quien la lleva
POR_CAT = {'Área': {'¿Desde dónde sale?': lambda x: x in ('Usuario', 'Objetivo', 'Donde cae', 'Usuario o delante'), '¿Cuánto cubre?': lambda x: num(x) or x == 'Lo dice su objeto'},
 'Proyectil': {'¿Cuántos se lanzan?': lambda x: num(x) or x == '1 por arma'}, # Objeto: armas y herramientas (Ivan, 01-01-2027)
 'Objeto': {'¿Qué Tamaño tiene?': lambda x: x in '0123', '¿Cuántos trae?': num, '¿Cuántas manos pide?': lambda x: x in '012', '¿Cuántos metros suma?': num,
  '¿Qué le pasa al usarlo?': lambda x: x in ('Nada', 'Se gasta', 'Si se arroja, se clava', 'Si no da a nadie, vuelve')},
 'Trampa': {'¿Qué la hace saltar?': lambda x: x in ('Lo dice su objeto', 'Un enemigo a su alcance', 'Cruzarlo', 'Pisarla')},
 'Bukijutsu': {'¿Con qué arma?': lambda x: x in ('Ninguna', 'Cualquiera', 'Shurikens o Fūma Shuriken') or re.fullmatch('(Una|Una o varias) (empuñada|arrojada)s?( pequeña| mediana| grande)?', x),
  '¿Cuánta munición gasta?': lambda x: x in ('0', '1', '1 por arma', '1 por objeto')}}
P.update({q: f for d in POR_CAT.values() for q, f in d.items()})
# Lo que está propuesto y sin aprobar: se cuenta aparte. Al aprobarse, pasa a las listas de arriba.
PROP = getattr(MOD, 'PROPUESTAS', False)
PATRONES = PROP if isinstance(PROP, list) else []
def propuesta(q, x):
    """El número de la propuesta con la que se entiende, o None."""
    if not PROP: return None
    for n, casilla, patron in PATRONES:
        if q == casilla and re.fullmatch(patron, x): return n
    if q == '¿Qué efecto?': return nuevo_efecto(x)[1]
def nuevo_efecto(x):
    """(efecto de la tabla o categorías que pide, propuesta)"""
    for e, c in getattr(MOD, 'NUEVOS', {}).items():
        if (x + ' ').startswith(e + ' ') and any(re.fullmatch(p, x) for _, q, p in PATRONES if q == '¿Qué efecto?'): return c, None
    return None, None
con_prop = {}
def falla(q, x, donde):
    n = propuesta(q, x)
    if n: con_prop.setdefault(n, []).append((donde, q, x))
    else: mal.append((donde, q, x))
COL = ['¿Cuándo?','¿De qué?','¿Qué efecto?','¿Con qué matiz?','¿Para qué sirve?','¿A quién?','¿Qué estado da?','¿Hasta cuándo?']
C = [cuando, lambda x: x == 'Esta' or x in ARMAS or tec(x) or x in EST or lista(x), efecto, matiz, lambda x: x == 'Ninguna' or cats(x), cats,
     lambda x: x == 'Ninguno' or all(e in EST for e in x.split(' o ')), lambda x: x in HASTA or (x.startswith('Mientras dure ') and x[13:].strip() in EST) or re.fullmatch(r'\d+ (turno|segundo)s?', x)]
tot, mal = 0, []
def fila(n, f):
    global tot
    for q, ok, x in zip(COL, C, f):
        tot += 1
        if not ok(x): falla(q, x, n)
    e = efecto(f[2]) or (PROP and nuevo_efecto(f[2])[0])
    if isinstance(e, set):
        if set(f[4].split(', ')) - {'Ninguna'} != e: mal.append((n, 'para qué sirve no cuadra', f[2]))
        return
    if e:  # lo que sirve y el estado que da tienen que ser los de su tabla
        pide = {c.strip() for c in EFE[e if e in EFE else base(e)][1].split('.')[0].split(',')} & set(FUN)
        pone = set(f[4].split(', ')) - {'Ninguna'}
        # Lo malo que cae sobre el propio usuario no pone categoría (normas 14.3)
        propio = 'Estado' in EFE[e][1] and pide <= {'Debilitar', 'Ataque'} and set(f[5].split(', ')) <= {'Usuario', 'Aliados'}
        if propio: pide = set()
        if pide != pone: mal.append((n, 'para qué sirve no cuadra', f'{f[2]}: {f[4]}, y la tabla dice {sorted(pide)}'))
        quien = {q for q in ('Usuario', 'Aliados', 'Enemigos') if q in EFE[e][1]}  # Comparativa no dice a quién
        if quien and not propio and not set(f[5].split(', ')) <= quien: mal.append((n, 'a quién no cuadra', f'{f[2]}: {f[5]}, y la tabla dice {sorted(quien)}'))
        da = EFE[e][3]
        for s in f[6].split(' o '):
            if (s == 'Ninguno') != (not da) or (s != 'Ninguno' and s not in da): mal.append((n, 'estado no cuadra', f'{f[2]}: {f[6]}, y la tabla dice {da}'))
for r, ts, ms in S:
    for x in ts:
        for q, v in x['preguntas'].items():
            if q not in P and q in {c for _, c, _ in PATRONES}: tot += 1; falla(q, v, x['nombre']); continue
            tot += 1
            if not P[q](v): falla(q, v, x['nombre'])
        lleva = set(', '.join([x['preguntas']['¿Qué es?'], x['preguntas']['¿Qué alcance tiene?']]).split(', '))
        # Lo que va en una trampa dice cómo la hace saltar (Ivan, 31-12-2026)
        if 'Objeto' in lleva and 'Colocar una trampa' in x['preguntas']['¿Con qué técnica va?']: lleva.add('Trampa')
        toca = {q for c in lleva for q in POR_CAT.get(c, {})}; tiene = {q for d in POR_CAT.values() for q in d} & set(x['preguntas'])
        if toca != tiene: mal.append((x['nombre'], 'preguntas de sus categorías', f'sobran {tiene - toca}, faltan {toca - tiene}'))
        if ('Requisito' in lleva) != (x['preguntas']['¿Qué pide?'] != 'Nada'): mal.append((x['nombre'], 'Requisito', x['preguntas']['¿Qué pide?']))
        for f in x['efectos']: fila(x['nombre'], f)
    for m in ms: fila('Mejora ' + r, m[3]); tot += 3
np = sum(map(len, con_prop.values()))
print(f'{tot} respuestas, {tot - len(mal) - np} entendidas' + (f', {np} solo con una propuesta sin aprobar' if np else ''))
[print(f'   propuesta {k}: {len(v)}') for k, v in sorted(con_prop.items())]; [print('  ', *m, sep=' | ') for m in mal]
if not mal:
    out = [dict(rama=r, tecnicas=[dict(x, efectos=[dict(zip(COL, f)) for f in x['efectos']]) for x in ts], mejoras=[dict(cuantas=m[0], nivel=m[1], chakra=m[2], **dict(zip(COL, m[3]))) for m in ms]) for r, ts, ms in S]
    json.dump(out, open(f'{D}/{sys.argv[1]}.json', 'w'), ensure_ascii=False, indent=1)
    row = lambda c: '| ' + ' | '.join(c) + ' |'
    L = []
    vacias = {'¿Cuánto Chakra por turno?': '0', '¿Con qué técnica va?': 'Ninguna', '¿Cómo va con ella?': 'Ninguno', '¿Qué pide?': 'Nada', '¿Cuántas veces?': 'Sin tope', '¿Cuántos metros?': 'Ninguno', '¿Con qué se hace?': 'Nada', '¿Dónde da?': 'Donde sea'}
    for r, ts, ms in S:
        L += ['## ' + r, '']
        for x in ts:
            L += ['### ' + x['nombre'] + ' · ' + (x['id'] or 'Acción'), '', row(['Pregunta', 'Respuesta']), row(['---'] * 2)]
            L += [row([q, v]) for q, v in x['preguntas'].items() if vacias.get(q) != v and q != '¿Cómo afecta?'] + ['', row(COL), row(['---'] * 8)] + [row(f) for f in x['efectos']] + ['']
        if ms: L += ['### Mejoras de la ' + r, '', row(['¿Cuántas hay?', '¿Qué nivel?', '¿Cuánto Chakra?'] + COL), row(['---'] * 11)] + [row([*m[:3], *m[3]]) for m in ms] + ['']
    open(f'{D}/{sys.argv[1]}.md', 'w').write('\n'.join(L))
