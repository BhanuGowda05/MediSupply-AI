import React, { useMemo, useState } from 'react';
import {
  ClipboardList,
  Info,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { FACILITIES, FacilityId } from '../data/inventoryData';
import {
  ProcurementRecommendation,
  ProcurementStatus,
} from '../data/procurementPlanning';

interface ProcurementPlanningViewProps {
  recommendations: ProcurementRecommendation[];
  onUpdateStatus: (id: string, status: ProcurementStatus) => void;
}

export const ProcurementPlanningView: React.FC<ProcurementPlanningViewProps> = ({
  recommendations,
  onUpdateStatus,
}) => {
  const [selectedFacility, setSelectedFacility] = useState<'ALL' | FacilityId>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProcurementStatus>('ALL');

  const facilityFiltered = useMemo(() => {
    if (selectedFacility === 'ALL') return recommendations;
    return recommendations.filter((r) => r.facility === selectedFacility);
  }, [recommendations, selectedFacility]);

  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return facilityFiltered;
    return facilityFiltered.filter((r) => r.status === statusFilter);
  }, [facilityFiltered, statusFilter]);

  const totalCount = facilityFiltered.length;
  const pendingCount = facilityFiltered.filter((r) => r.status === 'Pending').length;
  const approvedCount = facilityFiltered.filter((r) => r.status === 'Approved').length;
  const dismissedCount = facilityFiltered.filter((r) => r.status === 'Dismissed').length;

  const pendingPct = totalCount > 0 ? Math.round((pendingCount / totalCount) * 100) : 0;
  const approvedPct = totalCount > 0 ? Math.round((approvedCount / totalCount) * 100) : 0;
  const dismissedPct = totalCount > 0 ? Math.max(0, 100 - pendingPct - approvedPct) : 0;

  // Donut chart geometry
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const pendingLen = totalCount > 0 ? (pendingCount / totalCount) * circumference : 0;
  const approvedLen = totalCount > 0 ? (approvedCount / totalCount) * circumference : 0;
  const dismissedLen = totalCount > 0 ? (dismissedCount / totalCount) * circumference : 0;

  return (
    <div className="prediction-page">
      {/* Simulated Lead Time & Demand Notice */}
      <div className="simulated-banner" role="note">
        <Info size={18} className="simulated-banner-icon" />
        <div>
          <strong>Simulated Supplier Lead Times &amp; Demand Planning:</strong> Purchase
          quantities are calculated from live Digital Inventory, simulated daily
          consumption, and simulated supplier lead times (3–5 days) over a 30-day planning
          horizon. Items with sufficient stock are excluded to avoid unnecessary purchases.
        </div>
      </div>

      {/* Controls & Status Summary */}
      <div className="prediction-controls">
        <div className="filter-pills" role="group" aria-label="Filter procurement by facility">
          <button
            type="button"
            className={`filter-pill ${selectedFacility === 'ALL' ? 'active' : ''}`}
            onClick={() => setSelectedFacility('ALL')}
          >
            All Facilities
          </button>
          {FACILITIES.map((facility) => (
            <button
              key={facility}
              type="button"
              className={`filter-pill ${selectedFacility === facility ? 'active' : ''}`}
              onClick={() => setSelectedFacility(facility)}
            >
              {facility}
            </button>
          ))}
        </div>

        <div className="redistribution-summary">
          <div className="summary-pill pending">
            <span>Pending:</span>
            <strong>{pendingCount}</strong>
          </div>
          <div className="summary-pill approved">
            <span>Approved:</span>
            <strong>{approvedCount}</strong>
          </div>
          <div className="summary-pill rejected">
            <span>Dismissed:</span>
            <strong>{dismissedCount}</strong>
          </div>
        </div>
      </div>

      {/* Procurement Table */}
      <section className="panel" aria-label="Procurement Recommendations Table">
        <div className="panel-header">
          <div className="panel-title-wrap">
            <ClipboardList size={18} color="#22d3ee" />
            <h2 className="panel-title">Purchase Recommendations</h2>
          </div>
          <span className="panel-tag">{filtered.length} items</span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-state-title">No Replenishment Needed</div>
            <p className="empty-state-desc">
              All medicines for the selected facility have sufficient stock to cover
              expected demand and supplier lead times.
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="inventory-table">
              <thead>
                <tr>
                  <th>Facility</th>
                  <th>Medicine</th>
                  <th>Current Stock</th>
                  <th>Expected Demand</th>
                  <th>Lead Time</th>
                  <th>Suggested Purchase</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>{item.facility}</td>
                    <td className="medicine-cell">{item.medicineName}</td>
                    <td>{item.currentStock} units</td>
                    <td>{item.expectedDemand} units</td>
                    <td>{item.leadTimeDays} days</td>
                    <td>
                      <span className="stock-value">
                        +{item.suggestedQuantity} units
                      </span>
                    </td>
                    <td className="action-cell">{item.reason}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          item.status === 'Approved'
                            ? 'status-approved'
                            : item.status === 'Dismissed'
                            ? 'status-rejected'
                            : 'status-pending'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="actions-col">
                      <div className="action-buttons">
                        <button
                          type="button"
                          className="btn-icon save"
                          disabled={item.status === 'Approved'}
                          onClick={() => onUpdateStatus(item.id, 'Approved')}
                          title="Approve purchase"
                          aria-label="Approve purchase"
                        >
                          <CheckCircle2 size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn-icon cancel"
                          disabled={item.status === 'Dismissed'}
                          onClick={() => onUpdateStatus(item.id, 'Dismissed')}
                          title="Dismiss purchase"
                          aria-label="Dismiss purchase"
                        >
                          <XCircle size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Purchase Recommendation Analytics */}
      <section className="panel" aria-label="Purchase Recommendation Analytics">
        <div className="panel-header">
          <div className="panel-title-wrap">
            <ClipboardList size={18} color="#22d3ee" />
            <h2 className="panel-title">Purchase Recommendation Analytics</h2>
          </div>
          {statusFilter !== 'ALL' && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setStatusFilter('ALL')}
            >
              Reset / View All ({totalCount})
            </button>
          )}
        </div>

        {totalCount === 0 ? (
          <div className="empty-state-box">
            <div className="empty-state-title">No Recommendation Analytics</div>
            <p className="empty-state-desc">
              No purchase recommendations exist for the selected facility.
            </p>
          </div>
        ) : (
          <div className="analytics-grid">
            <div className="donut-wrap">
              <svg
                viewBox="0 0 140 140"
                className="donut-svg"
                role="img"
                aria-label="Purchase recommendations breakdown donut chart"
              >
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.14)"
                  strokeWidth="16"
                />
                {pendingCount > 0 && (
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="16"
                    strokeDasharray={`${pendingLen} ${circumference}`}
                    strokeDashoffset={0}
                    transform="rotate(-90 70 70)"
                    style={{
                      cursor: 'pointer',
                      opacity: statusFilter !== 'ALL' && statusFilter !== 'Pending' ? 0.3 : 1,
                    }}
                    onClick={() =>
                      setStatusFilter((prev) => (prev === 'Pending' ? 'ALL' : 'Pending'))
                    }
                  />
                )}
                {approvedCount > 0 && (
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="16"
                    strokeDasharray={`${approvedLen} ${circumference}`}
                    strokeDashoffset={-pendingLen}
                    transform="rotate(-90 70 70)"
                    style={{
                      cursor: 'pointer',
                      opacity: statusFilter !== 'ALL' && statusFilter !== 'Approved' ? 0.3 : 1,
                    }}
                    onClick={() =>
                      setStatusFilter((prev) => (prev === 'Approved' ? 'ALL' : 'Approved'))
                    }
                  />
                )}
                {dismissedCount > 0 && (
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="16"
                    strokeDasharray={`${dismissedLen} ${circumference}`}
                    strokeDashoffset={-(pendingLen + approvedLen)}
                    transform="rotate(-90 70 70)"
                    style={{
                      cursor: 'pointer',
                      opacity: statusFilter !== 'ALL' && statusFilter !== 'Dismissed' ? 0.3 : 1,
                    }}
                    onClick={() =>
                      setStatusFilter((prev) => (prev === 'Dismissed' ? 'ALL' : 'Dismissed'))
                    }
                  />
                )}
                <text
                  x="70"
                  y="66"
                  textAnchor="middle"
                  fill="#f0f6ff"
                  fontSize="22"
                  fontWeight="700"
                >
                  {totalCount}
                </text>
                <text
                  x="70"
                  y="84"
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="10"
                >
                  Total
                </text>
              </svg>
            </div>

            <div className="analytics-cards-grid">
              <button
                type="button"
                className={`analytics-stat-card pending ${statusFilter === 'Pending' ? 'active' : ''}`}
                onClick={() =>
                  setStatusFilter((prev) => (prev === 'Pending' ? 'ALL' : 'Pending'))
                }
              >
                <span className="stat-dot pending" />
                <div className="stat-label">Pending Recommendations</div>
                <div className="stat-value">
                  {pendingCount} <span className="stat-pct">({pendingPct}%)</span>
                </div>
              </button>

              <button
                type="button"
                className={`analytics-stat-card approved ${statusFilter === 'Approved' ? 'active' : ''}`}
                onClick={() =>
                  setStatusFilter((prev) => (prev === 'Approved' ? 'ALL' : 'Approved'))
                }
              >
                <span className="stat-dot approved" />
                <div className="stat-label">Approved Recommendations</div>
                <div className="stat-value">
                  {approvedCount} <span className="stat-pct">({approvedPct}%)</span>
                </div>
              </button>

              <button
                type="button"
                className={`analytics-stat-card dismissed ${statusFilter === 'Dismissed' ? 'active' : ''}`}
                onClick={() =>
                  setStatusFilter((prev) => (prev === 'Dismissed' ? 'ALL' : 'Dismissed'))
                }
              >
                <span className="stat-dot dismissed" />
                <div className="stat-label">Dismissed Recommendations</div>
                <div className="stat-value">
                  {dismissedCount} <span className="stat-pct">({dismissedPct}%)</span>
                </div>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
