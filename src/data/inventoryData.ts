export type FacilityId = 'Facility A' | 'Facility B' | 'Facility C';

export const FACILITIES: FacilityId[] = ['Facility A', 'Facility B', 'Facility C'];

export interface InventoryRecord {
  id: string;
  medicineName: string;
  facility: FacilityId;
  stock: number;
  unit: string;
  isSimulated: boolean;
}

export const INITIAL_INVENTORY: InventoryRecord[] = [
  // Medicine X
  { id: 'med-x-a', medicineName: 'Medicine X', facility: 'Facility A', stock: 5, unit: 'units', isSimulated: true },
  { id: 'med-x-b', medicineName: 'Medicine X', facility: 'Facility B', stock: 100, unit: 'units', isSimulated: true },
  { id: 'med-x-c', medicineName: 'Medicine X', facility: 'Facility C', stock: 20, unit: 'units', isSimulated: true },

  // Medicine Y
  { id: 'med-y-a', medicineName: 'Medicine Y', facility: 'Facility A', stock: 80, unit: 'units', isSimulated: true },
  { id: 'med-y-b', medicineName: 'Medicine Y', facility: 'Facility B', stock: 10, unit: 'units', isSimulated: true },
  { id: 'med-y-c', medicineName: 'Medicine Y', facility: 'Facility C', stock: 15, unit: 'units', isSimulated: true },

  // Medicine Z
  { id: 'med-z-a', medicineName: 'Medicine Z', facility: 'Facility A', stock: 20, unit: 'units', isSimulated: true },
  { id: 'med-z-b', medicineName: 'Medicine Z', facility: 'Facility B', stock: 15, unit: 'units', isSimulated: true },
  { id: 'med-z-c', medicineName: 'Medicine Z', facility: 'Facility C', stock: 120, unit: 'units', isSimulated: true },
];
