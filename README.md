# App de Las Crónicas Shinobi

Monorepo de la app de rol narrativo (React Native + Expo, backend Node + TypeScript).

## Estructura

```
packages/
  motor/      Reglas deterministas del juego (TypeScript puro, sin dependencias)
apps/
  mobile/     App Expo (SDK 58, Expo Router, React Query, Neon Auth)
  backend/    Backend Node + Fastify + Prisma (Neon). `npm run dev` en apps/backend
```

## Motor (`packages/motor`)

Todo lo que las normas dejan al código (`normas-juego-shinobi.md`). Cada función
cita su sección.

| Módulo | Normas |
|---|---|
| `atributos.ts` — modificadores, Vida y Chakra | 7.1, 7.2, 7.3 |
| `niveles.ts` — EXP, nivel, puntos por nivel | 8.1 |
| `misiones.ts` — recompensas, fracaso, aprendizaje, contador, bloqueo de Tienda | 4.1, 4.2, 8.4, 11, 15.6 |
| `arboles.ts` — topes de ramas, especialidades y técnicas | 10 |
| `bingo.ts` — topes por rango, marca, fama, renegados, requisito de examen | 8.4, 9 |
| `rangos.ts` — mejoras de cuerpo acumuladas | 8.3 |
| `dados.ts` — tiradas, sigilo y búsqueda | 1, 13.6 |
| `vinculo.ts` — valores iniciales, límites y tramos | 11, 16.1 |
| `ryos.ts` — Ryos iniciales, precio de Tienda, inventario | 6, 8.2, 15.1, 15.5 |
| `virtudes.ts` — suma 0 | 6 |

Las pruebas usan casos de las normas y de las fichas de `personajes-del-mundo.md`.

```bash
npm install
npm run typecheck
npm test
```

## App (`apps/mobile`)

Pantallas de `app.md`: inicio, entrar (correo o Google con Neon Auth), menú con
bloqueos, creación, sesión (avatar, Vida, Chakra, chat y Bingo), aprendizaje,
ficha, normas, técnicas y tienda. Tema único en `src/theme.ts`.

```bash
cd apps/mobile
copy .env.example .env      # y pon la IP de tu PC en EXPO_PUBLIC_API_URL
npx expo start              # escanea el QR con Expo Go
```
