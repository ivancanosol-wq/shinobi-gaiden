/**
 * Solo para las pruebas: los golpes tiran 1d20 y un 20 suma daño (normas 13.1). Aquí el azar no
 * llega nunca al 20, para que los números sean fijos; quien prueba el crítico fuerza Math.random.
 */
const azar = Math.random;
Math.random = () => azar() * 0.95;
