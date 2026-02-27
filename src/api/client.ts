// API client for pothole backend
// Set to your backend URL; use local IP for device (e.g. http://192.168.1.x:3001)

const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001/api';

export interface NearbyPothole {
  id: string;
  location: string;
  pincode: string;
  status: string;
  complaintNumber?: string;
  distanceMeters: number;
}

export interface SubmitPotholePayload {
  location: string;
  latitude: number;
  longitude: number;
  pincode: string;
  severity: 'low' | 'medium' | 'high';
  imageUri?: string;
  userId?: string;
}

export interface SubmitPotholeResponse {
  pothole: {
    id: string;
    location: string;
    pincode: string;
    severity: string;
    status: string;
    reportedDate: string;
    complaintNumber: string;
  };
  existingNearby?: NearbyPothole[];
}

export async function checkNearbyPotholes(
  lat: number,
  lng: number,
  radiusMeters: number = 50
): Promise<NearbyPothole[]> {
  const res = await fetch(
    `${API_BASE}/potholes/nearby?lat=${lat}&lng=${lng}&radiusMeters=${radiusMeters}`
  );
  if (!res.ok) throw new Error('Failed to check nearby potholes');
  return res.json();
}

export async function submitPothole(payload: SubmitPotholePayload): Promise<SubmitPotholeResponse> {
  const res = await fetch(`${API_BASE}/potholes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to submit pothole');
  }
  return res.json();
}

export async function getMyPotholes(userId: string): Promise<any[]> {
  const res = await fetch(`${API_BASE}/potholes?userId=${userId}`);
  if (!res.ok) return [];
  return res.json();
}

export async function getCityRankings(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/city-rankings`);
  if (!res.ok) return [];
  return res.json();
}

export async function reportPotholeFixed(potholeId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/potholes/${potholeId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'fixed', fixedDate: new Date().toISOString().slice(0, 10) }),
  });
  if (!res.ok) throw new Error('Failed to update status');
}

export async function registerUser(user: { id: string; displayName?: string; email?: string }): Promise<void> {
  await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...user, createdAt: new Date().toISOString() }),
  });
}
