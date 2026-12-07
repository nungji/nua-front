import { create } from 'zustand';

type RepairmanProgressState = {
  cleared: number[];
  clearStage: (stageId: number) => void;
  resetProgress: () => void;
};

export const useRepairmanProgress = create<RepairmanProgressState>((set) => ({
  cleared: [],

  clearStage: (stageId) =>
    set((state) => (state.cleared.includes(stageId) ? state : { cleared: [...state.cleared, stageId] })),

  resetProgress: () => set({ cleared: [] })
}));

export function isStageUnlocked(stageId: number, cleared: number[]): boolean {
  if (stageId === 1) {
    return true;
  }

  return cleared.includes(stageId - 1);
}
