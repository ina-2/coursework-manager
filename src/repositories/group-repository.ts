import type { GroupTask, StudyGroup } from "@/types/coursework";

const STORAGE_KEY = "campus-flow-groups-v1";

export type GroupState = { groups: StudyGroup[]; tasks: GroupTask[] };

export const groupRepository = {
  load(fallback: GroupState): GroupState {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      return value ? (JSON.parse(value) as GroupState) : fallback;
    } catch {
      return fallback;
    }
  },
  save(state: GroupState) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  },
};
