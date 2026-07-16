import { useMemo } from "react";

function ConsolidatedResources({
  aggregatedPlannedResources,
  filledJournalsSummary,
  acquiredResources = {},
  updateAcquiredResource,
  clearAcquiredResources
}) {
  const hasAcquiredProgress = useMemo(() => {
    return Object.values(acquiredResources).some((qty) => qty > 0);
  }, [acquiredResources]);
  const groupedResourcesByType = useMemo(() => {
    const columns = {
      PLANKS: [],
      METALBAR: [],
      LEATHER: [],
      CLOTH: []
    };

    aggregatedPlannedResources.forEach((res) => {
      const type = ["PLANKS", "METALBAR", "LEATHER", "CLOTH"].find((t) =>
        res.resource.includes(t)
      );
      if (type) {
        columns[type].push(res);
      } else {
        if (!columns["OTHER"]) columns["OTHER"] = [];
        columns["OTHER"].push(res);
      }
    });

    return columns;
  }, [aggregatedPlannedResources]);

  const groupedJournalsByCategory = useMemo(() => {
    const columns = {
      JOURNAL_MAGE: [],
      JOURNAL_HUNTER: [],
      JOURNAL_WARRIOR: []
    };

    filledJournalsSummary.forEach((journal) => {
      const cat = journal.category;
      if (columns[cat]) {
        columns[cat].push(journal);
      } else {
        if (!columns["UNKNOWN"]) columns["UNKNOWN"] = [];
        columns["UNKNOWN"].push(journal);
      }
    });

    return columns;
  }, [filledJournalsSummary]);

  return (
    <section className="list-panel materials-panel">
      <div className="panel-header">
        <div>
          <h2>Consolidated Resources</h2>
        </div>
        <div className="consolidated-header-actions">
          {hasAcquiredProgress && (
            <button
              type="button"
              className="progress-reset"
              onClick={clearAcquiredResources}
              title="Reset all resource acquisition progress"
            >
              Reset Progress
            </button>
          )}
          <span className="count-pill">
            {aggregatedPlannedResources.length} groups
          </span>
        </div>
      </div>

      {aggregatedPlannedResources.length === 0 ? (
        <div className="empty-state">
          <strong>No resources planned</strong>
          <p>Add items to see consolidated requirements.</p>
        </div>
      ) : (
        <div className="materials-columns">
          {Object.entries(groupedResourcesByType).map(([type, list]) => {
            if (list.length === 0) return null;

            const typeLabels = {
              PLANKS: "Wood / Planks",
              METALBAR: "Metal / Bars",
              LEATHER: "Leather / Hides",
              CLOTH: "Cloth",
              OTHER: "Other"
            };

            return (
              <div key={type} className="material-column">
                <h3 className="column-title">{typeLabels[type] || type}</h3>
                <div className="column-items">
                  {list.map((resource) => {
                    const acquiredQty = acquiredResources[resource.id] || 0;
                    const isCompleted = acquiredQty >= resource.quantity;

                    return (
                      <article
                        key={resource.id}
                        className={`material-item ${isCompleted ? "status-completed" : ""}`}
                      >
                        <img
                          className="material-thumb"
                          src={resource.image_url}
                          alt={resource.resource}
                          loading="lazy"
                        />
                        <div className="material-meta">
                          <p>
                            T{resource.tier}
                            {resource.enchantment > 0 ? `.${resource.enchantment}` : ""}
                          </p>
                        </div>
                        <div className="material-qty-container">
                          <input
                            type="number"
                            className="material-acquired-input"
                            value={acquiredQty === 0 ? "" : acquiredQty}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateAcquiredResource(resource.id, val === "" ? 0 : parseInt(val, 10));
                            }}
                            placeholder="0"
                            min="0"
                          />
                          <span className="qty-separator">/</span>
                          <span className="qty-total">{resource.quantity}</span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filledJournalsSummary.length > 0 && (
        <div className="journals-section">
          <h3>Crafting Journals</h3>
          <div className="journals-columns">
            {Object.entries(groupedJournalsByCategory).map(([category, list]) => {
              if (list.length === 0) return null;

              const categoryLabels = {
                JOURNAL_MAGE: "Imbuer (Mage)",
                JOURNAL_HUNTER: "Fletcher (Hunter)",
                JOURNAL_WARRIOR: "Blacksmith (Warrior)",
                UNKNOWN: "Other"
              };

              return (
                <div key={category} className="journal-column">
                  <h4 className="column-title">
                    {categoryLabels[category] || category
                  }</h4>
                  <div className="column-items">
                    {list.map((journal, idx) => (
                      <article key={idx} className="journal-card">
                        <img
                          src={journal.image_url}
                          alt={`Journal ${journal.category} T${journal.tier}`}
                          className="journal-thumb"
                          onError={(e) => {
                            e.target.src =
                              "https://render.albiononline.com/v1/item/T4_JOURNAL_WARRIOR_EMPTY.png";
                          }}
                        />
                        <div className="journal-details">
                          <span className="journal-name">
                            {journal.category.replace("JOURNAL_", "").replace("_", " ")}
                          </span>
                          <div className="journal-tier-row">
                            <span className="journal-tier">Tier {journal.tier}</span>
                            <strong className="journal-count">x{journal.fullBooks}</strong>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export default ConsolidatedResources;
