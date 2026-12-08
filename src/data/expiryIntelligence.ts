import { FacilityId, InventoryRecord } from './inventoryData';
import { getAverageDailyConsumption } from './stockoutPrediction';

export type ExpiryCategory = 'Critical' | 'Warning' | 'Safe';

export interface BatchExpiryTemplate {
  medicineName: string;
  facility: FacilityId;
  batchNumber: string;
  /** Simulated days from today until expiry */
  simulatedDaysUntilExpiry: number;
  isSimulated: boolean;
}

export interface ExpiryRecord {
  id: string;
  medicineName: string;
  facility: FacilityId;
  batchNumber: string;
  quantity: number;
  expiryDate: string;
  daysUntilExpiry: number;
  category: ExpiryCategory;
  expiresBeforeConsumed: boolean;
  recommendedAction: string;
  isSimulated: boolean;
}

/**
 * Simulated batch & expiry metadata for hackathon demonstration.
 * Quantities are synced directly from the Digital Medicine Inventory.
 */
export const SIMULATED_BATCH_METADATA: BatchExpiryTemplate[] = [
  // Medicine X
  { medicineName: 'Medicine X', facility: 'Facility A', batchNumber: 'BATCH-X-101', simulatedDaysUntilExpiry: 18, isSimulated: true },
  { medicineName: 'Medicine X', facility: 'Facility B', batchNumber: 'BATCH-X-102', simulatedDaysUntilExpiry: 22, isSimulated: true }, // 100 units @ ~2.29/day = ~43.8d -> expires before consumed!
  { medicineName: 'Medicine X', facility: 'Facility C', batchNumber: 'BATCH-X-103', simulatedDaysUntilExpiry: 65, isSimulated: true },

  // Medicine Y
  { medicineName: 'Medicine Y', facility: 'Facility A', batchNumber: 'BATCH-Y-201', simulatedDaysUntilExpiry: 25, isSimulated: true }, // 80 units @ 2.0/day = 40d -> expires before consumed!
  { medicineName: 'Medicine Y', facility: 'Facility B', batchNumber: 'BATCH-Y-202', simulatedDaysUntilExpiry: 5, isSimulated: true },  // Critical (<= 7d)
  { medicineName: 'Medicine Y', facility: 'Facility C', batchNumber: 'BATCH-Y-203', simulatedDaysUntilExpiry: 45, isSimulated: true },

  // Medicine Z
  { medicineName: 'Medicine Z', facility: 'Facility A', batchNumber: 'BATCH-Z-301', simulatedDaysUntilExpiry: 6, isSimulated: true },  // Critical (<= 7d)
  { medicineName: 'Medicine Z', facility: 'Facility B', batchNumber: 'BATCH-Z-302', simulatedDaysUntilExpiry: 52, isSimulated: true },
  { medicineName: 'Medicine Z', facility: 'Facility C', batchNumber: 'BATCH-Z-303', simulatedDaysUntilExpiry: 28, isSimulated: true }, // 120 units @ ~2.57/day = ~46.7d -> expires before consumed!
];

export function categorizeExpiry(daysUntilExpiry: number): ExpiryCategory {
  if (daysUntilExpiry <= 7) return 'Critical';
  if (daysUntilExpiry <= 30) return 'Warning';
  return 'Safe';
}

function getRecommendedAction(
  category: ExpiryCategory,
  expiresBeforeConsumed: boolean
): string {
  if (category === 'Critical' && expiresBeforeConsumed) {
    return 'Urgent: Prioritize FEFO dispensing & flag surplus for immediate transfer';
  }
  if (category === 'Critical') {
    return 'Prioritize immediate FEFO dispensing within 7 days';
  }
  if (category === 'Warning' && expiresBeforeConsumed) {
    return 'High wastage risk: Schedule inter-facility transfer or usage review';
  }
  if (category === 'Warning') {
    return 'Enforce FEFO rotation & monitor weekly';
  }
  return 'Standard FEFO monitoring';
}

export function computeExpiryIntelligence(
  inventory: InventoryRecord[],
  referenceDate: Date = new Date()
): ExpiryRecord[] {
  return inventory.map((record, index) => {
    const template = SIMULATED_BATCH_METADATA.find(
      (b) =>
        b.facility === record.facility &&
        b.medicineName.trim().toLowerCase() === record.medicineName.trim().toLowerCase()
    );

    const daysUntilExpiry = template ? template.simulatedDaysUntilExpiry : 60;
    const batchNumber = template
      ? template.batchNumber
      : `BATCH-DEMO-${String(index + 1).padStart(3, '0')}`;

    const expiryDateObj = new Date(referenceDate);
    expiryDateObj.setDate(expiryDateObj.getDate() + daysUntilExpiry);
    const expiryDate = expiryDateObj.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    const category = categorizeExpiry(daysUntilExpiry);
    const { avg } = getAverageDailyConsumption(record.medicineName, record.facility);
    const daysToConsume = avg > 0 ? record.stock / avg : Infinity;
    const expiresBeforeConsumed = record.stock > 0 && daysUntilExpiry < daysToConsume;

    return {
      id: record.id,
      medicineName: record.medicineName,
      facility: record.facility,
      batchNumber,
      quantity: record.stock,
      expiryDate,
      daysUntilExpiry,
      category,
      expiresBeforeConsumed,
      recommendedAction: getRecommendedAction(category, expiresBeforeConsumed),
      isSimulated: true,
    };
  });
}
