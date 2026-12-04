import { trackPendoServerEvent } from "@calcom/lib/server/pendoTrackEvent";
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
      id: true,
      userId: true,
    },
  });

  // Attendees submitting feedback are usually signed out, so the event is attributed to the organizer.
  trackPendoServerEvent({
    event: "Meeting feedback submitted",
    visitorId: ratedBooking.userId,
    properties: {
      booking_id: ratedBooking.id,
      rating,
      has_comment: !!comment,
    },
  });
};

export default submitRatingHandler;
