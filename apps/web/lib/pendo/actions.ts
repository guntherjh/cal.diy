"use server";

import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import prisma from "@calcom/prisma";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import { cookies, headers } from "next/headers";

export async function getPendoUserMetadata() {
  const session = await getServerSession({ req: buildLegacyRequest(await headers(), await cookies()) });
  if (!session) return null;

  const orgId = session.user.org?.id;

  const [user, organization] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        organizationId: true,
        createdDate: true,
        lastActiveAt: true,
        trialEndsAt: true,
        emailVerified: true,
        identityProvider: true,
        twoFactorEnabled: true,
        timeZone: true,
        weekStart: true,
        timeFormat: true,
        appTheme: true,
        hideBranding: true,
        verified: true,
        locked: true,
        isPlatformManaged: true,
        creationSource: true,
        allowDynamicBooking: true,
        receiveMonthlyDigestEmail: true,
      },
    }),
    orgId
      ? prisma.team.findUnique({
          where: { id: orgId },
          select: {
            name: true,
            createdAt: true,
            isOrganization: true,
            isPlatform: true,
            isPrivate: true,
            pendingPayment: true,
            timeZone: true,
            organizationBilling: {
              select: {
                planName: true,
                status: true,
                billingPeriod: true,
                billingMode: true,
                paidSeats: true,
                subscriptionStart: true,
                subscriptionTrialEnd: true,
                subscriptionEnd: true,
              },
            },
            organizationSettings: {
              select: {
                isOrganizationVerified: true,
                isAdminReviewed: true,
                isAdminAPIEnabled: true,
              },
            },
          },
        })
      : null,
  ]);

  return { user, organization };
}
