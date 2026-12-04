type PendoPropertyValue = string | number | boolean | null;

declare global {
  interface Window {
    pendo?: {
      track: (event: string, properties?: Record<string, PendoPropertyValue>) => void;
    };
  }
}

/**
 * Sends a client-side Track Event through the Pendo agent. The agent attaches the visitor and account,
 * so they must not be passed as properties. Does nothing when the agent isn't loaded.
 */
export function trackPendoClientEvent(event: string, properties?: Record<string, PendoPropertyValue>): void {
  if (typeof window === "undefined") return;
  try {
    window.pendo?.track(event, properties);
  } catch (err) {
    console.warn(`Unable to send Pendo track event "${event}"`, err);
  }
}
