// Generado con packages/motor/scripts/tablas.mjs desde docs/revision/motor/taijutsu.json: no editar a mano.
import type { SeccionTabla } from "./tipos.js";

export const TAIJUTSU: SeccionTabla[] = [
 {
  "rama": "Base",
  "tecnicas": [
   {
    "id": "TAIJ101B",
    "nombre": "Entablar Taijutsu",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Base",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "[Velocidad/2], 2 como poco",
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
     "¿Cooldown?": "Lo dice el estado",
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al cruzarse",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Avanzar [Velocidad/2]",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Movimiento",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al cruzarse",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Entablar",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ninguna",
      "¿A quién?": "Usuario, Enemigos",
      "¿Qué estado da?": "Entablado",
      "¿Hasta cuándo?": "Lo dice el estado"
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
    "id": "TAIJ001R",
    "nombre": "Golpe Rápido",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Rama",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Brazos y Piernas",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "5",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "1",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "1 turno",
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "−[FUE/2] de Vida",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "",
    "nombre": "Cortar un jutsu",
    "preguntas": {
     "¿Qué es?": "Acción, Taijutsu, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Ninguno",
     "¿Con qué técnica va?": "Golpe Rápido",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Sin Entablado",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "En respuesta + Al dar",
      "¿De qué?": "Golpe Rápido",
      "¿Qué efecto?": "Interrumpir",
      "¿Con qué matiz?": "Contra Ninjutsu + Rango y Genjutsu + Rango",
      "¿Para qué sirve?": "Control",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "TAIJ101E",
    "nombre": "Uke Nagashi",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Rama",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Con Entablado",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "En respuesta",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Permitir Esquiva",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "En respuesta",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Permitir Bloqueo",
      "¿Con qué matiz?": "Contra Golpe Rápido y Golpe Fuerte",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al defenderse",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Encadenar Golpe Rápido [1]",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al defenderse",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "+[MDESx1] a su comparativa",
      "¿Con qué matiz?": "En Golpe Rápido encadenado",
      "¿Para qué sirve?": "Apoyo, Buff",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Siguiente comparativa"
     }
    ]
   },
   {
    "id": "TAIJ102E",
    "nombre": "Kensei No Mōi",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Especialidad, Requisito",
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
     "¿Qué nivel?": "1",
     "¿Con qué técnica va?": "Rama",
     "¿Cómo va con ella?": "En lugar de sus efectos",
     "¿Qué pide?": "Con un rival a 2 metros",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla + Sin Entablado",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Quitar cooldown de Golpe Rápido",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al lanzarla + Sin Entablado",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Sumar efectos de Golpe sigiloso",
      "¿Con qué matiz?": "En la siguiente acción",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Este turno"
     },
     {
      "¿Cuándo?": "Al ganar + Con Entablado",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Sumar efectos de Golpe sigiloso",
      "¿Con qué matiz?": "En la siguiente acción",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Este turno"
     },
     {
      "¿Cuándo?": "Al ganar + Con Entablado",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Quitar Entablado",
      "¿Con qué matiz?": "Opcional",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "TAIJ103E",
    "nombre": "Rensoku Dageki",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Rama",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Sin Entablado",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Encadenar Golpe Rápido [MDESx1]",
      "¿Con qué matiz?": "Opcional + Solo mejoras",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Golpe Rápido encadenado",
      "¿Qué efecto?": "Empuje [MFUEx1]",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Golpe Rápido encadenado",
      "¿Qué efecto?": "Avanzar [MFUEx1]",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Movimiento",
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
    "¿De qué?": "Rama",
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
    "¿De qué?": "Rama",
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
    "¿De qué?": "Rama",
    "¿Qué efecto?": "−[MDESx3] de Vida",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Ataque",
    "¿A quién?": "Enemigos",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "3",
    "nivel": "1",
    "chakra": "15",
    "¿Cuándo?": "Al cruzarse + Con Entablado",
    "¿De qué?": "Rama",
    "¿Qué efecto?": "+[1] a su comparativa",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Apoyo, Buff",
    "¿A quién?": "Usuario",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   }
  ]
 },
 {
  "rama": "Rama 2",
  "tecnicas": [
   {
    "id": "TAIJ002R",
    "nombre": "Golpe Fuerte",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Rama",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Brazos y Piernas",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "15",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "1",
     "¿Qué nivel?": "1",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "1 turno",
     "¿Cuántas veces?": "Sin tope"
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
      "¿Cuándo?": "Al dar limpio + Sin Entablado",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Sumar efectos de Golpe sigiloso",
      "¿Con qué matiz?": "En el siguiente Ataque + Mismo objetivo",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Final del turno siguiente"
     }
    ]
   },
   {
    "id": "TAIJ201E",
    "nombre": "Zutsū Uchi",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Cabeza",
     "¿Cuánto Chakra?": "15",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "1",
     "¿Con qué técnica va?": "Rama",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Sin Entablado",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al dar limpio",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Mareo [MFUEx1]",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Debilitar",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Mareado",
      "¿Hasta cuándo?": "El combate"
     }
    ]
   },
   {
    "id": "TAIJ202E",
    "nombre": "Ichi-Ni",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Golpe Rápido",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Con Entablado",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al ganar",
      "¿De qué?": "Golpe Rápido",
      "¿Qué efecto?": "Encadenar Golpe Fuerte [1]",
      "¿Con qué matiz?": "Sin comparativa",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al ganar",
      "¿De qué?": "Golpe Rápido",
      "¿Qué efecto?": "Sumar efectos de Golpe sigiloso",
      "¿Con qué matiz?": "En Golpe Fuerte encadenado",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Golpe Fuerte encadenado",
      "¿Qué efecto?": "Quitar Entablado",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "TAIJ203E",
    "nombre": "Kansetsu Uchi",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Cero",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Con Entablado",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al dar limpio + Con ventaja",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Lesión [MFUEx1]",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Lesionado",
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
    "¿De qué?": "Rama",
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
    "¿De qué?": "Rama",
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
    "¿De qué?": "Rama",
    "¿Qué efecto?": "−[MFUEx3] de Vida",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Ataque",
    "¿A quién?": "Enemigos",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "3",
    "nivel": "1",
    "chakra": "15",
    "¿Cuándo?": "Al cruzarse + Con Entablado",
    "¿De qué?": "Rama",
    "¿Qué efecto?": "+[1] a su comparativa",
    "¿Con qué matiz?": "Ninguno",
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
    "id": "TAIJ003R",
    "nombre": "Agarre",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Rama",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Mantenido",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Brazos",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "35",
     "¿Cuánto Chakra por turno?": "25",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "1",
     "¿Qué nivel?": "1",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Nada",
     "¿Cooldown?": "1 turno",
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla + Sin Entablado",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Comparativa [FUEx1]",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ninguna",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Al ganar + Sin Entablado",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Inmovilización",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Control",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Inmovilizado",
      "¿Hasta cuándo?": "Mientras dure"
     },
     {
      "¿Cuándo?": "Mientras dure + Sin Entablado",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Permitir Golpe Rápido",
      "¿Con qué matiz?": "Mismo objetivo",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Mientras dure"
     }
    ]
   },
   {
    "id": "",
    "nombre": "Llevar al agarrado",
    "preguntas": {
     "¿Qué es?": "Acción, Taijutsu, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Ninguno",
     "¿Con qué técnica va?": "Agarre",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Sin Entablado + Con un rival Inmovilizado",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al lanzarla",
      "¿De qué?": "Esta",
      "¿Qué efecto?": "Llevar consigo",
      "¿Con qué matiz?": "Mismo objetivo",
      "¿Para qué sirve?": "Control",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "",
    "nombre": "Tirar al agarrado",
    "preguntas": {
     "¿Qué es?": "Acción, Taijutsu, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "Ninguno",
     "¿Con qué técnica va?": "Agarre y Golpe Fuerte",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Sin Entablado + Con un rival Inmovilizado",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Golpe Fuerte",
      "¿Qué efecto?": "Derribar",
      "¿Con qué matiz?": "Mismo objetivo",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Derribado",
      "¿Hasta cuándo?": "Lo dice el estado"
     },
     {
      "¿Cuándo?": "Al dar",
      "¿De qué?": "Golpe Fuerte",
      "¿Qué efecto?": "Quitar Inmovilizado",
      "¿Con qué matiz?": "Mismo objetivo",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     }
    ]
   },
   {
    "id": "TAIJ301E",
    "nombre": "Sekkō Inyō",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Especialidad, Requisito",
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
     "¿Con qué técnica va?": "Rama",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Con Entablado",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al ganar",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Acumular [1] de Sellos",
      "¿Con qué matiz?": "Opcional + En lugar de Ventaja en comparativa",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Mientras dure Entablado"
     },
     {
      "¿Cuándo?": "Al acabar + Con [7-MDES] de Sellos",
      "¿De qué?": "Entablado",
      "¿Qué efecto?": "Ahorrar acciones [0] de Técnica + Sellos",
      "¿Con qué matiz?": "1 vez por Entablado",
      "¿Para qué sirve?": "Apoyo",
      "¿A quién?": "Usuario",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Final del turno siguiente"
     }
    ]
   },
   {
    "id": "TAIJ302E",
    "nombre": "Kansetsu Dageki",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Especialidad",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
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
     "¿Cuántas veces?": "Sin tope"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al ganar + Sin Entablado",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "−[FUE/2] de Vida",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Cada turno + Sin Entablado",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "−[FUE/2] de Vida",
      "¿Con qué matiz?": "Ninguno",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Ninguno",
      "¿Hasta cuándo?": "Al momento"
     },
     {
      "¿Cuándo?": "Cada turno + Sin Entablado",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Lesión [MFUEx1]",
      "¿Con qué matiz?": "Opcional + En lugar de Daño + Acumulable",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Lesionado",
      "¿Hasta cuándo?": "Lo dice el estado"
     },
     {
      "¿Cuándo?": "Cada turno + Sin Entablado + Con [más de 35] de Lesión",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Extremidad incapacitada",
      "¿Con qué matiz?": "A elegir",
      "¿Para qué sirve?": "Debilitar",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Brazo inútil o Pierna inútil",
      "¿Hasta cuándo?": "La misión"
     },
     {
      "¿Cuándo?": "Al ganar + Con Entablado + Con ventaja",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Lesión [MFUEx1]",
      "¿Con qué matiz?": "Opcional + En lugar de Ventaja en comparativa",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Lesionado",
      "¿Hasta cuándo?": "Lo dice el estado"
     }
    ]
   },
   {
    "id": "TAIJ303E",
    "nombre": "Kōsoku Shime",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Instantáneo",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "15",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "1",
     "¿Con qué técnica va?": "Rama",
     "¿Cómo va con ella?": "Además",
     "¿Qué pide?": "Sin Entablado",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "1 vez por turno"
    },
    "efectos": [
     {
      "¿Cuándo?": "Mientras dure",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Lesión [MFUEx1]",
      "¿Con qué matiz?": "Mismo objetivo",
      "¿Para qué sirve?": "Ataque",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Lesionado",
      "¿Hasta cuándo?": "Lo dice el estado"
     }
    ]
   },
   {
    "id": "TAIJ303P",
    "nombre": "Kōsoku Shime: aguantar",
    "preguntas": {
     "¿Qué es?": "Técnica, Taijutsu, Especialidad, Requisito",
     "¿Cómo afecta?": "Físico",
     "¿Cuánto dura?": "Pasiva",
     "¿Qué alcance tiene?": "Melee, Objetivo único",
     "¿Cuántos metros?": "2",
     "¿Con qué se hace?": "Nada",
     "¿Dónde da?": "Donde sea",
     "¿Cuánto Chakra?": "0",
     "¿Cuánto Chakra por turno?": "0",
     "¿Cuánto tarda en prepararse?": "Nada",
     "¿Cuántas acciones?": "0",
     "¿Qué nivel?": "1",
     "¿Con qué técnica va?": "Ninguna",
     "¿Cómo va con ella?": "Ninguno",
     "¿Qué pide?": "Tener Kōsoku Shime + Sin Entablado",
     "¿Cooldown?": "Ninguno",
     "¿Cuántas veces?": "1 vez por Agarre"
    },
    "efectos": [
     {
      "¿Cuándo?": "Al librarse el rival",
      "¿De qué?": "Rama",
      "¿Qué efecto?": "Inmovilización",
      "¿Con qué matiz?": "Sin reintento",
      "¿Para qué sirve?": "Control",
      "¿A quién?": "Enemigos",
      "¿Qué estado da?": "Inmovilizado",
      "¿Hasta cuándo?": "1 turno"
     }
    ]
   }
  ],
  "mejoras": [
   {
    "cuantas": "1",
    "nivel": "Cero",
    "chakra": "5",
    "¿Cuándo?": "Al lanzarla",
    "¿De qué?": "Rama",
    "¿Qué efecto?": "+[MDESx1] de Fuerza",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Apoyo, Buff",
    "¿A quién?": "Usuario",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "1",
    "nivel": "1",
    "chakra": "15",
    "¿Cuándo?": "Al lanzarla",
    "¿De qué?": "Rama",
    "¿Qué efecto?": "+[MDESx2] de Fuerza",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Apoyo, Buff",
    "¿A quién?": "Usuario",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "1",
    "nivel": "2",
    "chakra": "25",
    "¿Cuándo?": "Al lanzarla",
    "¿De qué?": "Rama",
    "¿Qué efecto?": "+[MDESx3] de Fuerza",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Apoyo, Buff",
    "¿A quién?": "Usuario",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   },
   {
    "cuantas": "3",
    "nivel": "1",
    "chakra": "15",
    "¿Cuándo?": "Al cruzarse + Con Entablado",
    "¿De qué?": "Rama",
    "¿Qué efecto?": "+[1] a su comparativa",
    "¿Con qué matiz?": "Ninguno",
    "¿Para qué sirve?": "Apoyo, Buff",
    "¿A quién?": "Usuario",
    "¿Qué estado da?": "Ninguno",
    "¿Hasta cuándo?": "Al momento"
   }
  ]
 }
];
