/**
 * Resumen corto de cada pasiva de jutsu base, para la Ficha del jugador
 * (petición del usuario, 10-12-2026: «que ponga la técnica y la pasiva muy
 * resumida»). El texto completo sigue en los docs de técnicas, que manda; esto
 * solo lo resume. Los números los calcula el motor aparte (campo efecto).
 */
const RESUMENES: Record<string, string> = {
  // Academia
  BUKI101B: 'Tus armas suman daño según su tamaño (pequeña, mediana o grande) y sirven para bloquear y chocar.',
  RESI101B: 'Si estás bajo un jutsu Yin y ves venir un ataque peligroso, quien te lo lanza pierde Inteligencia.',
  // Elementos
  DOTO101B: 'Tus jutsus Doton son Rocosos (más Resistencia y se quedan en el campo) y ganan a Suiton.',
  KATO101B: 'Tus jutsus Katon queman (Lesión) y ganan a Fuuton.',
  FUUT101B: 'Tus jutsus Fuuton cortan (Sangrado) y ganan a Raiton.',
  RAIT101B: 'Tus jutsus Raiton paralizan 1 turno y ganan a Doton.',
  SUIT101B: 'Tus jutsus Suiton empujan y ganan a Katon.',
  YANG101B: 'Tus técnicas Yang cuestan menos Chakra (más descuento con cada nivel de rama, hasta 10).',
  YIN101B: 'Tus técnicas Yin cuestan menos Chakra (más descuento con cada nivel de rama, hasta 10).',
  // Clanes de Konoha
  ABUR101B: 'Llevas enjambres de Kikaichū que atacan como armas y bloquean los tenketsu del rival.',
  AKIM101B: 'Tienes puntos de Gordura que suben el Daño o la Resistencia de tus jutsus Akimichi y te hacen crecer; vuelven al acabar el jutsu, salvo que te lo superen.',
  SARU101B: 'Defendiendo Konoha ganas daño y resistencia (el doble si proteges algo); eliges Katon, Fuuton o Doton sin tirar.',
  SNJU101B: 'Acumulas chakra en el sello Byakugō; al liberarlo usas los efectos especiales de tus especialidades.',
  // Clanes de Kiri
  AKIZ101B: 'Sois un solo personaje en dos cuerpos: os movéis por separado, pero atacáis como uno.',
  FUNA101B: 'Tu pez acompañante se fusiona con un arma al empezar la misión y la mejora.',
  HOSH101B: 'Bajo el agua nadas más rápido y tus Suiton, Taijutsu y armas empuñadas hacen más daño.',
  HOZU101B: 'Tienes Hidratación: la recuperas con agua y la gastas en las técnicas del clan.',
  KAGU101B: 'Sacas tus huesos como armas a cambio de Velocidad o Salud, que recuperas poco a poco.',
  KODO101B: 'Tu sangre produce Kotaro, la toxina de tus técnicas, que infecta al rival; eres inmune a ella.',
  TERU101B: 'En el País del Agua te ocultas en la niebla lejos del cuerpo a cuerpo y puedes ocultar a aliados.',
  // Clanes de Suna
  AMAG101B: 'Tu sangre envenena a quien la recibe durante 2 turnos y te protege de venenos.',
  JIKI101B: 'Manejas arena metálica (Satetsu) con un campo magnético; tus técnicas gastan sus Unidades.',
  JINS101B: 'Eres más rápido de base y viajas en la mitad de tiempo.',
  MAKI101B: 'Manejas rollos de tela y vendajes con chakra para atacar, defender y curar.',
  PAKU101B: 'Tu sangre quema a quien la toca y resistes las técnicas Katon.',
  SHIJ101B: 'Tocas melodías con chakra con tu instrumento para ayudar o perjudicar a quien las oye.',
  SHOK101B: 'Tus técnicas cambian de día y de noche; con poco Chakra ganas Control (de día) o Velocidad (de noche).',
  TATS101B: 'Usas un abanico gigante: Fuuton sin sellos, y cada luna abierta da más daño y desvía ataques.',
  YOIC101B: 'Disparas flechas de chakra con un arco imaginario; tus técnicas Amanoyumi se hacen sobre ellas.',
  // Clanes de Iwa
  IBUR101B: 'Ves y sientes todo lo que pasa dentro del humo y resistes el Fuuton en estado de Humo.',
  KAMI101B: 'Invocas enjambres de abejas que atacan, y resistes los venenos.',
};

/** Nombre del jutsu base → ID, para quien no tiene el ID a mano (la demo web). */
const POR_NOMBRE: Record<string, string> = {
  Bukijutsu: 'BUKI101B', 'Instinto De Supervivencia': 'RESI101B', Doton: 'DOTO101B', Katon: 'KATO101B', Fuuton: 'FUUT101B', Raiton: 'RAIT101B',
  Suiton: 'SUIT101B', Yang: 'YANG101B', Yin: 'YIN101B', Kikaichu: 'ABUR101B', 'Karorī Kontorōru': 'AKIM101B', 'Hi No Ishi': 'SARU101B',
  Byakugō: 'SNJU101B', 'Kyōdai No En': 'AKIZ101B', 'Sakon No Chigiri': 'FUNA101B', 'Same No Ketsumyaku': 'HOSH101B',
  'Mizu Junkan': 'HOZU101B', Shikotsumyaku: 'KAGU101B', 'Saigenzai: Kotaro': 'KODO101B', 'Kiriki Shihai': 'TERU101B',
  Oniketsuryū: 'AMAG101B', 'Jiton: Kurogane No Jutsu': 'JIKI101B', 'Pasiva Jinsoku': 'JINS101B', 'Maki No Gijutsu': 'MAKI101B',
  'Pasiva Pakura': 'PAKU101B', Gakki: 'SHIJ101B', Hinoiri: 'SHOK101B', 'Kyodai Sensu': 'TATS101B', 'Amanoyumi Shiro': 'YOIC101B',
  Kemukan: 'IBUR101B', 'Hachi No Jutsu': 'KAMI101B',
};

/** Resumen de una pasiva por su ID (o por el nombre del jutsu base); las invocaciones comparten uno. Vacío si no hay. */
export function resumenPasiva(idONombre: string): string {
  const id = POR_NOMBRE[idONombre] ?? idONombre;
  if (RESUMENES[id]) return RESUMENES[id];
  if (/^IN[A-Z]{2}101B$/.test(id)) return 'Invocas a tu animal del pacto y viajas a su tierra; lo mantienes con Chakra cada turno.';
  return '';
}
