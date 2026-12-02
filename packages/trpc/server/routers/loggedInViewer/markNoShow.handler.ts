import type { Session } from "next-auth";

import { handleMarkAttendeesAndHostNoShow } from "@calcom/features/handleMarkNoShow";
import { pendoTrack } from "@calcom/lib/server/pendoTrack";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";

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

  // The same endpoint also clears no-show flags, which isn't a no-show being recorded
  const markedAttendeeCount = result.attendees.filter((attendee) => attendee.noShow).length;
  if (markedAttendeeCount > 0) {
    await pendoTrack({
      event: "Attendee marked as no-show",
      visitorId: ctx.user.id,
      accountId: ctx.user.organizationId,
      properties: {
        booking_uid: bookingUid,
        marked_attendee_count: markedAttendeeCount,
      },
    });
  }

  return result;
};
