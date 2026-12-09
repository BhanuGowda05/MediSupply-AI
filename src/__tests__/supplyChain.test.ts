import { describe, it, expect } from 'vitest';
import { INITIAL_INVENTORY, type InventoryRecord } from '../data/inventoryData';
import {
  computeStockoutPredictions,
  calculateRiskLevel,
} from '../data/stockoutPrediction';
import {
  computeExpiryIntelligence,
  categorizeExpiry,
} from '../data/expiryIntelligence';
import { generateTransferProposals } from '../data/redistribution';
import { generateProcurementRecommendations } from '../data/procurementPlanning';
import { generateDecisionInsights } from '../data/aiDecisionIntelligence';

describe('MediSupply AI — Supply Chain Intelligence Suite', () => {
  describe('Predictive Stockout Intelligence', () => {
    it('calculates days remaining and Critical risk for Medicine X at Facility A', () => {
      const predictions = computeStockoutPredictions(INITIAL_INVENTORY);
      const medXA = predictions.find(
        (p) => p.medicineName === 'Medicine X' && p.facility === 'Facility A'
      );
      expect(medXA).toBeDefined();
      expect(medXA?.daysRemaining).toBe(5);
      expect(medXA?.riskLevel).toBe('Critical');
    });

    it('assigns risk thresholds accurately', () => {
      expect(calculateRiskLevel(5)).toBe('Critical');
      expect(calculateRiskLevel(10)).toBe('High');
      expect(calculateRiskLevel(20)).toBe('Medium');
      expect(calculateRiskLevel(45)).toBe('Low');
      expect(calculateRiskLevel(null)).toBe('Low');
    });
  });

  describe('Medicine Expiry Intelligence', () => {
    it('categorizes expiry windows and detects wastage before consumption', () => {
      expect(categorizeExpiry(5)).toBe('Critical');
      expect(categorizeExpiry(20)).toBe('Warning');
      expect(categorizeExpiry(45)).toBe('Safe');

      const expiry = computeExpiryIntelligence(INITIAL_INVENTORY);
      const medYB = expiry.find(
        (e) => e.medicineName === 'Medicine Y' && e.facility === 'Facility B'
      );
      expect(medYB?.category).toBe('Critical');

      const medXB = expiry.find(
        (e) => e.medicineName === 'Medicine X' && e.facility === 'Facility B'
      );
      expect(medXB?.category).toBe('Warning');
      expect(medXB?.expiresBeforeConsumed).toBe(true);
    });
  });

  describe('Smart Resource Redistribution', () => {
    it('matches surplus Facility B with at-risk Facility A for Medicine X', () => {
      const proposals = generateTransferProposals(INITIAL_INVENTORY);
      const medXTransfer = proposals.find(
        (t) =>
          t.medicineName === 'Medicine X' &&
          t.receivingFacility === 'Facility A'
      );
      expect(medXTransfer).toBeDefined();
      expect(medXTransfer?.sendingFacility).toBe('Facility B');
      expect(medXTransfer?.recommendedQuantity).toBeGreaterThan(0);
    });

    it('returns no proposals when all facilities have insufficient stock', () => {
      const lowAll: InventoryRecord[] = [
        { id: '1', medicineName: 'Medicine X', facility: 'Facility A', stock: 3, unit: 'units', isSimulated: true },
        { id: '2', medicineName: 'Medicine X', facility: 'Facility B', stock: 3, unit: 'units', isSimulated: true },
        { id: '3', medicineName: 'Medicine X', facility: 'Facility C', stock: 3, unit: 'units', isSimulated: true },
      ];
      expect(generateTransferProposals(lowAll)).toHaveLength(0);
    });
  });

  describe('Intelligent Procurement Planning', () => {
    it('excludes facilities with sufficient stock from procurement', () => {
      const sufficient: InventoryRecord[] = [
        { id: '1', medicineName: 'Medicine X', facility: 'Facility B', stock: 200, unit: 'units', isSimulated: true },
      ];
      expect(generateProcurementRecommendations(sufficient)).toHaveLength(0);
    });

    it('recommends replenishment when stock is below lead-time demand', () => {
      const low: InventoryRecord[] = [
        { id: '1', medicineName: 'Medicine X', facility: 'Facility A', stock: 5, unit: 'units', isSimulated: true },
      ];
      const recs = generateProcurementRecommendations(low);
      expect(recs).toHaveLength(1);
      expect(recs[0].suggestedQuantity).toBeGreaterThan(0);
    });
  });

  describe('AI Decision Intelligence', () => {
    it('synthesizes grounded insights for redistribution and procurement', () => {
      const insights = generateDecisionInsights(INITIAL_INVENTORY);
      const medXA = insights.find(
        (i) => i.medicineName === 'Medicine X' && i.facility === 'Facility A'
      );
      expect(medXA?.actionType).toBe('Redistribution');
      expect(medXA?.aiExplanation).toContain('Facility A');
      expect(medXA?.aiExplanation).toContain('Facility B');
    });
  });
});
