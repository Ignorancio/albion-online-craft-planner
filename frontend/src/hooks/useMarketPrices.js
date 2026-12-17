import { useState, useEffect, useCallback, useRef } from "react";
import { fetchMarketPrices } from "../utils/albionDataApi";

function readStorageJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`Error reading ${key} from localStorage`, error);
    return fallback;
  }
}

export default function useMarketPrices(itemIds = []) {
  const [serverId, setServerId] = useState(() => {
    return localStorage.getItem("albion_aodp_server") || "europe";
  });
  const [locationFilter, setLocationFilter] = useState(() => {
    return localStorage.getItem("albion_aodp_city") || "BEST_ROYAL";
  });
  const [priceType, setPriceType] = useState(() => {
    return localStorage.getItem("albion_aodp_price_type") || "sell_price_min";
  });
  const [quantityBasis, setQuantityBasis] = useState(() => {
    const saved = localStorage.getItem("albion_cost_quantity_basis");
    return saved === "total" ? "total" : "remaining";
  });
  const [recordsByServer, setRecordsByServer] = useState(() =>
    readStorageJson("albion_aodp_records", {})
  );
  const [lastFetchedByServer, setLastFetchedByServer] = useState(() =>
    readStorageJson("albion_aodp_fetched_at", {})
  );
  const [manualPrices, setManualPrices] = useState(() =>
    readStorageJson("albion_cost_manual_prices", {})
  );
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [fetchError, setFetchError] = useState("");

  const abortControllerRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("albion_aodp_server", serverId);
  }, [serverId]);

  useEffect(() => {
    localStorage.setItem("albion_aodp_city", locationFilter);
  }, [locationFilter]);

  useEffect(() => {
    localStorage.setItem("albion_aodp_price_type", priceType);
  }, [priceType]);

  useEffect(() => {
    localStorage.setItem("albion_cost_quantity_basis", quantityBasis);
  }, [quantityBasis]);

  useEffect(() => {
    try {
      localStorage.setItem("albion_aodp_records", JSON.stringify(recordsByServer));
    } catch (error) {
      console.error("Error saving albion_aodp_records to localStorage", error);
    }
  }, [recordsByServer]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "albion_aodp_fetched_at",
        JSON.stringify(lastFetchedByServer)
      );
    } catch (error) {
      console.error("Error saving albion_aodp_fetched_at to localStorage", error);
    }
  }, [lastFetchedByServer]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "albion_cost_manual_prices",
        JSON.stringify(manualPrices)
      );
    } catch (error) {
      console.error("Error saving albion_cost_manual_prices to localStorage", error);
    }
  }, [manualPrices]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const refreshPrices = useCallback(
    async (overrideServerId) => {
      const targetServer = overrideServerId || serverId;
      const uniqueIds = Array.from(new Set(itemIds.filter(Boolean)));
      if (uniqueIds.length === 0) {
        setFetchError("");
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoadingPrices(true);
      setFetchError("");

      try {
        const fetched = await fetchMarketPrices(
          targetServer,
          uniqueIds,
          controller.signal
        );

        setRecordsByServer((current) => ({
          ...current,
          [targetServer]: {
            ...(current[targetServer] || {}),
            ...fetched
          }
        }));
        setLastFetchedByServer((current) => ({
          ...current,
          [targetServer]: Date.now()
        }));
      } catch (error) {
        if (error?.name !== "AbortError") {
          setFetchError(
            error?.message || "Failed to fetch prices from Albion Online Data Project."
          );
        }
      } finally {
        if (abortControllerRef.current === controller) {
          setLoadingPrices(false);
          abortControllerRef.current = null;
        }
      }
    },
    [itemIds, serverId]
  );

  const changeServer = useCallback(
    (nextServerId) => {
      setServerId(nextServerId);
      refreshPrices(nextServerId);
    },
    [refreshPrices]
  );

  const updateManualPrice = useCallback((itemId, rawValue) => {
    setManualPrices((current) => {
      if (rawValue === "" || rawValue === null || rawValue === undefined) {
        return {
          ...current,
          [itemId]: ""
        };
      }
      const parsed = parseInt(rawValue, 10);
      const validVal = Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
      return {
        ...current,
        [itemId]: validVal
      };
    });
  }, []);

  const clearManualPrice = useCallback((itemId) => {
    setManualPrices((current) => {
      if (!(itemId in current)) return current;
      const copy = { ...current };
      delete copy[itemId];
      return copy;
    });
  }, []);

  const clearAllManualPrices = useCallback(() => {
    setManualPrices({});
  }, []);

  const currentServerRecords = recordsByServer[serverId] || {};
  const lastFetchedAt = lastFetchedByServer[serverId] || null;

  return {
    serverId,
    changeServer,
    locationFilter,
    setLocationFilter,
    priceType,
    setPriceType,
    quantityBasis,
    setQuantityBasis,
    currentServerRecords,
    lastFetchedAt,
    manualPrices,
    updateManualPrice,
    clearManualPrice,
    clearAllManualPrices,
    loadingPrices,
    fetchError,
    refreshPrices
  };
}
