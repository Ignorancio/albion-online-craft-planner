import { useMemo } from "react";
import {
  AODP_SERVERS,
  LOCATION_OPTIONS,
  resolveBestMarketQuote,
  formatPriceAge,
  formatResourceLabel,
  formatJournalLabel,
  formatSilver
} from "../utils/albionDataApi";

function CostLineRow({ item, onUpdateManualPrice, onClearManualPrice }) {
  const isCompleted = item.effectiveQty === 0;
  const ageText = item.quote?.date ? formatPriceAge(item.quote.date) : "";

  return (
    <article
      className={`cost-row ${isCompleted ? "is-acquired" : ""} ${
        item.unitPrice === 0 && !isCompleted ? "is-missing-price" : ""
      }`}
    >
      <div className="cost-item-info">
        <img
          src={item.imageUrl}
          alt={item.label}
          className="cost-item-thumb"
          loading="lazy"
          onError={(e) => {
            if (item.fallbackImageUrl && e.target.src !== item.fallbackImageUrl) {
              e.target.onerror = null;
              e.target.src = item.fallbackImageUrl;
            }
          }}
        />
        <div className="cost-item-text">
          <strong>{item.label}</strong>
          <div className="cost-item-sub">
            <span className="cost-tier-badge">{item.tierLabel}</span>
            {item.hasManualOverride ? (
              <span className="cost-source-badge is-manual">Manual price</span>
            ) : item.quote ? (
              <span className="cost-source-badge">
                {item.quote.city}
                {ageText ? ` · ${ageText}` : ""}
              </span>
            ) : (
              <span className="cost-source-badge is-empty">No API price</span>
            )}
          </div>
        </div>
      </div>

      <div className="cost-qty-cell">
        <span className="cost-cell-label">Qty</span>
        <strong className="cost-qty-value">
          {formatSilver(item.effectiveQty)}
        </strong>
        {item.acquiredQty > 0 && (
          <span className="cost-qty-hint">
            ({formatSilver(item.acquiredQty)} / {formatSilver(item.totalQty)} owned)
          </span>
        )}
      </div>

      <div className="cost-price-cell">
        <span className="cost-cell-label">Unit Price</span>
        <div className="cost-price-input-wrap">
          <input
            type="number"
            min="0"
            step="1"
            className={`cost-price-input ${item.hasManualOverride ? "is-manual" : ""}`}
            value={
              item.hasManualOverride
                ? item.rawManualPrice
                : item.quote?.price ?? ""
            }
            placeholder="0"
            aria-label={`Unit price for ${item.label}`}
            onChange={(e) => onUpdateManualPrice(item.id, e.target.value)}
          />
          {item.hasManualOverride && (
            <button
              type="button"
              className="cost-reset-override-btn"
              onClick={() => onClearManualPrice(item.id)}
              title="Revert to Albion Online Data Project API price"
            >
              API
            </button>
          )}
        </div>
      </div>

      <div className="cost-subtotal-cell">
        <span className="cost-cell-label">Subtotal</span>
        <strong className="cost-subtotal-value">
          {formatSilver(item.lineTotal)}
        </strong>
      </div>
    </article>
  );
}

