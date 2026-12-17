import { useMemo } from "react";
import { calculateSingleItemNetMaterial } from "../utils/craftingHelpers";
import {
  AODP_SERVERS,
  QUALITY_OPTIONS,
  buildCraftedItemId,
  resolveBestMarketQuote,
  resolveBlackMarketQuote,
  formatPriceAge,
  formatSilver
} from "../utils/albionDataApi";

function getResourceUnitPrice(resourceId, marketPrices) {
  if (!resourceId) return 0;
  if (
    Object.prototype.hasOwnProperty.call(marketPrices.manualPrices, resourceId)
  ) {
    return Number(marketPrices.manualPrices[resourceId] || 0);
  }
  const quote = resolveBestMarketQuote(
    marketPrices.currentServerRecords[resourceId],
    marketPrices.locationFilter,
    marketPrices.priceType
  );
  return Number(quote?.price || 0);
}

function ProfitItemRow({
  row,
  onUpdateManualBmPrice,
  onClearManualBmPrice
}) {
  const ageText = row.bmQuote?.date ? formatPriceAge(row.bmQuote.date) : "";
  const isProfitable = row.bmUnitPrice > 0 && row.profit >= 0;
  const isLoss = row.bmUnitPrice > 0 && row.profit < 0;

  return (
    <article
      className={`profit-row ${
        isProfitable ? "is-profit" : isLoss ? "is-loss" : "is-unpriced"
      }`}
    >
      <div className="profit-item-info">
        <img
          src={row.imageUrl}
          alt={row.itemName}
          className="cost-item-thumb"
          loading="lazy"
        />
        <div className="cost-item-text">
          <strong>
            {row.itemName} {row.tier}.{row.enchantment}
          </strong>
          <div className="cost-item-sub">
            <span className="cost-tier-badge">x{row.quantity}</span>
            <span className="profit-rrr-badge">{row.rrr.toFixed(1)}% RRR</span>
            {row.usarFoco && <span className="profit-focus-badge">Focus</span>}
            {row.hasManualBmOverride ? (
              <span className="cost-source-badge is-manual">Manual BM</span>
            ) : row.bmQuote ? (
              <span
                className="cost-source-badge"
                title={
                  row.bmQuote.breakdown
                    ? row.bmQuote.breakdown
                        .map((b) => `Q${b.quality}: ${formatSilver(b.price)}`)
                        .join(" · ")
                    : undefined
                }
              >
                {row.bmQuote.qualitiesUsed
                  ? `BM Avg (${row.bmQuote.qualitiesUsed.map((q) => `Q${q}`).join("/")})`
                  : `BM Q${row.bmQuote.quality}`}
                {ageText ? ` · ${ageText}` : ""}
              </span>
            ) : (
              <span className="cost-source-badge is-empty">No BM data</span>
            )}
          </div>
        </div>
      </div>

      <div className="profit-cost-cell">
        <span className="cost-cell-label">Craft Cost</span>
        <strong className="profit-cost-value">
          {formatSilver(row.craftCost)}
        </strong>
        <span className="cost-qty-hint">
          {formatSilver(row.unitCraftCost)} / unit
          {row.hasMissingMaterialPrice ? " (missing mat)" : ""}
        </span>
      </div>

      <div className="cost-price-cell">
        <span className="cost-cell-label">BM Unit Price</span>
        <div className="cost-price-input-wrap">
          <input
            type="number"
            min="0"
            step="1"
            className={`cost-price-input ${row.hasManualBmOverride ? "is-manual" : ""}`}
            value={
              row.hasManualBmOverride
                ? row.rawManualBmPrice
                : row.bmQuote?.price ?? ""
            }
            placeholder="0"
            aria-label={`Black Market unit price for ${row.itemName} ${row.tier}.${row.enchantment}`}
            onChange={(e) => onUpdateManualBmPrice(row.bmItemId, e.target.value)}
          />
          {row.hasManualBmOverride && (
            <button
              type="button"
              className="cost-reset-override-btn"
              onClick={() => onClearManualBmPrice(row.bmItemId)}
              title="Revert to Black Market API price"
            >
              API
            </button>
          )}
        </div>
      </div>

      <div className="profit-net-cell">
        <span className="cost-cell-label">Net BM Sale</span>
        <strong className="profit-net-value">
          {row.bmUnitPrice > 0 ? formatSilver(row.netSale) : "—"}
        </strong>
        {row.bmUnitPrice > 0 && (
          <span className="cost-qty-hint">
            {formatSilver(row.unitNetSale)} / unit
          </span>
        )}
      </div>

      <div className="profit-result-cell">
        <span className="cost-cell-label">Est. Profit</span>
        {row.bmUnitPrice > 0 ? (
          <>
            <strong
              className={`profit-result-value ${
                row.profit >= 0 ? "is-positive" : "is-negative"
              }`}
            >
              {row.profit >= 0 ? "+" : ""}
              {formatSilver(row.profit)}
            </strong>
            <span
              className={`profit-margin-badge ${
                row.profit >= 0 ? "is-positive" : "is-negative"
              }`}
            >
              {row.craftCost > 0
                ? `${row.marginPct >= 0 ? "+" : ""}${row.marginPct.toFixed(1)}% ROI`
                : "No mat cost"}
            </span>
          </>
        ) : (
          <strong className="profit-result-value is-muted">—</strong>
        )}
      </div>
    </article>
  );
}

