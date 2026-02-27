import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { Pothole, CityRanking, User } from '../types';
import { mockPotholes, mockCityRankings } from '../data/mockData';
import * as api from '../api/client';

type Mode = 'mock' | 'api';

interface AppState {
  user: User | null;
  potholes: Pothole[];
  cityRankings: CityRanking[];
  useApi: boolean;
}

interface AppContextValue extends AppState {
  setUser: (u: User | null) => void;
  addPothole: (p: Pothole) => void;
  updatePothole: (id: string, updates: Partial<Pothole>) => void;
  setCityRankings: (r: CityRanking[]) => void;
  refreshPotholes: () => Promise<void>;
  refreshCityRankings: () => Promise<void>;
  submitPothole: (payload: api.SubmitPotholePayload) => Promise<api.SubmitPotholeResponse>;
  checkNearby: (lat: number, lng: number) => Promise<api.NearbyPothole[]>;
}

const defaultUser: User = {
  id: 'user-' + Date.now(),
  displayName: 'Citizen',
  createdAt: new Date().toISOString(),
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(defaultUser);
  const [potholes, setPotholes] = useState<Pothole[]>(mockPotholes);
  const [cityRankings, setCityRankingsState] = useState<CityRanking[]>(mockCityRankings);
  const [useApi] = useState<boolean>(!!(process.env.EXPO_PUBLIC_USE_API === 'true')); // Set EXPO_PUBLIC_USE_API=true and EXPO_PUBLIC_API_URL when backend is running

  const addPothole = useCallback((p: Pothole) => {
    setPotholes((prev) => [p, ...prev]);
  }, []);

  const updatePothole = useCallback((id: string, updates: Partial<Pothole>) => {
    setPotholes((prev) =>
      prev.map((x) => (x.id === id ? { ...x, ...updates } : x))
    );
  }, []);

  const refreshPotholes = useCallback(async () => {
    if (useApi && user) {
      try {
        const list = await api.getMyPotholes(user.id);
        if (list.length) setPotholes(list);
      } catch (_) {}
      return;
    }
    setPotholes(mockPotholes);
  }, [useApi, user]);

  const refreshCityRankings = useCallback(async () => {
    if (useApi) {
      try {
        const list = await api.getCityRankings();
        if (list.length) setCityRankingsState(list);
      } catch (_) {}
      return;
    }
    setCityRankingsState(mockCityRankings);
  }, [useApi]);

  const checkNearby = useCallback(
    async (lat: number, lng: number): Promise<api.NearbyPothole[]> => {
      if (!useApi) {
        // Mock: check mockPotholes by simple distance (approx)
        const R = 6371e3; // metres
        const toRad = (n: number) => (n * Math.PI) / 180;
        const nearby = mockPotholes
          .map((p) => {
            const φ1 = toRad(lat);
            const φ2 = toRad(p.latitude);
            const Δφ = toRad(p.latitude - lat);
            const Δλ = toRad(p.longitude - lng);
            const a =
              Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            const d = R * c;
            return { ...p, distanceMeters: d };
          })
          .filter((p) => p.distanceMeters <= 50)
          .map((p) => ({
            id: p.id,
            location: p.location,
            pincode: p.pincode,
            status: p.status,
            complaintNumber: p.complaintNumber,
            distanceMeters: Math.round(p.distanceMeters),
          }));
        return nearby;
      }
      return api.checkNearbyPotholes(lat, lng, 50);
    },
    [useApi]
  );

  const submitPothole = useCallback(
    async (payload: api.SubmitPotholePayload): Promise<api.SubmitPotholeResponse> => {
      if (useApi) {
        const res = await api.submitPothole(payload);
        if (res.pothole) addPothole(res.pothole as Pothole);
        return res;
      }
      // Mock: create new pothole and add to list
      const id = 'mock-' + Date.now();
      const complaintNumber = `BBMP-2026-${String(Math.floor(10000 + Math.random() * 90000))}`;
      const reportedDate = new Date().toISOString().slice(0, 10);
      const pothole: Pothole = {
        id,
        location: payload.location,
        latitude: payload.latitude,
        longitude: payload.longitude,
        pincode: payload.pincode,
        severity: payload.severity,
        status: 'reported',
        reportedDate,
        complaintNumber,
        userId: user?.id,
      };
      addPothole(pothole);
      return {
        pothole: {
          id: pothole.id,
          location: pothole.location,
          pincode: pothole.pincode,
          severity: pothole.severity,
          status: pothole.status,
          reportedDate: pothole.reportedDate,
          complaintNumber: pothole.complaintNumber!,
        },
      };
    },
    [useApi, user, addPothole]
  );

  useEffect(() => {
    refreshPotholes();
    refreshCityRankings();
  }, []);

  const value: AppContextValue = {
    user,
    potholes,
    cityRankings,
    useApi,
    setUser: setUserState,
    addPothole,
    updatePothole,
    setCityRankings: setCityRankingsState,
    refreshPotholes,
    refreshCityRankings,
    submitPothole,
    checkNearby,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
