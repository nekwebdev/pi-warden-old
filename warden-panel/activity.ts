export type WorkingMessageSetter = (message?: string) => void;

export interface TrackedWorkingMessageSetter {
  set(message?: string): void;
  get(): string | undefined;
}

export function createTrackedWorkingMessageSetter(setWorkingMessage: WorkingMessageSetter): TrackedWorkingMessageSetter {
  let currentActivity: string | undefined;

  return {
    set(message?: string): void {
      const normalized = typeof message === "string" && message.trim() ? message : undefined;
      currentActivity = normalized;
      setWorkingMessage(message);
    },
    get(): string | undefined {
      return currentActivity;
    },
  };
}
