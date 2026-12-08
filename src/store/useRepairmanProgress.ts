import { create } from 'zustand';

type RepairmanProgressState = {
  cleared: number[];
  /** Admin switch: ignore the clear chain and open every stage. Not persisted. */
  unlockAll: boolean;
  clearStage: (stageId: number) => void;
  toggleUnlockAll: () => void;
  resetProgress: () => void;
};

export const useRepairmanProgress = create<RepairmanProgressState>((set) => ({
  cleared: [],
  unlockAll: false,

  clearStage: (stageId) =>
    set((state) => (state.cleared.includes(stageId) ? state : { cleared: [...state.cleared, stageId] })),

  toggleUnlockAll: () => set((state) => ({ unlockAll: !state.unlockAll })),

  resetProgress: () => set({ cleared: [] })
}));

export function isStageUnlocked(stageId: number, cleared: number[], unlockAll = false): boolean {
  if (unlockAll || stageId === 1) {
    return true;
  }

  return cleared.includes(stageId - 1);
}
