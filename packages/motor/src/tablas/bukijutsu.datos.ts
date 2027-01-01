// Generado con packages/motor/scripts/tablas.mjs desde docs/revision/motor/bukijutsu.json: no editar a mano.
import type { SeccionTabla } from "./tipos.js";

export const BUKIJUTSU: SeccionTabla[] = [
 {
  "rama": "Base",
  "tecnicas": [
   {
    "id": "BUKI101B",
    "nombre": "Bukijutsu",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Base",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Usuario",
     "¿Cuántos metros?": "Ninguno",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Con qué arma?": "Cualquiera",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Siempre",
      "¿De qué?": "Bukijutsu",
      "¿Qué efecto?": "Daño adicional [MDES x Tamaño] de Arma empuñada y Arma arrojada",
      "¿Con qué matiz?": "Por cada arma",
      "¿Para qué sirve?": "Apoyo, Buff",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Siempre"
     },
     {
      "¿Cuándo?": "Siempre",
      "¿De qué?": "Bukijutsu",
      "¿Qué efecto?": "Permitir Bloqueo",
      "¿Con qué matiz?": "Contra Arma",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Siempre"
     },
     {
      "¿Cuándo?": "En respuesta",
      "¿De qué?": "Bukijutsu",
      "¿Qué efecto?": "Chocar",
      "¿Con qué matiz?": "Contra Arma",
      "¿Para qué sirve?": "Defensa",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Siempre",
      "¿De qué?": "Bukijutsu",
      "¿Qué efecto?": "Quitar cooldown de Bukijutsu",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Siempre"
     }
    ]
   }
  ],
  "mejoras": []
 },
 {
  "rama": "Rama 1",
  "tecnicas": [
   {
    "id": "BUKI001R",
    "nombre": "Ataque Empuñado",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Rama",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "[2 + alcance del arma]",
     "¿Con qué se hace?": "Brazos",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "1",
     "¿Qué nivel?": "1",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "1 vez por turno + Por cada arma",
     "¿Con qué arma?": "Una o varias empuñadas",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla + Con una sola arma",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Manejar armas [MFUEx1]",
      "¿Con qué matiz?": "Con manos libres",
      "¿Para qué sirve?": "Ninguna",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al lanzarla + Con varias armas",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Manejar armas [MFUEx1]",
      "¿Con qué matiz?": "Con manos libres + Única en el turno",
      "¿Para qué sirve?": "Ninguna",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "−[FUEx1] de Vida",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Sumar efectos de Arma empuñada",
      "¿Con qué matiz?": "Por cada arma",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI101E",
    "nombre": "Tōmei Sōbi",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "[2 + alcance del arma]",
     "¿Con qué se hace?": "Brazos y Piernas y Boca",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "30",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "1",
     "¿Qué nivel?": "1",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "1 vez por turno + Por cada arma",
     "¿Con qué arma?": "Una o varias empuñadas",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Manejar armas [MDESx1]",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ninguna",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "+[2] de Sigilo",
      "¿Con qué matiz?": "Por cada arma",
      "¿Para qué sirve?": "Apoyo, Buff",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Golpe sigiloso",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "−[FUEx1] de Vida",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Sumar efectos de Arma empuñada",
      "¿Con qué matiz?": "Por cada arma",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI101P",
    "nombre": "Tōmei Sōbi: arma oculta",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Usuario",
     "¿Cuántos metros?": "Ninguno",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "1",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Tener Tōmei Sōbi",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Con qué arma?": "Una o varias empuñadas",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Siempre + Con Desarmada + Con un arma pequeña",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Ahorrar acciones [0] de Volver a empuñar",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Siempre"
     },
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Manejar armas [MDESx1]",
      "¿Con qué matiz?": "Opcional + En lugar de Manejar armas + Con manos libres",
      "¿Para qué sirve?": "Ninguna",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI102E",
    "nombre": "Ryūha No Chūkei",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Área, Círculo",
     "¿Cuántos metros?": "Ninguno",
     "¿Con qué se hace?": "Brazos",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "30",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "1",
     "¿Qué nivel?": "1",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Requisito [Tamaño del arma] de Modificador de Fuerza",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "1 vez por turno + Por cada arma",
     "¿Desde dónde sale?": "Usuario o delante",
     "¿Cuánto cubre?": "[MDESx1 + alcance del arma]",
     "¿Con qué arma?": "Una empuñada",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "−[FUEx1] de Vida",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Sumar efectos [1] de Arma empuñada",
      "¿Con qué matiz?": "A elegir",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI102P",
    "nombre": "Ryūha No Chūkei: segundo corte",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Brazos",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "1",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Tener Ryūha No Chūkei",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Con qué arma?": "Una empuñada mediana",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Sumar efectos [1] de Arma empuñada",
      "¿Con qué matiz?": "Opcional + A elegir + Acumulable",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Ryūha No Chūkei",
      "¿Qué efecto?": "Sumar efectos [1] de Arma empuñada",
      "¿Con qué matiz?": "Opcional + A elegir + Acumulable",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI103E",
    "nombre": "Ōgata No Kiryū",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Usuario",
     "¿Cuántos metros?": "Ninguno",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Sin Brazo inútil",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Con qué arma?": "Una o varias empuñadas",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Siempre",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Permitir Sellos",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Siempre"
     }
    ]
   },
   {
    "id": "",
    "nombre": "Canalizar por el arma",
    "preguntas": {
     "¿Qué es?": "Acción, Bukijutsu, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "[2 + alcance del arma]",
     "¿Con qué se hace?": "Brazos",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Ninguno",
     "¿Con qué técnica va?": "Ninjutsu + Ataque",
     "¿Cómo va con ella?": "En lugar de sus categorías",
     "¿Qué pide?": "Tener Ōgata No Kiryū",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Con qué arma?": "Una empuñada grande",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Ninjutsu + Ataque",
      "¿Qué efecto?": "Sumar efectos de Arma empuñada",
      "¿Con qué matiz?": "Salvo Daño + Salvo Daño adicional",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   }
  ],
  "mejoras": [
   {
    "cuantas": "1",
    "nivel": "Cero",
    "chakra": "10",
    "¿Cuándo?": "Al dar",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "−[MDESx1] de Vida",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Ataque",
    "¿A quién?": "Enemigos",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "1",
    "nivel": "1",
    "chakra": "15",
    "¿Cuándo?": "Al dar",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "−[MDESx2] de Vida",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Ataque",
    "¿A quién?": "Enemigos",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "1",
    "nivel": "1",
    "chakra": "20",
    "¿Cuándo?": "Al dar",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "−[MDESx3] de Vida",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Ataque",
    "¿A quién?": "Enemigos",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "1",
    "nivel": "Cero",
    "chakra": "10",
    "¿Cuándo?": "Al dar",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "−[MFUEx1] de Vida",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Ataque",
    "¿A quién?": "Enemigos",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "1",
    "nivel": "1",
    "chakra": "15",
    "¿Cuándo?": "Al dar",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "−[MFUEx2] de Vida",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Ataque",
    "¿A quién?": "Enemigos",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "1",
    "nivel": "1",
    "chakra": "20",
    "¿Cuándo?": "Al dar",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "−[MFUEx3] de Vida",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Ataque",
    "¿A quién?": "Enemigos",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   }
  ]
 },
 {
  "rama": "Rama 2",
  "tecnicas": [
   {
    "id": "BUKI002R",
    "nombre": "Ataque Arrojadizo",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Rama",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Rango, Proyectil",
     "¿Cuántos metros?": "[MFUEx10 + alcance del arma]",
     "¿Con qué se hace?": "Brazos",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "1",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Cuántos se lanzan?": "1 por arma",
     "¿Con qué arma?": "Una o varias arrojadas",
     "¿Cuánta munición gasta?": "1 por arma"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Manejar armas [MDESx1]",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ninguna",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al lanzarla + Con varias armas",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "+[1] de Nivel",
      "¿Con qué matiz?": "Por cada arma de más + Sin mejoras",
      "¿Para qué sirve?": "Apoyo, Buff",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "−[FUE/2] de Vida",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Sumar efectos de Arma arrojada",
      "¿Con qué matiz?": "Por cada arma",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "",
    "nombre": "Desviar un arma",
    "preguntas": {
     "¿Qué es?": "Acción, Bukijutsu",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Rango, Proyectil",
     "¿Cuántos metros?": "[MFUEx10 + alcance del arma]",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Ninguno",
     "¿Con qué técnica va?": "Ataque Arrojadizo",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Cuántos se lanzan?": "1 por arma",
     "¿Con qué arma?": "Una o varias arrojadas",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "En respuesta + Con el mismo Tamaño",
      "¿De qué?": "Ataque Arrojadizo",
      "¿Qué efecto?": "Desviar Arma arrojada",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Defensa",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "En respuesta + Con el mismo Tamaño",
      "¿De qué?": "Ataque Arrojadizo",
      "¿Qué efecto?": "Desviar Arma arrojada",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Defensa",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "En respuesta + Con más Tamaño",
      "¿De qué?": "Ataque Arrojadizo",
      "¿Qué efecto?": "Desviar Arma arrojada",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Defensa",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI201E",
    "nombre": "Shuriken Kage Bunshin No Jutsu",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Rango, Proyectil, Área, Círculo",
     "¿Cuántos metros?": "[MFUEx10 + alcance del arma]",
     "¿Con qué se hace?": "Brazos",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "30",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "1",
     "¿Qué nivel?": "1",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Cuántos se lanzan?": "1 por arma",
     "¿Desde dónde sale?": "Donde cae",
     "¿Cuánto cubre?": "[MDESx1]",
     "¿Con qué arma?": "Shurikens o Fūma Shuriken",
     "¿Cuánta munición gasta?": "1 por arma"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Manejar armas [MDESx1]",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ninguna",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Cambiar Tamaño [x2]",
      "¿Con qué matiz?": "Por cada arma + Salvo Manejar armas",
      "¿Para qué sirve?": "Apoyo, Buff",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "+[1] de Nivel",
      "¿Con qué matiz?": "Por cada arma de más",
      "¿Para qué sirve?": "Apoyo, Buff",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Golpe sigiloso",
      "¿Con qué matiz?": "Opcional",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "−[FUE/2] de Vida",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Sumar efectos de Arma arrojada",
      "¿Con qué matiz?": "Por cada arma",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Sumar efectos de Herramienta",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI201P",
    "nombre": "Shuriken Kage Bunshin No Jutsu: armas ligeras",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Usuario",
     "¿Cuántos metros?": "Ninguno",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "1",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Tener Shuriken Kage Bunshin No Jutsu",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Con qué arma?": "Una o varias arrojadas",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Bukijutsu + Rango",
      "¿Qué efecto?": "Cambiar Tamaño [/2]",
      "¿Con qué matiz?": "Por cada arma pequeña + En Manejar armas",
      "¿Para qué sirve?": "Apoyo, Buff",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI202E",
    "nombre": "Kage Shuriken No Jutsu",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Rango, Proyectil",
     "¿Cuántos metros?": "[MFUEx10 + alcance del arma]",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "1",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Rama",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Cuántos se lanzan?": "1 por arma",
     "¿Con qué arma?": "Una o varias arrojadas",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Encadenar Ataque Arrojadizo [1]",
      "¿Con qué matiz?": "Igual que el primero + En el segundo siguiente",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Sumar efectos de Golpe sigiloso",
      "¿Con qué matiz?": "En Ataque Arrojadizo encadenado",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI202P",
    "nombre": "Kage Shuriken No Jutsu: armas pesadas",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Usuario",
     "¿Cuántos metros?": "Ninguno",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Tener Kage Shuriken No Jutsu",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Con qué arma?": "Una o varias arrojadas",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Bukijutsu + Rango",
      "¿Qué efecto?": "Cambiar Tamaño [+1]",
      "¿Con qué matiz?": "Por cada arma mediana + Salvo Manejar armas",
      "¿Para qué sirve?": "Apoyo, Buff",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI203E",
    "nombre": "Kōshoku No Sōjutsu",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Usuario",
     "¿Cuántos metros?": "Ninguno",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Con qué arma?": "Cualquiera",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla + Requisito [25] de Fuerza + Con una sola arma",
      "¿De qué?": "Bukijutsu",
      "¿Qué efecto?": "Manejar armas [2]",
      "¿Con qué matiz?": "Opcional + En lugar de Manejar armas",
      "¿Para qué sirve?": "Ninguna",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al lanzarla + Requisito [75] de Fuerza + Con una sola arma",
      "¿De qué?": "Bukijutsu",
      "¿Qué efecto?": "Manejar armas [3]",
      "¿Con qué matiz?": "Opcional + En lugar de Manejar armas",
      "¿Para qué sirve?": "Ninguna",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI203P",
    "nombre": "Kōshoku No Sōjutsu: arma clavada",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Objetivo único",
     "¿Cuántos metros?": "Ninguno",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Tener Kōshoku No Sōjutsu",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Con qué arma?": "Una arrojada grande",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Inmovilización",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Control",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Inmovilizado",
      "¿Hasta cuándo?": "Lo dice el estado"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Comparativa [FUEx1]",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ninguna",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Lo dice el estado"
     }
    ]
   }
  ],
  "mejoras": [
   {
    "cuantas": "1",
    "nivel": "Cero",
    "chakra": "10",
    "¿Cuándo?": "Al dar",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "−[MFUEx1] de Vida",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Ataque",
    "¿A quién?": "Enemigos",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "1",
    "nivel": "1",
    "chakra": "15",
    "¿Cuándo?": "Al dar",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "−[MFUEx2] de Vida",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Ataque",
    "¿A quién?": "Enemigos",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "1",
    "nivel": "1",
    "chakra": "20",
    "¿Cuándo?": "Al dar",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "−[MFUEx3] de Vida",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Ataque",
    "¿A quién?": "Enemigos",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "1",
    "nivel": "Cero",
    "chakra": "10",
    "¿Cuándo?": "Al lanzarla",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "Aumento de alcance [MDESx1]",
    "¿Con qué matiz?": "En Rango",
    "¿Para qué sirve?": "Apoyo, Buff",
    "¿A quién?": "Usuario",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "1",
    "nivel": "1",
    "chakra": "20",
    "¿Cuándo?": "Al lanzarla",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "Aumento de alcance [MDESx2]",
    "¿Con qué matiz?": "En Rango",
    "¿Para qué sirve?": "Apoyo, Buff",
    "¿A quién?": "Usuario",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "1",
    "nivel": "1",
    "chakra": "30",
    "¿Cuándo?": "Al lanzarla",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "Aumento de alcance [MDESx3]",
    "¿Con qué matiz?": "En Rango",
    "¿Para qué sirve?": "Apoyo, Buff",
    "¿A quién?": "Usuario",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   }
  ]
 },
 {
  "rama": "Rama 3",
  "tecnicas": [
   {
    "id": "BUKI003R",
    "nombre": "Uso De Herramientas",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Rama",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Usuario",
     "¿Cuántos metros?": "Ninguno",
     "¿Con qué se hace?": "Brazos",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Herramienta",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Con qué arma?": "Cualquiera",
     "¿Cuánta munición gasta?": "1 por objeto"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Herramienta",
      "¿Qué efecto?": "Usar objetos [1]",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ninguna",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al lanzarla + Con Oculto",
      "¿De qué?": "Herramienta",
      "¿Qué efecto?": "Ocultar Herramienta",
      "¿Con qué matiz?": "Opcional",
      "¿Para qué sirve?": "Apoyo, Sigilo, Buff",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al lanzarla + Con Visible",
      "¿De qué?": "Herramienta",
      "¿Qué efecto?": "Ocultar Herramienta",
      "¿Con qué matiz?": "Opcional + Solo de 1 acción",
      "¿Para qué sirve?": "Apoyo, Sigilo, Buff",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI301E",
    "nombre": "Shunkan Riyō",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Usuario",
     "¿Cuántos metros?": "Ninguno",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Herramienta",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Con qué arma?": "Ninguna",
     "¿Cuánta munición gasta?": "1"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Herramienta",
      "¿Qué efecto?": "Ahorrar acciones [1] de Herramienta",
      "¿Con qué matiz?": "Salvo Trampa",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI302E",
    "nombre": "Senryaku No Ura",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Usuario",
     "¿Cuántos metros?": "Ninguno",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Con qué arma?": "Ninguna",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Siempre",
      "¿De qué?": "Colocar una trampa",
      "¿Qué efecto?": "Ahorrar acciones [2] de Colocar una trampa",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Siempre"
     }
    ]
   },
   {
    "id": "",
    "nombre": "Trampa secreta",
    "preguntas": {
     "¿Qué es?": "Acción, Bukijutsu, Trampa, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Usuario",
     "¿Cuántos metros?": "Ninguno",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Ninguno",
     "¿Con qué técnica va?": "Colocar una trampa",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Tener Senryaku No Ura",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "1 vez por misión",
     "¿Qué la hace saltar?": "Lo dice su objeto",
     "¿Con qué arma?": "Ninguna",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Colocar una trampa",
      "¿Qué efecto?": "Ocultar Trampa",
      "¿Con qué matiz?": "Sin comparativa",
      "¿Para qué sirve?": "Apoyo, Sigilo, Buff",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Mientras dure"
     },
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Colocar una trampa",
      "¿Qué efecto?": "Usar objetos [1]",
      "¿Con qué matiz?": "Sin mejoras",
      "¿Para qué sirve?": "Ninguna",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "BUKI303E",
    "nombre": "Kōgu No Ketsugō",
    "preguntas": {
     "¿Qué es?": "Técnica, Bukijutsu, Especialidad",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Usuario",
     "¿Cuántos metros?": "Ninguno",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope",
     "¿Con qué arma?": "Cualquiera",
     "¿Cuánta munición gasta?": "0"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al empezar el combate",
      "¿De qué?": "Combinar objetos",
      "¿Qué efecto?": "Ahorrar acciones [0] de Combinar objetos",
      "¿Con qué matiz?": "Opcional",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al empezar el combate",
      "¿De qué?": "Combinar sello e hilo",
      "¿Qué efecto?": "Ahorrar acciones [0] de Combinar sello e hilo",
      "¿Con qué matiz?": "Opcional",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al lanzarla + Con una mano libre",
      "¿De qué?": "Ataque",
      "¿Qué efecto?": "Ahorrar acciones [0] de Combinar objetos",
      "¿Con qué matiz?": "Opcional",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   }
  ],
  "mejoras": [
   {
    "cuantas": "1",
    "nivel": "Cero",
    "chakra": "15",
    "¿Cuándo?": "Al lanzarla",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "+[1] de Sigilo",
    "¿Con qué matiz?": "En Ocultar",
    "¿Para qué sirve?": "Apoyo, Buff",
    "¿A quién?": "Usuario",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "2",
    "nivel": "1",
    "chakra": "15",
    "¿Cuándo?": "Al lanzarla",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "+[1] de Sigilo",
    "¿Con qué matiz?": "En Ocultar",
    "¿Para qué sirve?": "Apoyo, Buff",
    "¿A quién?": "Usuario",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "3",
    "nivel": "1",
    "chakra": "15",
    "¿Cuándo?": "Al lanzarla",
    "¿De qué?": "Rama y Especialidad",
    "¿Qué efecto?": "Usar objetos [1]",
    "¿Con qué matiz?": "Acumulable",
    "¿Para qué sirve?": "Ninguna",
    "¿A quién?": "Usuario",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   }
  ]
 }
];
