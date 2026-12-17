import { useState, useMemo } from "react";
import "./App.css";
import useCraftingSimulator from "./hooks/useCraftingSimulator";
import useMarketPrices from "./hooks/useMarketPrices";
import useBlackMarketPrices from "./hooks/useBlackMarketPrices";
import { buildCraftedItemId } from "./utils/albionDataApi";
import TopNav from "./components/TopNav";
import RRRPanel from "./components/RRRPanel";
import ItemPreview from "./components/ItemPreview";
import PlannedItems from "./components/PlannedItems";
import ConsolidatedResources from "./components/ConsolidatedResources";
import CostCalculator from "./components/CostCalculator";
import BlackMarketProfit from "./components/BlackMarketProfit";

function App() {
  const [activeTab, setActiveTab] = useState(() => {
    const saved = localStorage.getItem("albion_active_tab");
    return ["planner", "costs", "profit"].includes(saved) ? saved : "planner";
  });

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

  const resourceItemIds = useMemo(() => {
    const journalIds = filledJournalsSummary
      .filter((journal) => journal.category !== "UNKNOWN")
      .map((journal) => journal.id || `T${journal.tier}_${journal.category}_EMPTY`);

    return [
      ...aggregatedPlannedResources.map((res) => res.id),
      ...aggregatedPlannedArtifacts.map((art) => art.id),
      ...journalIds
    ];
  }, [aggregatedPlannedResources, aggregatedPlannedArtifacts, filledJournalsSummary]);

  const craftedItemIds = useMemo(() => {
    return plannedItems
      .filter((entry) => Number(entry.quantity || 0) > 0)
      .map((entry) =>
        buildCraftedItemId(entry.item_id, entry.tier, entry.enchantment)
      );
  }, [plannedItems]);

  const marketPrices = useMarketPrices(resourceItemIds);
  const blackMarketPrices = useBlackMarketPrices(
    marketPrices.serverId,
    craftedItemIds
  );

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    localStorage.setItem("albion_active_tab", tab);

    if ((tab === "costs" || tab === "profit") && resourceItemIds.length > 0) {
      const hasMissingRecords = resourceItemIds.some(
        (id) => !marketPrices.currentServerRecords[id]
      );
      if (hasMissingRecords && !marketPrices.loadingPrices) {
        marketPrices.refreshPrices();
      }
    }

    if (tab === "profit" && craftedItemIds.length > 0) {
      const hasMissingBmRecords = craftedItemIds.some(
        (id) => !blackMarketPrices.currentBmRecords[id]
      );
      if (hasMissingBmRecords && !blackMarketPrices.loadingBmPrices) {
        blackMarketPrices.refreshBmPrices();
      }
    }
  };

  if (loading) {
    return <div className="loading-spinner">Loading simulator data...</div>;
  }

  return (
    <div className="app-shell">
      <TopNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        plannedCount={plannedItems.length}
        resourceGroupCount={resourceItemIds.length}
      />

      <main className="page">
        {activeTab === "planner" ? (
          <>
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
          </>
        ) : activeTab === "costs" ? (
          <CostCalculator
            aggregatedPlannedResources={aggregatedPlannedResources}
            aggregatedPlannedArtifacts={aggregatedPlannedArtifacts}
            filledJournalsSummary={filledJournalsSummary}
            acquiredResources={acquiredResources}
            marketPrices={marketPrices}
            onGoToPlanner={() => handleSelectTab("planner")}
          />
        ) : (
          <BlackMarketProfit
            plannedItems={plannedItems}
            filledJournalsSummary={filledJournalsSummary}
            calculateEntryRrr={calculateEntryRrr}
            marketPrices={marketPrices}
            blackMarketPrices={blackMarketPrices}
            onGoToPlanner={() => handleSelectTab("planner")}
            onGoToCosts={() => handleSelectTab("costs")}
          />
        )}
      </main>
    </div>
  );
}

export default App;
