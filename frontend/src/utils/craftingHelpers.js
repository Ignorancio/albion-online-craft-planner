/**
 * Pure helper function to find the item family based on category/spec IDs.
 */
export function getItemFamily(item, familyMapping) {
  if (!item) return "Sin Bono / Offhand";
  const c = item.category_id;
  const s = item.subcategory_id;
  const sp = item.spec_id;

  if (
    (c === 1 && s === 4 && sp === 1) ||
    (c === 2 && s === 4 && sp === 3) ||
    (c === 3 && s === 4 && sp === 5)
  ) {
    return "Off Hands";
  }

  const key = `${c}.${s}.${sp}`;
  return familyMapping[key] || "Sin Bono / Offhand";
}

/**
 * Calculates base RRR points from region quality and Hideout power.
 */
export function calculateRrrPoints(regionQuality, hoPower) {
  const bonoCalidad = 5.0 * (regionQuality - 1);
  let bonoPoder = 1.0;
  for (let k = 1; k < hoPower; ++k) {
    bonoPoder += Math.max(10.75 - k, 5.75);
  }
  return bonoCalidad + bonoPoder;
}

/**
 * Calculates net materials needed for a single item batch (starting with 0 returned balance).
 * Based on Albion Online crafting return mechanics (see example.py formula).
 */
export function calculateSingleItemNetMaterial(costoBase, cantidad, rrrFactor) {
  if (cantidad <= 0 || costoBase <= 0) return 0;
  if (cantidad === 1) return costoBase;
  const devolucionPorUnidad = Math.floor(costoBase * rrrFactor);
  return costoBase + (cantidad - 1) * Math.max(0, costoBase - devolucionPorUnidad);
}

/**
 * Calculates net materials needed for a sequence of crafting requests of the SAME material,
 * accounting for integer resource return per unit and carry-over returned balance between crafts.
 * Based on Albion Online crafting return mechanics (see example.py formula).
 */
export function calculateNetMaterialRequirement(requests) {
  let totalNecesario = 0;
  let saldoPrevio = 0;

  for (const req of requests) {
    const { costoBase, cantidad, rrrFactor } = req;
    if (cantidad <= 0 || costoBase <= 0) continue;

    const devolucionPorUnidad = Math.floor(costoBase * rrrFactor);

    // 1. Primera unidad usando el saldo devuelto del objeto anterior
    const costoPrimeraUnidad = Math.max(0, costoBase - saldoPrevio);

    // 2. Las unidades restantes de este mismo objeto
    const costoUnidadesRestantes = (cantidad - 1) * Math.max(0, costoBase - devolucionPorUnidad);

    // Acumular costo
    totalNecesario += costoPrimeraUnidad + costoUnidadesRestantes;

    // Guardar la devolución para el siguiente objeto
    if (cantidad === 1) {
      saldoPrevio = Math.max(0, saldoPrevio - costoBase) + devolucionPorUnidad;
    } else {
      saldoPrevio = devolucionPorUnidad;
    }
  }

  return totalNecesario;
}

