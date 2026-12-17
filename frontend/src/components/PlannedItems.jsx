import { useState, useMemo } from "react";
import { calculateSingleItemNetMaterial } from "../utils/craftingHelpers";

const BIOME_CONFIG = [
  { id: "Martlock", label: "Martlock", icon: "🏞️", cssClass: "biome-martlock" },
  { id: "Lymhurst", label: "Lymhurst", icon: "🌲", cssClass: "biome-lymhurst" },
  { id: "Fort Sterling", label: "Fort Sterling", icon: "🏔️", cssClass: "biome-fort-sterling" },
  { id: "Thetford", label: "Thetford", icon: "🦎", cssClass: "biome-thetford" },
  { id: "Bridgewatch", label: "Bridgewatch", icon: "🏜️", cssClass: "biome-bridgewatch" },
];

function PlannedItems({
  plannedItems,
  recentlyAddedIds = [],
  clearPlan,
  calculateEntryRrr,
  getEntryCity,
  updatePlannedQuantity,
  togglePlannedFoco,
  togglePlannedCompleted,
  removePlannedItem,
  getEntryFameTotal,
  totalPlanFame
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const recentlyAddedSet = useMemo(
    () => new Set(recentlyAddedIds),
    [recentlyAddedIds]
  );

  const renderItemCard = (entry) => {
    const rrr = calculateEntryRrr(entry);
    const rrrFactor = rrr / 100;
    const isNewlyAdded = recentlyAddedSet.has(entry.id);

    const rawPrimary = Number(entry.primary_resource_quantity || 0);
    const totalPrimary = calculateSingleItemNetMaterial(
      rawPrimary,
      Number(entry.quantity || 0),
      rrrFactor
    );

    const rawSecondary = Number(entry.secondary_resource_quantity || 0);
    const totalSecondary = calculateSingleItemNetMaterial(
      rawSecondary,
      Number(entry.quantity || 0),
      rrrFactor
    );

    return (
      <article
        key={entry.id}
        className={`plan-item ${entry.completed ? "completed" : ""} ${
          isNewlyAdded ? "is-newly-added" : ""
        }`}
      >
        <label className="plan-completed-checkbox" title="Mark as crafted / completed">
          <input
            type="checkbox"
            checked={entry.completed || false}
            onChange={() => togglePlannedCompleted(entry.id)}
          />
        </label>
        <img
          src={entry.image_url}
          alt={entry.item_name}
          className="plan-thumb"
          loading="lazy"
        />
        <div className="plan-item-info">
          <strong>
            {entry.item_name} {entry.tier}.{entry.enchantment}
          </strong>
        </div>
        <div className="plan-item-actions">
          <label className={`plan-quantity ${entry.completed ? "disabled" : ""}`}>
            <span>Quantity</span>
            <input
              type="number"
              min="1"
              step="1"
              value={entry.quantity}
              disabled={entry.completed}
              onChange={(event) =>
                updatePlannedQuantity(entry.id, event.target.value)
              }
              onBlur={(event) => {
                if (
                  event.target.value === "" ||
                  parseInt(event.target.value, 10) < 1
                ) {
                  updatePlannedQuantity(entry.id, "1");
                }
              }}
            />
          </label>

          <label className={`plan-foco-checkbox ${entry.completed ? "disabled" : ""}`}>
            <input
              type="checkbox"
              checked={entry.usarFoco || false}
              disabled={entry.completed}
              onChange={() => togglePlannedFoco(entry.id)}
            />
            <span>Focus</span>
          </label>

          <div className="plan-resources">
            <span>Resources Required ({rrr.toFixed(1)}% RRR)</span>
            <strong>
              {totalPrimary} {entry.primary_resource_type || "-"}
            </strong>
            {totalSecondary > 0 ? (
              <strong>
                {totalSecondary} {entry.secondary_resource_type || "-"}
              </strong>
            ) : null}
            {entry.artifact_id ? (
              <strong className="plan-artifact-badge" title={entry.artifact_name || entry.artifact_id}>
                + {entry.quantity} {entry.artifact_name || entry.artifact_id}
              </strong>
            ) : null}
          </div>

          <div className="plan-item-fame">
            <span>Estimated Fame: </span>
            <strong>
              {getEntryFameTotal(entry).toLocaleString("en-US")}
            </strong>
          </div>
          <button
            type="button"
            className="plan-remove"
            onClick={() => removePlannedItem(entry.id)}
          >
            Remove
          </button>
        </div>
      </article>
    );
  };

  return (
    <section className={`list-panel plan-panel ${isCollapsed ? "is-collapsed" : ""}`}>
      <div className="panel-header">
        <div className="panel-header-left">
          <h2>Planned Items</h2>
          <span className="count-pill">{plannedItems.length} added</span>
          {recentlyAddedIds.length > 0 && (
            <span className="added-flash-pill">
              +{recentlyAddedIds.length} new
            </span>
          )}
        </div>
        <div className="plan-header-actions">
          <button
            type="button"
            className="collapse-btn"
            onClick={() => setIsCollapsed(!isCollapsed)}
            title={isCollapsed ? "Expand list" : "Minimize list"}
          >
            <span className="collapse-icon">{isCollapsed ? "▼" : "▲"}</span>
            <span>{isCollapsed ? "Expand" : "Minimize"}</span>
          </button>
          <button
            type="button"
            className="plan-clear"
            onClick={clearPlan}
            disabled={plannedItems.length === 0}
          >
            Clear List
          </button>
        </div>
      </div>

      {!isCollapsed && (
        plannedItems.length === 0 ? (
          <div className="empty-state">
            <strong>List is empty</strong>
            <p>Add items from the preview panel to start planning.</p>
          </div>
        ) : (
          <div className="plan-list">
            {BIOME_CONFIG.map((bConfig) => {
              const biomeItems = plannedItems.filter(
                (entry) => (getEntryCity ? getEntryCity(entry) : "Martlock") === bConfig.id
              );
              if (biomeItems.length === 0) return null;

              return (
                <div key={bConfig.id} className={`biome-group-section ${bConfig.cssClass}`}>
                  <div className="biome-group-header">
                    <div className="biome-group-title">
                      <span className="biome-group-icon">{bConfig.icon}</span>
                      <h3>{bConfig.label}</h3>
                    </div>
                    <span className="biome-group-count">{biomeItems.length} items</span>
                  </div>
                  <div className="biome-group-list">
                    {biomeItems.map((entry) => renderItemCard(entry))}
                  </div>
                </div>
              );
            })}

            {totalPlanFame > 0 && (
              <div className="fame-summary-card">
                <h3>Fame Summary</h3>
                <div className="fame-row">
                  <span>Total Fame:</span>
                  <strong>{totalPlanFame.toLocaleString("en-US")}</strong>
                </div>
              </div>
            )}
          </div>
        )
      )}
    </section>
  );
}

export default PlannedItems;
