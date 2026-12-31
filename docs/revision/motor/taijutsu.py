# Taijutsu de academia para el motor. Cada fila de efecto: cuándo, de qué, efecto, matiz, para qué, a quién, estado, hasta cuándo.
E, U, N = 'Enemigos', 'Usuario', 'Ninguno'
AB = 'Apoyo, Buff'
def t(id, nombre, que, dura, alcance, chakra, acciones, nivel, va, como, pide, cooldown, veces, efectos, porTurno='0', metros='Ninguno', con='Nada', donde='Donde sea'):
    return dict(id=id, nombre=nombre, preguntas={
        '¿Qué es?': que + (', Requisito' if pide != 'Nada' else ''), '¿Cómo afecta?': 'Físico', '¿Cuánto dura?': dura, '¿Qué alcance tiene?': alcance, '¿Cuántos metros?': metros, '¿Con qué se hace?': con, '¿Dónde da?': donde,
        '¿Cuánto Chakra?': chakra, '¿Cuánto Chakra por turno?': porTurno, '¿Cuánto tarda en prepararse?': 'Nada', '¿Cuántas acciones?': acciones, '¿Qué nivel?': nivel,
        '¿Con qué técnica va?': va, '¿Cómo va con ella?': como, '¿Qué pide?': pide, '¿Cooldown?': cooldown, '¿Cuántas veces?': veces}, efectos=efectos)
