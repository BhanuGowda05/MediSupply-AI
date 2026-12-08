import { FacilityId, InventoryRecord } from './inventoryData';
import { getAverageDailyConsumption } from './stockoutPrediction';

export type ProcurementStatus = 'Pending' | 'Approved' | 'Dismissed';

export interface ProcurementRecommendation {
  id: string;
  medicineName: string;
  facility: FacilityId;
  currentStock: number;
  avgDailyConsumption: number;
  leadTimeDays: number;
  expectedDemand: number;
  suggestedQuantity: number;
  reason: string;
  status: ProcurementStatus;
}

const PLANNING_HORIZON_DAYS = 30;

/**
 * Simulated supplier replenishment lead times (in days) per facility.
 */
const SIMULATED_LEAD_TIMES: Record<FacilityId, number> = {
  'Facility A': 5,
  'Facility B': 3,
  'Facility C': 4,
};

export function generateProcurementRecommendations(
  inventory: InventoryRecord[]
): ProcurementRecommendation[] {
  return inventory
    .map((record) => {
      const { avg } = getAverageDailyConsumption(
        record.medicineName,
        record.facility
      );
      const leadTimeDays = SIMULATED_LEAD_TIMES[record.facility] ?? 4;

      if (avg <= 0) {
        return null;
      }

      const expectedDemand = Math.ceil(
        avg * (PLANNING_HORIZON_DAYS + leadTimeDays)
      );
      const suggestedQuantity = Math.max(0, expectedDemand - record.stock);

      if (suggestedQuantity === 0) {
        return null;
      }

      const reason = `Current stock (${record.stock} units) is below the ${
        PLANNING_HORIZON_DAYS + leadTimeDays
      }-day demand requirement (${expectedDemand} units) including ${leadTimeDays}-day supplier lead time at ${avg.toFixed(
        2
      )} units/day.`;

      return {
        id: `proc-${record.id}`,
        medicineName: record.medicineName,
        facility: record.facility,
        currentStock: record.stock,
        avgDailyConsumption: Number(avg.toFixed(2)),
        leadTimeDays,
        expectedDemand,
        suggestedQuantity,
        reason,
        status: 'Pending' as ProcurementStatus,
      };
    })
    .filter((item): item is ProcurementRecommendation => item !== null)
    .sort((a, b) => b.suggestedQuantity - a.suggestedQuantity);
}
