# Resistencia de academia para el motor. Misma forma que taijutsu.py. Categorías aprobadas por Ivan (31-12-2026).
from taijutsu import t as _t
E, U, N, AB, X = 'Enemigos', 'Usuario', 'Ninguno', 'Apoyo, Buff', 'Esta'
UA = 'Usuario, Aliados'
def r(*a, afecta, alcance='Usuario', **k):
    x = _t(*a[:4], alcance, *a[4:], **k); x['preguntas']['¿Cómo afecta?'] = afecta; return x
FIS, MEN, ILU = 'Con Inmovilizado o Controlado', 'Con Controlado', 'Con En una ilusión'
INS = 'Instinto De Supervivencia'
CF, CM, CG = 'Contra Físico', 'Contra Mental', 'Contra Genjutsu'
QUIEN = 'Contra quien lo retiene'
SIG = 'Final del turno siguiente'
tipo = lambda arte, p: f'Técnica, {arte}, {p}'
def rama(id, nombre, arte, afecta, pide, recibe, comp, contra, quita, extra=()):
    return r(id, nombre, tipo(arte, 'Rama'), 'Instantáneo', '0','0','Cero','Ninguna','Ninguno',pide,'Ninguno','Sin tope',[
      ('Al recibir '+recibe,X,f'Comparativa [{comp}]',contra,'Ninguna',U,N,'Al momento'), *extra,
      *[('Al ganar',X,'Quitar '+q,contra,'Apoyo',U,N,'Al momento') for q in quita]], afecta=afecta)
def sube(id, nombre, arte, afecta, pide, f, de, contra):
    return r(id, nombre, tipo(arte, 'Especialidad'), 'Mantenido', '25','1','1','Ninguna','Ninguno',pide,'1 turno','Sin tope',[
      ('Cada turno','Rama',f'+[{f}] de {de}','Acumulable + En Comparativa + '+contra,AB,U,N,'Mientras dure'),
      ('Al ganar','Rama','Agotar','Ninguno','Ninguna',U,'Agotado',SIG)], porTurno='15', afecta=afecta)
def umbral(id, nombre, arte, afecta, pide, f, contra, mas=()):
    return r(id, nombre, tipo(arte, 'Especialidad'), 'Mantenido', '35','1','2','Ninguna','Ninguno',pide,'1 turno','Sin tope',[
      ('Mientras dure',X,f'Umbral [{f}]',contra,AB,U,N,'Mientras dure'), *mas], porTurno='25', afecta=afecta)
def despierta(id, nombre, arte, afecta, pide, malo, estado, hasta=SIG):
    return r(id, nombre, tipo(arte, 'Especialidad'), 'Instantáneo', '0','0','Cero','Rama','Además',pide,'Ninguno','Sin tope',[
      ('Al lanzarla',X,f'Encadenar {INS} [1]','Ninguno','Apoyo',U,N,'Al momento'),
      ('Al lanzarla',X,malo,'Ninguno','Ninguna',U,estado,hasta)], afecta=afecta)
def mejoras(de, a, b):
    return [('1', n, c, ('Al lanzarla','Rama',f'+[{m}x{i}] de {de}','En Comparativa',AB,U,N,'Siguiente comparativa')) for m in (a, b) for i, n, c in (('1','Cero','5'),('2','1','15'),('3','2','25'))]
