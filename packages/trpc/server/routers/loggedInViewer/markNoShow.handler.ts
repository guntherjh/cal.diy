import { handleMarkAttendeesAndHostNoShow } from "@calcom/features/handleMarkNoShow";
import { trackPendoEvent } from "@calcom/lib/server/trackPendoEvent";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";
import type { Session } from "next-auth";
import type { TNoShowInputSchema } from "./markNoShow.schema";

type NoShowOptions = {
  input: TNoShowInputSchema;
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    session: Session;
  };
};

export const markNoShow = async ({ ctx, input }: NoShowOptions) => {
  const { bookingUid, attendees, noShowHost } = input;

  const result = await handleMarkAttendeesAndHostNoShow({
    bookingUid,
    attendees,
    noShowHost,
    userId: ctx.user.id,
    locale: ctx.user.locale,
  });

  if (attendees && attendees.length > 0) {
    await trackPendoEvent({
      event: "No-show recorded",
      visitorId: ctx.user.id,
      accountId: ctx.user.organizationId,
      properties: {
        attendees_count: attendees.length,
        marked_no_show_count: attendees.filter((attendee) => attendee.noShow).length,
      },
    });
  }

  return result;
};
