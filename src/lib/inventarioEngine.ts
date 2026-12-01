import inventarioData from "../data/inventario.json";

export type EstadoDisponibilidad =
  | "Sin stock"
  | "Bloqueado por insumo faltante"
  | "Stock crítico"
  | "Disponible";

export interface DependenciaInventario {
  id: string;
  cantidad: number;
}

export interface ArticuloInventario {
  id: string;
  nombre: string;
  descripcion?: string;
  categoria: string;
  costoUnitario: number | null;
  stock: number;
  stockMinimo?: number;
  estado?: "disponible" | "agotado" | "descontinuado";
  esKit: boolean;
  dependencias?: DependenciaInventario[];
  compatibilidades?: string[];
}

export interface ResultadoCosto {
  costo: number;
  alertas: string[];
}

export type MapaArticulos = Map<string, ArticuloInventario>;

export interface ArticuloProcesado extends ArticuloInventario {
  costoAcumulado: number;
  disponibilidad: EstadoDisponibilidad;
  impactoInverso: string[];
  alertas: string[];
  alertasCriticas: string[];
}

interface NumeroSanitizado {
  valor: number;
  invalido: boolean;
}

function sanitizarNumero(valor: unknown): NumeroSanitizado {
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) {
    return { valor: 0, invalido: true };
  }

  return { valor, invalido: false };
}

export function evaluarDisponibilidad(
  articulo: ArticuloInventario,
  mapaArticulos: MapaArticulos,
  visitados: Set<string> = new Set(),
): EstadoDisponibilidad {
  const stock = sanitizarNumero(articulo.stock).valor;

  if (stock <= 0 || articulo.estado === "agotado") {
    return "Sin stock";
  }

  // Un ciclo no permite demostrar que el insumo estará disponible.
  if (visitados.has(articulo.id)) {
    return "Bloqueado por insumo faltante";
  }

  const visitadosRama = new Set(visitados);
  visitadosRama.add(articulo.id);

  for (const dependencia of articulo.dependencias ?? []) {
    const hijo = mapaArticulos.get(dependencia.id);
    if (!hijo) {
      return "Bloqueado por insumo faltante";
    }

    const stockHijo = sanitizarNumero(hijo.stock).valor;
    const cantidad = sanitizarNumero(dependencia.cantidad).valor;
    if (stockHijo <= 0 || stockHijo < cantidad) {
      return "Bloqueado por insumo faltante";
    }

    const disponibilidadHijo = evaluarDisponibilidad(
      hijo,
      mapaArticulos,
      new Set(visitadosRama),
    );
    if (
      disponibilidadHijo === "Sin stock" ||
      disponibilidadHijo === "Bloqueado por insumo faltante"
    ) {
      return "Bloqueado por insumo faltante";
    }
  }

  const stockMinimo = sanitizarNumero(articulo.stockMinimo ?? 0).valor;
  if (stock < stockMinimo) {
    return "Stock crítico";
  }

  return "Disponible";
}

export function obtenerImpactoInverso(
  idObjetivo: string,
  listaArticulos: ArticuloInventario[],
): ArticuloInventario[] {
  const mapaArticulos: MapaArticulos = new Map(
    listaArticulos.map((articulo) => [articulo.id, articulo]),
  );

  function dependeDeObjetivo(
    idArticulo: string,
    visitados: Set<string>,
  ): boolean {
    if (visitados.has(idArticulo)) {
      return false;
    }

    const articulo = mapaArticulos.get(idArticulo);
    if (!articulo) {
      return false;
    }

    const visitadosRama = new Set(visitados);
    visitadosRama.add(idArticulo);

    for (const dependencia of articulo.dependencias ?? []) {
      if (
        dependencia.id === idObjetivo ||
        dependeDeObjetivo(dependencia.id, new Set(visitadosRama))
      ) {
        return true;
      }
    }

    return false;
  }

  return listaArticulos.filter(
    (articulo) =>
      articulo.id !== idObjetivo &&
      dependeDeObjetivo(articulo.id, new Set()),
  );
}

export function calcularCostoAcumulado(
  id: string,
  mapaArticulos: MapaArticulos,
  visitados: Set<string> = new Set(),
): ResultadoCosto {
  const articulo = mapaArticulos.get(id);
  if (!articulo) {
    return { costo: 0, alertas: [`Dependencia inexistente: ${id}`] };
  }

  if (visitados.has(id)) {
    return {
      costo: 0,
      alertas: [`Dependencia circular detectada en ${id}`],
    };
  }

  const visitadosRama = new Set(visitados);
  visitadosRama.add(id);

  const costoBase = sanitizarNumero(articulo.costoUnitario);
  let costo = costoBase.valor;
  const alertas: string[] = [];

  if (costoBase.invalido) {
    alertas.push(`Dato inválido en costoUnitario de ${id}`);
  }

  for (const dependencia of articulo.dependencias ?? []) {
    const cantidad = sanitizarNumero(dependencia.cantidad);
    if (cantidad.invalido) {
      alertas.push(`Dato inválido en cantidad de dependencia de ${id}`);
    }

    const resultadoHijo = calcularCostoAcumulado(
      dependencia.id,
      mapaArticulos,
      new Set(visitadosRama),
    );
    costo += resultadoHijo.costo * cantidad.valor;
    alertas.push(...resultadoHijo.alertas);
  }

  return { costo, alertas };
}

export function procesarInventario(): ArticuloProcesado[] {
  const articulos = inventarioData as ArticuloInventario[];
  const mapaArticulos: MapaArticulos = new Map(
    articulos.map((articulo) => [articulo.id, articulo]),
  );

  return articulos.map((articulo) => {
    const resultadoCosto = calcularCostoAcumulado(articulo.id, mapaArticulos);
    const alertas = [...resultadoCosto.alertas];

    if (sanitizarNumero(articulo.stock).invalido) {
      alertas.push(`Dato inválido en stock de ${articulo.id}`);
    }

    const alertasCriticas = alertas.filter(
      (alerta) =>
        alerta.startsWith("Dependencia inexistente:") ||
        alerta.startsWith("Dependencia circular detectada en "),
    );

    return {
      ...articulo,
      costoAcumulado: resultadoCosto.costo,
      disponibilidad: evaluarDisponibilidad(articulo, mapaArticulos),
      impactoInverso: obtenerImpactoInverso(articulo.id, articulos).map(
        (dependiente) => dependiente.id,
      ),
      alertas,
      alertasCriticas,
    };
  });
}
