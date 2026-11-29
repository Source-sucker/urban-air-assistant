// City dataset: coordinates for the live Open-Meteo fetch. Served to the
// client through GET /api/meta — no air-quality numbers live in this file.

export interface City {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
}

export const CITIES: City[] = [
  { id: "delhi", name: "Delhi", region: "NCR", lat: 28.61, lon: 77.21 },
  { id: "ghaziabad", name: "Ghaziabad", region: "NCR", lat: 28.67, lon: 77.43 },
  { id: "faridabad", name: "Faridabad", region: "NCR", lat: 28.41, lon: 77.31 },
  { id: "gurugram", name: "Gurugram", region: "NCR", lat: 28.46, lon: 77.03 },
  { id: "noida", name: "Noida", region: "NCR", lat: 28.57, lon: 77.32 },
  { id: "lucknow", name: "Lucknow", region: "UP", lat: 26.85, lon: 80.95 },
  { id: "kanpur", name: "Kanpur", region: "UP", lat: 26.45, lon: 80.33 },
  { id: "patna", name: "Patna", region: "Bihar", lat: 25.59, lon: 85.14 },
  { id: "jaipur", name: "Jaipur", region: "Rajasthan", lat: 26.91, lon: 75.79 },
  { id: "amritsar", name: "Amritsar", region: "Punjab", lat: 31.63, lon: 74.87 },
  { id: "kolkata", name: "Kolkata", region: "WB", lat: 22.57, lon: 88.36 },
  { id: "mumbai", name: "Mumbai", region: "MH", lat: 19.08, lon: 72.88 },
  { id: "pune", name: "Pune", region: "MH", lat: 18.52, lon: 73.86 },
  { id: "hyderabad", name: "Hyderabad", region: "TS", lat: 17.39, lon: 78.49 },
  { id: "bengaluru", name: "Bengaluru", region: "KA", lat: 12.97, lon: 77.59 },
  { id: "chennai", name: "Chennai", region: "TN", lat: 13.08, lon: 80.27 },
];

export function getCity(id: string | null | undefined): City {
  if (!id) return CITIES[0];
  return CITIES.find((c) => c.id === id.toLowerCase()) ?? CITIES[0];
}