function CostCalculator({
  aggregatedPlannedResources = [],
  aggregatedPlannedArtifacts = [],
  filledJournalsSummary = [],
  acquiredResources = {},
  marketPrices,
  onGoToPlanner
}) {
  const {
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
  } = marketPrices;

  const { materialRows, artifactRows, journalRows, summary } = useMemo(() => {
    const buildRow = (rawItem, kind) => {
      const itemId =
        rawItem.id ||
        (kind === "journal"
          ? `T${rawItem.tier}_${rawItem.category}_EMPTY`
          : "");
      const totalQty = Number(
        kind === "journal" ? rawItem.fullBooks || 0 : rawItem.quantity || 0
      );
      const acquiredQty =
        kind === "journal" ? 0 : Number(acquiredResources[itemId] || 0);
      const remainingQty = Math.max(0, totalQty - acquiredQty);
      const effectiveQty = quantityBasis === "remaining" ? remainingQty : totalQty;

      const quote = resolveBestMarketQuote(
        currentServerRecords[itemId],
        locationFilter,
        priceType
      );
      const hasManualOverride = Object.prototype.hasOwnProperty.call(
        manualPrices,
        itemId
      );
      const unitPrice = hasManualOverride
        ? Number(manualPrices[itemId] || 0)
        : Number(quote?.price || 0);
      const rawManualPrice = hasManualOverride ? manualPrices[itemId] : "";
      const lineTotal = effectiveQty * unitPrice;

      const tierLabel =
        kind === "material"
          ? `T${rawItem.tier}${rawItem.enchantment > 0 ? `.${rawItem.enchantment}` : ""}`
          : `T${rawItem.tier}`;

      const label =
        kind === "material"
          ? formatResourceLabel(rawItem)
          : kind === "journal"
            ? formatJournalLabel(rawItem)
            : rawItem.artifact_name || rawItem.artifact_id;

      const fallbackImageUrl =
        kind === "artifact"
          ? `https://render.albiononline.com/v1/item/${itemId}`
          : kind === "journal"
            ? "https://render.albiononline.com/v1/item/T4_JOURNAL_WARRIOR_EMPTY.png"
            : "";

      return {
        id: itemId,
        kind,
        label,
        tierLabel,
        imageUrl: rawItem.image_url,
        fallbackImageUrl,
        totalQty,
        acquiredQty,
        remainingQty,
        effectiveQty,
        quote,
        hasManualOverride,
        rawManualPrice,
        unitPrice,
        lineTotal
      };
    };

    const mRows = aggregatedPlannedResources.map((res) => buildRow(res, "material"));
    const aRows = aggregatedPlannedArtifacts.map((art) => buildRow(art, "artifact"));
    const jRows = filledJournalsSummary
      .filter((journal) => journal.category !== "UNKNOWN")
      .map((journal) => buildRow(journal, "journal"));
    const allRows = [...mRows, ...aRows, ...jRows];

    const materialsTotal = mRows.reduce((sum, row) => sum + row.lineTotal, 0);
    const artifactsTotal = aRows.reduce((sum, row) => sum + row.lineTotal, 0);
    const journalsTotal = jRows.reduce((sum, row) => sum + row.lineTotal, 0);
    const activeRows = allRows.filter((row) => row.effectiveQty > 0);
    const pricedActiveCount = activeRows.filter((row) => row.unitPrice > 0).length;

    return {
      materialRows: mRows,
      artifactRows: aRows,
      journalRows: jRows,
      summary: {
        materialsTotal,
        artifactsTotal,
        journalsTotal,
        grandTotal: materialsTotal + artifactsTotal + journalsTotal,
        activeCount: activeRows.length,
        pricedActiveCount
      }
    };
  }, [
    aggregatedPlannedResources,
    aggregatedPlannedArtifacts,
    filledJournalsSummary,
    acquiredResources,
    quantityBasis,
    currentServerRecords,
    locationFilter,
    priceType,
    manualPrices
  ]);

  const hasPlannedResources =
    materialRows.length > 0 || artifactRows.length > 0 || journalRows.length > 0;
  const manualOverrideCount = Object.keys(manualPrices).length;
  const formattedLastFetch = lastFetchedAt
    ? new Date(lastFetchedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      })
    : "";

  return (
    <section className="list-panel cost-panel">
      <div className="panel-header">
        <div className="panel-header-left">
          <div>
            <h2>Total Crafting Cost</h2>
            <p className="cost-subtitle">
              Market prices powered by{" "}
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
              onClick={clearAllManualPrices}
              title="Clear all manual price overrides"
            >
              Reset Manual ({manualOverrideCount})
            </button>
          )}
          <button
            type="button"
            className="cost-fetch-btn"
            onClick={() => refreshPrices()}
            disabled={!hasPlannedResources || loadingPrices}
          >
            {loadingPrices ? "Fetching Prices..." : "Fetch / Refresh Prices"}
          </button>
        </div>
      </div>

      {!hasPlannedResources ? (
        <div className="empty-state">
          <strong>No resources to calculate</strong>
          <p>Add items in the Craft Planner to calculate your total market spend.</p>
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
            <div className="cost-summary-card is-primary">
              <span>Total Estimated Spend</span>
              <strong>{formatSilver(summary.grandTotal)} Silver</strong>
              <small>
                {quantityBasis === "remaining"
                  ? "Based on remaining materials to buy"
                  : "Based on total plan requirements"}
              </small>
            </div>
            <div className="cost-summary-card">
              <span>Raw Materials</span>
              <strong>{formatSilver(summary.materialsTotal)} Silver</strong>
              <small>{materialRows.length} resource groups</small>
            </div>
            <div className="cost-summary-card">
              <span>Required Artifacts</span>
              <strong>{formatSilver(summary.artifactsTotal)} Silver</strong>
              <small>{artifactRows.length} artifact groups</small>
            </div>
            <div className="cost-summary-card">
              <span>Crafting Journals</span>
              <strong>{formatSilver(summary.journalsTotal)} Silver</strong>
              <small>{journalRows.length} journal groups</small>
            </div>
            <div className="cost-summary-card">
              <span>Price Coverage</span>
              <strong>
                {summary.pricedActiveCount} / {summary.activeCount}
              </strong>
              <small>
                {summary.activeCount === 0
                  ? "All items already acquired"
                  : summary.pricedActiveCount === summary.activeCount
                    ? "All needed items priced"
                    : "Some items missing prices"}
              </small>
            </div>
          </div>

          <div className="cost-controls-bar">
            <label>
              <span>Server</span>
              <select
                value={serverId}
                onChange={(e) => changeServer(e.target.value)}
              >
                {AODP_SERVERS.map((server) => (
                  <option key={server.id} value={server.id}>
                    {server.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Market City</span>
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
              >
                {LOCATION_OPTIONS.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Price Type</span>
              <select
                value={priceType}
                onChange={(e) => setPriceType(e.target.value)}
              >
                <option value="sell_price_min">Sell Order Min (Instant Buy)</option>
                <option value="buy_price_max">Buy Order Max (Place Order)</option>
              </select>
            </label>

            <div className="cost-basis-control">
              <span>Calculate For</span>
              <div className="view-mode-toggle" role="group" aria-label="Cost calculation quantity basis">
                <button
                  type="button"
                  className={`view-mode-btn ${quantityBasis === "remaining" ? "active" : ""}`}
                  onClick={() => setQuantityBasis("remaining")}
                >
                  To Buy
                </button>
                <button
                  type="button"
                  className={`view-mode-btn ${quantityBasis === "total" ? "active" : ""}`}
                  onClick={() => setQuantityBasis("total")}
                >
                  Total Needed
                </button>
              </div>
            </div>
          </div>

          {fetchError && (
            <div className="cost-alert is-error" role="alert">
              {fetchError}
            </div>
          )}

          {!fetchError &&
            summary.activeCount > 0 &&
            summary.pricedActiveCount < summary.activeCount && (
              <div className="cost-alert is-warning">
                {summary.activeCount - summary.pricedActiveCount} item(s) currently have no price from the API for this city/server. Click{" "}
                <strong>Fetch / Refresh Prices</strong> or enter unit prices manually.
              </div>
            )}

          {[
            { title: "Raw Materials", total: summary.materialsTotal, rows: materialRows },
            { title: "Required Artifacts", total: summary.artifactsTotal, rows: artifactRows },
            { title: "Crafting Journals (Empty)", total: summary.journalsTotal, rows: journalRows }
          ].map(
            (section) =>
              section.rows.length > 0 && (
                <div key={section.title} className="cost-section">
                  <div className="cost-section-header">
                    <h3>{section.title}</h3>
                    <span>{formatSilver(section.total)} Silver</span>
                  </div>
                  <div className="cost-rows-list">
                    {section.rows.map((item) => (
                      <CostLineRow
                        key={item.id}
                        item={item}
                        onUpdateManualPrice={updateManualPrice}
                        onClearManualPrice={clearManualPrice}
                      />
                    ))}
                  </div>
                </div>
              )
          )}
        </>
      )}
    </section>
  );
}

export default CostCalculator;
