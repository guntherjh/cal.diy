"use client";

import { trpc } from "@calcom/trpc/react";
import { useSession } from "next-auth/react";
import { useEffect } from "react";

const toIsoString = (value: Date | string | null | undefined): string | null => {
  if (!value) return null;
  return new Date(value).toISOString();
};

export function PendoIdentify(): null {
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated";
  // Gated on the session so public booking pages and embeds don't fire an unauthorized "me" request.
  const { data: me } = trpc.viewer.me.get.useQuery(undefined, { enabled: isAuthenticated });
  const uuid = session?.user.uuid ?? null;
  const role = session?.user.role ?? null;

  useEffect(() => {
    if (!isAuthenticated || !me) return;

    window.pendo?.identify({
      visitor: {
        id: me.id,
        email: me.email,
        full_name: me.name,
        uuid,
        username: me.username,
        role,
        createdDate: toIsoString(me.createdDate),
        emailVerified: toIsoString(me.emailVerified),
        lastActiveAt: toIsoString(me.lastActiveAt),
        trialEndsAt: toIsoString(me.trialEndsAt),
        completedOnboarding: me.completedOnboarding,
        locale: me.locale,
        timeZone: me.timeZone,
        timeFormat: me.timeFormat,
        weekStart: me.weekStart,
        identityProvider: me.identityProvider,
        twoFactorEnabled: me.twoFactorEnabled,
        theme: me.theme,
        appTheme: me.appTheme,
        hideBranding: me.hideBranding,
        allowDynamicBooking: me.allowDynamicBooking,
        allowSEOIndexing: me.allowSEOIndexing,
        receiveMonthlyDigestEmail: me.receiveMonthlyDigestEmail,
        requiresBookerEmailVerification: me.requiresBookerEmailVerification,
        verified: me.verified,
        locked: me.locked,
        isPlatformManaged: me.isPlatformManaged,
        creationSource: me.creationSource,
        isPremium: me.isPremium ?? false,
      },
    });
  }, [isAuthenticated, me, uuid, role]);

  return null;
}
