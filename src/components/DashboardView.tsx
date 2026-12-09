import React, { useEffect, useMemo, useState } from 'react';
import {
  Pill,
  AlertTriangle,
  Clock,
  ArrowLeftRight,
  Activity,
  Building2,
  Sparkles,
  CalendarClock,
  HeartPulse,
  Search,
  X,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { FACILITIES, InventoryRecord } from '../data/inventoryData';
import {
  computeStockoutPredictions,
  RiskLevel,
  StockoutPrediction,
} from '../data/stockoutPrediction';
import { computeExpiryIntelligence } from '../data/expiryIntelligence';
import { generateTransferProposals } from '../data/redistribution';
import { generateDecisionInsights } from '../data/aiDecisionIntelligence';
import { NavItemId } from './Sidebar';

interface DashboardViewProps {
  inventory: InventoryRecord[];
  totalMedicinesTracked: number;
  atRiskStockouts: number;
  expiringSoon: number;
  suggestedTransfers: number;
  onNavigate: (nav: NavItemId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  inventory,
  totalMedicinesTracked,
  atRiskStockouts,
  expiringSoon,
  suggestedTransfers,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | RiskLevel>('ALL');
  const [facilityFilter, setFacilityFilter] = useState<'ALL' | string>('ALL');

  const [showReorderModal, setShowReorderModal] = useState(false);
  const [reorderSuccessMsg, setReorderSuccessMsg] = useState('');
  const [showExpiryModal, setShowExpiryModal] = useState(false);
  const [selectedForecastItem, setSelectedForecastItem] =
    useState<StockoutPrediction | null>(null);
  const [healthRiskFilter, setHealthRiskFilter] = useState<
    'ALL' | 'Critical' | 'Warning' | 'Safe'
  >('ALL');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowReorderModal(false);
        setShowExpiryModal(false);
        setSelectedForecastItem(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const predictions = useMemo(
    () =>
      computeStockoutPredictions(inventory).sort((a, b) => {
        if (a.daysRemaining === null) return 1;
        if (b.daysRemaining === null) return -1;
        return a.daysRemaining - b.daysRemaining;
      }),
    [inventory]
  );

  const expiryList = useMemo(
    () =>
      computeExpiryIntelligence(inventory).sort(
        (a, b) => a.daysUntilExpiry - b.daysUntilExpiry
      ),
    [inventory]
  );

  const transfers = useMemo(
    () => generateTransferProposals(inventory),
    [inventory]
  );

  const insights = useMemo(
    () => generateDecisionInsights(inventory),
    [inventory]
  );

  const lowStockItems = useMemo(
    () =>
      predictions.filter(
        (p) => p.riskLevel === 'Critical' || p.riskLevel === 'High'
      ),
    [predictions]
  );

  const criticalExpiry = useMemo(
    () => expiryList.filter((e) => e.category === 'Critical'),
    [expiryList]
  );
  const warningExpiry = useMemo(
    () => expiryList.filter((e) => e.category === 'Warning'),
    [expiryList]
  );
  const within60Expiry = useMemo(
    () => expiryList.filter((e) => e.daysUntilExpiry <= 60),
    [expiryList]
  );

  const totalWastageRiskQty = useMemo(
    () =>
      expiryList
        .filter((e) => e.expiresBeforeConsumed)
        .reduce((sum, e) => sum + e.quantity, 0),
    [expiryList]
  );

  // Inventory Health Score (0-100%)
  const healthScore = useMemo(() => {
    if (inventory.length === 0) return 100;
    const stockoutPenalty = predictions.reduce((acc, p) => {
      if (p.riskLevel === 'Critical') return acc + 10;
      if (p.riskLevel === 'High') return acc + 5;
      if (p.riskLevel === 'Medium') return acc + 2;
      return acc;
    }, 0);
    const expiryPenalty = expiryList.reduce((acc, e) => {
      if (e.category === 'Critical') return acc + 8;
      if (e.category === 'Warning') return acc + 3;
      return acc;
    }, 0);
    const maxPenalty = inventory.length * 18;
    const raw = Math.max(0, Math.round(100 - ((stockoutPenalty + expiryPenalty) / maxPenalty) * 100));
    return raw;
  }, [inventory.length, predictions, expiryList]);

  // Smart Inventory Insights
  const highConsumptionItem = useMemo(
    () =>
      [...predictions].sort(
        (a, b) => b.avgDailyConsumption - a.avgDailyConsumption
      )[0],
    [predictions]
  );
  const excessStockItem = useMemo(
    () =>
      [...predictions]
        .filter((p) => p.daysRemaining !== null && p.daysRemaining > 30)
        .sort((a, b) => b.currentStock - a.currentStock)[0],
    [predictions]
  );

  const filteredForecast = useMemo(() => {
    return predictions.filter((item) => {
      const matchesSearch =
        item.medicineName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.facility.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRisk = riskFilter === 'ALL' || item.riskLevel === riskFilter;
      const matchesFacility =
        facilityFilter === 'ALL' || item.facility === facilityFilter;
      return matchesSearch && matchesRisk && matchesFacility;
    });
  }, [predictions, searchQuery, riskFilter, facilityFilter]);

  const getRecommendedActionForPrediction = (item: StockoutPrediction) => {
    const match = insights.find((i) => i.id === `insight-${item.id}`);
    return match ? match.recommendedAction : 'Monitor stock levels';
  };

  const kpiCards = [
    {
      title: 'Total Medicines Tracked',
      value: totalMedicinesTracked,
      subtext: 'Synced with Digital Inventory',
      icon: Pill,
      target: 'inventory' as NavItemId,
    },
    {
      title: 'At-Risk Stockouts',
      value: atRiskStockouts,
      subtext: 'Critical & High risk items',
      icon: AlertTriangle,
      target: 'stockout-prediction' as NavItemId,
    },
    {
      title: 'Expiring Soon',
      value: expiringSoon,
      subtext: 'Critical & Warning batches',
      icon: Clock,
      target: 'expiry-intelligence' as NavItemId,
    },
    {
      title: 'Suggested Transfers',
      value: suggestedTransfers,
      subtext: 'Redistribution proposals',
      icon: ArrowLeftRight,
      target: 'redistribution' as NavItemId,
    },
  ];

  return (
    <>
      {/* 1. Top Alert Cards: Stockout Risk Radar & Expiry Alerts */}
      <section className="top-alerts-grid" aria-label="Priority Alerts">
        <article className="alert-feature-card low-stock-card">
          <div className="alert-card-header">
            <div className="alert-card-title-wrap">
              <div className="alert-icon-badge warning">
                <AlertTriangle size={20} />
              </div>
              <div>
                <div className="radar-title-row">
                  <h2 className="alert-card-title">Stockout Risk Radar</h2>
                  <span className="radar-count-badge">
                    {lowStockItems.length} At Risk
                  </span>
                </div>
                <p className="alert-card-subtitle">
                  Top 4 most urgent medicines by days remaining
                </p>
              </div>
            </div>
            <button
              type="button"
              className="radar-view-all-btn"
              onClick={() => onNavigate('inventory')}
            >
              View All At-Risk Medicines →
            </button>
          </div>

          <div className="radar-list">
            {predictions.slice(0, 4).map((item) => {
              const coveragePct =
                item.daysRemaining === null
                  ? 100
                  : Math.min(100, Math.max(5, Math.round((item.daysRemaining / 30) * 100)));
              const riskClass = item.riskLevel.toLowerCase();
              return (
                <div key={item.id} className="radar-row">
                  <div className="radar-row-main">
                    <span className="radar-med-name">{item.medicineName}</span>
                    <span className="radar-fac-name">{item.facility}</span>
                  </div>
                  <div className="radar-row-stats">
                    <span>{item.currentStock} units</span>
                    <span>
                      {item.daysRemaining !== null ? `${item.daysRemaining}d left` : 'N/A'}
                    </span>
                  </div>
                  <div className="radar-row-risk">
                    <span className={`risk-badge risk-${riskClass}`}>
                      {item.riskLevel}
                    </span>
                    <div className="radar-bar-track" title={`${coveragePct}% of 30d target`}>
                      <div
                        className={`radar-bar-fill ${riskClass}`}
                        style={{ width: `${coveragePct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            className="btn-alert-warning"
            onClick={() => {
              setReorderSuccessMsg('');
              setShowReorderModal(true);
            }}
          >
            <span>Reorder Now</span>
            <ArrowRight size={16} />
          </button>
        </article>

        <article className="alert-feature-card expiry-alert-card">
          <div className="alert-card-header">
            <div className="alert-card-title-wrap">
              <div className="alert-icon-badge critical">
                <CalendarClock size={20} />
              </div>
              <div>
                <h2 className="alert-card-title">Expiry Alerts</h2>
                <p className="alert-card-subtitle">Next 30 days window</p>
              </div>
            </div>
          </div>

          <div className="expiry-summary-block">
            <div className="expiry-big-number">{expiringSoon}</div>
            <div className="expiry-big-label">batches expiring soon</div>
            <div className="expiry-group-pills">
              <span className="expiry-pill critical">
                Critical (≤7d): {criticalExpiry.length}
              </span>
              <span className="expiry-pill warning">
                Warning (8–30d): {warningExpiry.length}
              </span>
            </div>
          </div>

          <div className="alert-list">
            {[...criticalExpiry, ...warningExpiry].slice(0, 3).map((b) => (
              <div key={b.id} className="alert-list-row">
                <span className="alert-item-name">
                  {b.medicineName}{' '}
                  <span className="alert-item-fac">
                    ({b.facility} • {b.batchNumber})
                  </span>
                </span>
                <span
                  className={`risk-badge ${
                    b.category === 'Critical' ? 'risk-critical' : 'risk-high'
                  }`}
                >
                  {b.daysUntilExpiry}d left
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn-alert-critical"
            onClick={() => setShowExpiryModal(true)}
          >
            <span>View Details</span>
            <ArrowRight size={16} />
          </button>
        </article>
      </section>

      {/* 2. Dynamic Clickable KPI Cards */}
      <section className="kpi-grid" aria-label="Key Supply Metrics">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              type="button"
              className="kpi-card kpi-card-clickable"
              onClick={() => onNavigate(card.target)}
            >
              <div className="kpi-header">
                <span className="kpi-label">{card.title}</span>
                <div className="kpi-icon-wrap" aria-hidden="true">
                  <Icon size={18} />
                </div>
              </div>
              <div className="kpi-value">{card.value}</div>
              <div className="kpi-placeholder">{card.subtext}</div>
            </button>
          );
        })}
      </section>

      {/* 3. Unique Features: Inventory Health Score & Expiry Risk Analysis */}
      <section className="insights-row-grid" aria-label="Health & Expiry Summary">
        <article className="panel">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <HeartPulse size={18} color="#22d3ee" />
              <h2 className="panel-title">Inventory Health Score</h2>
            </div>
            {healthRiskFilter !== 'ALL' ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setHealthRiskFilter('ALL')}
              >
                Back to Summary
              </button>
            ) : (
              <span className="panel-tag">
                {healthScore >= 80
                  ? 'Healthy'
                  : healthScore >= 60
                  ? 'Needs Attention'
                  : 'Critical'}
              </span>
            )}
          </div>

          {healthRiskFilter === 'ALL' ? (
            <div className="health-gauge-layout">
              <div className="health-gauge-wrap">
                <svg
                  viewBox="0 0 120 120"
                  className="health-gauge-svg"
                  role="img"
                  aria-label={`Inventory Health Score ${healthScore}%`}
                >
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.14)"
                    strokeWidth="12"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke={
                      healthScore >= 80
                        ? '#10b981'
                        : healthScore >= 60
                        ? '#f59e0b'
                        : '#ef4444'
                    }
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={`${(healthScore / 100) * 2 * Math.PI * 48} ${
                      2 * Math.PI * 48
                    }`}
                    transform="rotate(-90 60 60)"
                  />
                  <text
                    x="60"
                    y="58"
                    textAnchor="middle"
                    fill="#f0f6ff"
                    fontSize="22"
                    fontWeight="700"
                  >
                    {healthScore}%
                  </text>
                  <text
                    x="60"
                    y="75"
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="9"
                  >
                    Health Score
                  </text>
                </svg>
              </div>

              <div className="health-risk-bars">
                {(() => {
                  const total = expiryList.length;
                  const critCount = criticalExpiry.length;
                  const warnCount = warningExpiry.length;
                  const safeCount = Math.max(0, total - critCount - warnCount);
                  const critPct = total > 0 ? Math.round((critCount / total) * 100) : 0;
                  const warnPct = total > 0 ? Math.round((warnCount / total) * 100) : 0;
                  const safePct = total > 0 ? Math.max(0, 100 - critPct - warnPct) : 0;

                  return (
                    <>
                      <button
                        type="button"
                        className="health-risk-row"
                        onClick={() => setHealthRiskFilter('Critical')}
                      >
                        <div className="health-risk-row-top">
                          <span className="risk-label-crit">CRITICAL</span>
                          <span>
                            {critCount} batches ({critPct}%)
                          </span>
                        </div>
                        <div className="risk-dist-bar-track">
                          <div
                            className="risk-dist-bar-fill critical"
                            style={{ width: `${critPct}%` }}
                          />
                        </div>
                      </button>

                      <button
                        type="button"
                        className="health-risk-row"
                        onClick={() => setHealthRiskFilter('Warning')}
                      >
                        <div className="health-risk-row-top">
                          <span className="risk-label-warn">WARNING</span>
                          <span>
                            {warnCount} batches ({warnPct}%)
                          </span>
                        </div>
                        <div className="risk-dist-bar-track">
                          <div
                            className="risk-dist-bar-fill warning"
                            style={{ width: `${warnPct}%` }}
                          />
                        </div>
                      </button>

                      <button
                        type="button"
                        className="health-risk-row"
                        onClick={() => setHealthRiskFilter('Safe')}
                      >
                        <div className="health-risk-row-top">
                          <span className="risk-label-safe">SAFE</span>
                          <span>
                            {safeCount} batches ({safePct}%)
                          </span>
                        </div>
                        <div className="risk-dist-bar-track">
                          <div
                            className="risk-dist-bar-fill safe"
                            style={{ width: `${safePct}%` }}
                          />
                        </div>
                      </button>
                    </>
                  );
                })()}
              </div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Facility</th>
                    <th>Batch</th>
                    <th>Quantity</th>
                    <th>Expiry</th>
                  </tr>
                </thead>
                <tbody>
                  {expiryList
                    .filter((e) => e.category === healthRiskFilter)
                    .map((b) => (
                      <tr key={b.id}>
                        <td className="medicine-cell">{b.medicineName}</td>
                        <td>{b.facility}</td>
                        <td>
                          <code className="batch-code">{b.batchNumber}</code>
                        </td>
                        <td>{b.quantity} units</td>
                        <td>
                          {b.expiryDate} ({b.daysUntilExpiry}d)
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="health-score-desc">
            Calculated from stock availability ({predictions.length} records),
            predicted stockout risk ({lowStockItems.length} at-risk), and batch
            expiry status ({criticalExpiry.length} critical, {warningExpiry.length}{' '}
            warning).
          </p>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <TrendingUp size={18} color="#22d3ee" />
              <h2 className="panel-title">Smart Inventory Insights</h2>
            </div>
            <span className="panel-tag">Live Analytics</span>
          </div>
          <div className="smart-insights-list">
            {highConsumptionItem && (
              <div className="smart-insight-item">
                <strong>Highest Consumption:</strong>{' '}
                {highConsumptionItem.medicineName} at {highConsumptionItem.facility} (
                {highConsumptionItem.avgDailyConsumption} units/day)
              </div>
            )}
            {excessStockItem && (
              <div className="smart-insight-item">
                <strong>Excess Stock:</strong> {excessStockItem.medicineName} at{' '}
                {excessStockItem.facility} ({excessStockItem.currentStock} units,{' '}
                {excessStockItem.daysRemaining}d supply)
              </div>
            )}
            <div className="smart-insight-item">
              <strong>Expiry Risk Window:</strong> {criticalExpiry.length} within 7d,{' '}
              {warningExpiry.length} within 30d, {within60Expiry.length} within 60d (
              {totalWastageRiskQty} units at wastage risk)
            </div>
          </div>
        </article>
      </section>

      {/* 4. Improved Predictive Stockout Forecast Table */}
      <section className="panel" aria-label="Predictive Stockout Forecast">
        <div className="panel-header forecast-header">
          <div className="panel-title-wrap">
            <Activity size={18} color="#22d3ee" />
            <h2 className="panel-title">Predictive Stockout Forecast</h2>
          </div>

          <div className="forecast-filters">
            <div className="search-box">
              <Search size={14} />
              <input
                type="text"
                placeholder="Search medicine or facility..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search forecast"
              />
            </div>

            <select
              className="filter-select"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value as 'ALL' | RiskLevel)}
              aria-label="Filter by risk level"
            >
              <option value="ALL">All Risks</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              className="filter-select"
              value={facilityFilter}
              onChange={(e) => setFacilityFilter(e.target.value)}
              aria-label="Filter by facility"
            >
              <option value="ALL">All Facilities</option>
              {FACILITIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Medicine Name</th>
                <th>Facility</th>
                <th>Current Stock</th>
                <th>Avg Daily Usage</th>
                <th>Est. Days Left</th>
                <th>Risk Status</th>
                <th>Recommended Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredForecast.length === 0 ? (
                <tr>
                  <td colSpan={7} className="table-empty">
                    No matching stockout forecast records found.
                  </td>
                </tr>
              ) : (
                filteredForecast.map((item) => (
                  <tr
                    key={item.id}
                    className="clickable-row"
                    onClick={() => setSelectedForecastItem(item)}
                  >
                    <td className="medicine-cell">{item.medicineName}</td>
                    <td>{item.facility}</td>
                    <td>{item.currentStock} units</td>
                    <td>{item.avgDailyConsumption} /day</td>
                    <td>
                      <strong>
                        {item.daysRemaining !== null ? `${item.daysRemaining}d` : 'N/A'}
                      </strong>
                    </td>
                    <td>
                      <span
                        className={`risk-badge risk-${item.riskLevel.toLowerCase()}`}
                      >
                        {item.riskLevel}
                      </span>
                    </td>
                    <td className="action-cell">
                      {getRecommendedActionForPrediction(item)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Medicine Transfer Recommendations & Facility Overview */}
      <section className="sections-grid" aria-label="Transfers and Facility Overview">
        <article className="panel panel-forecast">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <Building2 size={18} color="#22d3ee" />
              <h2 className="panel-title">Facility Inventory Overview</h2>
            </div>
            <span className="panel-tag">Simulated Network</span>
          </div>
          <div className="table-responsive">
            <table className="inventory-table">
              <thead>
                <tr>
                  <th>Healthcare Facility</th>
                  <th>Medicines</th>
                  <th>Total Stock</th>
                  <th>At-Risk</th>
                  <th>Expiring</th>
                </tr>
              </thead>
              <tbody>
                {FACILITIES.map((facility) => {
                  const facInv = inventory.filter((i) => i.facility === facility);
                  const totalUnits = facInv.reduce((sum, i) => sum + i.stock, 0);
                  const facRisk = predictions.filter(
                    (p) =>
                      p.facility === facility &&
                      (p.riskLevel === 'Critical' || p.riskLevel === 'High')
                  ).length;
                  const facExpiring = expiryList.filter(
                    (e) =>
                      e.facility === facility &&
                      (e.category === 'Critical' || e.category === 'Warning')
                  ).length;

                  return (
                    <tr key={facility}>
                      <td className="medicine-cell">{facility}</td>
                      <td>{facInv.length}</td>
                      <td>
                        <span className="stock-value">{totalUnits} units</span>
                      </td>
                      <td>{facRisk}</td>
                      <td>{facExpiring}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel panel-recommendations">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <Sparkles size={18} color="#22d3ee" />
              <h2 className="panel-title">Medicine Transfer Recommendations</h2>
            </div>
            <span className="panel-tag">{transfers.length} suggested</span>
          </div>
          <div className="warnings-grid">
            {transfers.slice(0, 4).map((t) => (
              <div key={t.id} className="warning-card">
                <div className="warning-card-top">
                  <span className="warning-title">{t.medicineName}</span>
                  <span className="panel-tag">+{t.recommendedQuantity} units</span>
                </div>
                <p className="warning-desc">
                  Transfer from <strong>{t.sendingFacility}</strong> to{' '}
                  <strong>{t.receivingFacility}</strong> ({t.deliveryDays}d delivery).
                </p>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* Reorder Now Modal */}
      {showReorderModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowReorderModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Low Stock Medicines — Initiate Reorder"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Low Stock Medicines — Initiate Reorder</h3>
              <button
                type="button"
                className="btn-icon cancel"
                onClick={() => setShowReorderModal(false)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              {lowStockItems.map((item) => (
                <div key={item.id} className="modal-row">
                  <div>
                    <strong>{item.medicineName}</strong> ({item.facility})
                    <div className="modal-sub">
                      {item.currentStock} units left • {item.daysRemaining}d remaining
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() =>
                      setReorderSuccessMsg(
                        `Reorder initiated for ${item.medicineName} at ${item.facility}.`
                      )
                    }
                  >
                    Reorder
                  </button>
                </div>
              ))}
              {reorderSuccessMsg && (
                <p className="modal-success">{reorderSuccessMsg}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Expiry Details Modal */}
      {showExpiryModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowExpiryModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Approaching Expiry Batches"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Approaching Expiry Batches</h3>
              <button
                type="button"
                className="btn-icon cancel"
                onClick={() => setShowExpiryModal(false)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              {[...criticalExpiry, ...warningExpiry].map((b) => (
                <div key={b.id} className="modal-row">
                  <div>
                    <strong>{b.medicineName}</strong> •{' '}
                    <code className="batch-code">{b.batchNumber}</code>
                    <div className="modal-sub">
                      {b.facility} • {b.quantity} units • Expires {b.expiryDate} (
                      {b.daysUntilExpiry}d)
                    </div>
                  </div>
                  <span
                    className={`risk-badge ${
                      b.category === 'Critical' ? 'risk-critical' : 'risk-high'
                    }`}
                  >
                    {b.category}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Selected Forecast Item Modal */}
      {selectedForecastItem && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedForecastItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedForecastItem.medicineName} Stock Details`}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {selectedForecastItem.medicineName} — {selectedForecastItem.facility}
              </h3>
              <button
                type="button"
                className="btn-icon cancel"
                onClick={() => setSelectedForecastItem(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div>
                  <span>Current Stock:</span>{' '}
                  <strong>{selectedForecastItem.currentStock} units</strong>
                </div>
                <div>
                  <span>Avg Daily Usage:</span>{' '}
                  <strong>{selectedForecastItem.avgDailyConsumption} units/day</strong>
                </div>
                <div>
                  <span>Estimated Days Left:</span>{' '}
                  <strong>
                    {selectedForecastItem.daysRemaining !== null
                      ? `${selectedForecastItem.daysRemaining} days`
                      : 'N/A'}
                  </strong>
                </div>
                <div>
                  <span>Expected Stockout Date:</span>{' '}
                  <strong>{selectedForecastItem.expectedStockoutDate}</strong>
                </div>
                <div>
                  <span>Risk Level:</span>{' '}
                  <span
                    className={`risk-badge risk-${selectedForecastItem.riskLevel.toLowerCase()}`}
                  >
                    {selectedForecastItem.riskLevel}
                  </span>
                </div>
              </div>
              <p className="modal-action-note">
                <strong>Recommended Action:</strong>{' '}
                {getRecommendedActionForPrediction(selectedForecastItem)}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
