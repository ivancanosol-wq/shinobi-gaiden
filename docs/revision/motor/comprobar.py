"""Lee una sección como lo haría el motor: cada respuesta tiene que salir entera de las listas.
Uso: python3 comprobar.py taijutsu  ->  errores, o el .json y el .md de la sección."""
import re, sys, json, os, importlib
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
S = importlib.import_module(sys.argv[1]).SECCION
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
TEC = {t['nombre'] for _, ts, _ in S for t in ts} | {'Esquiva', 'Bloqueo'}
CUERPO = {'Vida','Chakra','Fuerza','Destreza','Inteligencia','Control de Chakra','Velocidad','Salud','Sigilo'}
fm = r'\[[^\[\]]+\]'
num = lambda x: re.fullmatch(r'\d+', x) or re.fullmatch(fm, x)
tec = lambda x: re.sub(' encadenado$', '', x) in TEC
cats = lambda x: all(c in CATS for c in x.split(', '))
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
    for pre, vale, e in [('Encadenar ', tec, 'Encadenar'), ('Permitir ', tec, 'Permitir'), ('Quitar cooldown de ', tec, 'Quitar cooldown'),
                         ('Sumar efectos de ', lambda y: y in EFE, 'Sumar efectos'), ('Quitar ', lambda y: y in EST, 'Quitar')]:
        if b.startswith(pre) and vale(b[len(pre):]): return e
    m = re.fullmatch('(Acumular|Ahorrar acciones) ' + fm + ' de (.+)', x)
    if m and all(c in CATS or c in TEC for c in m[2].split(' + ')): return m[1]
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
 '¿Cuántas acciones?': num, '¿Qué nivel?': lambda x: x in ('Cero', 'Ninguno') or num(x), '¿Con qué técnica va?': lambda x: x == 'Ninguna' or all(tec(p) for p in x.split(' y ')),
 '¿Cómo va con ella?': lambda x: x in ('Ninguno', 'Además', 'En lugar de sus efectos'), '¿Qué pide?': lambda x: x == 'Nada' or all(map(cond, x.split(' + '))),
 '¿Cooldown?': lambda x: x in ('Ninguno', 'Lo dice el estado') or re.fullmatch(r'\d+ turnos?', x), '¿Cuántas veces?': veces}
COL = ['¿Cuándo?','¿De qué?','¿Qué efecto?','¿Con qué matiz?','¿Para qué sirve?','¿A quién?','¿Qué estado da?','¿Hasta cuándo?']
C = [cuando, lambda x: x == 'Esta' or tec(x) or x in EST, efecto, matiz, lambda x: x == 'Ninguna' or cats(x), cats,
     lambda x: x == 'Ninguno' or all(e in EST for e in x.split(' o ')), lambda x: x in HASTA or (x.startswith('Mientras dure ') and x[13:].strip() in EST) or re.fullmatch(r'\d+ turnos?', x)]
tot, mal = 0, []
def fila(n, f):
    global tot
    for q, ok, x in zip(COL, C, f):
        tot += 1
        if not ok(x): mal.append((n, q, x))
    e = efecto(f[2])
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
            if not P[q](v): mal.append((x['nombre'], q, v))
        for f in x['efectos']: fila(x['nombre'], f)
    for m in ms: fila('Mejora ' + r, m[3]); tot += 3
print(f'{tot} respuestas, {tot - len(mal)} entendidas'); [print('  ', *m, sep=' | ') for m in mal]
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
