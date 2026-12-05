import type { SaveData } from './types';

const KEY = 'tabbed:save';

export function defaultSave(): SaveData {
  return {
    version: 1,
    nightIndex: 0,
    trust: 0,
    best: {},
    seenTips: [],
    tutorialDone: false,
    sound: true,
    room: null,
    pending: null,
  };
}

export function loadSave(storage: Storage = localStorage): SaveData {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return defaultSave();
    const data = JSON.parse(raw) as Partial<SaveData>;
    if (data.version !== 1) return defaultSave();
    return { ...defaultSave(), ...data } as SaveData;
  } catch {
    return defaultSave();
  }
}

export function writeSave(data: SaveData, storage: Storage = localStorage): void {
  try {
    storage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full / private mode: game still playable for the session */
  }
}

export function resetSave(storage: Storage = localStorage): void {
  storage.removeItem(KEY);
}
