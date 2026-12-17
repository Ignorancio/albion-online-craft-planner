export const AODP_SERVERS = [
  {
    id: "europe",
    label: "Europe",
    baseUrl: "https://europe.albion-online-data.com/api/v2"
  },
  {
    id: "west",
    label: "Americas (West)",
    baseUrl: "https://west.albion-online-data.com/api/v2"
  },
  {
    id: "east",
    label: "Asia (East)",
    baseUrl: "https://east.albion-online-data.com/api/v2"
  }
];

export const ROYAL_CITIES = [
  "Bridgewatch",
  "Caerleon",
  "Fort Sterling",
  "Lymhurst",
  "Martlock",
  "Thetford"
];

export const AODP_LOCATIONS = [...ROYAL_CITIES, "Brecilien"];

export const LOCATION_OPTIONS = [
  { id: "BEST_ROYAL", label: "Best Price (Royal Cities)" },
  { id: "Lymhurst", label: "Lymhurst" },
  { id: "Martlock", label: "Martlock" },
  { id: "Fort Sterling", label: "Fort Sterling" },
  { id: "Thetford", label: "Thetford" },
  { id: "Bridgewatch", label: "Bridgewatch" },
  { id: "Caerleon", label: "Caerleon" },
  { id: "Brecilien", label: "Brecilien" }
];

const RESOURCE_TYPE_NAMES = {
  PLANKS: "Planks",
  METALBAR: "Metal Bar",
  LEATHER: "Leather",
  CLOTH: "Cloth"
};

const JOURNAL_TYPE_NAMES = {
  JOURNAL_MAGE: "Imbuer's Journal (Empty)",
  JOURNAL_HUNTER: "Fletcher's Journal (Empty)",
  JOURNAL_WARRIOR: "Blacksmith's Journal (Empty)"
};

const CHUNK_SIZE = 40;

export function getServerConfig(serverId) {
  return AODP_SERVERS.find((s) => s.id === serverId) || AODP_SERVERS[0];
}

export function parseAodpUtcDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string" || dateStr.startsWith("0001-01-01")) {
    return null;
  }
  const normalized = dateStr.endsWith("Z") ? dateStr : `${dateStr}Z`;
  const timestamp = Date.parse(normalized);
  return Number.isNaN(timestamp) ? null : timestamp;
}

export function formatPriceAge(dateStr) {
  const timestamp = parseAodpUtcDate(dateStr);
  if (!timestamp) {
    return "";
  }
  const diffMinutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (diffMinutes < 1) return "just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function formatSilver(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return "0";
  return Math.round(num).toLocaleString("en-US");
}

export function formatResourceLabel(resource) {
  const tierLabel = `T${resource.tier}${resource.enchantment > 0 ? `.${resource.enchantment}` : ""}`;
  const rawType = Object.keys(RESOURCE_TYPE_NAMES).find((key) =>
    (resource.resource || "").includes(key)
  );
  const typeLabel = rawType ? RESOURCE_TYPE_NAMES[rawType] : resource.resource;
  return `${tierLabel} ${typeLabel}`;
}

export function formatJournalLabel(journal) {
  const typeLabel =
    JOURNAL_TYPE_NAMES[journal.category] ||
    journal.category.replace("JOURNAL_", "").replace("_", " ");
  return `T${journal.tier} ${typeLabel}`;
}

export function resolveBestMarketQuote(records, locationFilter, priceType) {
  if (!Array.isArray(records) || records.length === 0) {
    return null;
  }

  const priceField = priceType === "buy_price_max" ? "buy_price_max" : "sell_price_min";
  const dateField = priceType === "buy_price_max" ? "buy_price_max_date" : "sell_price_min_date";

  const candidateCities =
    locationFilter === "BEST_ROYAL" ? ROYAL_CITIES : [locationFilter];

  let bestQuote = null;

  records.forEach((record) => {
    if (!candidateCities.includes(record.city)) {
      return;
    }
    const price = Number(record[priceField] || 0);
    if (!Number.isFinite(price) || price <= 0) {
      return;
    }

    if (!bestQuote || price < bestQuote.price) {
      bestQuote = {
        price,
        city: record.city,
        date: record[dateField] || "",
        quality: record.quality ?? 0
      };
    }
  });

  return bestQuote;
}

