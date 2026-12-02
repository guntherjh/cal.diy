import { DEFAULT_WEBHOOK_VERSION } from "@calcom/features/webhooks/lib/interface/IWebhookRepository";
import type { EventPayloadType } from "@calcom/features/webhooks/lib/sendPayload";
import sendPayload from "@calcom/features/webhooks/lib/sendPayload";
import { pendoTrack } from "@calcom/lib/server/pendoTrack";
import { validateUrlForSSRFSync } from "@calcom/lib/ssrfProtection";
import { getTranslation } from "@calcom/i18n/server";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";

import type { TTestTriggerInputSchema } from "./testTrigger.schema";

type TestTriggerOptions = {
  ctx: {
    user?: Pick<NonNullable<TrpcSessionUser>, "id" | "organizationId">;
  };
  input: TTestTriggerInputSchema;
};

export const testTriggerHandler = async ({ ctx, input }: TestTriggerOptions) => {
  const { url, type, payloadTemplate = null, secret = null } = input;

  // SSRF validation for webhook URL
  const validation = validateUrlForSSRFSync(url);
  if (!validation.isValid) {
    return {
      ok: false,
      status: 400,
      message: `Webhook URL is not allowed: ${validation.error}`,
    };
  }

  const translation = await getTranslation("en", "common");
  const language = {
    locale: "en",
    translate: translation,
  };

  const data: EventPayloadType = {
    type: "Test",
    title: "Test trigger event",
    description: "",
    startTime: new Date().toISOString(),
    endTime: new Date().toISOString(),
    attendees: [
      {
        email: "jdoe@example.com",
        name: "John Doe",
        timeZone: "Europe/London",
        language,
      },
    ],
    organizer: {
      name: "Cal",
      email: "no-reply@cal.com",
      timeZone: "Europe/London",
      language,
    },
  };

  try {
    const webhook = { subscriberUrl: url, appId: null, payloadTemplate, version: DEFAULT_WEBHOOK_VERSION };
    const result = await sendPayload(secret, type, new Date().toISOString(), webhook, data);

    if (result.ok) {
      await pendoTrack({
        event: "Webhook test ping delivered",
        visitorId: ctx.user?.id,
        accountId: ctx.user?.organizationId,
        properties: {
          response_status: result.status,
          has_payload_template: !!payloadTemplate,
          has_secret: !!secret,
        },
      });
    }

    return result;
  } catch {
    return {
      ok: false,
      status: 500,
    };
  }
};
