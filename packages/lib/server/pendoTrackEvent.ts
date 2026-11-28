import process from "node:process";
import logger from "@calcom/lib/logger";
import { safeStringify } from "@calcom/lib/safeStringify";

const log = logger.getSubLogger({ prefix: ["pendoTrackEvent"] });

const DEFAULT_PENDO_DATA_HOST = "data.pendo-security.pendo-dev.com";

type PendoPropertyValue = string | number | boolean | null;

type PendoServerTrackEvent = {
  event: string;
  visitorId: string | number | null | undefined;
  accountId?: string | number | null;
  properties?: Record<string, PendoPropertyValue>;
};

const toPendoId = (id: string | number | null | undefined): string =>
  id === null || id === undefined || id === "" ? "system" : String(id);

/**
 * Sends a server-side Track Event to Pendo.
 *
 * The request is not awaited so analytics latency or outages never slow down or fail the action being
 * tracked. Tracking is skipped when PENDO_TRACK_EVENT_SECRET isn't configured (e.g. local development).
 */
export function trackPendoServerEvent({
  event,
  visitorId,
  accountId,
  properties,
}: PendoServerTrackEvent): void {
  const integrationKey = process.env.PENDO_TRACK_EVENT_SECRET;
  if (!integrationKey) return;

  const dataHost = process.env.PENDO_DATA_HOST || DEFAULT_PENDO_DATA_HOST;

  try {
    fetch(`https://${dataHost}/data/track`, {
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
        properties: properties ?? {},
      }),
    })
      .then((response) => {
        if (!response.ok) {
          log.warn(`Pendo track request for "${event}" failed with status ${response.status}`);
        }
      })
      .catch((err) => {
        log.warn(`Pendo track request for "${event}" failed`, safeStringify(err));
      });
  } catch (err) {
    log.warn(`Unable to send Pendo track event "${event}"`, safeStringify(err));
  }
}
