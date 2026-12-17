import { useState, useMemo, useRef, useEffect } from "react";

const TIERS = [4, 5, 6, 7, 8];
const ENCHANTMENTS = [0, 1, 2, 3, 4];

function ItemPreview({
  sortedItems,
  selectedItem,
  selectedItemId,
  setSelectedItemId,
  tier,
  setTier,
  enchantment,
  setEnchantment,
  renderImageUrl,
  addVariantsToPlan
}) {
  const [previewFilter, setPreviewFilter] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [isPreviewDropdownOpen, setIsPreviewDropdownOpen] = useState(false);
  const [selectedVariants, setSelectedVariants] = useState(() => [
    `${tier}.${enchantment}`
  ]);
  const [addedFeedback, setAddedFeedback] = useState(null);
  const feedbackTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const toggleVariant = (targetTier, targetEnchant) => {
    const key = `${targetTier}.${targetEnchant}`;
    setSelectedVariants((current) => {
      if (current.includes(key)) {
        return current.filter((item) => item !== key);
      }
      return [...current, key];
    });
    setTier(targetTier);
    setEnchantment(targetEnchant);
  };

  const clearSelectedVariants = () => {
    setSelectedVariants([]);
  };

  const handleAddSelected = () => {
    if (!selectedItem || selectedVariants.length === 0) {
      return;
    }
    const parsedVariants = selectedVariants.map((key) => {
      const [t, e] = key.split(".").map(Number);
      return { tier: t, enchantment: e };
    });
    addVariantsToPlan(parsedVariants);

    setAddedFeedback({ count: parsedVariants.length, key: Date.now() });
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = setTimeout(() => {
      setAddedFeedback(null);
      feedbackTimerRef.current = null;
    }, 1800);
  };

  const filteredPreviewItems = useMemo(() => {
    const query = previewFilter.trim().toLowerCase();
    if (!query) {
      return sortedItems;
    }
    return sortedItems.filter((item) =>
      (item.item_name || "").toLowerCase().includes(query) ||
      (item.item_id || "").toLowerCase().includes(query)
    );
  }, [previewFilter, sortedItems]);

  return (
    <section className="preview-panel">
      <div className="preview-copy">
        <h2>Item Preview</h2>

        <div className="preview-controls">
          <label className="searchable-select-container">
            <span>Item</span>
            <div className="searchable-select">
              <input
                type="text"
                placeholder={selectedItem ? selectedItem.item_name : "Select an item..."}
                value={isFocused ? previewFilter : selectedItem ? selectedItem.item_name : ""}
                onChange={(event) => setPreviewFilter(event.target.value)}
                onFocus={() => {
                  setIsFocused(true);
                  setPreviewFilter("");
                  setIsPreviewDropdownOpen(true);
                }}
                onBlur={() => {
                  setTimeout(() => {
                    setIsFocused(false);
                    setIsPreviewDropdownOpen(false);
                  }, 200);
                }}
              />
              <div className="searchable-select-arrow">
                <svg viewBox="0 0 24 24" width="16" height="16">
                  <path fill="currentColor" d="M7 10l5 5 5-5H7z" />
                </svg>
              </div>

              {isPreviewDropdownOpen && (
                <div className="searchable-select-dropdown">
                  {filteredPreviewItems.map((item) => (
                    <div
                      key={item.item_id}
                      className={`searchable-select-option ${
                        item.item_id === selectedItemId ? "selected" : ""
                      }`}
                      onMouseDown={() => {
                        setSelectedItemId(item.item_id);
                        setPreviewFilter("");
                        setIsFocused(false);
                        setIsPreviewDropdownOpen(false);
                      }}
                    >
                      <strong>{item.item_name}</strong>
                      <span>{item.item_id}</span>
                    </div>
                  ))}
                  {filteredPreviewItems.length === 0 && (
                    <div className="searchable-select-no-results">No results</div>
                  )}
                </div>
              )}
            </div>
          </label>

          <div className="variant-matrix-section">
            <div className="variant-matrix-header">
              <span>Tier &amp; Enchantment</span>
              <div className="variant-matrix-actions">
                <span className="variant-selected-count">
                  {selectedVariants.length} selected
                </span>
                {selectedVariants.length > 0 && (
                  <button
                    type="button"
                    className="variant-clear-btn"
                    onClick={clearSelectedVariants}
                    title="Clear selected tier and enchantment variants"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            <div
              className="variant-matrix"
              role="group"
              aria-label="Tier and Enchantment selection"
            >
              {TIERS.map((t) =>
                ENCHANTMENTS.map((e) => {
                  const key = `${t}.${e}`;
                  const isSelected = selectedVariants.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`variant-pill tier-${t} enchant-${e} ${
                        isSelected ? "selected" : ""
                      }`}
                      onClick={() => toggleVariant(t, e)}
                      aria-pressed={isSelected}
                      title={`Tier ${t}.${e}`}
                    >
                      {key}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      <div className={`preview-card tier-${tier} ${addedFeedback ? "just-added" : ""}`}>
        {selectedItem ? (
          <>
            {addedFeedback && (
              <div key={addedFeedback.key} className="preview-added-badge" role="status">
                ✓ +{addedFeedback.count} added to list
              </div>
            )}
            <img
              className="item-image"
              src={renderImageUrl}
              alt={selectedItem.item_name}
              loading="lazy"
            />
            <div className="preview-meta">
              <strong>{selectedItem.item_name}</strong>
              <span className="preview-variant-pill">
                T{tier}.{enchantment}
              </span>
              {selectedItem.artifact_id ? (
                <div className="preview-artifact-info" title={selectedItem.artifact_name || selectedItem.artifact_id}>
                  <img
                    src={`https://render.albiononline.com/v1/item/T${tier}_${selectedItem.artifact_id}.png`}
                    alt={selectedItem.artifact_name || selectedItem.artifact_id}
                    className="preview-artifact-thumb"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = `https://render.albiononline.com/v1/item/T${tier}_${selectedItem.artifact_id}`;
                    }}
                  />
                  <span>{selectedItem.artifact_name || selectedItem.artifact_id}</span>
                </div>
              ) : null}
            </div>
            <button
              type="button"
              className={`plan-button ${addedFeedback ? "is-added" : ""}`}
              onClick={handleAddSelected}
              disabled={selectedVariants.length === 0}
            >
              {addedFeedback
                ? `✓ Added ${addedFeedback.count} to List!`
                : selectedVariants.length === 0
                  ? "Select Variants"
                  : selectedVariants.length === 1
                    ? `Add ${selectedVariants[0]} to List`
                    : `Add ${selectedVariants.length} Variants to List`}
            </button>
          </>
        ) : (
          <div className="empty-state">
            <strong>No Selection</strong>
            <p>Select an item to preview.</p>
          </div>
        )}
      </div>
    </section>
  );
}

export default ItemPreview;