DU = ' + Dentro del Umbral'
MAS = lambda contra: ('Cada turno',X,'+[10] a su comparativa','Acumulable + '+contra,AB,U,N,'Mientras dure')
SECCION = [
('Base', [
 r('RESI101B',INS,tipo('Taijutsu','Base'),'Pasiva','0','0','Cero','Ninguna','Ninguno','Con Inmovilizado o Controlado o En una ilusión','Ninguno','Sin tope',[
  ('En respuesta',X,'−[MINTx5] de Inteligencia','Salvo Golpe sigiloso + Contra Yin + '+QUIEN,'Debilitar',E,'Debilitado','Este turno'),
  ('Al lanzarla',X,'−[MINTx5] de Inteligencia','Contra Yin + '+QUIEN,'Debilitar',E,'Debilitado','Este turno')], afecta='Mental'),
 r('','Liberarse','Acción','Instantáneo','0','1','Ninguno','Resistencia Física y Resistencia Mental y Resistencia Ilusoria','Además','Con Inmovilizado o Controlado o En una ilusión','Ninguno','Sin tope',[
  ('Al lanzarla','Resistencia Física','Comparativa [FUEx1]',CF,'Ninguna',U,N,'Al momento'),
  ('Al lanzarla','Resistencia Mental','Comparativa [DESx1]',CM,'Ninguna',U,N,'Al momento'),
  ('Al lanzarla','Resistencia Ilusoria','Comparativa [1d20+CCKx1]',CG,'Ninguna',U,N,'Al momento'),
  *[('Al ganar',R,'Quitar '+q,c,'Apoyo',U,N,'Al momento') for R, q, c in (('Resistencia Física','Inmovilizado',CF),('Resistencia Física','Controlado',CF),('Resistencia Mental','Controlado',CM),('Resistencia Ilusoria','En una ilusión',CG))]], afecta='Físico, Mental')], []),
('Rama 1', [
 rama('RESI001R','Resistencia Física','Taijutsu','Físico',FIS,'Control o Inmovilización','FUEx1',CF,['Inmovilizado','Controlado'],[MAS(CF)]),
 sube('RESI101E','Tekkō','Taijutsu','Físico',FIS,'MFUEx2','Fuerza',CF),
 umbral('RESI102E','Ugoki','Taijutsu','Físico',FIS,'MFUEx2',CF,[
  ('Mientras dure'+DU,X,'Permitir Movimiento','Ninguno','Apoyo',U,N,'Mientras dure'),
  ('Mientras dure'+DU+' + Con un rival a 2 metros',X,'Permitir Taijutsu','Ninguno','Apoyo',U,N,'Mientras dure'),
  ('Mientras dure'+DU,X,'−[MFUEx2] de Velocidad','Ninguno','Ninguna',U,'Ralentizado','Mientras dure')]),
 despierta('RESI103E','Jihi','Taijutsu','Físico',FIS,'Lesión [1]','Lesionado','Lo dice el estado')],
 mejoras('Fuerza','MCCK','MDES')),
('Rama 2', [
 rama('RESI002R','Resistencia Mental','Ninjutsu','Mental',MEN,'Control','DESx1',CM,['Controlado'],[MAS(CM)]),
 sube('RESI201E','Tōsō','Ninjutsu','Mental',MEN,'MDESx2','Destreza',CM),
 umbral('RESI202E','Futatsu','Ninjutsu','Mental',MEN,'MDESx2',CM),
 despierta('RESI203E','Ranhansha','Ninjutsu','Mental',MEN,'Mareo [7-MDES]','Mareado','El combate')],
 mejoras('Destreza','MCCK','MFUE')),
('Rama 3', [
 rama('RESI003R','Resistencia Ilusoria','Ninjutsu','Mental',ILU,'Genjutsu','1d20+CCKx1',CG,['En una ilusión'],[
  ('Cada turno',X,'Comparativa [1d20+CCKx1]',CG,'Ninguna',U,N,'Al momento'), MAS(CG)]),
 sube('RESI301E','Gōryū','Ninjutsu','Mental, Chakra',ILU,'MCCKx2','Control de Chakra',CG),
 umbral('RESI302E','Meikaku','Ninjutsu','Mental',ILU,'MCCKx2',CG,[
  ('Mientras dure'+DU,X,'Permitir Buscar',QUIEN,'Apoyo',U,N,'Mientras dure')]),
 r('RESI303E','Hoshi Kai',tipo('Ninjutsu','Especialidad'),'Instantáneo','0','1','Cero','Ninguna','Ninguno','Nada','1 turno','Sin tope',[
  ('Al lanzarla',X,'Bloqueo de Tenketsu [7-MCCK]','Opcional','Ninguna',U,'Tenketsu bloqueados','El combate'),
  ('Al recibir Bloqueo de Tenketsu',X,f'Encadenar {INS} [1]','Ninguno','Apoyo',U,N,'Al momento'),
  ('Al recibir Bloqueo de Tenketsu','Resistencia Mental','Comparativa [DESx1]',CM,'Ninguna',U,N,'Al momento'),
  ('Al ganar','Resistencia Mental','Quitar Controlado',CM,'Apoyo',U,N,'Al momento'),
  ('Al lanzarla','Rama','Comparativa [1d20+CCKx1]',CG,'Ninguna',UA,N,'Al momento'),
  ('Al ganar','Rama','Quitar En una ilusión',CG,'Apoyo',UA,N,'Al momento')], alcance='Melee, Objetivo único', metros='2', afecta='Mental, Chakra')],
 mejoras('Control de Chakra','MFUE','MDES'))]
PROPUESTAS = []
