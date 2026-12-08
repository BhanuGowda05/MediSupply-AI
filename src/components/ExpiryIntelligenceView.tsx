import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Info,
  AlertOctagon,
  Calendar,
} from 'lucide-react';
import { FACILITIES, FacilityId, InventoryRecord } from '../data/inventoryData';
import {
  computeExpiryIntelligence,
  ExpiryCategory,
} from '../data/expiryIntelligence';

interface ExpiryIntelligenceViewProps {
  inventory: InventoryRecord[];
}

export const ExpiryIntelligenceView: React.FC<ExpiryIntelligenceViewProps> = ({
  inventory,
}) => {
  const [selectedFacility, setSelectedFacility] = useState<'ALL' | FacilityId>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | ExpiryCategory>('ALL');

  const expiryRecords = useMemo(
    () => computeExpiryIntelligence(inventory),
    [inventory]
  );

  const facilityRecords = useMemo(() => {
    const list =
      selectedFacility === 'ALL'
        ? expiryRecords
        : expiryRecords.filter((r) => r.facility === selectedFacility);

    return [...list].sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);
  }, [expiryRecords, selectedFacility]);

  const filteredRecords = useMemo(() => {
    if (selectedCategory === 'ALL') return facilityRecords;
    return facilityRecords.filter((r) => r.category === selectedCategory);
  }, [facilityRecords, selectedCategory]);

  const riskDistribution = useMemo(() => {
    const total = facilityRecords.length;
    const criticalCount = facilityRecords.filter((r) => r.category === 'Critical').length;
    const warningCount = facilityRecords.filter((r) => r.category === 'Warning').length;
    const safeCount = facilityRecords.filter((r) => r.category === 'Safe').length;

    if (total === 0) {
      return {
        criticalCount: 0,
        warningCount: 0,
        safeCount: 0,
        criticalPct: 0,
        warningPct: 0,
        safePct: 0,
      };
    }

    const criticalPct = Math.round((criticalCount / total) * 100);
    const warningPct = Math.round((warningCount / total) * 100);
    const safePct = Math.max(0, 100 - criticalPct - warningPct);

    return {
      criticalCount,
      warningCount,
      safeCount,
      criticalPct,
      warningPct,
      safePct,
    };
  }, [facilityRecords]);

  const expiryAlerts = useMemo(
    () =>
      filteredRecords.filter(
        (r) => r.category === 'Critical' || r.category === 'Warning'
      ),
    [filteredRecords]
  );

  const renderCategoryBadge = (category: ExpiryCategory) => {
    const map: Record<ExpiryCategory, string> = {
      Critical: 'risk-critical',
      Warning: 'risk-high',
      Safe: 'risk-low',
    };
    return <span className={`risk-badge ${map[category]}`}>{category}</span>;
  };

  return (
    <div className="prediction-page">
      {/* Simulated Data Banner */}
      <div className="simulated-banner" role="note">
        <Info size={18} className="simulated-banner-icon" />
        <div>
          <strong>Simulated Batch &amp; Expiry Data:</strong> Batch numbers and expiry
          dates are simulated for demonstration. Quantities are synced with your Digital
          Medicine Inventory, and wastage risk compares days until expiry against projected
          consumption.
        </div>
      </div>

      {/* Controls & Category Legend */}
      <div className="prediction-controls">
        <div className="filter-pills" role="group" aria-label="Filter expiry by facility">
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

        <div className="threshold-legend">
          <span className="legend-item">
            <span className="risk-dot critical" /> Critical ≤ 7d
          </span>
          <span className="legend-item">
            <span className="risk-dot high" /> Warning 8–30d
          </span>
          <span className="legend-item">
            <span className="risk-dot low" /> Safe &gt; 30d
          </span>
        </div>
      </div>

      {/* Expiry Alerts */}
      {expiryAlerts.length > 0 && (
        <section className="panel warnings-panel" aria-label="Expiry Alerts">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <AlertOctagon size={18} color="#fb923c" />
              <h2 className="panel-title">Approaching Expiry Alerts</h2>
            </div>
            <span className="panel-tag warning-tag">
              {expiryAlerts.length} batches
            </span>
          </div>

          <div className="warnings-grid">
            {expiryAlerts.map((item) => (
              <div
                key={item.id}
                className={`warning-card ${
                  item.category === 'Critical' ? 'warning-critical' : 'warning-high'
                }`}
              >
                <div className="warning-card-top">
                  <span className="warning-title">
                    {item.medicineName} ({item.batchNumber})
                  </span>
                  {renderCategoryBadge(item.category)}
                </div>
                <p className="warning-desc">
                  <strong>{item.facility}</strong> — {item.quantity} units expiring in{' '}
                  <strong>{item.daysUntilExpiry} days</strong> ({item.expiryDate}).
                  {item.expiresBeforeConsumed && (
                    <span className="wastage-highlight">
                      {' '}
                      May expire before being consumed!
                    </span>
                  )}
                </p>
                <p className="warning-action-text">{item.recommendedAction}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Expiry Tracking Table */}
      <section className="panel" aria-label="Expiry Tracking Table">
        <div className="panel-header">
          <div className="panel-title-wrap">
            <CalendarClock size={18} color="#22d3ee" />
            <h2 className="panel-title">Batch Expiry Tracking &amp; Wastage Prevention</h2>
          </div>
          <span className="panel-tag">{filteredRecords.length} batches</span>
        </div>

        {/* Stock Risk Distribution */}
        <div className="risk-dist-section" aria-label="Stock Risk Distribution">
          <button
            type="button"
            className={`risk-dist-card critical ${selectedCategory === 'Critical' ? 'active' : ''}`}
            onClick={() =>
              setSelectedCategory((prev) => (prev === 'Critical' ? 'ALL' : 'Critical'))
            }
          >
            <div className="risk-dist-top">
              <span className="risk-dist-label">CRITICAL</span>
              <span className="risk-dist-pct">{riskDistribution.criticalPct}%</span>
            </div>
            <div className="risk-dist-bar-track">
              <div
                className="risk-dist-bar-fill critical"
                style={{ width: `${riskDistribution.criticalPct}%` }}
              />
            </div>
            <div className="risk-dist-count">
              {riskDistribution.criticalCount} batches
            </div>
          </button>

          <button
            type="button"
            className={`risk-dist-card warning ${selectedCategory === 'Warning' ? 'active' : ''}`}
            onClick={() =>
              setSelectedCategory((prev) => (prev === 'Warning' ? 'ALL' : 'Warning'))
            }
          >
            <div className="risk-dist-top">
              <span className="risk-dist-label">WARNING</span>
              <span className="risk-dist-pct">{riskDistribution.warningPct}%</span>
            </div>
            <div className="risk-dist-bar-track">
              <div
                className="risk-dist-bar-fill warning"
                style={{ width: `${riskDistribution.warningPct}%` }}
              />
            </div>
            <div className="risk-dist-count">
              {riskDistribution.warningCount} batches
            </div>
          </button>

          <button
            type="button"
            className={`risk-dist-card safe ${selectedCategory === 'Safe' ? 'active' : ''}`}
            onClick={() =>
              setSelectedCategory((prev) => (prev === 'Safe' ? 'ALL' : 'Safe'))
            }
          >
            <div className="risk-dist-top">
              <span className="risk-dist-label">SAFE</span>
              <span className="risk-dist-pct">{riskDistribution.safePct}%</span>
            </div>
            <div className="risk-dist-bar-track">
              <div
                className="risk-dist-bar-fill safe"
                style={{ width: `${riskDistribution.safePct}%` }}
              />
            </div>
            <div className="risk-dist-count">
              {riskDistribution.safeCount} batches
            </div>
          </button>
        </div>

        <div className="table-responsive">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Facility</th>
                <th>Batch No.</th>
                <th>Quantity</th>
                <th>Expiry Date</th>
                <th>Days Left</th>
                <th>Status</th>
                <th>Wastage Risk</th>
                <th>Recommended Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((item) => (
                <tr key={item.id}>
                  <td className="medicine-cell">{item.medicineName}</td>
                  <td>{item.facility}</td>
                  <td>
                    <code className="batch-code">{item.batchNumber}</code>
                  </td>
                  <td>
                    <span className="stock-value">{item.quantity} units</span>
                  </td>
                  <td>
                    <span className="date-cell">
                      <Calendar size={14} />
                      {item.expiryDate}
                    </span>
                  </td>
                  <td>
                    <strong>{item.daysUntilExpiry} days</strong>
                  </td>
                  <td>{renderCategoryBadge(item.category)}</td>
                  <td>
                    {item.expiresBeforeConsumed ? (
                      <span className="wastage-badge">Expires Before Consumed</span>
                    ) : (
                      <span className="within-usage-text">Within Usage</span>
                    )}
                  </td>
                  <td className="action-cell">{item.recommendedAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
