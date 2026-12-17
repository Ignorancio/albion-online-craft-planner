function TopNav({
  activeTab,
  onSelectTab,
  plannedCount = 0,
  resourceGroupCount = 0
}) {
  return (
    <header className="top-nav">
      <div className="top-nav-inner">
        <div className="top-nav-brand">
          <span className="brand-emblem" aria-hidden="true">
            ⚒️
          </span>
          <div className="brand-text">
            <strong>Albion Craft Planner</strong>
            <span>RRR · Fame · Market Costs</span>
          </div>
        </div>

        <nav className="top-nav-links" aria-label="Main navigation">
          <button
            type="button"
            className={`top-nav-btn ${activeTab === "planner" ? "active" : ""}`}
            onClick={() => onSelectTab("planner")}
          >
            <span>Craft Planner</span>
            {plannedCount > 0 && (
              <span className="nav-badge">{plannedCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`top-nav-btn ${activeTab === "costs" ? "active" : ""}`}
            onClick={() => onSelectTab("costs")}
          >
            <span>Total Cost</span>
            {resourceGroupCount > 0 && (
              <span className="nav-badge">{resourceGroupCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`top-nav-btn ${activeTab === "profit" ? "active" : ""}`}
            onClick={() => onSelectTab("profit")}
          >
            <span>Black Market Profit</span>
            {plannedCount > 0 && (
              <span className="nav-badge">{plannedCount}</span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}

export default TopNav;
