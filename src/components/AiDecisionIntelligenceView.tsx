import React, { useMemo, useState } from 'react';
import {
  BrainCircuit,
  Sparkles,
  Calculator,
  ArrowRightCircle,
} from 'lucide-react';
import { FACILITIES, FacilityId, InventoryRecord } from '../data/inventoryData';
import {
  DecisionInsight,
  generateDecisionInsights,
} from '../data/aiDecisionIntelligence';

interface AiDecisionIntelligenceViewProps {
  inventory: InventoryRecord[];
}

export const AiDecisionIntelligenceView: React.FC<
  AiDecisionIntelligenceViewProps
> = ({ inventory }) => {
  const [selectedFacility, setSelectedFacility] = useState<'ALL' | FacilityId>('ALL');

  const insights = useMemo(
    () => generateDecisionInsights(inventory),
    [inventory]
  );

  const filteredInsights = useMemo(() => {
    if (selectedFacility === 'ALL') return insights;
    return insights.filter((i) => i.facility === selectedFacility);
  }, [insights, selectedFacility]);

  return (
    <div className="prediction-page">
      {/* Facility Filter */}
      <div className="prediction-controls">
        <div className="filter-pills" role="group" aria-label="Filter insights by facility">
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
            <BrainCircuit size={15} color="#22d3ee" />
            <span>{filteredInsights.length} facility-medicine insights</span>
          </span>
        </div>
      </div>

      {/* Insights Grid */}
      <div className="insights-grid">
        {filteredInsights.map((insight: DecisionInsight) => (
          <article key={insight.id} className="insight-card">
            <div className="insight-header">
              <div>
                <h2 className="insight-title">
                  {insight.medicineName} — {insight.facility}
                </h2>
                <span className="insight-action-type">{insight.actionType}</span>
              </div>
              <span
                className={`risk-badge risk-${insight.riskLevel.toLowerCase()}`}
              >
                {insight.riskLevel} Risk
              </span>
            </div>

            {/* Calculated Metrics */}
            <div className="insight-section">
              <div className="insight-section-label">
                <Calculator size={14} />
                <span>Calculated Supporting Values</span>
              </div>
              <div className="metrics-strip">
                <div className="metric-chip">
                  <span>Stock:</span>
                  <strong>{insight.supportingMetrics.currentStock} units</strong>
                </div>
                <div className="metric-chip">
                  <span>Usage:</span>
                  <strong>
                    {insight.supportingMetrics.avgDailyConsumption} units/day
                  </strong>
                </div>
                <div className="metric-chip">
                  <span>Est. Left:</span>
                  <strong>
                    {insight.supportingMetrics.daysRemaining !== null
                      ? `${insight.supportingMetrics.daysRemaining} days`
                      : 'N/A'}
                  </strong>
                </div>
                <div className="metric-chip">
                  <span>Expiry:</span>
                  <strong>
                    {insight.supportingMetrics.daysUntilExpiry} days
                  </strong>
                </div>
              </div>
            </div>

            {/* AI-Generated Explanation */}
            <div className="insight-section">
              <div className="insight-section-label ai-label">
                <Sparkles size={14} />
                <span>AI-Generated Explanation</span>
              </div>
              <p className="insight-explanation">{insight.aiExplanation}</p>
            </div>

            {/* Recommended Supply-Chain Action */}
            <div className="insight-action-box">
              <ArrowRightCircle size={16} color="#22d3ee" />
              <div>
                <span className="action-box-label">Recommended Action: </span>
                <span className="action-box-text">{insight.recommendedAction}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
