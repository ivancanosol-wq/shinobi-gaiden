# Armas y herramientas para el motor (objetos.md y normas 15.1). Misma forma que taijutsu.py. Categoría Objeto y sus 5 preguntas aprobadas por Ivan (01-01-2027).
# Ninken, Marioneta Budō, Vasija Aburame y Kōketsu van con su clan; Bolsa Ninja y Porta Kunais solo traen otros objetos.
from taijutsu import t as _t
E, U, N, AB, X = 'Enemigos', 'Usuario', 'Ninguno', 'Apoyo, Buff', 'Esta'
UA = 'Usuario, Aliados'  # Lo de Área les llega a todos los de dentro: lo dice la categoría
# Con qué se usa: las técnicas de Bukijutsu de cada tipo y las acciones que mueven un arma
PUNO = 'Técnica + Taijutsu + Ataque + Brazos'
MANO = 'Técnica + Bukijutsu + Melee'
MANO3 = MANO + ' y Canalizar por el arma'
TIRO = 'Técnica + Bukijutsu + Proyectil y Desviar un arma y Tirar del hilo'
M, R, MR = 'Melee, Objetivo único', 'Rango, Proyectil', 'Melee, Rango, Objetivo único, Proyectil'
CLAVA, VUELVE, GASTA, NADA = 'Si se arroja, se clava', 'Si no da a nadie, vuelve', 'Se gasta', 'Nada'
def o(nombre, que, va, alcance, tam, trae, manos, pasa, efectos, suma='0', dura='Instantáneo', pide='Nada', veces='Sin tope', con='Brazos', **k):
    x = _t('', nombre, 'Objeto' + (', ' + que if que else ''), dura, alcance, '0', '0', 'Ninguno', va, 'Ninguno' if va == 'Ninguna' else 'Además', pide, 'Ninguno', veces, efectos, con=con)
    x['preguntas'].update({'¿Qué Tamaño tiene?': tam, '¿Cuántos trae?': trae, '¿Cuántas manos pide?': manos, '¿Cuántos metros suma?': suma, '¿Qué le pasa al usarlo?': pasa})
    if 'Proyectil' in alcance: x['preguntas']['¿Cuántos se lanzan?'] = '1'
    x['preguntas'].update(k.get('mas', {})); return x
