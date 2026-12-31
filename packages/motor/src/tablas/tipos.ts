/** La forma de docs/revision/motor/*.json: cada técnica, con sus preguntas y una fila por efecto. */
export interface FilaTabla {
  "¿Cuándo?": string;
  "¿De qué?": string;
  "¿Qué efecto?": string;
  "¿Con qué matiz?": string;
  "¿Para qué sirve?": string;
  "¿A quién?": string;
  "¿Qué estado da?": string;
  "¿Hasta cuándo?": string;
}
export interface TecnicaTabla {
  /** Vacío en las acciones. */
  id: string;
  nombre: string;
  preguntas: Record<string, string>;
  efectos: FilaTabla[];
}
export type MejoraTabla = FilaTabla & { cuantas: string; nivel: string; chakra: string };
export interface SeccionTabla {
  rama: string;
  tecnicas: TecnicaTabla[];
  mejoras: MejoraTabla[];
}
