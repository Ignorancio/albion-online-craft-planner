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
