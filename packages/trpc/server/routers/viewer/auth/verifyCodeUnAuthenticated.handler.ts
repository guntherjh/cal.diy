import { verifyCodeUnAuthenticated } from "@calcom/features/auth/lib/verifyCodeUnAuthenticated";
import { pendoTrack } from "@calcom/lib/server/pendoTrack";
import type { ZVerifyCodeInputSchema } from "@calcom/prisma/zod-utils";

import { TRPCError } from "@trpc/server";

type VerifyTokenOptions = {
  input: ZVerifyCodeInputSchema;
};

export const verifyCodeUnAuthenticatedHandler = async ({ input }: VerifyTokenOptions) => {
  const { email, code } = input;
  let isVerified: boolean;
  try {
    isVerified = await verifyCodeUnAuthenticated(email, code);
  } catch (error) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "invalid_code" });
  }

  // Bookers verify before they have an account, so there is no visitor to attribute the event to
  await pendoTrack({
    event: "Booker email verified",
    visitorId: null,
  });

  return isVerified;
};
