import { FacilityId, InventoryRecord } from './inventoryData';

export type RiskLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export interface ConsumptionHistory {
  medicineName: string;
  facility: FacilityId;
  /** Simulated daily units consumed over the past 7 days */
  dailyHistory: number[];
  isSimulated: boolean;
}

export interface StockoutPrediction {
  id: string;
  medicineName: string;
  facility: FacilityId;
  currentStock: number;
  avgDailyConsumption: number;
  daysRemaining: number | null;
  expectedStockoutDate: string;
  riskLevel: RiskLevel;
  isSimulatedConsumption: boolean;
}

/**
 * Simulated 7-day historical consumption records (units/day).
 * Clearly labeled as simulated data for hackathon demonstration.
 */
export const SIMULATED_CONSUMPTION_HISTORY: ConsumptionHistory[] = [
  // Medicine X
  { medicineName: 'Medicine X', facility: 'Facility A', dailyHistory: [1, 1, 1, 1, 1, 1, 1], isSimulated: true }, // avg = 1.0 -> 5 days (Critical)
  { medicineName: 'Medicine X', facility: 'Facility B', dailyHistory: [2, 3, 2, 2, 3, 2, 2], isSimulated: true }, // avg = 2.29 -> ~43.8 days (Low)
  { medicineName: 'Medicine X', facility: 'Facility C', dailyHistory: [2, 2, 1, 2, 2, 1, 2], isSimulated: true }, // avg = 1.71 -> ~11.7 days (High)

  // Medicine Y
  { medicineName: 'Medicine Y', facility: 'Facility A', dailyHistory: [2, 2, 3, 2, 2, 2, 1], isSimulated: true }, // avg = 2.0 -> 40 days (Low)
  { medicineName: 'Medicine Y', facility: 'Facility B', dailyHistory: [2, 2, 1, 2, 1, 2, 2], isSimulated: true }, // avg = 1.71 -> ~5.8 days (Critical)
  { medicineName: 'Medicine Y', facility: 'Facility C', dailyHistory: [1, 1, 1, 1, 1, 0, 1], isSimulated: true }, // avg = 0.86 -> ~17.5 days (Medium)

  // Medicine Z
  { medicineName: 'Medicine Z', facility: 'Facility A', dailyHistory: [1, 1, 2, 1, 1, 1, 1], isSimulated: true }, // avg = 1.14 -> ~17.5 days (Medium)
  { medicineName: 'Medicine Z', facility: 'Facility B', dailyHistory: [1, 2, 1, 1, 2, 1, 1], isSimulated: true }, // avg = 1.29 -> ~11.7 days (High)
  { medicineName: 'Medicine Z', facility: 'Facility C', dailyHistory: [3, 2, 3, 3, 2, 3, 2], isSimulated: true }, // avg = 2.57 -> ~46.7 days (Low)
];

export const RISK_THRESHOLDS = {
  CRITICAL_MAX_DAYS: 7,
  HIGH_MAX_DAYS: 14,
  MEDIUM_MAX_DAYS: 30,
};

export function calculateRiskLevel(daysRemaining: number | null): RiskLevel {
  if (daysRemaining === null) return 'Low';
  if (daysRemaining <= RISK_THRESHOLDS.CRITICAL_MAX_DAYS) return 'Critical';
  if (daysRemaining <= RISK_THRESHOLDS.HIGH_MAX_DAYS) return 'High';
  if (daysRemaining <= RISK_THRESHOLDS.MEDIUM_MAX_DAYS) return 'Medium';
  return 'Low';
}

export function getAverageDailyConsumption(
  medicineName: string,
  facility: FacilityId
): { avg: number; isSimulated: boolean } {
  const match = SIMULATED_CONSUMPTION_HISTORY.find(
    (entry) =>
      entry.facility === facility &&
      entry.medicineName.trim().toLowerCase() === medicineName.trim().toLowerCase()
  );

  if (!match || match.dailyHistory.length === 0) {
    // Default simulated baseline (1 unit/day) for newly added demo medicines
    return { avg: 1, isSimulated: true };
  }

  const total = match.dailyHistory.reduce((sum, val) => sum + val, 0);
  const avg = total / match.dailyHistory.length;
  return { avg, isSimulated: match.isSimulated };
}

export function computeStockoutPredictions(
  inventory: InventoryRecord[],
  referenceDate: Date = new Date()
): StockoutPrediction[] {
  return inventory.map((record) => {
    const { avg, isSimulated } = getAverageDailyConsumption(
      record.medicineName,
      record.facility
    );

    if (avg <= 0) {
      return {
        id: record.id,
        medicineName: record.medicineName,
        facility: record.facility,
        currentStock: record.stock,
        avgDailyConsumption: 0,
        daysRemaining: null,
        expectedStockoutDate: 'No depletion (0/day)',
        riskLevel: 'Low',
        isSimulatedConsumption: isSimulated,
      };
    }

    const daysRemaining = record.stock / avg;
    const stockoutDate = new Date(referenceDate);
    stockoutDate.setDate(stockoutDate.getDate() + Math.floor(daysRemaining));

    const formattedDate = stockoutDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    return {
      id: record.id,
      medicineName: record.medicineName,
      facility: record.facility,
      currentStock: record.stock,
      avgDailyConsumption: Number(avg.toFixed(2)),
      daysRemaining: Number(daysRemaining.toFixed(1)),
      expectedStockoutDate: formattedDate,
      riskLevel: calculateRiskLevel(daysRemaining),
      isSimulatedConsumption: isSimulated,
    };
  });
}
