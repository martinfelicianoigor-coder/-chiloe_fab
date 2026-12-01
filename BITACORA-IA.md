# Bitácora de uso de IA

## 1. Prompts utilizados para definir las reglas de negocio

La persona usuaria definió las siguientes cinco reglas para el sistema:

1. **Sanitización:** Valores nulos, negativos o no numéricos en stock o costo se reemplazan por 0 en cálculos y disparan alerta de dato inválido.
2. **Disponibilidad en cascada:** Un kit o artículo con stock propio pasa a "Bloqueado por insumo faltante" si al menos una de sus dependencias tiene stock <= 0 o cantidad insuficiente.
3. **Costo acumulado:** El costo total de un kit es su costo base más la suma recursiva de (costo acumulado del hijo * cantidad).
4. **Ciclos y huérfanos:** Si una dependencia no existe en el inventario o genera un ciclo (A -> B -> A), se corta la rama, aporta 0 al costo y levanta una alerta crítica.
5. **Impacto inverso:** Al seleccionar un artículo, se identifican todos los kits que dependen directa o indirectamente de él.

El prompt de revisión técnica pidió cuestionar las reglas y presentar tres casos borde. Las observaciones registradas fueron: coerciones inesperadas de JavaScript al convertir nulos o cadenas a número; comparaciones con cantidades fraccionarias y precisión decimal; y la diferencia entre una dependencia compartida por varias ramas y un ciclo real.

## 2. Instrucciones utilizadas para generar los datos

Se solicitó crear `src/data/inventario.json` con 22 artículos de hardware, redes y electrónica, usando los campos `id`, `nombre`, `categoria`, `costoUnitario`, `stock` y `esKit`, además de los campos opcionales de descripción, mínimo de stock, estado, dependencias y compatibilidades.

El prompt pidió incluir tres kits con 2 o 3 insumos cada uno; dos stocks en cero; tres stocks inferiores a su mínimo; un stock de -5; un costo nulo; una dependencia a `INV-999`; dos artículos con dependencia circular mutua; un costo de 15 000 000; texto de nombre y descripción de más de 250 caracteres; y tres registros sin descripción, mínimo ni dependencias.

## 3. Prompts de implementación de las funcionalidades

Los prompts de implementación solicitaron:

- Crear el motor TypeScript para sanitizar costos y stock, calcular costos recursivos, evaluar disponibilidad, detectar referencias huérfanas y ciclos, y calcular impacto inverso.
- Implementar una consola Astro con Tailwind CSS v4, cuatro KPI, filtros combinables, ordenamiento, vistas de tabla y tarjetas, y detalle de ingeniería con costos, dependencias, alertas e impacto en kits.
- Aplicar un diseño administrativo NEXUS WMS en modo oscuro, con barra superior fija, barras de existencias, badges de severidad, modal/drawer y prevención de FOUC.

## 4. Errores detectados en las respuestas de la IA

- **Estilos desactualizados en desarrollo:** `package.json`, `astro.config.mjs`, `src/styles/global.css` y el import de la página tenían la configuración requerida de Tailwind v4. La instancia antigua de Astro seguía sirviendo utilidades de la página inicial anterior, por lo que el navegador podía mostrar el documento sin los estilos actuales y el SVG sin tamaño. Se identificó el CSS obsoleto y se reinició Astro.
- **FOUC del tema oscuro:** se identificó la posibilidad de que aparezca el fondo claro antes de cargar Tailwind. Se añadieron estilos críticos inline en `<html>` y `<body>` y el modal se mantiene con el atributo `hidden` mientras está cerrado.
- **Casos de datos:** la revisión pidió especial cuidado con coerciones numéricas, cantidades fraccionarias y ramas compartidas en grafos. Se ejecutó temporalmente `npx tsx src/lib/verificar.ts` sobre un kit normal, ambos artículos cíclicos, la referencia inexistente y el artículo con stock negativo. La ejecución terminó sin errores ni recursión infinita; el archivo temporal se eliminó.

## 5. Correcciones realizadas

- Se confirmó y mantuvo la integración de `@tailwindcss/vite` en `vite.plugins`, `@import "tailwindcss";` en el CSS global y el import del CSS desde la página Astro.
- Se reinició el servidor de desarrollo que servía CSS generado para una versión anterior de la página.
- Se añadieron colores de fondo y texto inline en `<html>` y `<body>` para mantener el tema oscuro durante la carga, y `hidden` nativo en el diálogo cerrado.
- Se dimensionaron los SVG con clases explícitas `h-6 w-6`, `h-5 w-5` y `h-4 w-4` según su función.
- Se conservó la navegación del modal por teclado y el cierre con Escape o botón.

## 6. Justificación de las decisiones técnicas adoptadas

- **Astro y TypeScript:** Astro entrega la página y procesa el inventario en el servidor; TypeScript da tipos explícitos a los artículos, dependencias, resultados y estados.
- **Tailwind CSS v4 con Vite:** se utiliza la integración oficial `@tailwindcss/vite` y la entrada CSS `@import "tailwindcss";`.
- **JSON local:** los 22 registros de ejemplo están separados de la presentación y el motor los importa desde `src/data/inventario.json`.
- **Set por rama en DFS:** cada recorrido copia el conjunto de IDs de la ruta actual. Así puede cortar un ciclo sin confundir un hijo compartido entre ramas hermanas con una dependencia circular. Con operaciones esperadas de `Set` en O(1), el recorrido de vértices y aristas es O(V + E) para una pasada del grafo.
- **Modal nativo:** `<dialog>` proporciona semántica de diálogo y soporte de Escape; `hidden` evita que su contenido se muestre antes de abrirse y se restaura al cerrar.
- **Estilo crítico inline:** el color de fondo y el color de texto se declaran directamente en las etiquetas raíz para evitar un destello blanco antes de que se aplique la hoja de estilos.
