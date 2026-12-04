/** Error del backend (o de la demo): código HTTP y el motivo que devuelve. */
export class ErrorApi extends Error {
  constructor(
    public estado: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}
