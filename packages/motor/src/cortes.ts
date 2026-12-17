/**
 * Cortes y clavadas (Resistencia de los Konjiki, normas 14; Ivan, 17-12-2026): además de
 * lo que hace Sangrado, las técnicas cuyo texto dice que cortan, clavan o perforan el
 * cuerpo (cuchillas, púas, agujas, estacas). Lista repasada a mano: buscar las palabras
 * en el texto fallaría («cortar el control del arma», «resistente a cortes»). Quedan
 * fuera los genjutsu, los mordiscos y zarpazos, y las flechas de chakra de los Yoichi.
 */
export const TECNICAS_QUE_CORTAN: ReadonlySet<string> = new Set([
  // Iwa
  "IBUR101E", "ICHI103E", "KAMI001R", "KAMI303E",
  "KONJ001R", "KONJ101E", "KONJ102E", "KONJ103E", "KONJ201E", "KONJ303E",
  "KUSA301E", "ONIK001R", "ONIK002R", "ORIG101B", "ORIG101E", "ORIG003R", "ORIG301E", "ORIG302E",
  // Kumo
  "ARAS101B", "ARAS103E", "CHIN102E", "FUUM001R", "FUUM101E", "FUUM102E", "FUUM103E", "FUUM002R", "FUUM203E",
  "HYOU003R", "HYOU301E", "HYOU302E", "KIDO203E", "KIDO303E",
  "TAJU101B", "TAJU001R", "TAJU101E", "TAJU102E", "TAJU103E", "TAJU002R", "TAJU201E", "TAJU202E", "TAJU203E",
  "TAJU003R", "TAJU301E", "TAJU302E", "TAJU303E", "TOKA102E", "TOKA103E", "YOTS303E",
  // Suna
  "AMAG103E", "AMAG201E", "AMAG202E", "AMAG303E", "JIKI003R", "JIKI303E", "MAKI201E",
  "SHIJ001R", "SHIJ303E", "SHOK102E", "TATS001R", "TATS101E", "TATS103E", "TATS301E",
  // Invocaciones y Senjutsu
  "INSE002R", "INGT001R", "INLO002R", "SPAR301E", "SPAV301E", "SPGA302E", "SPTO301E",
  // De aldea: Suidanha
  "KONSUI",
  // De NPC
  "HIGA001R", "HIGA003R", "HIGA203E", "HIGA301E", "TENB103E", "TENR101E", "TENR201E",
]);

/** De aldea, solo en una variante: Hikasei (Koukiaru Taiyou) y Sirento Kiringu (Suiryū Rendan). */
export const VARIANTE_QUE_CORTA = /\((hikasei|sirento kiringu)\)$/i;
