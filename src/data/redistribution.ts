import { FacilityId, InventoryRecord } from './inventoryData';
import { computeStockoutPredictions } from './stockoutPrediction';
import { computeExpiryIntelligence } from './expiryIntelligence';

export type ProposalStatus = 'Pending' | 'Approved' | 'Rejected';

export interface TransportRoute {
  from: FacilityId;
  to: FacilityId;
  deliveryDays: number;
  vehicleType: string;
  feasible: boolean;
}

export interface TransferProposal {
  id: string;
  medicineName: string;
  sendingFacility: FacilityId;
  receivingFacility: FacilityId;
  availableSurplus: number;
  recommendedQuantity: number;
  reason: string;
  expiryCheck: string;
  transportCheck: string;
  deliveryDays: number;
  status: ProposalStatus;
}

const SIMULATED_ROUTES: TransportRoute[] = [
  { from: 'Facility A', to: 'Facility B', deliveryDays: 1, vehicleType: 'Standard Medical Van', feasible: true },
  { from: 'Facility B', to: 'Facility A', deliveryDays: 1, vehicleType: 'Standard Medical Van', feasible: true },
  { from: 'Facility A', to: 'Facility C', deliveryDays: 2, vehicleType: 'Cold-Chain Courier', feasible: true },
  { from: 'Facility C', to: 'Facility A', deliveryDays: 2, vehicleType: 'Cold-Chain Courier', feasible: true },
  { from: 'Facility B', to: 'Facility C', deliveryDays: 1, vehicleType: 'Standard Medical Van', feasible: true },
  { from: 'Facility C', to: 'Facility B', deliveryDays: 1, vehicleType: 'Standard Medical Van', feasible: true },
];

const SENDER_SAFETY_DAYS = 14;
const RECEIVER_TARGET_DAYS = 30;

function getRoute(from: FacilityId, to: FacilityId): TransportRoute {
  return (
    SIMULATED_ROUTES.find((r) => r.from === from && r.to === to) ?? {
      from,
      to,
      deliveryDays: 2,
      vehicleType: 'Standard Medical Van',
      feasible: true,
    }
  );
}

export function generateTransferProposals(
  inventory: InventoryRecord[]
): TransferProposal[] {
  const predictions = computeStockoutPredictions(inventory);
  const expiryList = computeExpiryIntelligence(inventory);

  const shortages = predictions.filter(
    (p) => p.riskLevel === 'Critical' || p.riskLevel === 'High'
  );

  const proposals: TransferProposal[] = [];

  for (const receiver of shortages) {
    // Find candidate senders for the same medicine
    const candidates = predictions
      .filter(
        (p) =>
          p.medicineName.trim().toLowerCase() ===
            receiver.medicineName.trim().toLowerCase() &&
          p.facility !== receiver.facility
      )
      .map((sender) => {
        const minRequired = Math.ceil(
          sender.avgDailyConsumption * SENDER_SAFETY_DAYS
        );
        const surplus = Math.max(0, sender.currentStock - minRequired);
        return { sender, surplus, minRequired };
      })
      .filter((c) => c.surplus > 0)
      .sort((a, b) => b.surplus - a.surplus);

    if (candidates.length === 0) continue;

    const best = candidates[0];
    const receiverTarget = Math.ceil(
      receiver.avgDailyConsumption * RECEIVER_TARGET_DAYS
    );
    const receiverNeed = Math.max(1, receiverTarget - receiver.currentStock);
    const recommendedQuantity = Math.min(best.surplus, receiverNeed);

    if (recommendedQuantity <= 0) continue;

    const route = getRoute(best.sender.facility, receiver.facility);
    const senderExpiry = expiryList.find((e) => e.id === best.sender.id);
    const daysUntilExpiry = senderExpiry ? senderExpiry.daysUntilExpiry : 60;

    const expirySafe = daysUntilExpiry > route.deliveryDays + 5;
    const expiryCheck = expirySafe
      ? `Pass (${daysUntilExpiry}d left; ${
          senderExpiry?.expiresBeforeConsumed
            ? 'reduces sender expiry wastage'
            : 'safe shelf life'
        })`
      : `Caution (only ${daysUntilExpiry}d until expiry)`;

    const transportCheck = route.feasible
      ? `Feasible — ${route.deliveryDays}d via ${route.vehicleType}`
      : 'Route constrained';

    const reason = `${receiver.facility} is at ${receiver.riskLevel} risk (${
      receiver.daysRemaining ?? 0
    } days left). ${best.sender.facility} holds ${
      best.sender.currentStock
    } units (${best.surplus} surplus above ${SENDER_SAFETY_DAYS}-day safety stock).`;

    proposals.push({
      id: `prop-${best.sender.facility}-${receiver.facility}-${receiver.medicineName}`
        .toLowerCase()
        .replace(/\s+/g, '-'),
      medicineName: receiver.medicineName,
      sendingFacility: best.sender.facility,
      receivingFacility: receiver.facility,
      availableSurplus: best.surplus,
      recommendedQuantity,
      reason,
      expiryCheck,
      transportCheck,
      deliveryDays: route.deliveryDays,
      status: 'Pending',
    });
  }

  return proposals;
}