function BlackMarketProfit({
  plannedItems = [],
  filledJournalsSummary = [],
  calculateEntryRrr,
  marketPrices,
  blackMarketPrices,
  onGoToPlanner,
  onGoToCosts
}) {
  const {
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
  } = blackMarketPrices;

  const { serverId, changeServer, loadingPrices, refreshPrices } = marketPrices;

  const taxRate = hasPremium ? 0.04 : 0.08;
  const setupRate = bmOrderType === "sell_price_min" ? 0.025 : 0;
  const totalFeeRate = taxRate + setupRate;

  const { rows, journalsCost, summary } = useMemo(() => {
    const calculatedJournalsCost = filledJournalsSummary
      .filter((journal) => journal.category !== "UNKNOWN")
      .reduce((sum, journal) => {
        const journalId =
          journal.id || `T${journal.tier}_${journal.category}_EMPTY`;
        const unitPrice = getResourceUnitPrice(journalId, marketPrices);
        return sum + unitPrice * Number(journal.fullBooks || 0);
      }, 0);

    const computedRows = plannedItems
      .filter((entry) => Number(entry.quantity || 0) > 0)
      .map((entry) => {
        const qty = Number(entry.quantity || 0);
        const rrr = calculateEntryRrr(entry);
        const rrrFactor = rrr / 100;

        const tierTag = `T${entry.tier}`;
        const enchantTag =
          entry.enchantment > 0
            ? `_LEVEL${entry.enchantment}@${entry.enchantment}`
            : "";

        let craftCost = 0;
        let hasMissingMaterialPrice = false;

        const rawPrimary = Number(entry.primary_resource_quantity || 0);
        if (rawPrimary > 0 && entry.primary_resource_type) {
          const primaryId = `${tierTag}_${entry.primary_resource_type}${enchantTag}`;
          const primaryQty = calculateSingleItemNetMaterial(
            rawPrimary,
            qty,
            rrrFactor
          );
          const primaryPrice = getResourceUnitPrice(primaryId, marketPrices);
          if (primaryQty > 0 && primaryPrice === 0) {
            hasMissingMaterialPrice = true;
          }
          craftCost += primaryQty * primaryPrice;
        }

        const rawSecondary = Number(entry.secondary_resource_quantity || 0);
        if (rawSecondary > 0 && entry.secondary_resource_type) {
          const secondaryId = `${tierTag}_${entry.secondary_resource_type}${enchantTag}`;
          const secondaryQty = calculateSingleItemNetMaterial(
            rawSecondary,
            qty,
            rrrFactor
          );
          const secondaryPrice = getResourceUnitPrice(secondaryId, marketPrices);
          if (secondaryQty > 0 && secondaryPrice === 0) {
            hasMissingMaterialPrice = true;
          }
          craftCost += secondaryQty * secondaryPrice;
        }

        if (entry.artifact_id && entry.artifact_id !== "null") {
          const artifactId = `T${entry.tier}_${entry.artifact_id}`;
          const artifactPrice = getResourceUnitPrice(artifactId, marketPrices);
          if (artifactPrice === 0) {
            hasMissingMaterialPrice = true;
          }
          craftCost += qty * artifactPrice;
        }

        const bmItemId = buildCraftedItemId(
          entry.item_id,
          entry.tier,
          entry.enchantment
        );
        const bmQuote = resolveBlackMarketQuote(
          currentBmRecords[bmItemId],
          quality,
          bmOrderType
        );
        const hasManualBmOverride = Object.prototype.hasOwnProperty.call(
          manualBmPrices,
          bmItemId
        );
        const bmUnitPrice = hasManualBmOverride
          ? Number(manualBmPrices[bmItemId] || 0)
          : Number(bmQuote?.price || 0);
        const rawManualBmPrice = hasManualBmOverride
          ? manualBmPrices[bmItemId]
          : "";

        const unitNetSale = bmUnitPrice * (1 - totalFeeRate);
        const netSale = unitNetSale * qty;
        const unitCraftCost = qty > 0 ? craftCost / qty : 0;
        const profit = bmUnitPrice > 0 ? netSale - craftCost : 0;
        const marginPct = craftCost > 0 ? (profit / craftCost) * 100 : 0;

        return {
          entryId: entry.id,
          bmItemId,
          itemName: entry.item_name,
          tier: entry.tier,
          enchantment: entry.enchantment,
          quantity: qty,
          usarFoco: Boolean(entry.usarFoco),
          imageUrl: entry.image_url,
          rrr,
          craftCost,
          unitCraftCost,
          hasMissingMaterialPrice,
          bmQuote,
          hasManualBmOverride,
          rawManualBmPrice,
          bmUnitPrice,
          unitNetSale,
          netSale,
          profit,
          marginPct
        };
      });

    const pricedRows = computedRows.filter((row) => row.bmUnitPrice > 0);
    const totalGrossRevenue = pricedRows.reduce(
      (sum, row) => sum + row.bmUnitPrice * row.quantity,
      0
    );
    const totalNetRevenue = pricedRows.reduce((sum, row) => sum + row.netSale, 0);
    const totalCraftCostAll =
      computedRows.reduce((sum, row) => sum + row.craftCost, 0) +
      (includeJournalsCost ? calculatedJournalsCost : 0);
    const pricedCraftCost =
      pricedRows.reduce((sum, row) => sum + row.craftCost, 0) +
      (includeJournalsCost && pricedRows.length > 0 ? calculatedJournalsCost : 0);
    const estimatedNetProfit = totalNetRevenue - pricedCraftCost;
    const roiPct =
      pricedCraftCost > 0 ? (estimatedNetProfit / pricedCraftCost) * 100 : 0;
    const missingMaterialCount = computedRows.filter(
      (row) => row.hasMissingMaterialPrice
    ).length;

    return {
      rows: computedRows,
      journalsCost: calculatedJournalsCost,
      summary: {
        totalGrossRevenue,
        totalNetRevenue,
        totalCraftCostAll,
        pricedCraftCost,
        estimatedNetProfit,
        roiPct,
        pricedCount: pricedRows.length,
        totalCount: computedRows.length,
        missingMaterialCount
      }
    };
  }, [
    plannedItems,
    filledJournalsSummary,
    calculateEntryRrr,
    marketPrices,
    currentBmRecords,
    quality,
    bmOrderType,
    manualBmPrices,
    totalFeeRate,
    includeJournalsCost
  ]);

  const handleFetchAllPrices = () => {
    refreshBmPrices();
    refreshPrices();
  };

  const handleServerChange = (nextServerId) => {
    changeServer(nextServerId);
    refreshBmPrices(nextServerId);
  };

  const manualOverrideCount = Object.keys(manualBmPrices).length;
  const isFetchingAny = loadingBmPrices || loadingPrices;
  const formattedLastFetch = lastBmFetchedAt
    ? new Date(lastBmFetchedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      })
    : "";

  return (
    <section className="list-panel profit-panel">
      <div className="panel-header">
        <div className="panel-header-left">
          <div>
            <h2>Black Market Profit</h2>
            <p className="cost-subtitle">
              Estimated profit selling crafted gear on Caerleon&apos;s Black Market via{" "}
              <a
                href="https://www.albion-online-data.com/"
                target="_blank"
                rel="noreferrer"
                className="cost-api-link"
              >
                Albion Online Data Project
              </a>
              {formattedLastFetch ? ` · Last updated ${formattedLastFetch}` : ""}
            </p>
          </div>
        </div>

        <div className="cost-header-actions">
          {manualOverrideCount > 0 && (
            <button
              type="button"
              className="progress-reset"
              onClick={clearAllManualBmPrices}
              title="Clear all manual Black Market price overrides"
            >
              Reset Manual ({manualOverrideCount})
            </button>
          )}
          <button
            type="button"
            className="cost-fetch-btn"
            onClick={handleFetchAllPrices}
            disabled={rows.length === 0 || isFetchingAny}
          >
            {isFetchingAny ? "Fetching Prices..." : "Fetch / Refresh BM Prices"}
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="empty-state">
          <strong>No items in your craft plan</strong>
          <p>
            Add items in the Craft Planner to estimate Black Market revenue and profit.
          </p>
          <button
            type="button"
            className="cost-empty-cta"
            onClick={onGoToPlanner}
          >
            Go to Craft Planner
          </button>
        </div>
      ) : (
        <>
          <div className="cost-summary-grid">
            <div
              className={`cost-summary-card ${
                summary.pricedCount === 0
                  ? ""
                  : summary.estimatedNetProfit >= 0
                    ? "is-profit-positive"
                    : "is-profit-negative"
              }`}
            >
              <span>Estimated Net Profit</span>
              <strong>
                {summary.pricedCount > 0
                  ? `${summary.estimatedNetProfit >= 0 ? "+" : ""}${formatSilver(
                      summary.estimatedNetProfit
                    )} Silver`
                  : "—"}
              </strong>
              <small>
                {summary.pricedCount > 0
                  ? `ROI: ${summary.roiPct >= 0 ? "+" : ""}${summary.roiPct.toFixed(1)}%`
                  : "Fetch Black Market prices to calculate"}
              </small>
            </div>

            <div className="cost-summary-card">
              <span>Black Market Net Sale</span>
              <strong>{formatSilver(summary.totalNetRevenue)} Silver</strong>
              <small>
                Gross: {formatSilver(summary.totalGrossRevenue)} · Fee:{" "}
                {(totalFeeRate * 100).toFixed(1)}%
              </small>
            </div>

            <div className="cost-summary-card">
              <span>Total Crafting Cost</span>
              <strong>{formatSilver(summary.totalCraftCostAll)} Silver</strong>
              <small>
                {includeJournalsCost
                  ? `Includes ${formatSilver(journalsCost)} Silver in journals`
                  : "Materials + Artifacts only"}
              </small>
            </div>

            <div className="cost-summary-card">
              <span>BM Price Coverage</span>
              <strong>
                {summary.pricedCount} / {summary.totalCount}
              </strong>
              <small>
                {summary.pricedCount === summary.totalCount
                  ? "All items have BM prices"
                  : "Unpriced items excluded from profit"}
              </small>
            </div>
          </div>

          <div className="profit-controls-bar">
            <label>
              <span>Server</span>
              <select
                value={serverId}
                onChange={(e) => handleServerChange(e.target.value)}
              >
                {AODP_SERVERS.map((server) => (
                  <option key={server.id} value={server.id}>
                    {server.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Black Market Sell Method</span>
              <select
                value={bmOrderType}
                onChange={(e) => setBmOrderType(e.target.value)}
              >
                <option value="buy_price_max">
                  Instant Sell (BM Buy Order · 0% setup)
                </option>
                <option value="sell_price_min">
                  Sell Order (BM Sell Order · 2.5% setup)
                </option>
              </select>
            </label>

            <label>
              <span>Item Quality</span>
              <select
                value={quality}
                onChange={(e) =>
                  setQuality(
                    e.target.value === "AVG_Q1_Q3"
                      ? "AVG_Q1_Q3"
                      : Number(e.target.value)
                  )
                }
              >
                {QUALITY_OPTIONS.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="profit-toggles-group">
              <label className="profit-checkbox">
                <input
                  type="checkbox"
                  checked={hasPremium}
                  onChange={(e) => setHasPremium(e.target.checked)}
                />
                <span>Premium ({hasPremium ? "4%" : "8%"} tax)</span>
              </label>

              <label className="profit-checkbox">
                <input
                  type="checkbox"
                  checked={includeJournalsCost}
                  onChange={(e) => setIncludeJournalsCost(e.target.checked)}
                />
                <span>Include Journals ({formatSilver(journalsCost)})</span>
              </label>
            </div>
          </div>

          {bmFetchError && (
            <div className="cost-alert is-error" role="alert">
              {bmFetchError}
            </div>
          )}

          {summary.missingMaterialCount > 0 && (
            <div className="cost-alert is-warning profit-alert-row">
              <span>
                {summary.missingMaterialCount} crafted item(s) are missing material/artifact
                prices, so their craft cost may be understated.
              </span>
              <button
                type="button"
                className="profit-link-btn"
                onClick={onGoToCosts}
              >
                Open Total Cost
              </button>
            </div>
          )}

          {!bmFetchError && summary.pricedCount < summary.totalCount && (
            <div className="cost-alert is-warning">
              {summary.totalCount - summary.pricedCount} crafted item(s) have no Black
              Market price{" "}
              {quality === "AVG_Q1_Q3" ? "for Q1–Q3" : `for Quality ${quality}`} on this
              server. Try refreshing, switching Sell Method/Quality, or entering a
              manual BM price.
            </div>
          )}

          <div className="cost-section">
            <div className="cost-section-header">
              <h3>Crafted Items Breakdown</h3>
              <span>
                {summary.pricedCount > 0
                  ? `${summary.estimatedNetProfit >= 0 ? "+" : ""}${formatSilver(
                      summary.estimatedNetProfit
                    )} Silver`
                  : "No BM prices loaded"}
              </span>
            </div>

            <div className="cost-rows-list">
              {rows.map((row) => (
                <ProfitItemRow
                  key={row.entryId}
                  row={row}
                  onUpdateManualBmPrice={updateManualBmPrice}
                  onClearManualBmPrice={clearManualBmPrice}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export default BlackMarketProfit;
