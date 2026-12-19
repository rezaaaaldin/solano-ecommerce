export interface IndonesiaCity {
  id: string;
  city: string;
  province: string;
  region: "Jawa" | "Sumatera" | "Bali & Nusa Tenggara" | "Kalimantan" | "Sulawesi" | "Papua & Maluku";
  lat: number;
  lng: number;
  baseShippingIdr: number;
  estimatedDays: string;
  supportsInstant: boolean;
}

export const INDONESIA_CITIES: IndonesiaCity[] = [
  { id: "jaksel", city: "Jakarta Selatan", province: "DKI Jakarta", region: "Jawa", lat: -6.2615, lng: 106.8106, baseShippingIdr: 15000, estimatedDays: "1 hari", supportsInstant: true },
  { id: "jakpus", city: "Jakarta Pusat", province: "DKI Jakarta", region: "Jawa", lat: -6.1862, lng: 106.8341, baseShippingIdr: 15000, estimatedDays: "1 hari", supportsInstant: true },
  { id: "jakbar", city: "Jakarta Barat", province: "DKI Jakarta", region: "Jawa", lat: -6.1674, lng: 106.7637, baseShippingIdr: 15000, estimatedDays: "1 hari", supportsInstant: true },
  { id: "tangsel", city: "Tangerang Selatan", province: "Banten", region: "Jawa", lat: -6.2886, lng: 106.7179, baseShippingIdr: 16000, estimatedDays: "1–2 hari", supportsInstant: true },
  { id: "bekasi", city: "Bekasi", province: "Jawa Barat", region: "Jawa", lat: -6.2383, lng: 106.9756, baseShippingIdr: 16000, estimatedDays: "1–2 hari", supportsInstant: true },
  { id: "depok", city: "Depok", province: "Jawa Barat", region: "Jawa", lat: -6.4025, lng: 106.7942, baseShippingIdr: 16000, estimatedDays: "1–2 hari", supportsInstant: true },
  { id: "bogor", city: "Bogor", province: "Jawa Barat", region: "Jawa", lat: -6.5971, lng: 106.8060, baseShippingIdr: 18000, estimatedDays: "1–2 hari", supportsInstant: false },
  { id: "bandung", city: "Bandung", province: "Jawa Barat", region: "Jawa", lat: -6.9175, lng: 107.6191, baseShippingIdr: 18000, estimatedDays: "1–2 hari", supportsInstant: true },
  { id: "semarang", city: "Semarang", province: "Jawa Tengah", region: "Jawa", lat: -6.9667, lng: 110.4167, baseShippingIdr: 22000, estimatedDays: "2–3 hari", supportsInstant: false },
  { id: "yogyakarta", city: "Yogyakarta", province: "DI Yogyakarta", region: "Jawa", lat: -7.7956, lng: 110.3695, baseShippingIdr: 22000, estimatedDays: "2–3 hari", supportsInstant: false },
  { id: "solo", city: "Surakarta", province: "Jawa Tengah", region: "Jawa", lat: -7.5755, lng: 110.8243, baseShippingIdr: 22000, estimatedDays: "2–3 hari", supportsInstant: false },
  { id: "surabaya", city: "Surabaya", province: "Jawa Timur", region: "Jawa", lat: -7.2575, lng: 112.7521, baseShippingIdr: 24000, estimatedDays: "2–3 hari", supportsInstant: false },
  { id: "malang", city: "Malang", province: "Jawa Timur", region: "Jawa", lat: -7.9666, lng: 112.6326, baseShippingIdr: 26000, estimatedDays: "2–3 hari", supportsInstant: false },
  { id: "denpasar", city: "Denpasar", province: "Bali", region: "Bali & Nusa Tenggara", lat: -8.6500, lng: 115.2167, baseShippingIdr: 32000, estimatedDays: "2–4 hari", supportsInstant: false },
  { id: "mataram", city: "Mataram", province: "Nusa Tenggara Barat", region: "Bali & Nusa Tenggara", lat: -8.5833, lng: 116.1167, baseShippingIdr: 36000, estimatedDays: "3–5 hari", supportsInstant: false },
  { id: "medan", city: "Medan", province: "Sumatera Utara", region: "Sumatera", lat: 3.5952, lng: 98.6722, baseShippingIdr: 38000, estimatedDays: "3–4 hari", supportsInstant: false },
  { id: "pekanbaru", city: "Pekanbaru", province: "Riau", region: "Sumatera", lat: 0.5071, lng: 101.4478, baseShippingIdr: 36000, estimatedDays: "3–4 hari", supportsInstant: false },
  { id: "batam", city: "Batam", province: "Kepulauan Riau", region: "Sumatera", lat: 1.0456, lng: 104.0305, baseShippingIdr: 38000, estimatedDays: "3–5 hari", supportsInstant: false },
  { id: "padang", city: "Padang", province: "Sumatera Barat", region: "Sumatera", lat: -0.9471, lng: 100.4172, baseShippingIdr: 36000, estimatedDays: "3–5 hari", supportsInstant: false },
  { id: "palembang", city: "Palembang", province: "Sumatera Selatan", region: "Sumatera", lat: -2.9761, lng: 104.7754, baseShippingIdr: 32000, estimatedDays: "2–4 hari", supportsInstant: false },
  { id: "lampung", city: "Bandar Lampung", province: "Lampung", region: "Sumatera", lat: -5.4292, lng: 105.2610, baseShippingIdr: 28000, estimatedDays: "2–3 hari", supportsInstant: false },
  { id: "pontianak", city: "Pontianak", province: "Kalimantan Barat", region: "Kalimantan", lat: -0.0263, lng: 109.3425, baseShippingIdr: 38000, estimatedDays: "3–5 hari", supportsInstant: false },
  { id: "balikpapan", city: "Balikpapan", province: "Kalimantan Timur", region: "Kalimantan", lat: -1.2379, lng: 116.8529, baseShippingIdr: 42000, estimatedDays: "3–5 hari", supportsInstant: false },
  { id: "banjarmasin", city: "Banjarmasin", province: "Kalimantan Selatan", region: "Kalimantan", lat: -3.3194, lng: 114.5908, baseShippingIdr: 40000, estimatedDays: "3–5 hari", supportsInstant: false },
  { id: "makassar", city: "Makassar", province: "Sulawesi Selatan", region: "Sulawesi", lat: -5.1477, lng: 119.4327, baseShippingIdr: 44000, estimatedDays: "3–5 hari", supportsInstant: false },
  { id: "manado", city: "Manado", province: "Sulawesi Utara", region: "Sulawesi", lat: 1.4748, lng: 124.8421, baseShippingIdr: 48000, estimatedDays: "4–6 hari", supportsInstant: false },
  { id: "jayapura", city: "Jayapura", province: "Papua", region: "Papua & Maluku", lat: -2.5916, lng: 140.6690, baseShippingIdr: 68000, estimatedDays: "5–7 hari", supportsInstant: false },
];

export const COURIERS = [
  { id: "jne", name: "JNE Reguler", multiplier: 1, etaBoost: "", instantOnly: false },
  { id: "sicepat", name: "SiCepat BEST", multiplier: 1.35, etaBoost: "Besok sampai", instantOnly: false },
  { id: "paxel", name: "Paxel Same Day", multiplier: 1.6, etaBoost: "Same day", instantOnly: true },
  { id: "gosend", name: "GoSend Instant", multiplier: 2.1, etaBoost: "2–3 jam", instantOnly: true },
] as const;

export function findCityById(id: string): IndonesiaCity {
  return INDONESIA_CITIES.find((c) => c.id === id) ?? INDONESIA_CITIES[0];
}