export const QUALITY_OPTIONS = [
  { id: "AVG_Q1_Q3", label: "Average (Q1–Q3)" },
  { id: 1, label: "Normal (Q1)" },
  { id: 2, label: "Good (Q2)" },
  { id: 3, label: "Outstanding (Q3)" },
  { id: 4, label: "Excellent (Q4)" },
  { id: 5, label: "Masterpiece (Q5)" }
];

export function buildCraftedItemId(itemId, tier, enchantment = 0) {
  const enchantSuffix = Number(enchantment) > 0 ? `@${enchantment}` : "";
  return `T${tier}_${itemId}${enchantSuffix}`;
}

export function resolveBlackMarketQuote(
  records,
  quality = "AVG_Q1_Q3",
  bmOrderType = "buy_price_max"
) {
  if (!Array.isArray(records) || records.length === 0) {
    return null;
  }

  const priceField = bmOrderType === "sell_price_min" ? "sell_price_min" : "buy_price_max";
  const dateField = bmOrderType === "sell_price_min" ? "sell_price_min_date" : "buy_price_max_date";

  const bestByQuality = new Map();
  records.forEach((record) => {
    if (record.city !== "Black Market") {
      return;
    }
    const q = Number(record.quality);
    const price = Number(record[priceField] || 0);
    if (!Number.isFinite(price) || price <= 0) {
      return;
    }
    const existing = bestByQuality.get(q);
    if (!existing || price > existing.price) {
      bestByQuality.set(q, {
        price,
        city: record.city,
        date: record[dateField] || "",
        quality: q
      });
    }
  });

  if (quality === "AVG_Q1_Q3") {
    const entries = [1, 2, 3]
      .map((q) => bestByQuality.get(q))
      .filter(Boolean);

    if (entries.length === 0) {
      return null;
    }

    const total = entries.reduce((sum, item) => sum + item.price, 0);
    const avgPrice = Math.round(total / entries.length);

    let latestDate = "";
    let latestMs = 0;
    entries.forEach((item) => {
      const ms = parseAodpUtcDate(item.date);
      if (ms && ms > latestMs) {
        latestMs = ms;
        latestDate = item.date;
      }
    });

    return {
      price: avgPrice,
      city: "Black Market",
      date: latestDate,
      quality: "AVG_Q1_Q3",
      qualitiesUsed: entries.map((item) => item.quality),
      breakdown: entries.map((item) => ({
        quality: item.quality,
        price: item.price
      }))
    };
  }

  return bestByQuality.get(Number(quality)) || null;
}

async function fetchPricesForLocations(serverId, itemIds, locations, qualities, signal) {
  const uniqueIds = Array.from(new Set((itemIds || []).filter(Boolean)));
  if (uniqueIds.length === 0) {
    return {};
  }

  const server = getServerConfig(serverId);
  const queryParams = new URLSearchParams();
  if (Array.isArray(locations) && locations.length > 0) {
    queryParams.set("locations", locations.join(","));
  }
  if (Array.isArray(qualities) && qualities.length > 0) {
    queryParams.set("qualities", qualities.join(","));
  }

  const queryString = queryParams.toString();
  const groupedByItem = {};

  for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
    const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);
    const encodedItems = chunk.map((id) => encodeURIComponent(id)).join(",");
    const url = `${server.baseUrl}/stats/prices/${encodedItems}.json${
      queryString ? `?${queryString}` : ""
    }`;

    const response = await fetch(url, { signal });
    if (response.status === 429) {
      throw new Error("Rate limit reached on Albion Online Data Project API. Please wait a moment and try again.");
    }
    if (!response.ok) {
      throw new Error(`Albion Data API error (${response.status})`);
    }

    const payload = await response.json();
    if (Array.isArray(payload)) {
      payload.forEach((record) => {
        if (!record?.item_id) return;
        if (!groupedByItem[record.item_id]) {
          groupedByItem[record.item_id] = [];
        }
        groupedByItem[record.item_id].push(record);
      });
    }
  }

  return groupedByItem;
}

export async function fetchMarketPrices(serverId, itemIds, signal) {
  return fetchPricesForLocations(serverId, itemIds, AODP_LOCATIONS, null, signal);
}

export async function fetchBlackMarketPrices(serverId, itemIds, signal) {
  return fetchPricesForLocations(
    serverId,
    itemIds,
    ["Black Market"],
    [1, 2, 3, 4, 5],
    signal
  );
}
