import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  TrendingDown,
  Info,
  ShieldAlert,
  Calendar,
  X,
} from 'lucide-react';
import { FACILITIES, FacilityId, InventoryRecord } from '../data/inventoryData';
import {
  computeStockoutPredictions,
  RiskLevel,
  StockoutPrediction,
} from '../data/stockoutPrediction';
import { generateDecisionInsights } from '../data/aiDecisionIntelligence';

interface StockoutPredictionViewProps {
  inventory: InventoryRecord[];
}

const CHART_COLORS = ['#22d3ee', '#3b82f6', '#f59e0b', '#f87171', '#a78bfa'];

export const StockoutPredictionView: React.FC<StockoutPredictionViewProps> = ({
  inventory,
}) => {
  const [selectedFacility, setSelectedFacility] = useState<'ALL' | FacilityId>('ALL');
  const [selectedSeriesId, setSelectedSeriesId] = useState<string | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<{
    label: string;
    day: number;
    stock: number;
    x: number;
    y: number;
  } | null>(null);

  const predictions = useMemo(
    () => computeStockoutPredictions(inventory),
    [inventory]
  );

  const insights = useMemo(
    () => generateDecisionInsights(inventory),
    [inventory]
  );

  const filteredPredictions = useMemo(() => {
    const list =
      selectedFacility === 'ALL'
        ? predictions
        : predictions.filter((p) => p.facility === selectedFacility);

    return [...list].sort((a, b) => {
      if (a.daysRemaining === null) return 1;
      if (b.daysRemaining === null) return -1;
      return a.daysRemaining - b.daysRemaining;
    });
  }, [predictions, selectedFacility]);

  const urgentWarnings = useMemo(
    () =>
      filteredPredictions.filter(
        (p) => p.riskLevel === 'Critical' || p.riskLevel === 'High'
      ),
    [filteredPredictions]
  );

  // Top 4 most urgent items for the 30-day depletion chart
  const chartSeries = useMemo(() => {
    return filteredPredictions.slice(0, 4).map((item, idx) => {
      const points: { day: number; stock: number }[] = [];
      for (let day = 0; day <= 30; day += 5) {
        const remaining = Math.max(0, item.currentStock - item.avgDailyConsumption * day);
        points.push({ day, stock: Number(remaining.toFixed(1)) });
      }
      return {
        id: item.id,
        item,
        label: `${item.medicineName} (${item.facility})`,
        color: CHART_COLORS[idx % CHART_COLORS.length],
        points,
      };
    });
  }, [filteredPredictions]);

  const selectedSeries = useMemo(
    () => chartSeries.find((s) => s.id === selectedSeriesId) ?? null,
    [chartSeries, selectedSeriesId]
  );

  const maxChartStock = useMemo(() => {
    const maxVal = chartSeries.reduce(
      (max, series) =>
        Math.max(max, ...series.points.map((pt) => pt.stock)),
      10
    );
    return Math.ceil(maxVal / 10) * 10 || 10;
  }, [chartSeries]);

  const renderRiskBadge = (risk: RiskLevel) => {
    return (
      <span className={`risk-badge risk-${risk.toLowerCase()}`}>{risk}</span>
    );
  };

  // SVG Chart dimensions
  const width = 640;
  const height = 240;
  const padLeft = 44;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (day: number) => padLeft + (day / 30) * plotW;
  const getY = (stock: number) => padTop + plotH - (stock / maxChartStock) * plotH;

  return (
    <div className="prediction-page">
      {/* Simulated Data Notice */}
      <div className="simulated-banner" role="note">
        <Info size={18} className="simulated-banner-icon" />
        <div>
          <strong>Simulated Consumption &amp; Live Inventory:</strong> Predictions are
          calculated dynamically using your current Digital Inventory stock levels and
          simulated 7-day historical daily consumption rates (
          <code>Days Remaining = Current Stock / Avg Daily Consumption</code>).
        </div>
      </div>

      {/* Facility Filter & Risk Thresholds */}
      <div className="prediction-controls">
        <div className="filter-pills" role="group" aria-label="Filter predictions by facility">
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
            <span className="risk-dot high" /> High 8–14d
          </span>
          <span className="legend-item">
            <span className="risk-dot medium" /> Medium 15–30d
          </span>
          <span className="legend-item">
            <span className="risk-dot low" /> Low &gt; 30d
          </span>
        </div>
      </div>

      {/* Urgent Stockout Warnings */}
      {urgentWarnings.length > 0 && (
        <section className="panel warnings-panel" aria-label="Stockout Warnings">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <ShieldAlert size={18} color="#f87171" />
              <h2 className="panel-title">Early Stockout Warnings</h2>
            </div>
            <span className="panel-tag warning-tag">
              {urgentWarnings.length} urgent
            </span>
          </div>

          <div className="warnings-grid">
            {urgentWarnings.map((item: StockoutPrediction) => (
              <div
                key={item.id}
                className={`warning-card warning-${item.riskLevel.toLowerCase()}`}
              >
                <div className="warning-card-top">
                  <span className="warning-title">
                    {item.medicineName} — {item.facility}
                  </span>
                  {renderRiskBadge(item.riskLevel)}
                </div>
                <p className="warning-desc">
                  <strong>{item.currentStock} units</strong> remaining at{' '}
                  <strong>{item.avgDailyConsumption} units/day</strong>. Estimated{' '}
                  <strong>{item.daysRemaining} days</strong> left (expected stockout:{' '}
                  {item.expectedStockoutDate}).
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Stock Depletion Forecast Chart */}
      <section className="panel" aria-label="Stock Depletion Forecast Chart">
        <div className="panel-header">
          <div className="panel-title-wrap">
            <TrendingDown size={18} color="#22d3ee" />
            <h2 className="panel-title">30-Day Stock Depletion Forecast</h2>
          </div>
          <span className="panel-tag">Click any line for details</span>
        </div>

        <div className="chart-container">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="depletion-svg"
            role="img"
            aria-label="Interactive line chart showing projected stock depletion over 30 days"
          >
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const val = Math.round(maxChartStock * ratio);
              const y = getY(val);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="rgba(148, 163, 184, 0.14)"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#64748b"
                    fontSize="11"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* X-axis labels */}
            {[0, 5, 10, 15, 20, 25, 30].map((day) => {
              const x = getX(day);
              return (
                <text
                  key={day}
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="11"
                >
                  Day {day}
                </text>
              );
            })}

            {/* Depletion lines */}
            {chartSeries.map((series) => {
              const isSelected = selectedSeriesId === series.id;
              const isFaded = selectedSeriesId !== null && !isSelected;
              const pathD = series.points
                .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(pt.day)} ${getY(pt.stock)}`)
                .join(' ');
              return (
                <g
                  key={series.id}
                  style={{
                    opacity: isFaded ? 0.22 : 1,
                    cursor: 'pointer',
                    transition: 'opacity 0.2s ease',
                  }}
                  onClick={() =>
                    setSelectedSeriesId((prev) =>
                      prev === series.id ? null : series.id
                    )
                  }
                >
                  <path
                    d={pathD}
                    fill="none"
                    stroke={series.color}
                    strokeWidth={isSelected ? '4' : '2.5'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {series.points.map((pt) => {
                    const cx = getX(pt.day);
                    const cy = getY(pt.stock);
                    return (
                      <circle
                        key={pt.day}
                        cx={cx}
                        cy={cy}
                        r={isSelected ? '5' : '4'}
                        fill={series.color}
                        onMouseEnter={() =>
                          setHoveredPoint({
                            label: series.label,
                            day: pt.day,
                            stock: pt.stock,
                            x: cx,
                            y: cy,
                          })
                        }
                        onMouseLeave={() => setHoveredPoint(null)}
                      />
                    );
                  })}
                </g>
              );
            })}

            {/* Hover Tooltip */}
            {hoveredPoint && (
              <g pointerEvents="none">
                <rect
                  x={Math.min(hoveredPoint.x + 8, width - 165)}
                  y={Math.max(hoveredPoint.y - 38, 6)}
                  width="155"
                  height="32"
                  rx="6"
                  fill="#0f172a"
                  stroke="#22d3ee"
                  strokeWidth="1"
                />
                <text
                  x={Math.min(hoveredPoint.x + 16, width - 157)}
                  y={Math.max(hoveredPoint.y - 18, 26)}
                  fill="#f8fafc"
                  fontSize="11"
                  fontWeight="600"
                >
                  Day {hoveredPoint.day}: {hoveredPoint.stock} units
                </text>
              </g>
            )}
          </svg>

          <div className="chart-legend">
            {chartSeries.map((series) => {
              const isSelected = selectedSeriesId === series.id;
              return (
                <button
                  key={series.id}
                  type="button"
                  className={`chart-legend-btn ${isSelected ? 'active' : ''}`}
                  onClick={() =>
                    setSelectedSeriesId((prev) =>
                      prev === series.id ? null : series.id
                    )
                  }
                >
                  <span
                    className="chart-legend-dot"
                    style={{ backgroundColor: series.color }}
                  />
                  <span>{series.label}</span>
                </button>
              );
            })}
          </div>

          {/* Selected Line Detail Panel */}
          {selectedSeries && (
            <div className="chart-detail-panel">
              <div className="chart-detail-header">
                <h3>
                  {selectedSeries.item.medicineName} — {selectedSeries.item.facility}
                </h3>
                <button
                  type="button"
                  className="btn-icon cancel"
                  onClick={() => setSelectedSeriesId(null)}
                  aria-label="Close detail panel"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="detail-grid">
                <div>
                  <span>Current Stock:</span>{' '}
                  <strong>{selectedSeries.item.currentStock} units</strong>
                </div>
                <div>
                  <span>Avg Daily Consumption:</span>{' '}
                  <strong>{selectedSeries.item.avgDailyConsumption} units/day</strong>
                </div>
                <div>
                  <span>Predicted After 5 Days:</span>{' '}
                  <strong>
                    {selectedSeries.points.find((p) => p.day === 5)?.stock ?? 0} units
                  </strong>
                </div>
                <div>
                  <span>Predicted After 10 Days:</span>{' '}
                  <strong>
                    {selectedSeries.points.find((p) => p.day === 10)?.stock ?? 0} units
                  </strong>
                </div>
                <div>
                  <span>Estimated Stockout Date:</span>{' '}
                  <strong>{selectedSeries.item.expectedStockoutDate}</strong>
                </div>
                <div>
                  <span>Risk Level:</span>{' '}
                  {renderRiskBadge(selectedSeries.item.riskLevel)}
                </div>
              </div>
              <p className="modal-action-note">
                <strong>Recommended Action:</strong>{' '}
                {insights.find((i) => i.id === `insight-${selectedSeries.item.id}`)
                  ?.recommendedAction ?? 'Monitor stock levels closely.'}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Prediction Results Table */}
      <section className="panel" aria-label="Stockout Prediction Table">
        <div className="panel-header">
          <div className="panel-title-wrap">
            <AlertTriangle size={18} color="#22d3ee" />
            <h2 className="panel-title">Stockout Risk &amp; Depletion Analysis</h2>
          </div>
          <span className="panel-tag">{filteredPredictions.length} items</span>
        </div>

        <div className="table-responsive">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Facility</th>
                <th>Current Stock</th>
                <th>Avg Daily Usage (Sim.)</th>
                <th>Days Remaining</th>
                <th>Expected Stockout Date</th>
                <th>Risk Level</th>
              </tr>
            </thead>
            <tbody>
              {filteredPredictions.map((item) => (
                <tr key={item.id}>
                  <td className="medicine-cell">{item.medicineName}</td>
                  <td>{item.facility}</td>
                  <td>
                    <span className="stock-value">{item.currentStock} units</span>
                  </td>
                  <td>{item.avgDailyConsumption} units/day</td>
                  <td>
                    {item.daysRemaining !== null ? (
                      <strong>{item.daysRemaining} days</strong>
                    ) : (
                      <span>N/A (0 usage)</span>
                    )}
                  </td>
                  <td>
                    <span className="date-cell">
                      <Calendar size={14} />
                      {item.expectedStockoutDate}
                    </span>
                  </td>
                  <td>{renderRiskBadge(item.riskLevel)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
