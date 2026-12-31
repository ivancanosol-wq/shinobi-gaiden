# Acciones para el motor (normas 14.6). Misma forma que taijutsu.py. Categorías aprobadas por Ivan (31-12-2026, 19:54).
from taijutsu import t as _t
import taijutsu, defensivo, resistencia
E, U, N, AB, X = 'Enemigos', 'Usuario', 'Ninguno', 'Apoyo, Buff', 'Esta'
UA = 'Usuario, Aliados'
def a(nombre, que, efectos, acc='1', pide='Nada', dura='Instantáneo', alcance='Usuario', chakra='0', con='Nada', afecta='Físico', mov=None, metros='Ninguno', arma=None, mun='0', veces='Sin tope', **k):
    x = _t('', nombre, 'Acción' + (', ' + que if que else ''), dura, alcance, chakra, acc, 'Ninguno', 'Ninguna', 'Ninguno', pide, 'Ninguno', veces, efectos, con=con, metros=metros)
    x['preguntas']['¿Cómo afecta?'] = afecta
    if mov: x['preguntas']['¿Cuánto movimiento gasta?'] = mov
    if 'Bukijutsu' in que: x['preguntas'].update({'¿Con qué arma?': arma or 'Ninguna', '¿Cuánta munición gasta?': mun})
    x['preguntas'].update(k.get('mas', {})); return x
