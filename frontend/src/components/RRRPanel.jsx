import { useState, useMemo } from "react";

function RRRPanel({
  rrrCalculators,
  updateRrrSetting,
  familyBonuses,
  setFamilyBonuses,
  itemFamilies
}) {
  const [selectedBonusFamily, setSelectedBonusFamily] = useState("Axe");
  const [bonusAmount, setBonusAmount] = useState(10);
  const [bonusFamilyFilter, setBonusFamilyFilter] = useState("");
  const [isBonusFamilyFocused, setIsBonusFamilyFocused] = useState(false);
  const [isBonusFamilyDropdownOpen, setIsBonusFamilyDropdownOpen] = useState(false);

  const filteredBonusFamilies = useMemo(() => {
    const query = bonusFamilyFilter.trim().toLowerCase();
    const list = itemFamilies.filter((f) => f !== "Sin Bono / Offhand");
    if (!query) {
      return list;
    }
    return list.filter((fam) => fam.toLowerCase().includes(query));
  }, [bonusFamilyFilter, itemFamilies]);

  function addFamilyBonus() {
    if (!selectedBonusFamily) return;
    setFamilyBonuses((current) => ({
      ...current,
      [selectedBonusFamily]: Number(bonusAmount || 0),
    }));
  }

  function removeFamilyBonus(family) {
    setFamilyBonuses((current) => {
      const copy = { ...current };
      delete copy[family];
      return copy;
    });
  }

  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);

  return (
    <section className={`rrr-panel ${isPanelCollapsed ? "is-collapsed" : ""}`}>
      <div className="panel-header">
        <div className="panel-header-left">
          <h2>RRR Calculator (Black Zone)</h2>
        </div>
        <div className="panel-header-actions">
          <button
            type="button"
            className="collapse-btn"
            onClick={() => setIsPanelCollapsed(!isPanelCollapsed)}
            title={isPanelCollapsed ? "Expand panel" : "Minimize panel"}
          >
            <span className="collapse-icon">{isPanelCollapsed ? "▼" : "▲"}</span>
            <span>{isPanelCollapsed ? "Expand" : "Minimize"}</span>
          </button>
        </div>
      </div>

      {!isPanelCollapsed && (

      <div className="rrr-grid">
        {rrrCalculators.map((calculator) => (
          <article
            key={calculator.biome}
            className={`rrr-card biome-${calculator.biome.toLowerCase().replace(" ", "-")}`}
          >
            <div className="rrr-card-header">
              <strong>{calculator.biome}</strong>
            </div>

            <div className="rrr-card-value-display">
              <span className="rrr-value-pct">{calculator.rrr.toFixed(1)}%</span>
            </div>

            <label>
              <span>Region Quality</span>
              <select
                value={calculator.regionQuality}
                onChange={(event) =>
                  updateRrrSetting(
                    calculator.biome,
                    "regionQuality",
                    Number(event.target.value)
                  )
                }
              >
                <option value={1}>Quality 1</option>
                <option value={2}>Quality 2</option>
                <option value={3}>Quality 3</option>
                <option value={4}>Quality 4</option>
                <option value={5}>Quality 5</option>
                <option value={6}>Quality 6</option>
              </select>
            </label>

            <label>
              <span>HO Power</span>
              <select
                value={calculator.hoPower}
                onChange={(event) =>
                  updateRrrSetting(
                    calculator.biome,
                    "hoPower",
                    Number(event.target.value)
                  )
                }
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
                <option value={4}>4</option>
                <option value={5}>5</option>
                <option value={6}>6</option>
                <option value={7}>7</option>
                <option value={8}>8</option>
                <option value={9}>9</option>
              </select>
            </label>
          </article>
        ))}

        <article className="rrr-card bonuses-card">
          <div className="rrr-card-header">
            <strong>Daily Family Bonuses</strong>
          </div>

          <div className="bonuses-form">
            <label className="searchable-select-container">
              <span>Item Family</span>
              <div className="searchable-select">
                <input
                  type="text"
                  placeholder={selectedBonusFamily || "Select family..."}
                  value={
                    isBonusFamilyFocused ? bonusFamilyFilter : selectedBonusFamily || ""
                  }
                  onChange={(event) => setBonusFamilyFilter(event.target.value)}
                  onFocus={() => {
                    setIsBonusFamilyFocused(true);
                    setBonusFamilyFilter("");
                    setIsBonusFamilyDropdownOpen(true);
                  }}
                  onBlur={() => {
                    setTimeout(() => {
                      setIsBonusFamilyFocused(false);
                      setIsBonusFamilyDropdownOpen(false);
                    }, 200);
                  }}
                />
                <div className="searchable-select-arrow">
                  <svg viewBox="0 0 24 24" width="16" height="16">
                    <path fill="currentColor" d="M7 10l5 5 5-5H7z" />
                  </svg>
                </div>

                {isBonusFamilyDropdownOpen && (
                  <div className="searchable-select-dropdown">
                    {filteredBonusFamilies.map((fam) => (
                      <div
                        key={fam}
                        className={`searchable-select-option ${
                          fam === selectedBonusFamily ? "selected" : ""
                        }`}
                        onMouseDown={() => {
                          setSelectedBonusFamily(fam);
                          setBonusFamilyFilter("");
                          setIsBonusFamilyFocused(false);
                          setIsBonusFamilyDropdownOpen(false);
                        }}
                      >
                        <strong>{fam}</strong>
                      </div>
                    ))}
                    {filteredBonusFamilies.length === 0 && (
                      <div className="searchable-select-no-results">No results</div>
                    )}
                  </div>
                )}
              </div>
            </label>

            <label>
              <span>Production Bonus</span>
              <div className="bonus-input-row">
                <select
                  value={bonusAmount}
                  onChange={(event) => setBonusAmount(Number(event.target.value))}
                >
                  <option value={10}>+10 pts</option>
                  <option value={20}>+20 pts</option>
                </select>
                <button
                  type="button"
                  className="btn-add-bonus"
                  onClick={addFamilyBonus}
                >
                  Add
                </button>
              </div>
            </label>
          </div>

          <div className="active-bonuses-section">
            <span>Active Bonuses:</span>
            <div className="active-bonuses-list">
              {Object.keys(familyBonuses).length === 0 ? (
                <p className="no-bonuses-msg">No active bonuses</p>
              ) : (
                Object.entries(familyBonuses).map(([fam, amt]) => (
                  <div key={fam} className="active-bonus-item">
                    <span>
                      {fam}: <strong>+{amt} pts</strong>
                    </span>
                    <button
                      type="button"
                      className="btn-remove-bonus"
                      onClick={() => removeFamilyBonus(fam)}
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </article>
      </div>
      )}
    </section>
  );
}

export default RRRPanel;
