// Domain types of Al Subhani (hakim / clinic manager).

export type Gender = 'male' | 'female' | 'other';
/** Mizaj (temperament) in the Unani system. '' = not recorded. */
export type Temperament = '' | 'hotDry' | 'hotWet' | 'coldDry' | 'coldWet';
export const TEMPERAMENTS: Temperament[] = ['hotDry', 'hotWet', 'coldDry', 'coldWet'];
export const GENDERS: Gender[] = ['male', 'female', 'other'];

export interface Patient {
  id: number;
  name: string;
  phone: string;
  gender: Gender;
  age: number | null;
  address: string;
  allergies: string;
  chronic: string;
  notes: string;
  createdAt: number;
}

export interface PatientSummary extends Patient {
  lastVisit: string; // 'YYYY-MM-DD' or ''
  balance: number; // billed - paid
}

export interface RxItem {
  id?: number;
  medicine: string;
  dose: string; // e.g. "1 spoon", "2 tablets"
  frequency: string; // e.g. "2x daily"
  days: number;
  instructions: string; // e.g. "after meals"
  price: number; // total price charged for this medicine line
}

export interface Visit {
  id: number;
  patientId: number;
  date: string;
  complaint: string;
  temperament: Temperament;
  pulse: string;
  diagnosis: string;
  diet: string; // parhez
  nextVisit: string; // follow-up date or ''
  notes: string;
  createdAt: number;
  items: RxItem[];
}

export interface Bill {
  id: number;
  billNumber: string;
  patientId: number;
  visitId: number | null;
  date: string;
  fee: number;
  medicines: number;
  discount: number;
  notes: string;
  createdAt: number;
}

export interface BillRow extends Bill {
  patientName: string;
  total: number;
  paid: number;
  balance: number;
}

export interface Payment {
  id: number;
  patientId: number;
  billId: number | null;
  amount: number;
  date: string;
  method: 'cash' | 'online';
  note: string;
  createdAt: number;
}

export interface Settings {
  clinicName: string;
  clinicNameUr: string;
  hakimName: string;
  phone: string;
  address: string;
  currency: string;
  countryCode: string;
  defaultFee: number;
  billPrefix: string;
  language: 'en' | 'ur';
  receiptFormat: 'a4' | 'thermal80' | 'thermal58';
  footerEn: string;
  footerUr: string;
  notifyEnabled: boolean;
  lastBackupAt: number;
  followUpMsgEn: string;
  followUpMsgUr: string;
  dueMsgEn: string;
  dueMsgUr: string;
}

export const DEFAULT_SETTINGS: Settings = {
  clinicName: 'Al Subhani',
  clinicNameUr: 'السبحانی',
  hakimName: '',
  phone: '',
  address: '',
  currency: 'Rs',
  countryCode: '92',
  defaultFee: 500,
  billPrefix: 'BILL',
  language: 'en',
  receiptFormat: 'a4',
  footerEn: 'Wishing you good health. Please bring this slip at your next visit.',
  footerUr: 'اللہ آپ کو صحت دے۔ اگلی وزٹ پر یہ پرچی ساتھ لائیں۔',
  notifyEnabled: false,
  lastBackupAt: 0,
  followUpMsgEn: 'Assalam o Alaikum {name}, a reminder from {clinic}: your follow-up visit is due on {date}. Wishing you good health.',
  followUpMsgUr: 'السلام علیکم {name}، {clinic} کی طرف سے یاد دہانی: آپ کی اگلی وزٹ {date} کو ہے۔ اللہ آپ کو صحت دے۔',
  dueMsgEn: 'Assalam o Alaikum {name}, a gentle reminder from {clinic}: your balance of {balance} is pending. Thank you!',
  dueMsgUr: 'السلام علیکم {name}، {clinic} کی طرف سے یاد دہانی: آپ کی {balance} رقم باقی ہے۔ شکریہ!',
};

export const billTotal = (b: { fee: number; medicines: number; discount: number }) =>
  Math.max(0, (Number(b.fee) || 0) + (Number(b.medicines) || 0) - (Number(b.discount) || 0));
export const rxTotal = (items: { price: number }[]) => items.reduce((s, i) => s + (Number(i.price) || 0), 0);