def f(que, matiz='Ninguno', sirve='Apoyo', quien=U, estado=N, hasta='Al momento', cuando='Al lanzarla', de=X): return (cuando, de, que, matiz, sirve, quien, estado, hasta)
HB, M1 = 'Herramienta, Bukijutsu', 'Melee, Objetivo único'
OBJ = f('Sumar efectos de Herramienta')
USA = f('Usar objetos [1]', sirve='Ninguna')
RASTRO = lambda n: f('Rastrear'+n, sirve='Visión', quien=E, estado='Rastreado', hasta='Lo dice el estado')
YA = {x['nombre']: x for m in (taijutsu, defensivo, resistencia) for _, ts, _ in m.SECCION for x in ts if not x['id']}
def ya(n): return YA[n]
SECCION = [
('Moverse', [
 a('Moverse','Movimiento',[f('Avanzar [Velocidad/2]',sirve='Movimiento')],acc='0',mov='1 por segundo'),
 a('Levantarse','Apoyo',[f('Quitar Derribado')],acc='0',mov='1',pide='Con Derribado'),
 a('Agarrarse a la pared','Apoyo',[f('Quitar Cayendo')],acc='0',mov='1',pide='Con Cayendo + Con una pared a 2 metros',con='Brazos'),
 a('Huir','Movimiento',[
  f('Comparativa [Velocidad]',sirve='Ninguna',cuando='Al acabar'),
  f('Escapar',sirve='Movimiento',cuando='Al ganar'),
  f('Escapar',sirve='Movimiento',cuando='Al acabar + Con Oculto')])], []),
('Verse y esconderse', [
 a('Ocultarse','Sigilo, Buff, Estado',[f('Sigilo',sirve='Sigilo, Buff',hasta='Lo dice el estado')]),
 a('Buscar','Visión',[f('Buscar',sirve='Visión',quien=E)],alcance='Rango, Objetivo único'),
 a('Rastrear','Visión, Estado',[RASTRO('')],alcance='Rango, Objetivo único',pide='Con Ninken + Tener Yoshi No Ko'),
 a('Marcar','Visión, Estado',[RASTRO(' [MDESx1]')],alcance='Rango, Objetivo único',pide='Con Ninken + Tener Shuryō Mark')], []),
('Golpear', [
 a('Mordisco del Ninken','Ataque, Taijutsu, Corte, Estado',[
  f('−[FUE/2] de Vida',sirve='Ataque',quien=E,cuando='Al dar'),
  f('Sangrado [MDESx1 de su dueño]',sirve='Ataque',quien=E,estado='Sangrando',hasta='Lo dice el estado',cuando='Al dar')],chakra='5',alcance=M1,metros='2',pide='Con Ninken'),
 ya('Cortar un jutsu'), ya('Llevar al agarrado'), ya('Tirar al agarrado')], []),
('Chakra', [
 a('Concentrarse','Apoyo, Buff, Estado',[f('Concentrarse',sirve=AB,estado='Concentrado',hasta='Lo dice el estado'),
  f('Recuperar Chakra [4 x Tenketsu]','1 vez por turno'),f('Recuperar Chakra [2 x Tenketsu]','Acumulable',cuando='Mientras dure')],acc='1 por segundo',dura='Concentración',afecta='Chakra'),
 a('Regenerar Chakra','Apoyo',[f('Recuperar Chakra [4 x Tenketsu]'),f('Renunciar a Defensa','En el mismo segundo',sirve='Ninguna')],afecta='Chakra',veces='1 vez por turno'),
 a('Meditar','Senjutsu, Apoyo',[f('Chakra natural [1]')],acc='3',dura='Concentración',afecta='Chakra'),
 a('Dejar una técnica','Apoyo',[f('Acabar Mantenido','A elegir')],acc='0',afecta='Chakra',pide='Con una técnica en marcha'),
 ya('Reforzar el Choque')], []),
('Librarse', [
 ya('Liberarse'),
 a('Quitarse algo de encima','Apoyo',[f('Recoger Sello explosivo','A elegir'),f('Recoger Tetsubishi','A elegir')],pide='Con un objeto encima',con='Brazos'),
 a('Limpiarse','Apoyo',[f('Quitar Corroído')],acc='0',pide='Con Corroído + Con agua a 2 metros')], []),
('Armas', [
 a('Empuñar un arma','Apoyo',[f('Quitar Desarmada')],acc='0',pide='Con Desarmada',con='Brazos'),
 a('Volver a empuñar','Apoyo',[f('Quitar Desarmada')],pide='Con Desarmada',con='Brazos'),
 a('Guardar un arma','Apoyo',[f('Quitar Empuñada')],acc='0',pide='Con Empuñada',con='Brazos'),
 a('Recoger un arma','Apoyo',[f('Recoger Arma')],alcance='Melee',metros='2',pide='Con un arma a 2 metros',con='Brazos')], []),
('Herramientas', [
 a('Combinar objetos',HB+', Apoyo',[f('Unir Herramienta')],con='Brazos',mun='1'),
 a('Combinar sello e hilo',HB+', Apoyo',[f('Unir Sello explosivo'),f('Unir Hilo metálico')],acc='3',con='Brazos',mun='1 por objeto'),
 a('Colocar un sello',HB+', Apoyo',[f('Colocar Sello explosivo')],alcance='Melee',metros='2',con='Brazos',mun='1'),
 a('Pegar un sello a un rival',HB+', Ataque',[f('Pegar Sello explosivo',sirve='Ataque',quien=E,cuando='Al dar')],alcance=M1,metros='2',con='Brazos',mun='1'),
 a('Detonar un sello',HB+', Ataque, Estado',[OBJ],alcance='Rango, Área, Círculo',pide='Con un objeto colocado',mas={'¿Desde dónde sale?':'Objetivo','¿Cuánto cubre?':'[MCCKx1]'}),
 a('Tirar del hilo','Bukijutsu, Ataque',[f('Sumar efectos de Arma arrojada',cuando='Al dar'),f('Recoger Arma')],alcance='Rango, Línea',metros='[MDESx5]',pide='Con un objeto colocado',con='Brazos',arma='Una arrojada'),
 a('Soltar el hilo',HB+', Apoyo',[f('Colocar Hilo metálico')],acc='0',con='Brazos',pide='Con un objeto unido'),
 a('Coger el hilo',HB+', Apoyo',[f('Recoger Hilo metálico')],acc='0',con='Brazos',metros='2',pide='Con un objeto colocado'),
 a('Lanzar una bomba de humo',HB+', Terreno, Control, Debilitar, Estado',[USA,OBJ],alcance='Rango, Área, Círculo',con='Brazos',mun='1',mas={'¿Desde dónde sale?':'Donde cae','¿Cuánto cubre?':'[MDESx2]'}),
 a('Colocar una trampa','Trampa, '+HB+', Apoyo',[f('Colocar Trampa')],acc='3',con='Brazos',mun='1',mas={'¿Qué la hace saltar?':'Lo dice su objeto'}),
 a('Usar el Botiquín',HB+', Apoyo, Curación, Buff',[USA,OBJ],acc='3',alcance=M1,metros='2',con='Brazos',mun='1'),
 a('Usar analgésicos',HB+', Apoyo, Buff',[USA,OBJ],acc='3',alcance=M1,metros='2',con='Brazos',mun='1'),
 a('Tomar una píldora','Herramienta, Apoyo',[USA,OBJ],acc='[la que diga la píldora]')], []),
('Invocar', [
 a('Invocar','Invocación, Creación',[f('Invocar',sirve='Creación',estado='Invocado o Jefe invocado',hasta='Lo dice el estado')],con='Sellos',chakra='[el de la técnica]')], []),
]
OBJETO = '(Herramienta|Arma|Trampa|Sello explosivo|Hilo metálico|Tetsubishi)'
# Sin aprobar: 1, efectos para manejar objetos; 2, Escapar; 3, Acabar; 4, Renunciar a; 5, condiciones con cosas del mapa.
NUEVOS = {'Recoger': {'Apoyo'}, 'Unir': {'Apoyo'}, 'Colocar': {'Apoyo'}, 'Pegar': {'Ataque'}, 'Escapar': {'Movimiento'}, 'Acabar': {'Apoyo'}, 'Renunciar a': set()}
PROPUESTAS = [(1,'¿Qué efecto?',f'(Recoger|Unir|Colocar|Pegar) {OBJETO}'),(2,'¿Qué efecto?','Escapar'),(3,'¿Qué efecto?','Acabar Mantenido'),(4,'¿Qué efecto?','Renunciar a Defensa'),
 (5,'¿Qué pide?','(Con \\w+ \\+ )?Con (una pared|agua|un arma) a 2 metros'),(5,'¿Qué pide?','Con un objeto (encima|colocado|unido)|Con una técnica en marcha')]
