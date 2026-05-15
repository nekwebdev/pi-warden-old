export type WorkingMessageSetter = (message?: string) => void;

export interface TrackedWorkingMessageSetter {
  set(message?: string): void;
  get(): string | undefined;
}

export interface TrackedWorkingMessageOptions {
  forward?: boolean | (() => boolean);
}

export function createTrackedWorkingMessageSetter(
  setWorkingMessage: WorkingMessageSetter,
  options: TrackedWorkingMessageOptions = {},
): TrackedWorkingMessageSetter {
  let currentActivity: string | undefined;

  function shouldForward(): boolean {
    if (typeof options.forward === "function") return options.forward();
    return options.forward !== false;
  }

  return {
    set(message?: string): void {
      const normalized = typeof message === "string" && message.trim() ? message : undefined;
      currentActivity = normalized;
      setWorkingMessage(shouldForward() ? message : undefined);
    },
    get(): string | undefined {
      return currentActivity;
    },
  };
}
