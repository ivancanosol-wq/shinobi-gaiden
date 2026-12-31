# Bukijutsu de academia para el motor. Misma forma que taijutsu.py. Lo que aún no está en las listas va en PROPUESTAS y lo cuenta aparte comprobar.py.
from taijutsu import t as _t
E, U, N, AB, X = 'Enemigos', 'Usuario', 'Ninguno', 'Apoyo, Buff', 'Esta'
PROPUESTAS = True
CON = {'Ataque Empuñado': 'Brazos', 'Tōmei Sōbi': 'Brazos y Piernas y Boca', 'Ryūha No Chūkei': 'Brazos', 'Ryūha No Chūkei: segundo corte': 'Brazos', 'Canalizar por el arma': 'Brazos',
 'Ataque Arrojadizo': 'Brazos', 'Shuriken Kage Bunshin No Jutsu': 'Brazos', 'Uso De Herramientas': 'Brazos'}
def b(*a, arma, municion='0', **k):
    extra = {q: k.pop(q) for q in [q for q in k if q.startswith('¿')]}
    r = _t(*a, con=CON.get(a[1], 'Nada'), **k); r['preguntas'].update(extra); r['preguntas'].update({'¿Con qué arma?': arma, '¿Cuánta munición gasta?': municion}); return r
TB, TR, TE, AC = 'Técnica, Bukijutsu, Base', 'Técnica, Bukijutsu, Rama', 'Técnica, Bukijutsu, Especialidad', 'Acción, Bukijutsu'
M1, PR = 'Melee, Objetivo único', 'Rango, Proyectil'
EM, AR = 'Una o varias empuñadas', 'Una o varias arrojadas'
CADA = '1 vez por turno + Por cada arma'
LANZA, SALE, CUBRE = '¿Cuántos se lanzan?', '¿Desde dónde sale?', '¿Cuánto cubre?'
sin = ('Ninguna', 'Ninguno')
SECCION = [
('Base', [
 b('BUKI101B','Bukijutsu',TB,'Pasiva','Usuario','0','0','Cero',*sin,'Nada','Ninguno','Sin tope',[
  ('Siempre','Bukijutsu','Daño adicional [MDES x Tamaño] de Arma empuñada y Arma arrojada','Por cada arma',AB,U,N,'Siempre'),
  ('Siempre','Bukijutsu','Permitir Bloqueo','Contra Arma','Apoyo',U,N,'Siempre'),
  ('En respuesta','Bukijutsu','Chocar','Contra Arma','Defensa',U,N,'Al momento'),
  ('Siempre','Bukijutsu','Quitar cooldown de Bukijutsu','Ninguno','Apoyo',U,N,'Siempre')],arma='Cualquiera')], []),
('Rama 1', [
 b('BUKI001R','Ataque Empuñado',TR,'Instantáneo',M1,'0','1','1',*sin,'Nada','Ninguno',CADA,[
  ('Al lanzarla + Con una sola arma',X,'Manejar armas [MFUEx1]','Con manos libres','Ninguna',U,N,'Al momento'),
  ('Al lanzarla + Con varias armas',X,'Manejar armas [MFUEx1]','Con manos libres + Única en el turno','Ninguna',U,N,'Al momento'),
  ('Al dar',X,'−[FUEx1] de Vida','Ninguno','Ataque',E,N,'Al momento'),
  ('Al dar',X,'Sumar efectos de Arma empuñada','Por cada arma','Apoyo',U,N,'Al momento')],metros='[2 + alcance del arma]',arma=EM),
 b('BUKI101E','Tōmei Sōbi',TE,'Instantáneo',M1,'30','1','1',*sin,'Nada','Ninguno',CADA,[
  ('Al lanzarla',X,'Manejar armas [MDESx1]','Ninguno','Ninguna',U,N,'Al momento'),
  ('Al lanzarla',X,'+[2] de Sigilo','Por cada arma',AB,U,N,'Al momento'),
  ('Al lanzarla',X,'Golpe sigiloso','Ninguno','Ataque',E,N,'Al momento'),
  ('Al dar',X,'−[FUEx1] de Vida','Ninguno','Ataque',E,N,'Al momento'),
  ('Al dar',X,'Sumar efectos de Arma empuñada','Por cada arma','Apoyo',U,N,'Al momento')],metros='[2 + alcance del arma]',arma=EM),
 b('BUKI101P','Tōmei Sōbi: arma oculta',TE,'Pasiva','Usuario','0','0','1',*sin,'Tener Tōmei Sōbi','Ninguno','Sin tope',[
  ('Siempre + Con Desarmada + Con un arma pequeña',X,'Ahorrar acciones [0] de Volver a empuñar','Ninguno','Apoyo',U,N,'Siempre'),
  ('Al lanzarla','Rama','Manejar armas [MDESx1]','Opcional + En lugar de Manejar armas + Con manos libres','Ninguna',U,N,'Al momento')],arma=EM),
 b('BUKI102E','Ryūha No Chūkei',TE,'Instantáneo','Melee, Área, Círculo','30','1','1',*sin,'Nada','Ninguno',CADA,[
  ('Al lanzarla',X,'Manejar armas [MFUEx1]','Con manos libres','Ninguna',U,N,'Al momento'),
  ('Al dar',X,'−[FUEx1] de Vida','Ninguno','Ataque',E,N,'Al momento'),
  ('Al dar',X,'Sumar efectos [1] de Arma empuñada','A elegir','Apoyo',U,N,'Al momento')],
  arma='Una empuñada',**{SALE:'Usuario o delante',CUBRE:'[MDESx1 + alcance del arma]'}),
 b('BUKI102P','Ryūha No Chūkei: segundo corte',TE,'Pasiva',M1,'0','0','1',*sin,'Tener Ryūha No Chūkei','Ninguno','Sin tope',[
  ('Al dar','Rama','Sumar efectos [1] de Arma empuñada','Opcional + A elegir + Acumulable','Apoyo',U,N,'Al momento'),
  ('Al dar','Ryūha No Chūkei','Sumar efectos [1] de Arma empuñada','Opcional + A elegir + Acumulable','Apoyo',U,N,'Al momento')],metros='2',arma='Una empuñada mediana'),
 b('BUKI103E','Ōgata No Kiryū',TE,'Pasiva','Usuario','0','0','Cero',*sin,'Sin Brazo inútil','Ninguno','Sin tope',[
  ('Siempre',X,'Permitir Sellos','Ninguno','Apoyo',U,N,'Siempre')],arma=EM),
 b('','Canalizar por el arma',AC,'Instantáneo',M1,'0','0','Ninguno','Ninjutsu + Ataque','En lugar de sus categorías','Tener Ōgata No Kiryū','Ninguno','Sin tope',[
  ('Al dar','Ninjutsu + Ataque','Sumar efectos de Arma empuñada','Salvo Daño + Salvo Daño adicional','Apoyo',U,N,'Al momento')],metros='[2 + alcance del arma]',arma='Una empuñada grande')],
 [('1','Cero','10',('Al dar','Rama y Especialidad','−[MDESx1] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('1','1','15',('Al dar','Rama y Especialidad','−[MDESx2] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('1','1','20',('Al dar','Rama y Especialidad','−[MDESx3] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('1','Cero','10',('Al dar','Rama y Especialidad','−[MFUEx1] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('1','1','15',('Al dar','Rama y Especialidad','−[MFUEx2] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('1','1','20',('Al dar','Rama y Especialidad','−[MFUEx3] de Vida','Ninguno','Ataque',E,N,'Al momento'))]),
('Rama 2', [
 b('BUKI002R','Ataque Arrojadizo',TR,'Instantáneo',PR,'0','1','Cero',*sin,'Nada','Ninguno','Sin tope',[
  ('Al lanzarla',X,'Manejar armas [MDESx1]','Ninguno','Ninguna',U,N,'Al momento'),
  ('Al lanzarla + Con varias armas',X,'+[1] de Nivel','Por cada arma de más + Sin mejoras',AB,U,N,'Al momento'),
  ('Al dar',X,'−[FUE/2] de Vida','Ninguno','Ataque',E,N,'Al momento'),
  ('Al dar',X,'Sumar efectos de Arma arrojada','Por cada arma','Apoyo',U,N,'Al momento')],metros='[MFUEx10 + alcance del arma]',arma=AR,municion='1 por arma',**{LANZA:'1 por arma'}),
 b('','Desviar un arma',AC,'Instantáneo',PR,'0','0','Ninguno','Ataque Arrojadizo','Además','Nada','Ninguno','Sin tope',[
  ('En respuesta + Con el mismo Tamaño','Ataque Arrojadizo','Desviar Arma arrojada','Ninguno','Defensa',E,N,'Al momento'),
  ('En respuesta + Con el mismo Tamaño','Ataque Arrojadizo','Desviar Arma arrojada','Ninguno','Defensa',U,N,'Al momento'),
  ('En respuesta + Con más Tamaño','Ataque Arrojadizo','Desviar Arma arrojada','Ninguno','Defensa',E,N,'Al momento')],metros='[MFUEx10 + alcance del arma]',arma=AR,**{LANZA:'1 por arma'}),
 b('BUKI201E','Shuriken Kage Bunshin No Jutsu',TE,'Instantáneo','Rango, Proyectil, Área, Círculo','30','1','1',*sin,'Nada','Ninguno','Sin tope',[
  ('Al lanzarla',X,'Manejar armas [MDESx1]','Ninguno','Ninguna',U,N,'Al momento'),
  ('Al lanzarla',X,'Cambiar Tamaño [x2]','Por cada arma + Salvo Manejar armas',AB,U,N,'Al momento'),
  ('Al lanzarla',X,'+[1] de Nivel','Por cada arma de más',AB,U,N,'Al momento'),
  ('Al lanzarla',X,'Golpe sigiloso','Opcional','Ataque',E,N,'Al momento'),
  ('Al dar',X,'−[FUE/2] de Vida','Ninguno','Ataque',E,N,'Al momento'),
  ('Al dar',X,'Sumar efectos de Arma arrojada','Por cada arma','Apoyo',U,N,'Al momento'),
  ('Al dar',X,'Sumar efectos de Herramienta','Ninguno','Apoyo',U,N,'Al momento')],metros='[MFUEx10 + alcance del arma]',arma='Shurikens o Fūma Shuriken',municion='1 por arma',
  **{LANZA:'1 por arma',SALE:'Donde cae',CUBRE:'[MDESx1]'}),
 b('BUKI201P','Shuriken Kage Bunshin No Jutsu: armas ligeras',TE,'Pasiva','Usuario','0','0','1',*sin,'Tener Shuriken Kage Bunshin No Jutsu','Ninguno','Sin tope',[
  ('Al lanzarla','Bukijutsu + Rango','Cambiar Tamaño [/2]','Por cada arma pequeña + En Manejar armas',AB,U,N,'Al momento')],arma=AR),
 b('BUKI202E','Kage Shuriken No Jutsu',TE,'Instantáneo',PR,'0','1','Cero','Rama','Además','Nada','Ninguno','Sin tope',[
  ('Al lanzarla','Rama','Encadenar Ataque Arrojadizo [1]','Igual que el primero + En el segundo siguiente','Apoyo',U,N,'Al momento'),
  ('Al lanzarla','Rama','Sumar efectos de Golpe sigiloso','En Ataque Arrojadizo encadenado','Apoyo',U,N,'Al momento')],metros='[MFUEx10 + alcance del arma]',arma=AR,**{LANZA:'1 por arma'}),
 b('BUKI202P','Kage Shuriken No Jutsu: armas pesadas',TE,'Pasiva','Usuario','0','0','Cero',*sin,'Tener Kage Shuriken No Jutsu','Ninguno','Sin tope',[
  ('Al lanzarla','Bukijutsu + Rango','Cambiar Tamaño [+1]','Por cada arma mediana + Salvo Manejar armas',AB,U,N,'Al momento')],arma=AR),
 b('BUKI203E','Kōshoku No Sōjutsu',TE,'Pasiva','Usuario','0','0','Cero',*sin,'Nada','Ninguno','Sin tope',[
  ('Al lanzarla + Con [25] de Fuerza + Con una sola arma','Bukijutsu','Manejar armas [2]','Opcional + En lugar de Manejar armas','Ninguna',U,N,'Al momento'),
  ('Al lanzarla + Con [75] de Fuerza + Con una sola arma','Bukijutsu','Manejar armas [3]','Opcional + En lugar de Manejar armas','Ninguna',U,N,'Al momento')],arma='Cualquiera'),
 b('BUKI203P','Kōshoku No Sōjutsu: arma clavada',TE,'Pasiva','Objetivo único','0','0','Cero',*sin,'Tener Kōshoku No Sōjutsu','Ninguno','Sin tope',[
  ('Al dar','Rama','Inmovilización','Ninguno','Control',E,'Inmovilizado','Lo dice el estado'),
  ('Al dar','Rama','Comparativa [FUEx1]','Ninguno','Ninguna',E,N,'Lo dice el estado')],arma='Una arrojada grande')],
 [('1','Cero','10',('Al dar','Rama y Especialidad','−[MFUEx1] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('1','1','15',('Al dar','Rama y Especialidad','−[MFUEx2] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('1','1','20',('Al dar','Rama y Especialidad','−[MFUEx3] de Vida','Ninguno','Ataque',E,N,'Al momento')),
  ('1','Cero','10',('Al lanzarla','Rama y Especialidad','Aumento de alcance [MDESx1]','En Rango',AB,U,N,'Al momento')),
  ('1','1','20',('Al lanzarla','Rama y Especialidad','Aumento de alcance [MDESx2]','En Rango',AB,U,N,'Al momento')),
  ('1','1','30',('Al lanzarla','Rama y Especialidad','Aumento de alcance [MDESx3]','En Rango',AB,U,N,'Al momento'))]),
('Rama 3', [
 b('BUKI003R','Uso De Herramientas',TR,'Instantáneo','Usuario','0','0','Cero','Herramienta','Además','Nada','Ninguno','Sin tope',[
  ('Al lanzarla','Herramienta','Usar objetos [1]','Ninguno','Ninguna',U,N,'Al momento'),
  ('Al lanzarla + Con Oculto','Herramienta','Ocultar Herramienta','Opcional','Apoyo, Sigilo, Buff',U,N,'Al momento'),
  ('Al lanzarla + Con Visible','Herramienta','Ocultar Herramienta','Opcional + Solo de 1 acción','Apoyo, Sigilo, Buff',U,N,'Al momento')],arma='Cualquiera',municion='1 por objeto'),
 b('BUKI301E','Shunkan Riyō',TE,'Instantáneo','Usuario','0','0','Cero','Herramienta','Además','Nada','Ninguno','Sin tope',[
  ('Al lanzarla','Herramienta','Ahorrar acciones [1] de Herramienta','Salvo Trampa','Apoyo',U,N,'Al momento')],arma='Ninguna',municion='1'),
 b('BUKI302E','Senryaku No Ura',TE,'Pasiva','Usuario','0','0','Cero',*sin,'Nada','Ninguno','Sin tope',[
  ('Siempre','Colocar una trampa','Ahorrar acciones [2] de Colocar una trampa','Ninguno','Apoyo',U,N,'Siempre')],arma='Ninguna'),
 b('','Trampa secreta',AC+', Trampa','Instantáneo','Usuario','0','0','Ninguno','Colocar una trampa','Además','Tener Senryaku No Ura','Ninguno','1 vez por misión',[
  ('Al lanzarla','Colocar una trampa','Ocultar Trampa','Sin comparativa','Apoyo, Sigilo, Buff',U,N,'Mientras dure'),
  ('Al lanzarla','Colocar una trampa','Usar objetos [1]','Sin mejoras','Ninguna',U,N,'Al momento')],arma='Ninguna',**{'¿Qué la hace saltar?':'Lo dice su objeto'}),
 b('BUKI303E','Kōgu No Ketsugō',TE,'Pasiva','Usuario','0','0','Cero',*sin,'Nada','Ninguno','Sin tope',[
  ('Al empezar el combate','Combinar objetos','Ahorrar acciones [0] de Combinar objetos','Opcional','Apoyo',U,N,'Al momento'),
  ('Al empezar el combate','Combinar sello e hilo','Ahorrar acciones [0] de Combinar sello e hilo','Opcional','Apoyo',U,N,'Al momento'),
  ('Al lanzarla + Con una mano libre','Ataque','Ahorrar acciones [0] de Combinar objetos','Opcional','Apoyo',U,N,'Al momento')],arma='Cualquiera')],
 [('1','Cero','15',('Al lanzarla','Rama y Especialidad','+[1] de Sigilo','En Ocultar',AB,U,N,'Al momento')),
  ('2','1','15',('Al lanzarla','Rama y Especialidad','+[1] de Sigilo','En Ocultar',AB,U,N,'Al momento')),
  ('3','1','15',('Al lanzarla','Rama y Especialidad','Usar objetos [1]','Acumulable','Ninguna',U,N,'Al momento'))]),
]
