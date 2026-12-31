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
CUANDO = ['Siempre','Al lanzarla','En respuesta','Al cruzarse','Al ganar','Al dar','Al dar limpio','Al defenderse','Mientras dure','Cada turno','Al librarse el rival','Al acabar']
HASTA = ['Al momento','Este turno','Final del turno siguiente','Siguiente comparativa','Mientras dure','Siempre','Lo dice el estado','El combate','La misión']
MATIZ = ['Ninguno','Opcional','Acumulable','Solo mejoras','Mismo objetivo','Sin comparativa','Sin reintento','A elegir','En el siguiente Ataque','En la siguiente acción']
FUN = ['Ataque','Defensa','Movimiento','Control','Debilitar','Apoyo','Curación','Terreno','Sigilo','Visión','Creación','Buff']
TEC = {t['nombre'] for _, ts, _ in S for t in ts} | {'Esquiva', 'Bloqueo'} | {f[0] for f in filas(sec('### 14.6 ', '### 14.7 ')) if len(f) == 6}
CUERPO = {'Vida','Chakra','Fuerza','Destreza','Inteligencia','Control de Chakra','Velocidad','Salud','Sigilo'}
fm = r'\[[^\[\]]+\]'
num = lambda x: re.fullmatch(r'\d+', x) or re.fullmatch(fm, x)
tec = lambda x: re.sub(' encadenado$', '', x) in TEC
cats = lambda x: all(c in CATS for c in x.split(', '))
# Donde se nombra una técnica vale también una categoría, y el arma dice si va en la mano o lanzada (Ivan, 31-12-2026)
ARMAS = {'Arma empuñada', 'Arma arrojada'}
nombra = lambda c: c in CATS or c in ARMAS
def cond(p):
    m = re.fullmatch(r'(Con|Sin) (?:un rival )?(.+)', p)
    if m and m[2] in EST: return True
    if p == 'Con ventaja' or re.fullmatch(r'Con un rival a \d+ metros', p): return True
    m = re.fullmatch('Con ' + fm + ' de (.+)', p)
    if m: return m[1] in CATS or m[1] in EFE
    return p.startswith('Tener ') and p[6:] in TEC
def cuando(x): return all(p in CUANDO or cond(p) for p in x.split(' + ')) and any(p in CUANDO for p in x.split(' + '))
def efecto(x):
    if re.fullmatch('[−+]' + fm + ' a su comparativa', x): return 'Ventaja en comparativa'
    m = re.fullmatch('([−+])' + fm + ' de (.+)', x)
    if m and m[2] in CUERPO: return 'Daño' if (m[1], m[2]) == ('−', 'Vida') else 'Aumento de una estadística o atributo' if m[1] == '+' else 'Reducción de una estadística o atributo'
    b = re.sub(' ?' + fm + '$', '', x)
    if b in EFE: return b
    for pre, vale, e in [('Encadenar ', tec, 'Encadenar'), ('Permitir ', lambda y: tec(y) or y in CATS, 'Permitir'), ('Quitar cooldown de ', tec, 'Quitar cooldown'),
                         ('Sumar efectos de ', lambda y: y in EFE, 'Sumar efectos'), ('Quitar ', lambda y: y in EST, 'Quitar')]:
        if b.startswith(pre) and vale(b[len(pre):]): return e
    if b.startswith('Desviar ') and nombra(b[8:]): return 'Desviar'
    if b.startswith('Ocultar ') and b[8:] in CATS: return 'Ocultar'
    if b.startswith('Quitar cooldown de ') and b[19:] in CATS: return 'Quitar cooldown'
    m = re.fullmatch('(Acumular|Ahorrar acciones|Daño adicional) ' + fm + ' de (.+)', x)
    if m and all(nombra(c) or c in TEC for c in re.split(r' \+ | y ', m[2])): return m[1]
    m = re.fullmatch('Sumar efectos( ' + fm + ')? de (.+)', x)
    if m and nombra(m[2]): return 'Sumar efectos'
