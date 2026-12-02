export type BusinessProfile = {
  name: string;
  phone: string;
  address: string;
  gstin: string;
  currency: string;
  bankName: string;
  bankBranch: string;
  accountNumber: string;
  ifsc: string;
  upiId: string;
};

export type AcType = '' | 'AC' | 'Non AC';

export type TripType = 'local' | 'outstation';

/** Stored invoice — matches Shri Siddhivinayak Tours & Travels bill. */
export type Invoice = {
  id: string;
  number: string;
  createdAt: string;
  billDate: string;
  /** One bill = one trip; legacy records may omit this until edited. */
  tripType?: TripType;

  companyName: string;
  customerName: string;
  bookedBy: string;
  address: string;
  customerPhone: string;

  vehicleNo: string;
  vehicleType: string;
  acType: AcType;
  driverName: string;
  departureDate: string;
  departureTime: string;
  startingKm: string;
  arrivalDate: string;
  arrivalTime: string;
  closingKm: string;

  totalKm: string;
  noOfDays: string;
  noOfNights: string;
  totalHours: string;

  localMinHours: string;
  localMinKm: string;
  localMinAmount: number;
  localBeyondKmRate: number;
  localBeyondKmQty: number;
  localBeyondHourRate: number;
  localBeyondHourQty: number;

  routeFrom: string;
  routeTo: string;
  routeBack: string;
  perDayAverageKm: string;
  outstationDays: string;
  outstationTotalKm: number;
  outstationPerKmRate: number;
  overnightRate: number;
  overnightNights: number;
  nightHaltRate: number;
  nightHaltNights: number;

  packageExtraKmQty: number;
  packageExtraKmRate: number;

  tollParking: number;
  advance: number;
  notes: string;
};

export type InvoiceDraft = {
  tripType: TripType;
  billDate: string;
  companyName: string;
  customerName: string;
  bookedBy: string;
  address: string;
  customerPhone: string;

  vehicleNo: string;
  vehicleType: string;
  acType: AcType;
  driverName: string;
  departureDate: string;
  departureTime: string;
  startingKm: string;
  arrivalDate: string;
  arrivalTime: string;
  closingKm: string;

  totalKm: string;
  noOfDays: string;
  noOfNights: string;
  totalHours: string;

  localMinHours: string;
  localMinKm: string;
  localMinAmount: string;
  localBeyondKmRate: string;
  localBeyondKmQty: string;
  localBeyondHourRate: string;
  localBeyondHourQty: string;

  routeFrom: string;
  routeTo: string;
  routeBack: string;
  perDayAverageKm: string;
  outstationDays: string;
  outstationTotalKm: string;
  outstationPerKmRate: string;
  overnightRate: string;
  overnightNights: string;
  nightHaltRate: string;
  nightHaltNights: string;

  packageExtraKmQty: string;
  packageExtraKmRate: string;

  tollParking: string;
  advance: string;
  notes: string;
};

export const emptyBusiness = (): BusinessProfile => ({
  name: '',
  phone: '',
  address: '',
  gstin: '',
  currency: '₹',
  bankName: 'Axis Bank',
  bankBranch: 'Sinhgad Road',
  accountNumber: '916020051951478',
  ifsc: 'UTIB0000828',
  upiId: 'sagarkashid1987@ibl',
});

export function blankInvoiceDraft(billDate: string): InvoiceDraft {
  return {
    tripType: 'local',
    billDate,
    companyName: '',
    customerName: '',
    bookedBy: '',
    address: '',
    customerPhone: '',
    vehicleNo: '',
    vehicleType: '',
    acType: 'AC',
    driverName: '',
    departureDate: '',
    departureTime: '',
    startingKm: '',
    arrivalDate: '',
    arrivalTime: '',
    closingKm: '',
    totalKm: '',
    noOfDays: '',
    noOfNights: '',
    totalHours: '',
    localMinHours: '8',
    localMinKm: '80',
    localMinAmount: '',
    localBeyondKmRate: '',
    localBeyondKmQty: '',
    localBeyondHourRate: '',
    localBeyondHourQty: '',
    routeFrom: '',
    routeTo: '',
    routeBack: '',
    perDayAverageKm: '300',
    outstationDays: '',
    outstationTotalKm: '',
    outstationPerKmRate: '',
    overnightRate: '',
    overnightNights: '',
    nightHaltRate: '',
    nightHaltNights: '',
    packageExtraKmQty: '',
    packageExtraKmRate: '',
    tollParking: '',
    advance: '',
    notes: '',
  };
}
