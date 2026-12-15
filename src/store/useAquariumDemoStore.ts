import { create } from 'zustand';
import type { AquariumRun } from './useAquariumStore';

// Temporary presentation mode. Keep all demo runs out of real progress and reports.
// Disable the checkbox (or reload the app) to discard the demo session.
export const useAquariumDemoStore = create<{
  enabled: boolean;
  runs: Record<number, AquariumRun>;
  setEnabled: (enabled: boolean) => void;
  saveRun: (stage: number, run: AquariumRun) => void;
}>((set) => ({
  enabled: false,
  runs: {},
  setEnabled: enabled => set({ enabled, runs: {} }),
  saveRun: (stage, run) => set(state => ({ runs: { ...state.runs, [stage]: run } })),
}));
