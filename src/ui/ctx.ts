import type { MotePose, ObjectDef, SfxName } from '../core/types';
import type { Coach } from './coach';

export interface UIDeps {
  getObject: (id: string) => ObjectDef;
  moteDataUrl: (pose: MotePose, size?: number, frame?: number) => string;
  sfx: (name: SfxName) => void;
}

export interface Ctx {
  deps: UIDeps;
  root: HTMLElement;
  main: HTMLElement;
  overlay: HTMLElement;      // coach-marks, edge zones
  coach: Coach;
  toast(text: string, ms?: number): void;
  setNightLabel(label: string | null): void;
  /** Replace the main screen with new content (fade/slide in). */
  mount(screen: string, content: HTMLElement): void;
  openRules(): void;
  sfx(name: SfxName): void;
  mote(pose: MotePose, size: number, cls?: string): HTMLImageElement;
}
