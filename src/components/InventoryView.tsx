import React, { useState } from 'react';
import {
  Building2,
  Plus,
  Pencil,
  Check,
  X,
  Info,
  Package,
  AlertTriangle,
} from 'lucide-react';
import { FACILITIES, FacilityId, InventoryRecord } from '../data/inventoryData';
import { computeStockoutPredictions } from '../data/stockoutPrediction';

interface InventoryViewProps {
  inventory: InventoryRecord[];
  onAddRecord: (medicineName: string, facility: FacilityId, stock: number) => void;
  onUpdateStock: (id: string, newStock: number) => void;
}

type FacilityFilter = 'ALL' | FacilityId;

export const InventoryView: React.FC<InventoryViewProps> = ({
  inventory,
  onAddRecord,
  onUpdateStock,
}) => {
  const [selectedFacility, setSelectedFacility] = useState<FacilityFilter>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStockValue, setEditStockValue] = useState<string>('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [newMedicineName, setNewMedicineName] = useState('');
  const [newFacility, setNewFacility] = useState<FacilityId>('Facility A');
  const [newStock, setNewStock] = useState('0');
  const [formError, setFormError] = useState('');

  const filteredRecords =
    selectedFacility === 'ALL'
      ? inventory
      : inventory.filter((item) => item.facility === selectedFacility);

  const radarPredictions = computeStockoutPredictions(filteredRecords).sort(
    (a, b) => {
      if (a.daysRemaining === null) return 1;
      if (b.daysRemaining === null) return -1;
      return a.daysRemaining - b.daysRemaining;
    }
  );
  const atRiskCount = radarPredictions.filter(
    (p) => p.riskLevel === 'Critical' || p.riskLevel === 'High'
  ).length;

  const startEditing = (record: InventoryRecord) => {
    setEditingId(record.id);
    setEditStockValue(String(record.stock));
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditStockValue('');
  };

  const saveEditing = (id: string) => {
    const parsed = Number(editStockValue);
    if (!Number.isInteger(parsed) || parsed < 0) {
      return;
    }
    onUpdateStock(id, parsed);
    setEditingId(null);
    setEditStockValue('');
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newMedicineName.trim();
    const parsedStock = Number(newStock);

    if (!trimmedName) {
      setFormError('Please enter a medicine name.');
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setFormError('Stock must be a non-negative whole number.');
      return;
    }

    onAddRecord(trimmedName, newFacility, parsedStock);
    setNewMedicineName('');
    setNewStock('0');
    setFormError('');
    setShowAddForm(false);
  };

  return (
    <div className="inventory-page">
      {/* Simulated Data Banner */}
      <div className="simulated-banner" role="note">
        <Info size={18} className="simulated-banner-icon" />
        <div>
          <strong>Simulated Sample Data:</strong> The initial medicine and facility stock
          records shown below are simulated hackathon data for demonstration purposes. Authorised
          users can add, edit, and update stock levels in real time.
        </div>
      </div>

      {/* Facility Selector Cards */}
      <section className="facility-selector-grid" aria-label="Healthcare Facility Filter">
        <button
          type="button"
          className={`facility-card ${selectedFacility === 'ALL' ? 'active' : ''}`}
          onClick={() => setSelectedFacility('ALL')}
        >
          <div className="facility-card-top">
            <span className="facility-name">All Facilities</span>
            <Building2 size={18} className="facility-icon" />
          </div>
          <div className="facility-meta">
            <span>{FACILITIES.length} facilities</span>
            <span>
              {inventory.reduce((sum, item) => sum + item.stock, 0)} total units
            </span>
          </div>
        </button>

        {FACILITIES.map((facility) => {
          const facilityItems = inventory.filter((item) => item.facility === facility);
          const totalUnits = facilityItems.reduce((sum, item) => sum + item.stock, 0);
          return (
            <button
              key={facility}
              type="button"
              className={`facility-card ${selectedFacility === facility ? 'active' : ''}`}
              onClick={() => setSelectedFacility(facility)}
            >
              <div className="facility-card-top">
                <span className="facility-name">{facility}</span>
                <Building2 size={18} className="facility-icon" />
              </div>
              <div className="facility-meta">
                <span>{facilityItems.length} medicines</span>
                <span>{totalUnits} units</span>
              </div>
            </button>
          );
        })}
      </section>

      {/* Inventory Table Panel */}
      <section className="panel">
        <div className="panel-header inventory-panel-header">
          <div className="panel-title-wrap">
            <Package size={18} color="#22d3ee" />
            <h2 className="panel-title">
              {selectedFacility === 'ALL'
                ? 'All Facilities Inventory'
                : `${selectedFacility} — Available Medicines`}
            </h2>
            <span className="panel-tag">{filteredRecords.length} records</span>
          </div>

          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setShowAddForm((prev) => !prev);
              setFormError('');
            }}
          >
            <Plus size={16} />
            <span>{showAddForm ? 'Close Form' : 'Add Medicine Record'}</span>
          </button>
        </div>

        {/* Add Record Form */}
        {showAddForm && (
          <form className="add-record-form" onSubmit={handleAddSubmit}>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="medicine-name">Medicine Name</label>
                <input
                  id="medicine-name"
                  type="text"
                  placeholder="e.g. Medicine W"
                  value={newMedicineName}
                  onChange={(e) => setNewMedicineName(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="facility-select">Healthcare Facility</label>
                <select
                  id="facility-select"
                  value={newFacility}
                  onChange={(e) => setNewFacility(e.target.value as FacilityId)}
                >
                  {FACILITIES.map((facility) => (
                    <option key={facility} value={facility}>
                      {facility}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="stock-input">Available Stock (units)</label>
                <input
                  id="stock-input"
                  type="number"
                  min={0}
                  step={1}
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-primary">
                  Save Record
                </button>
              </div>
            </div>
            {formError && <p className="form-error">{formError}</p>}
          </form>
        )}

        {/* Inventory Table */}
        <div className="table-responsive">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Medicine Name</th>
                <th>Healthcare Facility</th>
                <th>Available Stock</th>
                <th>Data Source</th>
                <th className="actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={5} className="table-empty">
                    No medicine records found for {selectedFacility}.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((record) => {
                  const isEditing = editingId === record.id;
                  return (
                    <tr key={record.id}>
                      <td className="medicine-cell">{record.medicineName}</td>
                      <td>{record.facility}</td>
                      <td>
                        {isEditing ? (
                          <div className="inline-edit-wrap">
                            <input
                              type="number"
                              min={0}
                              step={1}
                              className="inline-stock-input"
                              value={editStockValue}
                              onChange={(e) => setEditStockValue(e.target.value)}
                              aria-label={`Edit stock for ${record.medicineName} at ${record.facility}`}
                            />
                            <span className="unit-label">{record.unit}</span>
                          </div>
                        ) : (
                          <span className="stock-value">
                            {record.stock} {record.unit}
                          </span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`source-badge ${
                            record.isSimulated ? 'simulated' : 'custom'
                          }`}
                        >
                          {record.isSimulated ? 'Simulated Data' : 'Demo Entry'}
                        </span>
                      </td>
                      <td className="actions-col">
                        {isEditing ? (
                          <div className="action-buttons">
                            <button
                              type="button"
                              className="btn-icon save"
                              onClick={() => saveEditing(record.id)}
                              title="Save stock update"
                              aria-label="Save stock update"
                            >
                              <Check size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn-icon cancel"
                              onClick={cancelEditing}
                              title="Cancel edit"
                              aria-label="Cancel edit"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => startEditing(record)}
                          >
                            <Pencil size={14} />
                            <span>Edit</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Stockout Risk Radar Section */}
      <section className="panel" aria-label="Stockout Risk Radar">
        <div className="panel-header">
          <div className="panel-title-wrap">
            <AlertTriangle size={18} color="#f59e0b" />
            <h2 className="panel-title">Stockout Risk Radar</h2>
            <span className="radar-count-badge">{atRiskCount} At Risk</span>
          </div>
          <span className="panel-tag">Sorted by urgency</span>
        </div>

        <div className="radar-list">
          {radarPredictions.map((item) => {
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
                    {item.daysRemaining !== null
                      ? `${item.daysRemaining} days remaining`
                      : 'N/A'}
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
      </section>
    </div>
  );
};