def lista(x): return all(all(c in CATS or c in TEC for c in p.split(' + ')) for p in x.split(' y '))
def matiz(x):
    def uno(p):
        if p in MATIZ or re.fullmatch(r'\d+ vez por (turno|combate|misión)', p): return True
        m = re.fullmatch(r'\d+ vez por (.+)', p)
        if m: return m[1] in TEC or m[1] in EST
        if p.startswith('En lugar de '): return p[12:] in EFE
        return p.startswith('En ') and tec(p[3:])
    if x.startswith('Contra '): return lista(x[7:])
    return all(uno(p) for p in x.split(' + '))
veces = lambda x: x == 'Sin tope' or (x.split()[0].isdigit() and matiz(x))
P = {'¿Qué es?': cats, '¿Cómo afecta?': cats, '¿Cuánto dura?': cats, '¿Qué alcance tiene?': cats,
 '¿Cuántos metros?': lambda x: x == 'Ninguno' or num(re.sub(r', \d+ como poco$', '', x)), '¿Cuánto Chakra?': num, '¿Cuánto Chakra por turno?': num,
 '¿Cuánto tarda en prepararse?': lambda x: x == 'Nada' or re.fullmatch(r'\d+ segundos?', x), '¿Cuántas acciones?': num, '¿Qué nivel?': lambda x: x in ('Cero', 'Ninguno') or num(x), '¿Con qué técnica va?': lambda x: x == 'Ninguna' or lista(x),
 '¿Cómo va con ella?': lambda x: x in ('Ninguno', 'Además', 'En lugar de sus efectos'), '¿Qué pide?': lambda x: x == 'Nada' or all(map(cond, x.split(' + '))),
 '¿Cooldown?': lambda x: x in ('Ninguno', 'Lo dice el estado') or re.fullmatch(r'\d+ turnos?', x), '¿Cuántas veces?': veces}
# Preguntas que trae cada categoría (aprobadas por Ivan, 31-12-2026): solo las contesta quien la lleva
POR_CAT = {'Área': {'¿Desde dónde sale?': lambda x: x in ('Usuario', 'Objetivo', 'Donde cae', 'Usuario o delante'), '¿Cuánto cubre?': num},
 'Proyectil': {'¿Cuántos se lanzan?': lambda x: num(x) or x == '1 por arma'}, 'Trampa': {'¿Qué la hace saltar?': lambda x: x == 'Lo dice su objeto'},
 'Bukijutsu': {'¿Con qué arma?': lambda x: x in ('Ninguna', 'Cualquiera', 'Shurikens o Fūma Shuriken') or re.fullmatch('(Una|Una o varias) (empuñada|arrojada)s?( pequeña| mediana| grande)?', x),
  '¿Cuánta munición gasta?': lambda x: x in ('0', '1', '1 por arma')}}
P.update({q: f for d in POR_CAT.values() for q, f in d.items()})
# Lo que está propuesto y sin aprobar: se cuenta aparte. Al aprobarse, pasa a las listas de arriba.
PROP = getattr(MOD, 'PROPUESTAS', False)
def propuesta(q, x):
    """El número de la propuesta con la que se entiende, o None."""
    if not PROP: return None
    if x in ('Combinar sello e hilo', 'Ahorrar acciones [0] de Combinar sello e hilo'): return 8
    partes = x.split(' + ')
    if q in ('¿De qué?', '¿Con qué técnica va?'): return 6 if x == 'Esta rama' else None
    if q == '¿Cómo va con ella?': return 7 if x == 'Le da su forma' else None
    if q in ('¿Cuándo?', '¿Qué pide?'):
        nueva = lambda p: p in ('Con una sola arma', 'Con varias armas', 'Con una mano libre', 'Con el mismo Tamaño', 'Con más Tamaño', 'Al empezar el combate') or re.fullmatch('Con un arma (pequeña|mediana|grande)', p) or re.fullmatch('Con ' + fm + ' de (Fuerza|Destreza)', p)
        return 3 if all(p in CUANDO or cond(p) or nueva(p) for p in partes) else None
    if q in ('¿Con qué matiz?', '¿Cuántas veces?'):
        nuevo = lambda p: p in ('Única en el turno', 'Con manos libres', 'Sin mejoras', 'Igual que el primero', 'En el segundo siguiente', 'Solo de 1 acción', 'En Manejar armas', 'En Ocultar') or re.fullmatch('Por cada arma( de más| pequeña| mediana| grande)?', p) or (p.startswith('Salvo ') and (p[6:] in CATS or p[6:] in EFE))
        return 4 if all(matiz(p) or nuevo(p) for p in partes) else None
    if q == '¿Qué efecto?': return nuevo_efecto(x)[1]
