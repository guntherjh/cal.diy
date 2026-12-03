import process from "node:process";
import { fetchWithTimeout } from "@calcom/lib/fetchWithTimeout";
import logger from "@calcom/lib/logger";
import { safeStringify } from "@calcom/lib/safeStringify";

const log = logger.getSubLogger({ prefix: ["trackPendoEvent"] });

const DEFAULT_PENDO_DATA_HOST = "data.pendo-security.pendo-dev.com";
// Tracking is awaited inline in request handlers, so a slow Pendo response must not hold them up for long.
const PENDO_TRACK_TIMEOUT_MS = 3000;
// Pendo requires a visitor and account on every event, and "system" marks events with no user or account context.
const FALLBACK_PENDO_ID = "system";

type PendoTrackPropertyValue = string | number | boolean | null | undefined;

function toPendoId(id: string | number | null | undefined): string {
  if (id === null || id === undefined || id === "") return FALLBACK_PENDO_ID;
  return String(id);
}

export type PendoTrackEventInput = {
  event: string;
  visitorId?: string | number | null;
  accountId?: string | number | null;
  properties?: Record<string, PendoTrackPropertyValue>;
};

/**
 * Sends a server-side Track Event to Pendo. It never throws, so a tracking failure can't break the
 * calling flow. Tracking is skipped when PENDO_TRACK_EVENT_SECRET isn't configured.
 */
export async function trackPendoEvent({
  event,
  visitorId,
  accountId,
  properties = {},
}: PendoTrackEventInput): Promise<void> {
  const integrationKey = process.env.PENDO_TRACK_EVENT_SECRET;
  if (!integrationKey) return;

  const dataHost = process.env.PENDO_DATA_HOST || DEFAULT_PENDO_DATA_HOST;

  try {
    const response = await fetchWithTimeout(
      `https://${dataHost}/data/track`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-pendo-integration-key": integrationKey,
        },
        body: JSON.stringify({
          type: "track",
          event,
          visitorId: toPendoId(visitorId),
          accountId: toPendoId(accountId),
          timestamp: Date.now(),
          properties,
        }),
      },
      PENDO_TRACK_TIMEOUT_MS
    );

    if (!response.ok) {
      log.warn(`Pendo track request for "${event}" failed with status ${response.status}`);
    }
  } catch (error) {
    log.warn(`Pendo track request for "${event}" failed`, safeStringify(error));
  }
}
