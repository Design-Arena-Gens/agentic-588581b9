"use client";
import { create } from "zustand";

export type GameState = {
  speed: number;
  altitude: number;
  headingDeg: number;
  ringsCleared: number;
  totalRings: number;
  setTelemetry: (t: { speed: number; altitude: number; headingDeg: number }) => void;
  setRings: (ringsCleared: number, totalRings: number) => void;
};

export const useGameStore = create<GameState>((set) => ({
  speed: 0,
  altitude: 0,
  headingDeg: 0,
  ringsCleared: 0,
  totalRings: 0,
  setTelemetry: (t) => set(() => ({ ...t })),
  setRings: (rc, tr) => set(() => ({ ringsCleared: rc, totalRings: tr }))
}));
