import { handleMarkHostNoShow } from "@calcom/features/handleMarkNoShow";
import { pendoTrack } from "@calcom/lib/server/pendoTrack";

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

  if (result.noShowHost) {
    // The endpoint is public and anonymous, so there is no visitor to attribute the event to
    await pendoTrack({
      event: "Host marked as no-show by attendee",
      visitorId: null,
      properties: {
        booking_uid: bookingUid,
      },
    });
  }

  return result;
};

export default noShowHandler;
