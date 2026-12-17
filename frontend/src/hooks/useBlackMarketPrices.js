import { useState, useEffect, useCallback, useRef } from "react";
import { fetchBlackMarketPrices } from "../utils/albionDataApi";

function readStorageJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`Error reading ${key} from localStorage`, error);
    return fallback;
  }
}

export default function useBlackMarketPrices(serverId, craftedItemIds = []) {
  const [quality, setQuality] = useState(() => {
    const saved = localStorage.getItem("albion_bm_quality_mode");
    if (!saved || saved === "AVG_Q1_Q3") {
      return "AVG_Q1_Q3";
    }
    const parsed = Number(saved);
    return [1, 2, 3, 4, 5].includes(parsed) ? parsed : "AVG_Q1_Q3";
  });
  const [bmOrderType, setBmOrderType] = useState(() => {
    const saved = localStorage.getItem("albion_bm_order_type");
    return saved === "sell_price_min" ? "sell_price_min" : "buy_price_max";
  });
  const [hasPremium, setHasPremium] = useState(() => {
    const saved = localStorage.getItem("albion_bm_has_premium");
    return saved === null ? true : saved === "true";
  });
  const [includeJournalsCost, setIncludeJournalsCost] = useState(() => {
    const saved = localStorage.getItem("albion_bm_include_journals");
    return saved === "true";
  });
  const [bmRecordsByServer, setBmRecordsByServer] = useState(() =>
    readStorageJson("albion_bm_records", {})
  );
  const [bmLastFetchedByServer, setBmLastFetchedByServer] = useState(() =>
    readStorageJson("albion_bm_fetched_at", {})
  );
  const [manualBmPrices, setManualBmPrices] = useState(() =>
    readStorageJson("albion_bm_manual_prices", {})
  );
  const [loadingBmPrices, setLoadingBmPrices] = useState(false);
  const [bmFetchError, setBmFetchError] = useState("");

  const abortControllerRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("albion_bm_quality_mode", String(quality));
  }, [quality]);

  useEffect(() => {
    localStorage.setItem("albion_bm_order_type", bmOrderType);
  }, [bmOrderType]);

  useEffect(() => {
    localStorage.setItem("albion_bm_has_premium", String(hasPremium));
  }, [hasPremium]);

  useEffect(() => {
    localStorage.setItem(
      "albion_bm_include_journals",
      String(includeJournalsCost)
    );
  }, [includeJournalsCost]);

  useEffect(() => {
    try {
      localStorage.setItem("albion_bm_records", JSON.stringify(bmRecordsByServer));
    } catch (error) {
      console.error("Error saving albion_bm_records to localStorage", error);
    }
  }, [bmRecordsByServer]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "albion_bm_fetched_at",
        JSON.stringify(bmLastFetchedByServer)
      );
    } catch (error) {
      console.error("Error saving albion_bm_fetched_at to localStorage", error);
    }
  }, [bmLastFetchedByServer]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "albion_bm_manual_prices",
        JSON.stringify(manualBmPrices)
      );
    } catch (error) {
      console.error("Error saving albion_bm_manual_prices to localStorage", error);
    }
  }, [manualBmPrices]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const refreshBmPrices = useCallback(
    async (overrideServerId) => {
      const targetServer = overrideServerId || serverId;
      const uniqueIds = Array.from(new Set(craftedItemIds.filter(Boolean)));
      if (uniqueIds.length === 0) {
        setBmFetchError("");
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoadingBmPrices(true);
      setBmFetchError("");

      try {
        const fetched = await fetchBlackMarketPrices(
          targetServer,
          uniqueIds,
          controller.signal
        );

        setBmRecordsByServer((current) => ({
          ...current,
          [targetServer]: {
            ...(current[targetServer] || {}),
            ...fetched
          }
        }));
        setBmLastFetchedByServer((current) => ({
          ...current,
          [targetServer]: Date.now()
        }));
      } catch (error) {
        if (error?.name !== "AbortError") {
          setBmFetchError(
            error?.message ||
              "Failed to fetch Black Market prices from Albion Online Data Project."
          );
        }
      } finally {
        if (abortControllerRef.current === controller) {
          setLoadingBmPrices(false);
          abortControllerRef.current = null;
        }
      }
    },
    [craftedItemIds, serverId]
  );

  const updateManualBmPrice = useCallback((itemId, rawValue) => {
    setManualBmPrices((current) => {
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

  const clearManualBmPrice = useCallback((itemId) => {
    setManualBmPrices((current) => {
      if (!(itemId in current)) return current;
      const copy = { ...current };
      delete copy[itemId];
      return copy;
    });
  }, []);

  const clearAllManualBmPrices = useCallback(() => {
    setManualBmPrices({});
  }, []);

  const currentBmRecords = bmRecordsByServer[serverId] || {};
  const lastBmFetchedAt = bmLastFetchedByServer[serverId] || null;

  return {
    quality,
    setQuality,
    bmOrderType,
    setBmOrderType,
    hasPremium,
    setHasPremium,
    includeJournalsCost,
    setIncludeJournalsCost,
    currentBmRecords,
    lastBmFetchedAt,
    manualBmPrices,
    updateManualBmPrice,
    clearManualBmPrice,
    clearAllManualBmPrices,
    loadingBmPrices,
    bmFetchError,
    refreshBmPrices
  };
}