def f(que, matiz='Ninguno', sirve='Apoyo', quien=U, estado=N, hasta='Al momento', cuando='Al lanzarla', de=X): return (cuando, de, que, matiz, sirve, quien, estado, hasta)
def sang(n, m='Ninguno', c='Al dar'): return f(f'Sangrado [{n}]', m, 'Ataque', E, 'Sangrando', 'Lo dice el estado', c)
def les(n, m='Ninguno', c='Al dar'): return f(f'Lesión [{n}]', m, 'Ataque', E, 'Lesionado', 'Lo dice el estado', c)
def dano(n, m='Ninguno', c='Al dar'): return f(f'−[{n}] de Vida', m, 'Ataque', E, cuando=c)
def sigilo(n, m='Ninguno', c='Al lanzarla'): return f(f'+[{n}] de Sigilo', m, AB, cuando=c)
A, AC = 'Arma, Ataque, Estado', 'Arma, Ataque, Corte, Estado'
ACTIVA = 'En Activar un objeto'
CON_SELLO = ' + Con un Sello explosivo unido'
SECCION = [
('Arrojadizas', [
 o('Boomerang de Madera',A+', Sigilo',TIRO,R,'1','1','1',VUELVE,[sigilo('MDESx1'),les('MDESx1')]),
 o('Chakram',AC,TIRO+' y '+PUNO,MR,'1','3','1',CLAVA,[sang('MDESx1'),les('MFUEx1')]),
 o('Fūma Shuriken',AC,MANO+' y '+TIRO,MR,'2','1','1',CLAVA,[sang('MDES+MFUE'),les('MFUEx2')]),
 o('Kunai',AC,MANO+' y '+TIRO,MR,'1','3','1',CLAVA,[sang('MDESx2'),les('MFUEx1'),les('MFUEx1','En Melee + Acumulable')]),
 o('Kunai Granada',AC+', Activable',MANO3+' y '+TIRO+' y Activar un objeto',MR+', Área, Círculo','3','1','1',CLAVA,[
  sang('MFUEx3','Solo una + Salvo Activar un objeto'),
  les('MFUEx3','Solo una + Salvo Activar un objeto'),
  sang('MFUEx3',ACTIVA),
  les('MFUEx3',ACTIVA,'Al dar'+CON_SELLO),
  f('Aumento de alcance [MFUEx1]','En Sello explosivo',AB,cuando='Al lanzarla'+CON_SELLO),
  f('Romper [Sangrado]',ACTIVA,'Ninguna',U,'Roto','El combate','Al acabar'),
  f('Romper [Todo]',ACTIVA,'Ninguna',U,'Roto','El combate','Al acabar'+CON_SELLO)],
  mas={'¿Desde dónde sale?':'Donde cae','¿Cuánto cubre?':'[MFUEx1]'}),
 o('Senbon',AC+', Sigilo',TIRO,R,'1','10','1',CLAVA,[sigilo('MDESx1','1 vez por Ataque Arrojadizo','Al lanzarla + Con Oculto'),les('MDESx1')]),
 o('Senbons Diminutas',AC,TIRO,R,'1','15','1',CLAVA,[f('Golpe sigiloso',sirve='Ataque',quien=E),les('MDESx1',c='Al dar limpio')]),
 o('Shuriken',AC,TIRO,R,'1','5','1',CLAVA,[sang('MDES+MFUE')]),
 o('Flecha',AC,TIRO,R,'1','10','1',CLAVA,[les('MFUEx1')],suma='[MDESx5]',pide='Tener Arco y Flechas')], []),
('Empuñadas', [
 o('Arco y Flechas','Arma',MANO+' y Bloqueo',M,'2','1','1',NADA,[f('Romper [Todo]',sirve='Ninguna',estado='Roto',hasta='El combate')]),
 o('Bō',A,MANO+' y '+PUNO,M,'2','1','2',NADA,[les('MFUEx2')],suma='[MDESx1]'),
 o('Espada Kunai',AC,MANO,M,'2','2','1',NADA,[sang('MDESx2'),les('MFUEx2')]),
 o('Espadas Kunai',AC,MANO3,M,'3','1','2',NADA,[sang('MDESx2'),sang('MDESx2','Acumulable'),les('MFUEx2'),les('MFUEx2','Acumulable')]),
 o('Cadenas de las Espadas Kunai','Arma',MANO+' y Combinar objetos',M,'1','1','1',NADA,[f('Unir Arma')],suma='[MDESx2]'),
 o('Hoz',AC,MANO,M,'1','1','1',NADA,[sang('MDESx2'),les('MFUEx2')]),
 o('Kanabō no Samehada',A,MANO3,M,'3','1','1',NADA,[dano('MFUEx3'),les('MFUEx3')],suma='[MDESx1]'),
 o('Katana',AC,MANO,M,'2','1','1',NADA,[sang('MFUE+2xMDES'),les('MDESx2')]),
 o('Nudillera Kunai',AC,PUNO,M,'1','1','1',NADA,[sang('MDESx2'),les('MFUEx2')]),
 o('Tantō',AC,MANO,M,'1','1','1',NADA,[sang('MDES+MFUE'),les('MDESx2')]),
 o('Ōishi no ha: una espada',AC,MANO,M,'2','2','1',NADA,[sang('MDESx3'),les('MFUEx2')]),
 o('Ōishi no ha',AC,MANO3,M,'3','1','2',NADA,[sang('MDESx3'),sang('MDESx3','Acumulable'),les('MFUEx2'),les('MFUEx2','Acumulable')]),
 o('Cadenas de Ōishi no ha','Arma',MANO+' y Combinar objetos',M,'1','1','1',NADA,[f('Unir Arma')],suma='[MDESx2]'),
 o('Kareriroru Tate','Arma, Defensa',MANO+' y Bloqueo',M,'1','1','0',NADA,[
  f('Resistencia [MFUEx1]','En Bloqueo + Acumulable','Defensa',U,cuando='Al defenderse'),
  f('Inmunidad a Arma','Salvo Área','Defensa, Buff',U,'Inmune',cuando='Al defenderse'),
  f('Inmunidad a Ninjutsu + Elemental','Salvo Área','Defensa, Buff',U,'Inmune',cuando='Al defenderse')])], []),
('Herramientas', [
 o('Sello explosivo','Herramienta, Activable, Ataque, Estado','Técnica + Bukijutsu + Proyectil y Combinar objetos y Combinar sello e hilo y Colocar un sello y Pegar un sello a un rival y Colocar una trampa y Activar un objeto','Rango, Área, Círculo','1','3','1',GASTA,[
  f('Encadenar Activar un objeto','Opcional + En Proyectil',cuando='Al dar'),
  f('−[CCKx0,75] de Vida',ACTIVA,'Ataque',E,cuando='Al dar'),
  f('Lesión [MCCKx1]',ACTIVA,'Ataque',E,'Lesionado','Lo dice el estado','Al dar'),
  f('Encadenar Sello explosivo',ACTIVA,cuando='Al dar')],mas={'¿Desde dónde sale?':'Donde cae','¿Cuánto cubre?':'[MCCKx1]','¿Qué la hace saltar?':'Un enemigo a su alcance'}),
 o('Hilo metálico','Herramienta, Apoyo, Sigilo, Buff, Estado, Suelo','Técnica + Bukijutsu + Proyectil y Combinar objetos y Combinar sello e hilo y Tirar del hilo y Colocar una trampa y Agarre','Rango, Línea','1','10','1',GASTA,[
  f('+[1] de Nivel','Hasta nivel 5',AB,de='Arma arrojada'),
  f('Aumento de alcance [MDESx5]','En Agarre',AB),
  f('Ocultar Hilo metálico',sirve='Apoyo, Sigilo, Buff'),
  sigilo('MINTx1','En Ocultar')],mas={'¿Qué la hace saltar?':'Cruzarlo'}),
 o('Bomba de humo','Herramienta, Terreno, Control, Debilitar, Sigilo, Buff, Estado','Lanzar una bomba de humo y Combinar objetos y Colocar una trampa','Rango, Área, Círculo','1','3','1',GASTA,[
  f('Humo o Niebla [10]',sirve='Terreno, Debilitar',quien=E,estado='Visión reducida',hasta='2 turnos',cuando='Al dar'),
  f('+[MINTx1] de Sigilo','En Sigilo',AB,UA,hasta='2 turnos',cuando='Mientras dure'),
  f('Comparativa [DESx1]',sirve='Ninguna',cuando='Al dar'),
  f('Inmovilización','Ninguno','Control',E,'Inmovilizado','2 segundos','Al ganar')],mas={'¿Desde dónde sale?':'Donde cae','¿Cuánto cubre?':'[MDESx2]','¿Qué la hace saltar?':'Pisarla'}),
 o('Botiquín','Herramienta, Apoyo, Curación, Buff','Usar el Botiquín',M,'2','5','1',GASTA,[
  f('Curación [MDESx2]','Solo una',sirve='Apoyo, Curación',quien=UA),
  f('Salud Curada [MDESx1]','Solo una',sirve='Apoyo, Curación',quien=UA),
  f('Recuperar Velocidad [MDESx1]','Solo una',quien=UA),
  f('Quitar Sangrando','Solo una',quien=UA)],pide='Sin Entablado + Sin un Ataque en camino'),
 o('Kit de Analgésicos','Herramienta, Apoyo, Buff, Estado','Usar analgésicos',M,'1','5','1',GASTA,[
  f('Recuperar una estadística [MINTx1]','A elegir',quien=UA),
  f('Infección [MINTx1]','Baja 1 por turno','Ninguna',UA,'Infectado','Lo dice el estado'),
  f('Recuperar una estadística [1]','Misma estadística',quien=UA,hasta='Mientras dure Infectado',cuando='Al recibir Recuperar Chakra')],pide='Sin Entablado + Sin un Ataque en camino'),
 o('Píldora soldado','Herramienta, Apoyo, Curación','Tomar una píldora','Usuario','0','5','1',GASTA,[
  f('Recuperar Chakra [4 x Tenketsu]','Solo una'),
  f('Curación [1]','Solo una',sirve='Apoyo, Curación')],mas={'¿Cuántas acciones?':'1'}),
 o('Kit de Trampas','Herramienta, Apoyo, Sigilo, Buff, Ataque','Colocar una trampa y Ataque Arrojadizo','Usuario','3','5','1',GASTA,[
  f('Permitir Bukijutsu','Salvo Especialidad'),
  sigilo('MINTx1','En Ocultar'),
  f('Golpe sigiloso','Opcional + 1 vez por Kit de Trampas',sirve='Ataque',quien=E,de='Ataque Arrojadizo'),
  sigilo('MINTx1','En Golpe sigiloso'),
  f('Romper [Sigilo]','En Golpe sigiloso','Ninguna',U,'Roto','Siempre','Al acabar')],mas={'¿Qué la hace saltar?':'Pisarla'}),
 o('Tetsubishi','Herramienta, Trampa, Ataque, Terreno, Daño por Turno, Estado, Suelo, Corte','Colocar una trampa','Rango, Área, Círculo','1','3','1',GASTA,[
  f('Pegar Tetsubishi',sirve='Ataque',quien=E,cuando='Cada turno'),
  les('MINTx1','Por cada Tetsubishi encima','Cada turno')],mas={'¿Desde dónde sale?':'Donde cae','¿Cuánto cubre?':'[MDESx1]','¿Qué la hace saltar?':'Pisarla'}),
 o('Manta de Camuflaje','Herramienta, Sigilo, Buff, Estado','Ocultarse','Usuario','2','1','0',NADA,[
  sigilo('MINT+MDES','En Sigilo'),
  f('Renunciar a Movimiento',sirve='Ninguna',hasta='Mientras dure',cuando='Mientras dure'),
  f('Renunciar a Ataque',sirve='Ninguna',hasta='Mientras dure',cuando='Mientras dure')],dura='Mantenido')], []),
('Otros', [
 o('Bandana Ninja','Defensa','Bloqueo','Usuario','0','1','0',NADA,[
  f('Permitir Bloqueo','Contra Arma'),
  f('Resistencia [MDESx1]','En Bloqueo + Acumulable','Defensa',cuando='Al defenderse')],veces='1 vez por combate',con='Nada')], []),
]
