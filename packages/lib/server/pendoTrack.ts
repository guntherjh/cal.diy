import process from "node:process";

import { fetchWithTimeout } from "@calcom/lib/fetchWithTimeout";
import logger from "@calcom/lib/logger";
import { safeStringify } from "@calcom/lib/safeStringify";

const log = logger.getSubLogger({ prefix: ["pendoTrack"] });

const DEFAULT_PENDO_DATA_HOST = "data.pendo-security.pendo-dev.com";
// Tracking runs inline with user-facing requests, so a slow Pendo endpoint must not hold them up for long
const PENDO_TRACK_TIMEOUT_MS = 2000;

type PendoTrackId = string | number | null | undefined;

const toPendoId = (id: PendoTrackId): string | null => {
  if (id === null || id === undefined || id === "") return null;
  return String(id);
};

export type PendoTrackProperties = Record<string, string | number | boolean | null | undefined>;

export type PendoTrackEvent = {
  event: string;
  visitorId: PendoTrackId;
  accountId?: PendoTrackId;
  properties?: PendoTrackProperties;
};

/**
 * Sends a server-side Track Event to Pendo. It never throws, so callers can await it inline
 * without risking the business operation that has already succeeded.
 * Without PENDO_TRACK_EVENT_SECRET configured this is a no-op.
 */
export async function pendoTrack({
  event,
  visitorId,
  accountId,
  properties,
}: PendoTrackEvent): Promise<void> {
  const integrationKey = process.env.PENDO_TRACK_EVENT_SECRET;
  if (!integrationKey) return;

  const dataHost = process.env.PENDO_DATA_HOST || DEFAULT_PENDO_DATA_HOST;
  const resolvedVisitorId = toPendoId(visitorId) ?? "system";
  // Users outside an organization are treated as their own Pendo account
  const resolvedAccountId = toPendoId(accountId) ?? resolvedVisitorId;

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
          visitorId: resolvedVisitorId,
          accountId: resolvedAccountId,
          timestamp: Date.now(),
          properties: properties ?? {},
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
