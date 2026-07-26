import { useState, useMemo } from "react";

function ConsolidatedResources({
  aggregatedPlannedResources = [],
  aggregatedPlannedArtifacts = [],
  filledJournalsSummary = [],
  acquiredResources = {},
  updateAcquiredResource,
  clearAcquiredResources
}) {
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);
  const [isMaterialsCollapsed, setIsMaterialsCollapsed] = useState(false);
  const [isArtifactsCollapsed, setIsArtifactsCollapsed] = useState(false);
  const [isJournalsCollapsed, setIsJournalsCollapsed] = useState(false);

  const hasAcquiredProgress = useMemo(() => {
    return Object.values(acquiredResources).some((qty) => qty > 0);
  }, [acquiredResources]);

  const hasAnyConsolidatedData =
    aggregatedPlannedResources.length > 0 ||
    aggregatedPlannedArtifacts.length > 0 ||
    filledJournalsSummary.length > 0;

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
    <section className={`list-panel materials-panel ${isPanelCollapsed ? "is-collapsed" : ""}`}>
      <div className="panel-header">
        <div className="panel-header-left">
          <h2>Consolidated Resources</h2>
          <span className="count-pill">
            {aggregatedPlannedResources.length + aggregatedPlannedArtifacts.length} groups
          </span>
        </div>
        <div className="consolidated-header-actions">
          <button
            type="button"
            className="collapse-btn"
            onClick={() => setIsPanelCollapsed(!isPanelCollapsed)}
            title={isPanelCollapsed ? "Expand panel" : "Minimize panel"}
          >
            <span className="collapse-icon">{isPanelCollapsed ? "▼" : "▲"}</span>
            <span>{isPanelCollapsed ? "Expand" : "Minimize"}</span>
          </button>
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
        </div>
      </div>

      {!isPanelCollapsed && (
        !hasAnyConsolidatedData ? (
          <div className="empty-state">
            <strong>No resources planned</strong>
            <p>Add items to see consolidated requirements.</p>
          </div>
        ) : (
          <>
            {aggregatedPlannedResources.length > 0 && (
              <div className="consolidated-section">
                <div
                  className="section-header-collapsible"
                  onClick={() => setIsMaterialsCollapsed(!isMaterialsCollapsed)}
                >
                  <h3 className="section-title">Raw Materials</h3>
                  <button type="button" className="sub-collapse-btn">
                    {isMaterialsCollapsed ? "Expand ▼" : "Minimize ▲"}
                  </button>
                </div>
                {!isMaterialsCollapsed && (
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
                          <h4 className="column-title">{typeLabels[type] || type}</h4>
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
              </div>
            )}

            {aggregatedPlannedArtifacts.length > 0 && (
              <div className="artifacts-section">
                <div
                  className="section-header-collapsible"
                  onClick={() => setIsArtifactsCollapsed(!isArtifactsCollapsed)}
                >
                  <h3 className="section-title">Required Artifacts</h3>
                  <button type="button" className="sub-collapse-btn">
                    {isArtifactsCollapsed ? "Expand ▼" : "Minimize ▲"}
                  </button>
                </div>
                {!isArtifactsCollapsed && (
                  <div className="artifacts-grid">
                    {aggregatedPlannedArtifacts.map((artifact) => {
                      const acquiredQty = acquiredResources[artifact.id] || 0;
                      const isCompleted = acquiredQty >= artifact.quantity;

                      return (
                        <article
                          key={artifact.id}
                          className={`material-item artifact-item ${isCompleted ? "status-completed" : ""}`}
                        >
                          <img
                            className="material-thumb artifact-thumb"
                            src={artifact.image_url}
                            alt={artifact.artifact_name || artifact.artifact_id}
                            loading="lazy"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = `https://render.albiononline.com/v1/item/${artifact.id}`;
                            }}
                          />
                          <div className="material-meta artifact-meta">
                            <span className="artifact-tier-pill">T{artifact.tier}</span>
                            <p className="artifact-title" title={artifact.artifact_name || artifact.artifact_id}>
                              {artifact.artifact_name || artifact.artifact_id}
                            </p>
                          </div>
                          <div className="material-qty-container">
                            <input
                              type="number"
                              className="material-acquired-input"
                              value={acquiredQty === 0 ? "" : acquiredQty}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateAcquiredResource(artifact.id, val === "" ? 0 : parseInt(val, 10));
                              }}
                              placeholder="0"
                              min="0"
                            />
                            <span className="qty-separator">/</span>
                            <span className="qty-total">{artifact.quantity}</span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {filledJournalsSummary.length > 0 && (
              <div className="journals-section">
                <div
                  className="section-header-collapsible"
                  onClick={() => setIsJournalsCollapsed(!isJournalsCollapsed)}
                >
                  <h3 className="section-title">Crafting Journals</h3>
                  <button type="button" className="sub-collapse-btn">
                    {isJournalsCollapsed ? "Expand ▼" : "Minimize ▲"}
                  </button>
                </div>
                {!isJournalsCollapsed && (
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
                            {categoryLabels[category] || category}
                          </h4>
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
                )}
              </div>
            )}
          </>
        )
      )}
    </section>
  );
}

export default ConsolidatedResources;
