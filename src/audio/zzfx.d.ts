// Minimal typings for the `zzfx` package (it ships plain JS without types).
declare module 'zzfx' {
  export type ZzfxParams = Array<number | undefined>;
  export function zzfx(...params: ZzfxParams): AudioBufferSourceNode;
  export const ZZFX: {
    volume: number;
    sampleRate: number;
    audioContext: AudioContext;
    play(...params: ZzfxParams): AudioBufferSourceNode;
    buildSamples(...params: ZzfxParams): number[];
    playSamples(
      channels: number[][],
      volumeScale?: number,
      rate?: number,
      pan?: number,
      loop?: boolean,
    ): AudioBufferSourceNode;
  };
}
