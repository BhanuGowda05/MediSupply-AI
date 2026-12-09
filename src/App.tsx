import { useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import { Sidebar, NAV_ITEMS, NavItemId } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { InventoryView } from './components/InventoryView';
import { StockoutPredictionView } from './components/StockoutPredictionView';
import { ExpiryIntelligenceView } from './components/ExpiryIntelligenceView';
import { RedistributionView } from './components/RedistributionView';
import { ProcurementPlanningView } from './components/ProcurementPlanningView';
import { AiDecisionIntelligenceView } from './components/AiDecisionIntelligenceView';
import {
  FacilityId,
  INITIAL_INVENTORY,
  InventoryRecord,
} from './data/inventoryData';
import { computeStockoutPredictions } from './data/stockoutPrediction';
import { computeExpiryIntelligence } from './data/expiryIntelligence';
import {
  generateTransferProposals,
  ProposalStatus,
} from './data/redistribution';
import {
  generateProcurementRecommendations,
  ProcurementStatus,
} from './data/procurementPlanning';

export function App() {
  const [activeNav, setActiveNav] = useState<NavItemId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inventory, setInventory] = useState<InventoryRecord[]>(INITIAL_INVENTORY);
  const [proposalStatuses, setProposalStatuses] = useState<
    Record<string, ProposalStatus>
  >({});
  const [procurementStatuses, setProcurementStatuses] = useState<
    Record<string, ProcurementStatus>
  >({});

  const currentNav = NAV_ITEMS.find((item) => item.id === activeNav) ?? NAV_ITEMS[0];

  const uniqueMedicineCount = useMemo(
    () =>
      new Set(inventory.map((item) => item.medicineName.trim().toLowerCase()))
        .size,
    [inventory]
  );

  const atRiskStockoutsCount = useMemo(
    () =>
      computeStockoutPredictions(inventory).filter(
        (p) => p.riskLevel === 'Critical' || p.riskLevel === 'High'
      ).length,
    [inventory]
  );

  const expiringSoonCount = useMemo(
    () =>
      computeExpiryIntelligence(inventory).filter(
        (e) => e.category === 'Critical' || e.category === 'Warning'
      ).length,
    [inventory]
  );

  const proposals = useMemo(
    () =>
      generateTransferProposals(inventory).map((p) => ({
        ...p,
        status: proposalStatuses[p.id] ?? p.status,
      })),
    [inventory, proposalStatuses]
  );

  const handleUpdateProposalStatus = (id: string, status: ProposalStatus) => {
    setProposalStatuses((prev) => ({ ...prev, [id]: status }));
  };

  const procurementRecommendations = useMemo(
    () =>
      generateProcurementRecommendations(inventory).map((r) => ({
        ...r,
        status: procurementStatuses[r.id] ?? r.status,
      })),
    [inventory, procurementStatuses]
  );

  const handleUpdateProcurementStatus = (
    id: string,
    status: ProcurementStatus
  ) => {
    setProcurementStatuses((prev) => ({ ...prev, [id]: status }));
  };

  const handleAddRecord = (
    medicineName: string,
    facility: FacilityId,
    stock: number
  ) => {
    setInventory((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          item.facility === facility &&
          item.medicineName.trim().toLowerCase() === medicineName.trim().toLowerCase()
      );

      if (existingIndex !== -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          stock: updated[existingIndex].stock + stock,
        };
        return updated;
      }

      const newRecord: InventoryRecord = {
        id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        medicineName: medicineName.trim(),
        facility,
        stock,
        unit: 'units',
        isSimulated: false,
      };
      return [...prev, newRecord];
    });
  };

  const handleUpdateStock = (id: string, newStock: number) => {
    setInventory((prev) =>
      prev.map((item) => (item.id === id ? { ...item, stock: newStock } : item))
    );
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeItem={activeNav}
        onSelectItem={setActiveNav}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="main-wrapper">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="page-heading">{currentNav.label}</h1>
              <p className="page-tagline">
                MediSupply AI – Intelligent Medicine Supply Management System
              </p>
            </div>
          </div>

          <div className="topbar-badge">
            <span className="status-dot" aria-hidden="true" />
            <span>Foundation Ready</span>
          </div>
        </header>

        <main className="main-content">
          {activeNav === 'dashboard' ? (
            <DashboardView
              inventory={inventory}
              totalMedicinesTracked={uniqueMedicineCount}
              atRiskStockouts={atRiskStockoutsCount}
              expiringSoon={expiringSoonCount}
              suggestedTransfers={proposals.length}
              onNavigate={setActiveNav}
            />
          ) : activeNav === 'inventory' ? (
            <InventoryView
              inventory={inventory}
              onAddRecord={handleAddRecord}
              onUpdateStock={handleUpdateStock}
            />
          ) : activeNav === 'stockout-prediction' ? (
            <StockoutPredictionView inventory={inventory} />
          ) : activeNav === 'expiry-intelligence' ? (
            <ExpiryIntelligenceView inventory={inventory} />
          ) : activeNav === 'redistribution' ? (
            <RedistributionView
              proposals={proposals}
              onUpdateStatus={handleUpdateProposalStatus}
            />
          ) : activeNav === 'procurement-planning' ? (
            <ProcurementPlanningView
              recommendations={procurementRecommendations}
              onUpdateStatus={handleUpdateProcurementStatus}
            />
          ) : (
            <AiDecisionIntelligenceView inventory={inventory} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
