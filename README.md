# ChiloéFab · Control de Taller & Suministros

Consola de taller construida con Astro, TypeScript y Tailwind CSS v4. Incluye un motor de reglas para disponibilidad, costos acumulados, alertas de integridad e impacto inverso sobre kits.

## Requisitos

- Node.js `>=22.23.4`
- npm

## Instalación y ejecución

Desde la raíz del proyecto:

```sh
npm install
npm run dev
```

Astro mostrará en la terminal la dirección local donde queda disponible la consola.

## Compilar y previsualizar

```sh
npm run build
npm run preview
```

La compilación estática se genera en `dist/`.

## Datos y configuración

- Inventario de ejemplo: `src/data/inventario.json`.
- Motor de reglas: `src/lib/inventarioEngine.ts`.
- Página de la consola: `src/pages/index.astro`.
- Tailwind CSS v4 se integra mediante `@tailwindcss/vite` en `astro.config.mjs` y `@import "tailwindcss";` en `src/styles/global.css`.

Los registros del JSON incluyen ejemplos intencionales de dependencias cíclicas, una referencia inexistente y datos inválidos para revisar las alertas del motor.

