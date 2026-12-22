/**
 * Sample data, so the app can be tried without touching the live books.
 * Same shape as GET /field-sales/v1/bootstrap (docs/ERP_PLAN.md). Every shop, person and figure is invented.
 */
import { addDays, isoDay, parseDay } from '../lib/format'

const customer = (id, name, contact, place, lat, lng, creditLimit, extra = {}) => ({
  id, name, contact, place, mobile: `90000 000${id.slice(1)}`, creditLimit, creditDays: 30,
  location: lat ? { lat, lng, capturedOn: null } : null, ...extra,
})

export const SAMPLE_CUSTOMERS = [
  customer('C01', 'Lakshmi Agro Kendra', 'Lakshmi N', 'Periyapatna', 12.3368, 76.0997, 300000),
  customer('C02', 'Mahadeva Traders', 'Mahadeva S', 'Hunsur', 12.3042, 76.2906, 250000),
  customer('C03', 'Sri Manjunatha Fertilizers', 'Manjunatha P', 'Hunsur', 12.3071, 76.2868, 200000),
  customer('C04', 'Raitha Seva Kendra', 'Siddappa B', 'K R Nagar', 12.4431, 76.3828, 400000),
  customer('C05', 'Nandi Agro Centre', 'Nandish K', 'Bilikere', 12.3331, 76.4492, 150000),
  customer('C06', 'Cauvery Seeds', 'Harish C', 'K R Nagar', 12.4398, 76.3795, 200000),
  customer('C07', 'Basaveshwara Agro', 'Basavaraju', 'Hunsur', 12.3009, 76.2941, 100000),
  customer('C08', 'Annapurna Krishi Kendra', 'Annapurna R', 'Bettadapura', 12.4697, 76.0927, 150000),
  customer('C09', 'Green Field Agro', 'Imran P', 'Saligrama', 12.5606, 76.2610, 250000),
  customer('C10', 'Shivakumar Agro', 'Shivakumar T', 'Periyapatna', 12.3391, 76.0962, 200000),
  customer('C11', 'Kaveri Rural Mart', 'Pavithra G', 'Hanagodu', null, null, 100000, { sampleSpot: { lat: 12.2286, lng: 76.2196 } }),
  customer('C12', 'Venkateshwara Traders', 'Venkatesh R', 'Mirle', null, null, 150000, { sampleSpot: { lat: 12.5143, lng: 76.3217 } }),
  customer('C13', 'New Karnataka Agro', 'Rafiq A', 'Bilikere', 12.3349, 76.4461, 100000),
  customer('C14', 'Hasiru Agro Point', 'Deepa M', 'Rathnapuri', null, null, 100000, { sampleSpot: { lat: 12.2513, lng: 76.3417 } }),
]

export const SAMPLE_ITEMS = [
  { id: 'I01', name: 'DAP 18:46', pack: '50 kg bag', group: 'Fertilizer', price: 1285.71, gst: 5, stock: 420 },
  { id: 'I02', name: 'Urea 46% N', pack: '45 kg bag', group: 'Fertilizer', price: 253.81, gst: 5, stock: 860 },
  { id: 'I03', name: 'NPK 10:26:26', pack: '50 kg bag', group: 'Fertilizer', price: 1400, gst: 5, stock: 215 },
  { id: 'I04', name: 'Potash MOP', pack: '50 kg bag', group: 'Fertilizer', price: 1476.19, gst: 5, stock: 64 },
  { id: 'I05', name: 'Water soluble 19:19:19', pack: '1 kg pouch', group: 'Fertilizer', price: 118, gst: 5, stock: 340 },
  { id: 'I06', name: 'Imidacloprid 17.8% SL', pack: '250 ml bottle', group: 'Pesticide', price: 265, gst: 18, stock: 190 },
  { id: 'I07', name: 'Mancozeb 75% WP', pack: '500 g packet', group: 'Pesticide', price: 212, gst: 18, stock: 145 },
  { id: 'I08', name: 'Glyphosate 41% SL', pack: '1 L bottle', group: 'Pesticide', price: 388, gst: 18, stock: 0 },
  { id: 'I09', name: 'Hybrid maize seed', pack: '4 kg bag', group: 'Seed', price: 1320, gst: 0, stock: 88 },
  { id: 'I10', name: 'Paddy seed MTU 1010', pack: '25 kg bag', group: 'Seed', price: 1050, gst: 0, stock: 120 },
  { id: 'I11', name: 'Micronutrient mix', pack: '1 kg pouch', group: 'Nutrient', price: 164, gst: 5, stock: 260 },
  { id: 'I12', name: 'Humic acid 12%', pack: '1 L bottle', group: 'Nutrient', price: 236, gst: 5, stock: 75 },
]