TB, TR, TE, AC = 'Técnica, Taijutsu, Base', 'Técnica, Taijutsu, Rama', 'Técnica, Taijutsu, Especialidad', 'Acción, Taijutsu'
M1 = 'Melee, Objetivo único'
X = 'Esta'
def mej(lista): return lista
SECCION = [
('Base', [
 t('TAIJ101B','Entablar Taijutsu',TB,'Pasiva',M1,'0','0','Cero','Ninguna','Ninguno','Nada','Lo dice el estado','Sin tope',[
  ('Al cruzarse',X,'Avanzar [Velocidad/2]','Ninguno','Movimiento',U,N,'Al momento'),
  ('Al cruzarse',X,'Entablar','Ninguno','Ninguna',U+', '+E,'Entablado','Lo dice el estado')],metros='[Velocidad/2], 2 como poco')], []),
('Rama 1', [
 t('TAIJ001R','Golpe Rápido',TR,'Instantáneo',M1,'5','1','Cero','Ninguna','Ninguno','Nada','1 turno','Sin tope',[
  ('Al dar',X,'−[FUE/2] de Vida','Ninguno','Ataque',E,N,'Al momento')],metros='2', con='Brazos y Piernas'),
 t('','Cortar un jutsu',AC,'Instantáneo',M1,'0','0','Ninguno','Golpe Rápido','Además','Sin Entablado','Ninguno','Sin tope',[
  ('En respuesta + Al dar','Golpe Rápido','Interrumpir','Contra Ninjutsu + Rango y Genjutsu + Rango','Control',E,N,'Al momento')],metros='2'),
 t('TAIJ101E','Uke Nagashi',TE,'Instantáneo',M1,'0','0','Cero','Rama','Además','Con Entablado','Ninguno','Sin tope',[
  ('En respuesta',X,'Permitir Esquiva','Ninguno','Apoyo',U,N,'Al momento'),
  ('En respuesta',X,'Permitir Bloqueo','Contra Golpe Rápido y Golpe Fuerte','Apoyo',U,N,'Al momento'),
  ('Al defenderse',X,'Encadenar Golpe Rápido [1]','Ninguno','Apoyo',U,N,'Al momento'),
  ('Al defenderse',X,'+[MDESx1] a su comparativa','En Golpe Rápido encadenado',AB,U,N,'Siguiente comparativa')],metros='2'),
 t('TAIJ102E','Kensei No Mōi',TE,'Instantáneo','Usuario','0','0','1','Rama','En lugar de sus efectos','Con un rival a 2 metros','Ninguno','Sin tope',[
  ('Al lanzarla + Sin Entablado',X,'Quitar cooldown de Golpe Rápido','Ninguno','Apoyo',U,N,'Al momento'),
  ('Al lanzarla + Sin Entablado',X,'Sumar efectos de Golpe sigiloso','En la siguiente acción','Apoyo',U,N,'Este turno'),
  ('Al ganar + Con Entablado','Rama','Sumar efectos de Golpe sigiloso','En la siguiente acción','Apoyo',U,N,'Este turno'),
  ('Al ganar + Con Entablado','Rama','Quitar Entablado','Opcional','Apoyo',U,N,'Al momento')]),
 t('TAIJ103E','Rensoku Dageki',TE,'Instantáneo',M1,'0','0','Cero','Rama','Además','Sin Entablado','Ninguno','Sin tope',[
  ('Al dar','Rama','Encadenar Golpe Rápido [MDESx1]','Opcional + Solo mejoras','Apoyo',U,N,'Al momento'),
  ('Al dar','Golpe Rápido encadenado','Empuje [MFUEx1]','Ninguno','Ataque',E,N,'Al momento'),
  ('Al dar','Golpe Rápido encadenado','Avanzar [MFUEx1]','Ninguno','Movimiento',U,N,'Al momento')],metros='2')],
 [('1','Cero','10',('Al dar','Rama','−[MDESx1] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('1','1','15',('Al dar','Rama','−[MDESx2] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('1','1','20',('Al dar','Rama','−[MDESx3] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('3','1','15',('Al cruzarse + Con Entablado','Rama','+[1] a su comparativa','Ninguno',AB,U,N,'Al momento'))]),
('Rama 2', [
 t('TAIJ002R','Golpe Fuerte',TR,'Instantáneo',M1,'15','1','1','Ninguna','Ninguno','Nada','1 turno','Sin tope',[
  ('Al dar',X,'−[FUEx1] de Vida','Ninguno','Ataque',E,N,'Al momento'),
  ('Al dar limpio + Sin Entablado',X,'Sumar efectos de Golpe sigiloso','En el siguiente Ataque + Mismo objetivo','Apoyo',U,N,'Final del turno siguiente')],metros='2', con='Brazos y Piernas'),
 t('TAIJ201E','Zutsū Uchi',TE,'Instantáneo',M1,'15','0','1','Rama','Además','Sin Entablado','Ninguno','Sin tope',[
  ('Al dar limpio','Rama','Mareo [MFUEx1]','Ninguno','Debilitar',E,'Mareado','El combate')],metros='2', donde='Cabeza'),
 t('TAIJ202E','Ichi-Ni',TE,'Instantáneo',M1,'0','0','Cero','Golpe Rápido','Además','Con Entablado','Ninguno','Sin tope',[
  ('Al ganar','Golpe Rápido','Encadenar Golpe Fuerte [1]','Sin comparativa','Apoyo',U,N,'Al momento'),
  ('Al ganar','Golpe Rápido','Sumar efectos de Golpe sigiloso','En Golpe Fuerte encadenado','Apoyo',U,N,'Al momento'),
  ('Al dar','Golpe Fuerte encadenado','Quitar Entablado','Ninguno','Apoyo',U,N,'Al momento')],metros='2'),
 t('TAIJ203E','Kansetsu Uchi',TE,'Pasiva',M1,'0','0','Cero','Ninguna','Ninguno','Con Entablado','Ninguno','Sin tope',[
  ('Al dar limpio + Con ventaja','Rama','Lesión [MFUEx1]','Ninguno','Ataque',E,'Lesionado','Lo dice el estado')],metros='2')],
 [('1','Cero','10',('Al dar','Rama','−[MFUEx1] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('1','1','15',('Al dar','Rama','−[MFUEx2] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('1','1','20',('Al dar','Rama','−[MFUEx3] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('3','1','15',('Al cruzarse + Con Entablado','Rama','+[1] a su comparativa','Ninguno',AB,U,N,'Al momento'))]),
('Rama 3', [
 t('TAIJ003R','Agarre',TR,'Mantenido',M1,'35','1','1','Ninguna','Ninguno','Nada','1 turno','Sin tope',[
  ('Al lanzarla + Sin Entablado',X,'Comparativa [FUEx1]','Ninguno','Ninguna',E,N,'Al momento'),
  ('Al ganar + Sin Entablado',X,'Inmovilización','Ninguno','Control',E,'Inmovilizado','Mientras dure'),
  ('Mientras dure + Sin Entablado',X,'Permitir Golpe Rápido','Mismo objetivo','Apoyo',U,N,'Mientras dure')],porTurno='25',metros='2', con='Brazos'),
 t('','Llevar al agarrado',AC,'Instantáneo',M1,'0','0','Ninguno','Agarre','Además','Sin Entablado + Con un rival Inmovilizado','Ninguno','Sin tope',[
  ('Al lanzarla',X,'Llevar consigo','Mismo objetivo','Control',E,N,'Al momento')],metros='2'),
 t('','Tirar al agarrado',AC,'Instantáneo',M1,'0','0','Ninguno','Agarre y Golpe Fuerte','Además','Sin Entablado + Con un rival Inmovilizado','Ninguno','Sin tope',[
  ('Al dar','Golpe Fuerte','Derribar','Mismo objetivo','Ataque',E,'Derribado','Lo dice el estado'),
  ('Al dar','Golpe Fuerte','Quitar Inmovilizado','Mismo objetivo','Apoyo',E,N,'Al momento')],metros='2'),
 t('TAIJ301E','Sekkō Inyō',TE,'Instantáneo','Usuario','0','0','Cero','Rama','Además','Con Entablado','Ninguno','Sin tope',[
  ('Al ganar','Rama','Acumular [1] de Sellos','Opcional + En lugar de Ventaja en comparativa','Apoyo',U,N,'Mientras dure Entablado'),
  ('Al acabar + Con [7-MDES] de Sellos','Entablado','Ahorrar acciones [0] de Técnica + Sellos','1 vez por Entablado','Apoyo',U,N,'Final del turno siguiente')]),
 t('TAIJ302E','Kansetsu Dageki',TE,'Pasiva',M1,'0','0','Cero','Ninguna','Ninguno','Nada','Ninguno','Sin tope',[
  ('Al ganar + Sin Entablado','Rama','−[FUE/2] de Vida','Ninguno','Ataque',E,N,'Al momento'),
  ('Cada turno + Sin Entablado','Rama','−[FUE/2] de Vida','Ninguno','Ataque',E,N,'Al momento'),
  ('Cada turno + Sin Entablado','Rama','Lesión [MFUEx1]','Opcional + En lugar de Daño + Acumulable','Ataque',E,'Lesionado','Lo dice el estado'),
  ('Cada turno + Sin Entablado + Con [más de 35] de Lesión','Rama','Extremidad incapacitada','A elegir','Debilitar',E,'Brazo inútil o Pierna inútil','La misión'),
  ('Al ganar + Con Entablado + Con ventaja','Rama','Lesión [MFUEx1]','Opcional + En lugar de Ventaja en comparativa','Ataque',E,'Lesionado','Lo dice el estado')],metros='2'),
 t('TAIJ303E','Kōsoku Shime',TE,'Instantáneo',M1,'15','0','1','Rama','Además','Sin Entablado','Ninguno','1 vez por turno',[
  ('Mientras dure','Rama','Lesión [MFUEx1]','Mismo objetivo','Ataque',E,'Lesionado','Lo dice el estado')],metros='2'),
 t('TAIJ303P','Kōsoku Shime: aguantar',TE,'Pasiva',M1,'0','0','1','Ninguna','Ninguno','Tener Kōsoku Shime + Sin Entablado','Ninguno','1 vez por Agarre',[
  ('Al librarse el rival','Rama','Inmovilización','Sin reintento','Control',E,'Inmovilizado','1 turno')],metros='2')],
 [('1','Cero','5',('Al lanzarla','Rama','+[MDESx1] de Fuerza','Ninguno',AB,U,N,'Al momento')),
  ('1','1','15',('Al lanzarla','Rama','+[MDESx2] de Fuerza','Ninguno',AB,U,N,'Al momento')),
  ('1','2','25',('Al lanzarla','Rama','+[MDESx3] de Fuerza','Ninguno',AB,U,N,'Al momento')),
  ('3','1','15',('Al cruzarse + Con Entablado','Rama','+[1] a su comparativa','Ninguno',AB,U,N,'Al momento'))]),
]
