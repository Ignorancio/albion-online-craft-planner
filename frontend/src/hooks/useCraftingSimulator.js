import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { getItemFamily, calculateRrrPoints, calculateNetMaterialRequirement } from "../utils/craftingHelpers";

const generateUUID = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback for non-secure contexts (HTTP)
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

export default function useCraftingSimulator() {
  const [items, setItems] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState(() => {
    return localStorage.getItem("albion_selected_item_id") || "";
  });
  const [tier, setTier] = useState(() => {
    const saved = localStorage.getItem("albion_tier");
    return saved ? Number(saved) : 6;
  });
  const [enchantment, setEnchantment] = useState(() => {
    const saved = localStorage.getItem("albion_enchantment");
    return saved ? Number(saved) : 0;
  });
  const [familyBonuses, setFamilyBonuses] = useState(() => {
    try {
      const saved = localStorage.getItem("albion_family_bonuses");
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      console.error("Error reading familyBonuses from localStorage", e);
      return {};
    }
  });
  const [rrrSettings, setRrrSettings] = useState(() => {
    try {
      const saved = localStorage.getItem("albion_rrr_settings");
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error("Error reading rrrSettings from localStorage", e);
    }
    return Object.fromEntries(
      ["Lymhurst", "Martlock", "Fort Sterling", "Thetford", "Bridgewatch"].map((biome) => [
        biome,
        { regionQuality: 6, hoPower: 7 }
      ]),
    );
  });
  const [resourceMultipliers, setResourceMultipliers] = useState({});
  const [journalLimits, setJournalLimits] = useState({});
  const [plannedItems, setPlannedItems] = useState(() => {
    try {
      const saved = localStorage.getItem("albion_planned_items");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Error reading plannedItems from localStorage", e);
      return [];
    }
  });
  const [acquiredResources, setAcquiredResources] = useState(() => {
    try {
      const saved = localStorage.getItem("albion_acquired_resources");
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      console.error("Error reading acquiredResources from localStorage", e);
      return {};
    }
  });
  const [loading, setLoading] = useState(true);
  const [recentlyAddedIds, setRecentlyAddedIds] = useState([]);
  const recentlyAddedTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (recentlyAddedTimerRef.current) {
        clearTimeout(recentlyAddedTimerRef.current);
      }
    };
  }, []);

  const markRecentlyAdded = useCallback((entries) => {
    const ids = entries.map((entry) => entry.id);
    setRecentlyAddedIds(ids);
    if (recentlyAddedTimerRef.current) {
      clearTimeout(recentlyAddedTimerRef.current);
    }
    recentlyAddedTimerRef.current = setTimeout(() => {
      setRecentlyAddedIds([]);
      recentlyAddedTimerRef.current = null;
    }, 2200);
  }, []);

  const [familyToCity, setFamilyToCity] = useState({});
  const [itemFamilies, setItemFamilies] = useState([]);
  const [familyMapping, setFamilyMapping] = useState({});

  const getLocalItemFamily = useCallback((item) => {
    return getItemFamily(item, familyMapping);
  }, [familyMapping]);

  const sortedItems = useMemo(() => {
    return [...items].sort((left, right) =>
      (left.item_name || "").localeCompare(right.item_name || "", "es", {
        sensitivity: "base",
      }),
    );
  }, [items]);

  const selectedItem = useMemo(() => {
    return sortedItems.find((item) => item.item_id === selectedItemId) || null;
  }, [selectedItemId, sortedItems]);

  useEffect(() => {
    localStorage.setItem("albion_planned_items", JSON.stringify(plannedItems));
  }, [plannedItems]);

  useEffect(() => {
    localStorage.setItem("albion_acquired_resources", JSON.stringify(acquiredResources));
  }, [acquiredResources]);

  useEffect(() => {
    localStorage.setItem("albion_rrr_settings", JSON.stringify(rrrSettings));
  }, [rrrSettings]);

  useEffect(() => {
    localStorage.setItem("albion_family_bonuses", JSON.stringify(familyBonuses));
  }, [familyBonuses]);

  useEffect(() => {
    if (selectedItemId) {
      localStorage.setItem("albion_selected_item_id", selectedItemId);
    }
  }, [selectedItemId]);

  useEffect(() => {
    localStorage.setItem("albion_tier", String(tier));
  }, [tier]);

  useEffect(() => {
    localStorage.setItem("albion_enchantment", String(enchantment));
  }, [enchantment]);

  useEffect(() => {
    let cancelled = false;

    async function loadAppData() {
      try {
        const [recipesResponse, multipliersResponse, journalLimitsResponse, familiesConfigResponse] =
          await Promise.all([
            fetch("/crafting_recipes.json"),
            fetch("/resource_multipliers.json"),
            fetch("/journals_fame.json"),
            fetch("/families_config.json"),
          ]);

        if (!recipesResponse.ok || !multipliersResponse.ok || !familiesConfigResponse.ok) {
          throw new Error("No se pudo cargar alguno de los archivos JSON");
        }

        const recipesData = await recipesResponse.json();
        const multipliersData = await multipliersResponse.json();
        const journalLimitsData = await journalLimitsResponse.json();
        const familiesConfigData = await familiesConfigResponse.json();

        if (!cancelled) {
          const normalizedItems = Array.isArray(recipesData) ? recipesData : [];
          setItems(normalizedItems);
          setSelectedItemId((prev) => {
            const exists = normalizedItems.some(item => item.item_id === prev);
            return exists ? prev : (normalizedItems[0]?.item_id || "");
          });

          setResourceMultipliers(multipliersData || {});
          setJournalLimits(journalLimitsData || {});

          setFamilyToCity(familiesConfigData.familyToCity || {});
          setItemFamilies(familiesConfigData.itemFamilies || []);
          setFamilyMapping(familiesConfigData.familyMapping || {});
        }
      } catch (fetchError) {
        console.error("Error cargando los datos de la app:", fetchError);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAppData();

    return () => {
      cancelled = true;
    };
  }, []);

  const calculateEntryRrr = useCallback((entry) => {
    const family = getLocalItemFamily(entry);
    const biome = familyToCity[family];
    const activeBiome = ["Lymhurst", "Martlock", "Fort Sterling", "Thetford", "Bridgewatch"].includes(biome) ? biome : "Martlock";
    
    const setting = rrrSettings[activeBiome] || { regionQuality: 6, hoPower: 7 };
    const regionQuality = setting.regionQuality || 1;
    const hoPower = setting.hoPower || 1;

    const basePoints = calculateRrrPoints(regionQuality, hoPower);
    const bonoFoco = entry.usarFoco ? 59.0 : 0.0;
    const customFamilyBonus = Number(familyBonuses[family] || 0);

    const totalPoints = basePoints + bonoFoco + customFamilyBonus;
    return totalPoints > 0 ? (totalPoints / (100.0 + totalPoints)) * 100.0 : 0;
  }, [rrrSettings, familyBonuses, familyToCity, getLocalItemFamily]);

  const getEntryCity = useCallback((entry) => {
    const family = getLocalItemFamily(entry);
    const biome = familyToCity[family];
    return ["Lymhurst", "Martlock", "Fort Sterling", "Thetford", "Bridgewatch"].includes(biome)
      ? biome
      : "Martlock";
  }, [familyToCity, getLocalItemFamily]);

  const rrrCalculators = useMemo(() => {
    const biomes = ["Lymhurst", "Martlock", "Fort Sterling", "Thetford", "Bridgewatch"];
    return biomes.map((biome) => {
      const setting = rrrSettings[biome] || { regionQuality: 6, hoPower: 7 };
      const regionQuality = setting.regionQuality || 1;
      const hoPower = Number(setting.hoPower || 1);

      const basePoints = calculateRrrPoints(regionQuality, hoPower);
      const rrr = basePoints > 0 ? (basePoints / (100.0 + basePoints)) * 100.0 : 0;
      const multiplier = rrr >= 100 ? 1 : 1 / (1 - rrr / 100);

      // reconstruct structures for UI compatibility
      const bonoCalidad = 5.0 * (regionQuality - 1);
      let bonoPoder = 1.0;
      for (let k = 1; k < hoPower; ++k) {
        bonoPoder += Math.max(10.75 - k, 5.75);
      }

      return {
        biome,
        regionQuality,
        hoPower,
        bonoCalidad,
        bonoPoder,
        totalPoints: basePoints,
        rrr,
        multiplier
      };
    });
  }, [rrrSettings]);

  const aggregatedPlannedResources = useMemo(() => {
    const resourceRequestsMap = new Map();

    plannedItems.forEach((entry) => {
      const quantity = Number(entry.quantity || 0);
      if (quantity <= 0) {
        return;
      }

      const lookupKey = `${entry.tier}.${entry.enchantment}`;
      const fameMultiplier = resourceMultipliers[lookupKey] ?? 0;

      const tierTag = `T${entry.tier}`;
      const enchantTag =
        entry.enchantment > 0
          ? `_LEVEL${entry.enchantment}@${entry.enchantment}`
          : "";

      const rrr = calculateEntryRrr(entry);
      const rrrFactor = rrr / 100;

      const rawPrimary = Number(entry.primary_resource_quantity || 0);
      if (rawPrimary > 0 && entry.primary_resource_type) {
        const primaryKey = `${tierTag}_${entry.primary_resource_type}${enchantTag}`;
        if (!resourceRequestsMap.has(primaryKey)) {
          resourceRequestsMap.set(primaryKey, {
            id: primaryKey,
            resource: primaryKey,
            image_url: `https://render.albiononline.com/v1/item/${primaryKey}.png`,
            tier: entry.tier,
            enchantment: entry.enchantment,
            fameMultiplier,
            requests: [],
            grossTotalQuantity: 0,
          });
        }
        const group = resourceRequestsMap.get(primaryKey);
        group.requests.push({
          costoBase: rawPrimary,
          cantidad: quantity,
          rrrFactor,
        });
        group.grossTotalQuantity += rawPrimary * quantity;
      }

      const rawSecondary = Number(entry.secondary_resource_quantity || 0);
      if (rawSecondary > 0 && entry.secondary_resource_type) {
        const secondaryKey = `${tierTag}_${entry.secondary_resource_type}${enchantTag}`;
        if (!resourceRequestsMap.has(secondaryKey)) {
          resourceRequestsMap.set(secondaryKey, {
            id: secondaryKey,
            resource: secondaryKey,
            image_url: `https://render.albiononline.com/v1/item/${secondaryKey}.png`,
            tier: entry.tier,
            enchantment: entry.enchantment,
            fameMultiplier,
            requests: [],
            grossTotalQuantity: 0,
          });
        }
        const group = resourceRequestsMap.get(secondaryKey);
        group.requests.push({
          costoBase: rawSecondary,
          cantidad: quantity,
          rrrFactor,
        });
        group.grossTotalQuantity += rawSecondary * quantity;
      }
    });

    const results = [];
    resourceRequestsMap.forEach((group) => {
      const netQuantity = calculateNetMaterialRequirement(group.requests);
      if (netQuantity > 0) {
        results.push({
          id: group.id,
          resource: group.resource,
          image_url: group.image_url,
          tier: group.tier,
          enchantment: group.enchantment,
          quantity: netQuantity,
          fameTotal: group.grossTotalQuantity * group.fameMultiplier,
        });
      }
    });

    return results.sort((left, right) => {
      if (left.tier !== right.tier) {
        return left.tier - right.tier;
      }
      if (left.enchantment !== right.enchantment) {
        return left.enchantment - right.enchantment;
      }
      const resourceLeft = left.resource.split("_")[1] || left.resource;
      const resourceRight = right.resource.split("_")[1] || right.resource;
      return resourceLeft.localeCompare(resourceRight, "es", {
        sensitivity: "base",
      });
    });
  }, [plannedItems, resourceMultipliers, calculateEntryRrr]);

  const aggregatedPlannedArtifacts = useMemo(() => {
    const artifactMap = new Map();
    const itemLookup = new Map(items.map((i) => [i.item_id, i]));

    plannedItems.forEach((entry) => {
      const quantity = Number(entry.quantity || 0);
      if (quantity <= 0) return;

      const artifactId = entry.artifact_id || itemLookup.get(entry.item_id)?.artifact_id;
      const artifactName = entry.artifact_name || itemLookup.get(entry.item_id)?.artifact_name || artifactId;

      if (!artifactId || artifactId === "null") return;

      const fullId = `T${entry.tier}_${artifactId}`;

      if (!artifactMap.has(fullId)) {
        artifactMap.set(fullId, {
          id: fullId,
          tier: entry.tier,
          artifact_id: artifactId,
          artifact_name: artifactName,
          quantity: 0,
          image_url: `https://render.albiononline.com/v1/item/${fullId}.png`,
        });
      }

      const group = artifactMap.get(fullId);
      group.quantity += quantity;
    });

    const results = Array.from(artifactMap.values());

    return results.sort((a, b) => {
      const nameA = a.artifact_name || a.artifact_id || "";
      const nameB = b.artifact_name || b.artifact_id || "";
      const nameComparison = nameA.localeCompare(nameB, "es", {
        sensitivity: "base",
      });

      if (nameComparison !== 0) {
        return nameComparison;
      }
      return a.tier - b.tier;
    });
  }, [plannedItems, items]);

  const getEntryFameTotal = useCallback((entry) => {
    const lookupKey = `${entry.tier}.${entry.enchantment}`;
    const fameMultiplier = resourceMultipliers[lookupKey] ?? 0;

    const quantity = Number(entry.quantity || 0);
    const primaryTotal =
      Number(entry.primary_resource_quantity || 0) * quantity;
    const secondaryTotal =
      Number(entry.secondary_resource_quantity || 0) * quantity;

    return (primaryTotal + secondaryTotal) * fameMultiplier;
  }, [resourceMultipliers]);

  const buildItemImageUrl = (itemId, targetTier, targetEnchantment) => {
    const enchantSuffix = targetEnchantment > 0 ? `%40${targetEnchantment}` : "";
    return `https://render.albiononline.com/v1/item/T${targetTier}_${itemId}${enchantSuffix}.png?quality=1`;
  };

  const renderImageUrl = useMemo(() => {
    if (!selectedItem) {
      return "";
    }

    return buildItemImageUrl(selectedItem.item_id, tier, enchantment);
  }, [enchantment, selectedItem, tier]);

  function createPlannedEntry(item, entryTier, entryEnchantment) {
    return {
      id: generateUUID(),
      item_id: item.item_id,
      item_name: item.item_name,
      tier: entryTier,
      enchantment: entryEnchantment,
      quantity: 1,
      primary_resource_quantity: item.primary_resource_quantity || 0,
      primary_resource_type: item.primary_resource_type || "",
      secondary_resource_quantity:
        item.secondary_resource_quantity || 0,
      secondary_resource_type: item.secondary_resource_type || "",
      artifact_id: item.artifact_id || null,
      artifact_name: item.artifact_name || null,
      image_url: buildItemImageUrl(item.item_id, entryTier, entryEnchantment),
      category_id: item.category_id || 0,
      subcategory_id: item.subcategory_id || 0,
      spec_id: item.spec_id || 0,
      usarFoco: false,
      completed: false
    };
  }

  function addCurrentToPlan() {
    if (!selectedItem) {
      return;
    }

    const newEntry = createPlannedEntry(selectedItem, tier, enchantment);
    setPlannedItems((current) => [newEntry, ...current]);
    markRecentlyAdded([newEntry]);
  }

  function addVariantsToPlan(variants) {
    if (!selectedItem || !Array.isArray(variants) || variants.length === 0) {
      return;
    }

    const sortedVariants = [...variants].sort((a, b) =>
      a.tier !== b.tier ? a.tier - b.tier : a.enchantment - b.enchantment
    );

    const newEntries = sortedVariants.map(({ tier: entryTier, enchantment: entryEnchant }) =>
      createPlannedEntry(selectedItem, entryTier, entryEnchant)
    );

    setPlannedItems((current) => [...newEntries, ...current]);
    markRecentlyAdded(newEntries);
  }

  function removePlannedItem(id) {
    setPlannedItems((current) => current.filter((entry) => entry.id !== id));
    setRecentlyAddedIds((current) => current.filter((itemId) => itemId !== id));
  }

  function updatePlannedQuantity(id, qtyString) {
    if (qtyString === "") {
      setPlannedItems((current) =>
        current.map((entry) => {
          if (entry.id !== id) return entry;
          return { ...entry, quantity: "" };
        })
      );
      return;
    }

    const parsed = parseInt(qtyString, 10);
    const validQty = isNaN(parsed) || parsed < 1 ? 1 : parsed;

    setPlannedItems((current) =>
      current.map((entry) => {
        if (entry.id !== id) {
          return entry;
        }

        return {
          ...entry,
          quantity: validQty,
        };
      }),
    );
  }

  function togglePlannedFoco(id) {
    setPlannedItems((current) =>
      current.map((entry) =>
        entry.id === id ? { ...entry, usarFoco: !entry.usarFoco } : entry
      )
    );
  }

  function togglePlannedCompleted(id) {
    setPlannedItems((current) =>
      current.map((entry) =>
        entry.id === id ? { ...entry, completed: !entry.completed } : entry
      )
    );
  }

  const updateAcquiredResource = useCallback((resourceId, value) => {
    setAcquiredResources((current) => {
      const parsed = parseInt(value, 10);
      const validVal = isNaN(parsed) || parsed < 0 ? 0 : parsed;
      return {
        ...current,
        [resourceId]: validVal,
      };
    });
  }, []);

  const addAcquiredResource = useCallback((resourceId, delta) => {
    setAcquiredResources((current) => {
      const parsed = parseInt(delta, 10);
      if (isNaN(parsed) || parsed <= 0) {
        return current;
      }
      const existing = Number(current[resourceId] || 0);
      return {
        ...current,
        [resourceId]: existing + parsed,
      };
    });
  }, []);

  const clearAcquiredResources = useCallback(() => {
    setAcquiredResources({});
  }, []);

  function clearPlan() {
    setPlannedItems([]);
    setAcquiredResources({});
    setRecentlyAddedIds([]);
  }

  function updateRrrSetting(biome, field, value) {
    setRrrSettings((current) => ({
      ...current,
      [biome]: {
        ...current[biome],
        [field]:
          field === "hoPower"
            ? Math.max(0, Number(value) || 0)
            : Number(value) || 4,
      },
    }));
  }

  const totalPlanFame = useMemo(() => {
    return plannedItems.reduce((acc, entry) => {
      const lookupKey = `${entry.tier}.${entry.enchantment ?? 0}`;
      const multiplier = resourceMultipliers[lookupKey] ?? 0;

      const baseResources =
        Number(entry.primary_resource_quantity || 0) +
        Number(entry.secondary_resource_quantity || 0);

      const itemFame = baseResources * Number(entry.quantity || 0) * multiplier;

      return acc + itemFame;
    }, 0);
  }, [plannedItems, resourceMultipliers]);

  const filledJournalsSummary = useMemo(() => {
    const fameByGroup = {};

    const CATEGORY_KEY = {
      1: "JOURNAL_MAGE",
      2: "JOURNAL_HUNTER",
      3: "JOURNAL_WARRIOR",
    };

    plannedItems.forEach((entry) => {
      const category = CATEGORY_KEY[entry.category_id] || "UNKNOWN";
      const tier = String(entry.tier);
      const enchantment = entry.enchantment ?? 0;

      const lookupKey = `${tier}.${enchantment}`;
      const multiplier = resourceMultipliers[lookupKey] ?? 0;

      const baseResources =
        Number(entry.primary_resource_quantity || 0) +
        Number(entry.secondary_resource_quantity || 0);

      const itemFame = baseResources * Number(entry.quantity || 0) * multiplier;

      if (itemFame <= 0) return;

      if (!fameByGroup[category]) {
        fameByGroup[category] = {};
      }
      if (!fameByGroup[category][tier]) {
        fameByGroup[category][tier] = 0;
      }

      fameByGroup[category][tier] += itemFame;
    });

    const results = [];

    Object.entries(fameByGroup).forEach(([category, tiers]) => {
      Object.entries(tiers).forEach(([tier, accumulatedFame]) => {
        const limit = journalLimits[tier] || 1;
        const exactBooks = accumulatedFame / limit;
        const journalId = `T${tier}_${category}_EMPTY`;

        results.push({
          id: journalId,
          category,
          tier: Number(tier),
          accumulatedFame,
          fullBooks: Math.ceil(exactBooks),
          partialPercentage: Math.round((exactBooks % 1) * 100),
          image_url: `https://render.albiononline.com/v1/item/${journalId}.png`,
        });
      });
    });

    return results.sort((a, b) => {
      if (a.category === b.category) {
        return a.tier - b.tier;
      }
      return a.category.localeCompare(b.category);
    });
  }, [plannedItems, resourceMultipliers, journalLimits]);

  return {
    items,
    selectedItemId,
    setSelectedItemId,
    tier,
    setTier,
    enchantment,
    setEnchantment,
    familyBonuses,
    setFamilyBonuses,
    rrrSettings,
    plannedItems,
    recentlyAddedIds,
    loading,
    itemFamilies,
    sortedItems,
    selectedItem,
    calculateEntryRrr,
    getEntryCity,
    rrrCalculators,
    aggregatedPlannedResources,
    aggregatedPlannedArtifacts,
    getEntryFameTotal,
    renderImageUrl,
    addCurrentToPlan,
    addVariantsToPlan,
    removePlannedItem,
    updatePlannedQuantity,
    togglePlannedFoco,
    togglePlannedCompleted,
    clearPlan,
    updateRrrSetting,
    totalPlanFame,
    filledJournalsSummary,
    acquiredResources,
    updateAcquiredResource,
    addAcquiredResource,
    clearAcquiredResources
  };
}
