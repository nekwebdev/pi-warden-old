export interface RenderScheduler {
  schedule(delayMs?: number): void;
  cancel(): void;
}

export function createRenderScheduler(render: () => void, defaultDelayMs: number): RenderScheduler {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pendingDelayMs: number | null = null;
  let generation = 0;

  function scheduleTimer(delayMs: number) {
    const timerGeneration = generation;
    pendingDelayMs = delayMs;
    timer = setTimeout(() => {
      if (timerGeneration !== generation) return;
      timer = null;
      pendingDelayMs = null;
      render();
    }, delayMs);
  }

  return {
    schedule(delayMs = defaultDelayMs) {
      if (timer) {
        if (pendingDelayMs !== null && delayMs >= pendingDelayMs) return;
        clearTimeout(timer);
        generation += 1;
      }

      scheduleTimer(delayMs);
    },
    cancel() {
      if (!timer) return;
      clearTimeout(timer);
      timer = null;
      pendingDelayMs = null;
      generation += 1;
    },
  };
}