def nuevo_efecto(x):
    """(efecto de la tabla o categorías que pide, propuesta)"""
    if x.endswith(' de Combinar sello e hilo'): return 'Ahorrar acciones', 8
    if re.fullmatch('[−+]' + fm + ' de Nivel', x): return 'Aumento de una estadística o atributo', 5
    if re.fullmatch(r'Cambiar Tamaño \[(\+\d|x\d|/\d)\]', x): return {'Apoyo', 'Buff'}, 5
    if re.fullmatch('Usar objetos ' + fm, x): return set(), 5
    return None, None
con_prop = {}
def falla(q, x, donde):
    n = propuesta(q, x)
    if n: con_prop.setdefault(n, []).append((donde, q, x))
    else: mal.append((donde, q, x))
COL = ['¿Cuándo?','¿De qué?','¿Qué efecto?','¿Con qué matiz?','¿Para qué sirve?','¿A quién?','¿Qué estado da?','¿Hasta cuándo?']
C = [cuando, lambda x: x == 'Esta' or tec(x) or x in EST or lista(x), efecto, matiz, lambda x: x == 'Ninguna' or cats(x), cats,
     lambda x: x == 'Ninguno' or all(e in EST for e in x.split(' o ')), lambda x: x in HASTA or (x.startswith('Mientras dure ') and x[13:].strip() in EST) or re.fullmatch(r'\d+ turnos?', x)]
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
        if pide != pone: mal.append((n, 'para qué sirve no cuadra', f'{f[2]}: {f[4]}, y la tabla dice {sorted(pide)}'))
        quien = {q for q in ('Usuario', 'Aliados', 'Enemigos') if q in EFE[e][1]}  # Comparativa no dice a quién
        if quien and not set(f[5].split(', ')) <= quien: mal.append((n, 'a quién no cuadra', f'{f[2]}: {f[5]}, y la tabla dice {sorted(quien)}'))
        da = EFE[e][3]
        for s in f[6].split(' o '):
            if (s == 'Ninguno') != (not da) or (s != 'Ninguno' and s not in da): mal.append((n, 'estado no cuadra', f'{f[2]}: {f[6]}, y la tabla dice {da}'))
for r, ts, ms in S:
    for x in ts:
        for q, v in x['preguntas'].items():
            tot += 1
            if not P[q](v): falla(q, v, x['nombre'])
        lleva = set(', '.join([x['preguntas']['¿Qué es?'], x['preguntas']['¿Qué alcance tiene?']]).split(', '))
        toca = {q for c in lleva for q in POR_CAT.get(c, {})}; tiene = {q for d in POR_CAT.values() for q in d} & set(x['preguntas'])
        if toca != tiene: mal.append((x['nombre'], 'preguntas de sus categorías', f'sobran {tiene - toca}, faltan {toca - tiene}'))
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
    vacias = {'¿Cuánto Chakra por turno?': '0', '¿Con qué técnica va?': 'Ninguna', '¿Cómo va con ella?': 'Ninguno', '¿Qué pide?': 'Nada', '¿Cuántas veces?': 'Sin tope', '¿Cuántos metros?': 'Ninguno'}
    for r, ts, ms in S:
        L += ['## ' + r, '']
        for x in ts:
            L += ['### ' + x['nombre'] + ' · ' + (x['id'] or 'Acción'), '', row(['Pregunta', 'Respuesta']), row(['---'] * 2)]
            L += [row([q, v]) for q, v in x['preguntas'].items() if vacias.get(q) != v and q != '¿Cómo afecta?'] + ['', row(COL), row(['---'] * 8)] + [row(f) for f in x['efectos']] + ['']
        if ms: L += ['### Mejoras de la ' + r, '', row(['¿Cuántas hay?', '¿Qué nivel?', '¿Cuánto Chakra?'] + COL), row(['---'] * 11)] + [row([*m[:3], *m[3]]) for m in ms] + ['']
    open(f'{D}/{sys.argv[1]}.md', 'w').write('\n'.join(L))
