import process from "node:process";

import logger from "../logger";
import { safeStringify } from "../safeStringify";

const log = logger.getSubLogger({ prefix: ["pendoTrack"] });

const DEFAULT_PENDO_DATA_HOST = "data.pendo-security.pendo-dev.com";
// Tracking must never hold up the request it describes for long.
const PENDO_TRACK_TIMEOUT_MS = 2000;

type PendoTrackPropertyValue = string | number | boolean | null | string[];

export type PendoServerTrackEvent = {
  event: string;
  visitorId: string | number;
  accountId?: string | number | null;
  properties?: Record<string, PendoTrackPropertyValue | undefined>;
};

/**
 * Sends a server-side Track Event to Pendo. Never throws, so callers can await it without
 * guarding the surrounding business logic.
 */
export async function trackPendoServerEvent({
  event,
  visitorId,
  accountId,
  properties,
}: PendoServerTrackEvent): Promise<void> {
  const integrationKey = process.env.PENDO_TRACK_EVENT_SECRET;
  // Instances that haven't configured Pendo skip tracking entirely.
  if (!integrationKey) return;

  const dataHost = process.env.PENDO_DATA_HOST || DEFAULT_PENDO_DATA_HOST;

  try {
    const response = await fetch(`https://${dataHost}/data/track`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-pendo-integration-key": integrationKey,
      },
      body: JSON.stringify({
        type: "track",
        event,
        visitorId: String(visitorId),
        // Users outside an organization are their own account in Pendo.
        accountId: String(accountId ?? visitorId),
        timestamp: Date.now(),
        properties: properties ?? {},
      }),
      signal: AbortSignal.timeout(PENDO_TRACK_TIMEOUT_MS),
    });

    if (!response.ok) {
      log.warn(`Pendo rejected track event "${event}" with status ${response.status}`);
    }
  } catch (error) {
    log.warn(`Failed to send Pendo track event "${event}"`, safeStringify(error));
  }
}
