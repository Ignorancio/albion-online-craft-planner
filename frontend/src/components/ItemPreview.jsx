import { useState, useMemo } from "react";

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
  addCurrentToPlan
}) {
  const [previewFilter, setPreviewFilter] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [isPreviewDropdownOpen, setIsPreviewDropdownOpen] = useState(false);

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

          <label>
            <span>Tier</span>
            <select
              value={tier}
              onChange={(event) => setTier(Number(event.target.value))}
            >
              {[4, 5, 6, 7, 8].map((tierOption) => (
                <option key={tierOption} value={tierOption}>
                  T{tierOption}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Enchantment</span>
            <select
              value={enchantment}
              onChange={(event) => setEnchantment(Number(event.target.value))}
            >
              {[0, 1, 2, 3, 4].map((enchantOption) => (
                <option key={enchantOption} value={enchantOption}>
                  {enchantOption === 0 ? "Flat" : `.${enchantOption}`}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className={`preview-card tier-${tier}`}>
        {selectedItem ? (
          <>
            <img
              className="item-image"
              src={renderImageUrl}
              alt={selectedItem.item_name}
              loading="lazy"
            />
            <div className="preview-meta">
              <strong>{selectedItem.item_name}</strong>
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
              className="plan-button"
              onClick={addCurrentToPlan}
            >
              Add to List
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
