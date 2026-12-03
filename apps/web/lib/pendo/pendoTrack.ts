type PendoTrackProperties = Record<string, string | number | boolean | null | undefined>;

type PendoAgent = {
  track: (eventName: string, properties?: PendoTrackProperties) => void;
};

/**
 * Sends a client-side Track Event through the Pendo agent. The agent attaches the visitor and account,
 * so they aren't passed here. Tracking is skipped when the agent isn't loaded on the page.
 */
export function pendoTrack(eventName: string, properties?: PendoTrackProperties): void {
  if (typeof window === "undefined") return;

  const pendo = (window as Window & { pendo?: PendoAgent }).pendo;
  if (typeof pendo?.track !== "function") return;

  try {
    pendo.track(eventName, properties);
  } catch (error) {
    console.error(`Pendo track call for "${eventName}" failed`, error);
  }
}
