# Defensivo de academia para el motor. Misma forma que taijutsu.py. Categorías aprobadas por Ivan (31-12-2026);
# lo que aún no está en las listas lo cuenta aparte comprobar.py con PROPUESTAS (número -> cómo se reconoce).
from taijutsu import t as _t
E, U, N, AB, X = 'Enemigos', 'Usuario', 'Ninguno', 'Apoyo, Buff', 'Esta'
MOV = '¿Cuánto movimiento?'
def d(*a, afecta='Físico', mov='0', **k):
    r = _t(*a, **k); r['preguntas']['¿Cómo afecta?'] = afecta
    if mov != '0': r['preguntas'][MOV] = mov
    return r
# (propuesta, casilla o None, expresión regular)
PROPUESTAS = [
 (1, MOV, r'1 por segundo'), (1, '¿Cuántas acciones?', r'1 por segundo'),
 (2, '¿Qué efecto?', r'Gastar \[.+\] de Esquiva'),
 (2, '¿Con qué matiz?', 'En lugar de Gastar'),
 (3, '¿Con qué matiz?', r'(.+ \+ )?Contra (nivel 0|Golpe sigiloso)'),
 (4, '¿Qué efecto?', r'Aumento de duración \[.+\]'),
 (5, '¿Qué efecto?', r'Dejar pasar \[.+\]'),
 (6, '¿Cuándo?', r'Al perder'), (6, '¿Con qué matiz?', r'Solo mejoras \+ Misma técnica \+ Salvo Aliados'),
 (7, '¿Qué efecto?', r'Daño adicional \[.+\] de Primer elemento|Sumar efectos de Técnica vencida'), (7, '¿Con qué matiz?', 'Contra Primer elemento'),
 (8, '¿Cuándo?', r'Al defenderse \+ Sin un rival a 10 metros'), (8, '¿Con qué matiz?', r'Mismo objetivo \+ En el mismo segundo'),
]
# Para qué sirve cada efecto propuesto
NUEVOS = {'Gastar': set(), 'Aumento de duración': {'Apoyo', 'Buff'}, 'Dejar pasar': set(), 'Daño adicional': {'Apoyo', 'Buff'}, 'Sumar efectos': {'Apoyo'}}
TB, TR, TE = [f'Técnica, Taijutsu, {p}' for p in ('Base', 'Rama', 'Especialidad')]
NR, NE = 'Técnica, Ninjutsu, Rama', 'Técnica, Ninjutsu, Especialidad'
sin = ('Ninguna', 'Ninguno')
SUYO = 'En lugar de sus efectos'
SECCION = [
('Base', [
 d('DEFE101B','Postura Defensiva',TB,'Instantáneo','Usuario','35','1','1',*sin,'Nada','1 turno','Sin tope',[
  ('Al lanzarla',X,'Postura Defensiva','Ninguno','Defensa, Buff',U,'En Postura Defensiva','Este turno'),
  ('Al lanzarla',X,'Quitar cooldown de Esquiva','Ninguno','Apoyo',U,N,'Al momento'),
  ('Al lanzarla',X,'Quitar cooldown de Bloqueo','Ninguno','Apoyo',U,N,'Al momento'),
  ('Al lanzarla',X,'Quitar cooldown de Choque','Ninguno','Apoyo',U,N,'Al momento'),
  ('En respuesta',X,'+[MDESx1] de Sigilo','Contra Golpe sigiloso',AB,U,N,'Este turno'),
  ('Al lanzarla',X,'Ocultar Postura Defensiva','Opcional','Apoyo, Sigilo, Buff',U,N,'Este turno')])], []),
('Rama 1', [
 d('DEFE001R','Esquiva',TR,'Instantáneo','Usuario','20','0','1',*sin,'Nada','1 turno','Sin tope',[
  ('Al lanzarla',X,'Acumular [MDES+MINT] de Esquiva','Ninguno','Apoyo',U,N,'Este turno'),
  ('En respuesta',X,'Esquivar [nivel 1]','Ninguno','Defensa',U,N,'Al momento'),
  ('En respuesta',X,'Gastar [nivel que esquiva] de Esquiva','Ninguno','Ninguna',U,N,'Al momento'),
  ('En respuesta',X,'Gastar [1] de Esquiva','En lugar de Gastar + Contra nivel 0','Ninguna',U,N,'Al momento'),
  ('En respuesta',X,'Avanzar [1 como poco]','Contra Objetivo único y Proyectil','Movimiento',U,N,'Al momento'),
  ('En respuesta',X,'Avanzar [hasta salir]','Contra Área','Movimiento',U,N,'Al momento')],mov='1 por segundo'),
 d('DEFE101E','Kawarimi No Jutsu',TE,'Instantáneo','Usuario','0','0','Cero','Rama','Además','Con En Postura Defensiva','Ninguno','Sin tope',[
  ('En respuesta','Rama','Esquivar [nivel MINTx1]','En lugar de Esquivar','Defensa',U,N,'Al momento'),
  ('En respuesta','Rama','Gastar [nivel del ataque, o el de la Esquiva si es mayor] de Esquiva','En lugar de Gastar','Ninguna',U,N,'Al momento'),
  ('En respuesta','Rama','Reaparecer [Velocidad/2]','En lugar de Avanzar','Movimiento',U,N,'Al momento'),
  ('En respuesta + Con Cayendo','Rama','Permitir Esquiva','Ninguno','Apoyo',U,N,'Al momento'),
  ('En respuesta + Con Volando','Rama','Permitir Esquiva','Ninguno','Apoyo',U,N,'Al momento'),
  ('Al defenderse + Sin un rival a 10 metros','Rama','Sigilo','Sin comparativa','Sigilo, Buff',U,N,'Final del turno siguiente'),
  ('Al defenderse + Con Oculto','Rama','Sumar efectos de Golpe sigiloso','En la siguiente acción','Apoyo',U,N,'Final del turno siguiente')],mov='1 por segundo'),
 d('DEFE102E','Mugen Hanshoku',TE,'Pasiva','Usuario','0','0','Cero',*sin,'Nada','Ninguno','Sin tope',[
  ('Siempre','Rama','Aumento de duración [1 turno]','Ninguno',AB,U,N,'Siempre'),
  ('En respuesta','Rama','Permitir Esquiva','Contra Golpe sigiloso','Apoyo',U,N,'Al momento'),
  ('En respuesta','Rama','Gastar [diferencia entre las dos tiradas de Sigilo] de Esquiva','Contra Golpe sigiloso','Ninguna',U,N,'El combate')]),
 d('DEFE103E','Kawamawari',TE,'Instantáneo','Usuario','0','0','Cero','Rama','Además','Nada','Ninguno','Sin tope',[
  ('En respuesta','Rama','Avanzar [0]','En lugar de Avanzar + Salvo Área','Movimiento',U,N,'Al momento'),
  ('En respuesta + Con Cayendo','Rama','Permitir Esquiva','Salvo Área','Apoyo',U,N,'Al momento'),
  ('En respuesta + Con Volando','Rama','Permitir Esquiva','Salvo Área','Apoyo',U,N,'Al momento'),
  ('Al defenderse','Rama','Sumar efectos de Golpe sigiloso','Mismo objetivo + En el mismo segundo','Apoyo',U,N,'Al momento')])],
 [('3','1','15',('Al lanzarla','Rama','+[1] de Nivel','En Esquivar',AB,U,N,'Este turno')),
  ('1','1','15',('Al lanzarla','Rama','+[MDESx1] de Velocidad','Ninguno',AB,U,N,'Este turno')),
  ('1','1','15',('Al lanzarla','Rama','+[MINTx1] de Velocidad','Ninguno',AB,U,N,'Este turno'))]),
('Rama 2', [
 d('DEFE002R','Bloqueo',TR,'Mantenido','Usuario','25','1 por segundo','Cero',*sin,'Nada','1 turno','Sin tope',[
  ('En respuesta',X,'Resistencia [FUE+CCK]','Ninguno','Defensa',U,N,'Mientras dure')],porTurno='15',con='Brazos y Piernas',mov='1 por segundo'),
 d('DEFE201E','Gōtei No Tate',TE,'Pasiva','Usuario','0','0','Cero',*sin,'Nada','Ninguno','Sin tope',[
  ('En respuesta','Rama','Resistencia a '+x+' [MFUE+MCCK]','Ninguno','Defensa, Buff',U,N,'Al momento') for x in ('Sangrado','Lesión','Empuje')]),
 d('DEFE202E','Uchi Mawashi',TE,'Instantáneo','Usuario','30','0','2','Rama','Además','Nada','1 turno','Sin tope',[
  ('En respuesta','Rama','Resistencia a Físico [MFUEx5]','Solo mejoras + Salvo Elemental + Salvo Área','Defensa, Buff',U,N,'Al momento'),
  ('En respuesta','Rama','Contraataque [lo que resta Resistencia a Físico]','Contra Melee','Defensa, Ataque, Buff',E,N,'Al momento')]),
 d('DEFE203E','Kōgeki No Kōtai',TE,'Pasiva','Usuario','0','0','1',*sin,'Nada','Ninguno','Sin tope',[
  ('Al defenderse + Con un rival a 2 metros','Rama','Sumar efectos de Golpe sigiloso','En la siguiente acción + En Taijutsu + Mismo objetivo','Apoyo',U,N,'Final del turno siguiente'),
  ('En respuesta','Rama','Dejar pasar [MFUEx10, la mitad como mucho]','Ninguno','Ninguna',U,N,'Al momento')])],
 [(q,n,c,('Al lanzarla','Rama',f'Resistencia [{f}]','Acumulable','Defensa',U,N,'Mientras dure')) for q,n,c,f in
  (('1','Cero','10','MFUEx1'),('1','1','15','MFUEx2'),('1','1','20','MFUEx3'),('1','Cero','10','MCCKx1'),('1','1','15','MCCKx2'),('1','1','20','MCCKx3'))]),
('Rama 3', [
 d('DEFE003R','Choque',NR,'Instantáneo','Usuario','10','1','1',*sin,'Nada','1 turno','Sin tope',[
  ('Al lanzarla',X,'Chocar','Ninguno','Defensa','Usuario, Aliados',N,'Este turno')],afecta='Chakra'),
 d('','Reforzar el Choque','Acción, Ninjutsu','Instantáneo','Usuario','0','1','Ninguno','Choque','Además','Nada','Ninguno','1 vez por turno',[
  ('Al perder','Choque','Encadenar Ninjutsu [1]','Solo mejoras + Misma técnica + Salvo Aliados','Apoyo',U,N,'Al momento')],afecta='Chakra'),
 d('DEFE301E','Kōgeki Sakidori',NE,'Instantáneo','Usuario','0','0','Cero','Rama','Además','Nada','Ninguno','Sin tope',[
  ('Al lanzarla','Rama','Chocar','Sin mejoras + Sin reintento + Contra Taijutsu y Bukijutsu','Defensa',U,N,'Este turno')],afecta='Chakra'),
 d('DEFE302E','Ippan No Chikara',NE,'Pasiva','Usuario','0','0','Cero',*sin,'Nada','Ninguno','Sin tope',[
  ('Al cruzarse','Choque','Daño adicional [MCCKx10] de Primer elemento','Contra Primer elemento',AB,U,N,'Al momento')],afecta='Chakra'),
 d('DEFE303E','Utsushi No Kage',NE,'Pasiva','Usuario','0','0','Cero',*sin,'Nada','Ninguno','Sin tope',[
  ('Al ganar','Choque','Sumar efectos de Técnica vencida','Salvo Daño','Apoyo',U,N,'Al momento')],afecta='Chakra')],
 [(q,n,c,('Al lanzarla','Rama',f'Daño adicional [{f}] de Ninjutsu','En Chocar',AB,U,N,'Al momento')) for q,n,c,f in
  (('1','Cero','10','MINTx1'),('1','1','15','MINTx2'),('1','1','20','MINTx3'),('1','2','25','MCCKx4'),('1','2','30','MCCKx5'),('1','2','35','MCCKx6'))]),
]
