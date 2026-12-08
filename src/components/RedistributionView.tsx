import React from 'react';
import {
  ArrowLeftRight,
  Info,
  CheckCircle2,
  XCircle,
  Truck,
  ShieldCheck,
} from 'lucide-react';
import { ProposalStatus, TransferProposal } from '../data/redistribution';

interface RedistributionViewProps {
  proposals: TransferProposal[];
  onUpdateStatus: (id: string, status: ProposalStatus) => void;
}

export const RedistributionView: React.FC<RedistributionViewProps> = ({
  proposals,
  onUpdateStatus,
}) => {
  const pendingCount = proposals.filter((p) => p.status === 'Pending').length;
  const approvedCount = proposals.filter((p) => p.status === 'Approved').length;
  const rejectedCount = proposals.filter((p) => p.status === 'Rejected').length;

  return (
    <div className="prediction-page">
      {/* Simulated & Authorization Notice */}
      <div className="simulated-banner" role="note">
        <Info size={18} className="simulated-banner-icon" />
        <div>
          <strong>Decision-Support Proposals Only:</strong> Transfer proposals are
          generated dynamically from Digital Inventory, Stockout Prediction, Expiry
          Intelligence, and simulated transport routes. No stock is moved automatically;
          authorised personnel must review and approve each proposal.
        </div>
      </div>

      {/* Status Summary */}
      <div className="redistribution-summary">
        <div className="summary-pill">
          <span>Total Proposals:</span>
          <strong>{proposals.length}</strong>
        </div>
        <div className="summary-pill pending">
          <span>Pending:</span>
          <strong>{pendingCount}</strong>
        </div>
        <div className="summary-pill approved">
          <span>Approved:</span>
          <strong>{approvedCount}</strong>
        </div>
        <div className="summary-pill rejected">
          <span>Rejected:</span>
          <strong>{rejectedCount}</strong>
        </div>
      </div>

      {/* Proposals List */}
      <section className="panel" aria-label="Transfer Proposals">
        <div className="panel-header">
          <div className="panel-title-wrap">
            <ArrowLeftRight size={18} color="#22d3ee" />
            <h2 className="panel-title">Smart Redistribution Proposals</h2>
          </div>
          <span className="panel-tag">{proposals.length} recommendations</span>
        </div>

        {proposals.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-state-title">No Redistribution Needed</div>
            <p className="empty-state-desc">
              All facilities currently have sufficient stock or no surplus matches are
              available for at-risk medicines.
            </p>
          </div>
        ) : (
          <div className="proposals-grid">
            {proposals.map((proposal) => (
              <article key={proposal.id} className="proposal-card">
                <div className="proposal-header">
                  <div className="proposal-route">
                    <span className="proposal-medicine">{proposal.medicineName}</span>
                    <span className="route-flow">
                      {proposal.sendingFacility} → {proposal.receivingFacility}
                    </span>
                  </div>
                  <span
                    className={`status-badge status-${proposal.status.toLowerCase()}`}
                  >
                    {proposal.status}
                  </span>
                </div>

                <div className="proposal-metrics">
                  <div className="metric-box">
                    <span className="metric-label">Available Surplus</span>
                    <span className="metric-val">{proposal.availableSurplus} units</span>
                  </div>
                  <div className="metric-box highlight">
                    <span className="metric-label">Recommended Transfer</span>
                    <span className="metric-val">
                      {proposal.recommendedQuantity} units
                    </span>
                  </div>
                </div>

                <p className="proposal-reason">{proposal.reason}</p>

                <div className="proposal-checks">
                  <div className="check-item">
                    <ShieldCheck size={15} color="#22d3ee" />
                    <span>
                      <strong>Expiry Check:</strong> {proposal.expiryCheck}
                    </span>
                  </div>
                  <div className="check-item">
                    <Truck size={15} color="#22d3ee" />
                    <span>
                      <strong>Transport Check:</strong> {proposal.transportCheck}
                    </span>
                  </div>
                </div>

                <div className="proposal-actions">
                  <button
                    type="button"
                    className="btn-approve"
                    disabled={proposal.status === 'Approved'}
                    onClick={() => onUpdateStatus(proposal.id, 'Approved')}
                  >
                    <CheckCircle2 size={15} />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    className="btn-reject"
                    disabled={proposal.status === 'Rejected'}
                    onClick={() => onUpdateStatus(proposal.id, 'Rejected')}
                  >
                    <XCircle size={15} />
                    <span>Reject</span>
                  </button>
                  {proposal.status !== 'Pending' && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => onUpdateStatus(proposal.id, 'Pending')}
                    >
                      Reset to Pending
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
