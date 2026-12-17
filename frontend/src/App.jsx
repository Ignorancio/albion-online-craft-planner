import "./App.css";
import useCraftingSimulator from "./hooks/useCraftingSimulator";
import RRRPanel from "./components/RRRPanel";
import ItemPreview from "./components/ItemPreview";
import PlannedItems from "./components/PlannedItems";
import ConsolidatedResources from "./components/ConsolidatedResources";

function App() {
  const {
    loading,
    rrrCalculators,
    rrrSettings,
    updateRrrSetting,
    familyBonuses,
    setFamilyBonuses,
    itemFamilies,
    sortedItems,
    selectedItem,
    selectedItemId,
    setSelectedItemId,
    tier,
    setTier,
    enchantment,
    setEnchantment,
    renderImageUrl,
    addVariantsToPlan,
    plannedItems,
    recentlyAddedIds,
    clearPlan,
    calculateEntryRrr,
    getEntryCity,
    updatePlannedQuantity,
    togglePlannedFoco,
    togglePlannedCompleted,
    removePlannedItem,
    getEntryFameTotal,
    totalPlanFame,
    aggregatedPlannedResources,
    aggregatedPlannedArtifacts,
    filledJournalsSummary,
    acquiredResources,
    updateAcquiredResource,
    addAcquiredResource,
    clearAcquiredResources,
  } = useCraftingSimulator();

  if (loading) {
    return <div className="loading-spinner">Loading simulator data...</div>;
  }

  return (
    <main className="page">
      <RRRPanel
        rrrCalculators={rrrCalculators}
        rrrSettings={rrrSettings}
        updateRrrSetting={updateRrrSetting}
        familyBonuses={familyBonuses}
        setFamilyBonuses={setFamilyBonuses}
        itemFamilies={itemFamilies}
      />

      <ItemPreview
        sortedItems={sortedItems}
        selectedItem={selectedItem}
        selectedItemId={selectedItemId}
        setSelectedItemId={setSelectedItemId}
        tier={tier}
        setTier={setTier}
        enchantment={enchantment}
        setEnchantment={setEnchantment}
        renderImageUrl={renderImageUrl}
        addVariantsToPlan={addVariantsToPlan}
      />

      <PlannedItems
        plannedItems={plannedItems}
        recentlyAddedIds={recentlyAddedIds}
        clearPlan={clearPlan}
        calculateEntryRrr={calculateEntryRrr}
        getEntryCity={getEntryCity}
        updatePlannedQuantity={updatePlannedQuantity}
        togglePlannedFoco={togglePlannedFoco}
        togglePlannedCompleted={togglePlannedCompleted}
        removePlannedItem={removePlannedItem}
        getEntryFameTotal={getEntryFameTotal}
        totalPlanFame={totalPlanFame}
      />

      <ConsolidatedResources
        aggregatedPlannedResources={aggregatedPlannedResources}
        aggregatedPlannedArtifacts={aggregatedPlannedArtifacts}
        filledJournalsSummary={filledJournalsSummary}
        acquiredResources={acquiredResources}
        updateAcquiredResource={updateAcquiredResource}
        addAcquiredResource={addAcquiredResource}
        clearAcquiredResources={clearAcquiredResources}
        getEntryCity={getEntryCity}
      />
    </main>
  );
}

export default App;
