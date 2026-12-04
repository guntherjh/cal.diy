type PendoTrackProperties = Record<string, string | number | boolean | null | undefined>;

type PendoAgent = {
  track: (event: string, properties?: PendoTrackProperties) => void;
};

declare global {
  interface Window {
    pendo?: PendoAgent;
  }
}

/**
 * Sends a client-side Track Event through the Pendo agent. It is a no-op when the agent isn't loaded,
 * and it never throws so analytics can't break the surrounding UI flow.
 */
export function trackPendoEvent(event: string, properties?: PendoTrackProperties): void {
  if (typeof window === "undefined") return;
  try {
    window.pendo?.track(event, properties);
  } catch (error) {
    console.warn(`Pendo track for "${event}" failed`, error);
  }
}
