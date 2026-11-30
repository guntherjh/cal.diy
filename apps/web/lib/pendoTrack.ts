type PendoTrackPropertyValue = string | number | boolean | null;

type PendoAgent = {
  track: (event: string, properties?: Record<string, PendoTrackPropertyValue>) => void;
};

declare global {
  interface Window {
    pendo?: PendoAgent;
  }
}

/**
 * Sends a client-side Track Event through the Pendo agent. The agent attaches the visitor and
 * account itself, and pages without the agent loaded skip tracking.
 */
export function trackPendoEvent(event: string, properties?: Record<string, PendoTrackPropertyValue>): void {
  if (typeof window === "undefined") return;

  try {
    window.pendo?.track(event, properties);
  } catch (error) {
    console.error(`Failed to send Pendo track event "${event}"`, error);
  }
}
