import { handleMarkHostNoShow } from "@calcom/features/handleMarkNoShow";
import { trackPendoEvent } from "@calcom/lib/server/trackPendoEvent";
import { prisma } from "@calcom/prisma";
import type { TNoShowInputSchema } from "./markHostAsNoShow.schema";

type NoShowOptions = {
  input: TNoShowInputSchema;
};

// TODO: Track which attendee actually called this endpoint to mark host as no-show.
// Currently this is completely anonymous and public endpoint.
export const noShowHandler = async ({ input }: NoShowOptions) => {
  const { bookingUid, noShowHost } = input;

  const result = await handleMarkHostNoShow({
    bookingUid,
    noShowHost,
  });

  if (noShowHost) {
    // The reporting attendee is anonymous, so the event is attributed to the booking's host.
    const booking = await prisma.booking.findUnique({
      where: { uid: bookingUid },
      select: { userId: true, eventTypeId: true },
    });

    await trackPendoEvent({
      event: "Host no-show reported",
      visitorId: booking?.userId,
      properties: {
        event_type_id: booking?.eventTypeId ?? null,
      },
    });
  }

  return result;
};

export default noShowHandler;