/** [customer, bill number, days since the bill, total, already paid] */
const BILLS = [
  ['C01', 'INV-0412', 18, 84250, 0], ['C01', 'INV-0376', 47, 62400, 20000],
  ['C02', 'INV-0421', 9, 51300, 0], ['C02', 'INV-0388', 38, 36750, 0],
  ['C03', 'INV-0405', 22, 28900, 0],
  ['C04', 'INV-0418', 12, 142600, 0], ['C04', 'INV-0369', 54, 98400, 60000],
  ['C05', 'INV-0341', 76, 41200, 10000],
  ['C06', 'INV-0416', 14, 33500, 0],
  ['C07', 'INV-0352', 66, 26800, 0],
  ['C08', 'INV-0409', 20, 47600, 0],
  ['C09', 'INV-0423', 6, 88900, 0], ['C09', 'INV-0391', 36, 54300, 30000],
  ['C10', 'INV-0414', 16, 61700, 25000],
  ['C12', 'INV-0402', 25, 39400, 0],
  ['C13', 'INV-0384', 41, 18600, 0],
]
const PAST_RECEIPTS = [
  ['RCT-0218', 'C04', 1, 60000, 'Cheque', 'Cheque 004512'],
  ['RCT-0217', 'C10', 1, 25000, 'UPI', 'UPI 6354120098'],
  ['RCT-0214', 'C09', 4, 30000, 'Bank transfer', 'NEFT 55120'],
  ['RCT-0209', 'C01', 7, 20000, 'Cash', ''],
  ['RCT-0203', 'C05', 12, 10000, 'Cash', ''],
]
const PAST_ORDERS = [
  ['SO-0163', 'C09', 6, 88900, 'Billed'],
  ['SO-0165', 'C02', 5, 22400, 'Packed'],
  ['SO-0166', 'C08', 3, 31850, 'New'],
  ['SO-0167', 'C06', 1, 18200, 'New'],
]
const PAST_VISITS = [
  ['C02', 13, 'Order taken'], ['C03', 6, 'Payment collected'], ['C01', 7, 'Payment collected'], ['C04', 1, 'Payment collected'],
  ['C05', 12, 'Payment collected'], ['C06', 1, 'Order taken'], ['C07', 34, 'Will pay later'], ['C08', 3, 'Order taken'],
  ['C09', 6, 'Order taken'], ['C10', 1, 'Payment collected'], ['C13', 41, 'Shop closed'],
]

const schemes = (today) => {
  const year = parseDay(today).getFullYear()
  return [
    {
      id: 'S1', name: 'Rabi turnover scheme', type: 'value_slab', on: 'All items', start: addDays(today, -82), end: addDays(today, 9),
      settle: 'Credit note after the scheme ends', slabs: [{ min: 100000, benefit: 2 }, { min: 200000, benefit: 3 }, { min: 350000, benefit: 4 }],
      progress: { C04: 338400, C01: 184600, C09: 142300, C10: 96200, C02: 71050, C08: 61500, C03: 42800 },
    },
    {
      id: 'S2', name: 'Insecticide buy 10, get 1 free', type: 'free_goods', on: 'Imidacloprid 17.8% SL · 250 ml', itemId: 'I06',
      start: addDays(today, -21), end: addDays(today, 40), settle: 'Free bottles on the bill', buy: 10, free: 1, unit: 'bottle',
      progress: { C04: 44, C02: 28, C06: 13, C07: 4 },
    },
    {
      id: 'S3', name: 'Micronutrient season offer', type: 'qty_slab', on: 'Micronutrient mix · 1 kg', itemId: 'I11', unit: 'pouch', unitMany: 'pouches',
      start: addDays(today, -51), end: `${year + 1}-03-31`, settle: 'Credit note every month', slabs: [{ min: 50, benefit: 4 }, { min: 100, benefit: 6 }, { min: 200, benefit: 8 }],
      progress: { C01: 92, C08: 44, C09: 130, C03: 20 },
    },
  ]
}

/** What the sample rows add up to this month, so the targets agree with the lists. */
const soFar = (today, rows, agoAt, amountAt) => rows
  .filter((row) => addDays(today, -row[agoAt]).slice(0, 7) === today.slice(0, 7))
  .reduce((sum, row) => sum + row[amountAt], 0)

export const sampleBootstrap = (today = isoDay()) => ({
  user: { id: 'sample', name: 'Manjunath K', empId: 'E-014', company: 'Sample distributor', branch: 'Hunsur' },
  settings: { minVisitSeconds: 20, photoRequired: false },
  customers: SAMPLE_CUSTOMERS,
  items: SAMPLE_ITEMS,
  bills: BILLS.map(([customerId, no, ago, total, paid]) => ({
    id: no, no, customerId, date: addDays(today, -ago), due: addDays(today, 30 - ago), total, paid,
  })),
  orders: PAST_ORDERS.map(([no, customerId, ago, total, status]) => ({ id: no, no, customerId, date: addDays(today, -ago), total, status })),
  receipts: PAST_RECEIPTS.map(([no, customerId, ago, amount, mode, note]) => ({ id: no, no, customerId, date: addDays(today, -ago), amount, mode, note })),
  visits: PAST_VISITS.map(([customerId, ago, outcome]) => ({ id: `V-${customerId}`, customerId, date: addDays(today, -ago), outcome })),
  schemes: schemes(today),
  target: { sales: 800000, salesDone: soFar(today, BILLS, 2, 3), collection: 250000, collectionDone: soFar(today, PAST_RECEIPTS.filter((row) => row[4] !== 'Cheque'), 2, 3) },
  routes: { [parseDay(today).getDay()]: ['C02', 'C03', 'C07', 'C11', 'C01', 'C10'], [(parseDay(today).getDay() + 1) % 7]: ['C04', 'C09', 'C05', 'C13'] },
})
