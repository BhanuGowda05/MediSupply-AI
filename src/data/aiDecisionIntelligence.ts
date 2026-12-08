import { FacilityId, InventoryRecord } from './inventoryData';
import { computeStockoutPredictions, RiskLevel } from './stockoutPrediction';
import { computeExpiryIntelligence } from './expiryIntelligence';
import { generateTransferProposals } from './redistribution';
import { generateProcurementRecommendations } from './procurementPlanning';

export interface DecisionInsight {
  id: string;
  medicineName: string;
  facility: FacilityId;
  riskLevel: RiskLevel;
  supportingMetrics: {
    currentStock: number;
    avgDailyConsumption: number;
    daysRemaining: number | null;
    daysUntilExpiry: number;
    expiresBeforeConsumed: boolean;
  };
  aiExplanation: string;
  recommendedAction: string;
  actionType: 'Redistribution' | 'Procurement' | 'Expiry Prevention' | 'Monitor';
}

export function generateDecisionInsights(
  inventory: InventoryRecord[]
): DecisionInsight[] {
  const predictions = computeStockoutPredictions(inventory);
  const expiryList = computeExpiryIntelligence(inventory);
  const transfers = generateTransferProposals(inventory);
  const procurements = generateProcurementRecommendations(inventory);

  return predictions
    .map((pred) => {
      const expiry = expiryList.find((e) => e.id === pred.id);
      const transfer = transfers.find(
        (t) =>
          t.receivingFacility === pred.facility &&
          t.medicineName.toLowerCase() === pred.medicineName.toLowerCase()
      );
      const procurement = procurements.find(
        (p) =>
          p.facility === pred.facility &&
          p.medicineName.toLowerCase() === pred.medicineName.toLowerCase()
      );

      const daysUntilExpiry = expiry ? expiry.daysUntilExpiry : 60;
      const expiresBeforeConsumed = expiry ? expiry.expiresBeforeConsumed : false;

      let aiExplanation = '';
      let recommendedAction = '';
      let actionType: DecisionInsight['actionType'] = 'Monitor';

      if (pred.riskLevel === 'Critical' || pred.riskLevel === 'High') {
        const daysText =
          pred.daysRemaining !== null ? `${pred.daysRemaining} days` : 'N/A';

        if (transfer) {
          aiExplanation = `${pred.facility} is at ${pred.riskLevel.toLowerCase()} risk of a ${pred.medicineName} shortage because its current stock (${pred.currentStock} units) may last only ${daysText} at ${pred.avgDailyConsumption} units/day. ${transfer.sendingFacility} has ${transfer.availableSurplus} surplus units available. A transfer from ${transfer.sendingFacility} may reduce the shortage risk.`;
          recommendedAction = `Transfer ${transfer.recommendedQuantity} units of ${pred.medicineName} from ${transfer.sendingFacility} to ${pred.facility} (${transfer.deliveryDays}-day delivery).`;
          actionType = 'Redistribution';
        } else if (procurement) {
          aiExplanation = `${pred.facility} is at ${pred.riskLevel.toLowerCase()} risk of a ${pred.medicineName} shortage with ${daysText} of stock remaining (${pred.currentStock} units at ${pred.avgDailyConsumption} units/day). No surplus is available at other facilities, so supplier replenishment is required.`;
          recommendedAction = `Procure ${procurement.suggestedQuantity} units of ${pred.medicineName} for ${pred.facility} (lead time: ${procurement.leadTimeDays} days).`;
          actionType = 'Procurement';
        } else {
          aiExplanation = `${pred.facility} is at ${pred.riskLevel.toLowerCase()} risk for ${pred.medicineName} with ${daysText} of stock remaining.`;
          recommendedAction = `Monitor ${pred.medicineName} consumption closely at ${pred.facility}.`;
          actionType = 'Monitor';
        }
      } else if (expiresBeforeConsumed) {
        aiExplanation = `${pred.facility} holds ${pred.currentStock} units of ${pred.medicineName}, but the batch expires in ${daysUntilExpiry} days—sooner than it will be consumed at ${pred.avgDailyConsumption} units/day.`;
        recommendedAction =
          expiry?.recommendedAction ??
          'Prioritize FEFO dispensing or redistribute surplus before expiry.';
        actionType = 'Expiry Prevention';
      } else {
        aiExplanation = `${pred.facility} has sufficient ${pred.medicineName} stock (${pred.currentStock} units, ~${pred.daysRemaining ?? 'N/A'} days remaining) and no immediate expiry risk (${daysUntilExpiry} days until expiry).`;
        recommendedAction = 'Maintain standard FEFO monitoring.';
        actionType = 'Monitor';
      }

      return {
        id: `insight-${pred.id}`,
        medicineName: pred.medicineName,
        facility: pred.facility,
        riskLevel: pred.riskLevel,
        supportingMetrics: {
          currentStock: pred.currentStock,
          avgDailyConsumption: pred.avgDailyConsumption,
          daysRemaining: pred.daysRemaining,
          daysUntilExpiry,
          expiresBeforeConsumed,
        },
        aiExplanation,
        recommendedAction,
        actionType,
      };
    })
    .sort((a, b) => {
      const order: Record<RiskLevel, number> = {
        Critical: 0,
        High: 1,
        Medium: 2,
        Low: 3,
      };
      return order[a.riskLevel] - order[b.riskLevel];
    });
}
