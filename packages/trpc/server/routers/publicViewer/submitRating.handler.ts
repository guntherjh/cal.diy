import { trackPendoEvent } from "@calcom/lib/server/trackPendoEvent";
import { prisma } from "@calcom/prisma";
import type { TSubmitRatingInputSchema } from "./submitRating.schema";

type SubmitRatingOptions = {
  input: TSubmitRatingInputSchema;
};

export const submitRatingHandler = async ({ input }: SubmitRatingOptions) => {
  const { bookingUid, rating, comment } = input;
  const ratedBooking = await prisma.booking.update({
    where: {
      uid: bookingUid,
    },
    data: {
      rating: rating,
      ratingFeedback: comment,
    },
    select: {
      userId: true,
      eventTypeId: true,
    },
  });

  // Ratings come from anonymous attendees, so the event is attributed to the booking's host.
  await trackPendoEvent({
    event: "Meeting rated",
    visitorId: ratedBooking.userId,
    properties: {
      rating,
      has_comment: !!comment,
      event_type_id: ratedBooking.eventTypeId,
    },
  });
};

export default submitRatingHandler;
