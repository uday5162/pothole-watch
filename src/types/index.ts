// Types for the pothole reporting app

export interface Pothole {
  id: string;
  location: string;
  latitude: number;
  longitude: number;
  pincode: string;
  severity: 'low' | 'medium' | 'high';
  status: 'reported' | 'acknowledged' | 'in-progress' | 'fixed';
  reportedDate: string;
  fixedDate?: string;
  imageUrl?: string;
  complaintNumber?: string;
  userId?: string;
}

export interface CityRanking {
  pincode: string;
  cityName: string;
  totalPotholes: number;
  fixed: number;
  inProgress: number;
  reported: number;
  avgFixTime: number;
  fixVelocity: number;
  rank: number;
}

export interface User {
  id: string;
  displayName?: string;
  email?: string;
  createdAt: string;
}

export type ReportStatusFilter = 'all' | 'reported' | 'acknowledged' | 'in-progress' | 'fixed';
