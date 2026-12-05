export interface TitleTicker {
  /** Static title (stops any running play()). */
  set(text: string): void;
  /** Calls frame(Date.now()) now and then every everyMs (default 1000). Content must depend on time, not tick count. */
  play(frame: (now: number) => string, everyMs?: number): void;
  /** Stop ticking, keep the current title. */
  stop(): void;
  /** Stop and put the base title back. */
  restore(): void;
}

/**
 * Throttling-safe tab title driver: keeps no per-tick state, so a throttled background
 * tab (1 tick/min) still shows the right text for "now". Only writes document.title on change.
 */
export function createTitleTicker(base: string = document.title || 'Tabbed'): TitleTicker {
  let timer: ReturnType<typeof setInterval> | null = null;

  const write = (text: string) => {
    if (document.title !== text) document.title = text;
  };
  const stop = () => {
    if (timer !== null) clearInterval(timer);
    timer = null;
  };

  return {
    set(text) {
      stop();
      write(text);
    },
    play(frame, everyMs = 1000) {
      stop();
      const tick = () => write(frame(Date.now()));
      tick();
      timer = setInterval(tick, Math.max(16, everyMs));
    },
    stop,
    restore() {
      stop();
      write(base);
    },
  };
}
