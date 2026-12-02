"use client";

import type { RouterOutputs } from "@calcom/trpc/react";
import { trpc } from "@calcom/trpc/react";
import type { Session } from "next-auth";
import { useSession } from "next-auth/react";
import { useEffect } from "react";

type Me = RouterOutputs["viewer"]["me"]["get"];

// Most signOut() calls redirect with a full page load, so sign-out is detected on the next load
// (status "unauthenticated" after an identified session) rather than at each of the call sites.
const IDENTIFIED_STORAGE_KEY = "calcom-pendo-identified";
const AGENT_READY_POLL_INTERVAL_MS = 250;
const AGENT_READY_MAX_POLLS = 40;

function hasIdentifiedFlag(): boolean {
  try {
    return window.localStorage.getItem(IDENTIFIED_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

function setIdentifiedFlag(identified: boolean): void {
  try {
    if (identified) {
      window.localStorage.setItem(IDENTIFIED_STORAGE_KEY, "1");
      return;
    }
    window.localStorage.removeItem(IDENTIFIED_STORAGE_KEY);
  } catch {
    // Storage can be unavailable, for example in third-party embed iframes.
  }
}

function toIsoString(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

// Platform-managed organizations come back from viewer.me.get without metadata, so check before reading it.
function getOrganizationDetails(me: Me | undefined): { isPlatform: boolean | null; orgSeats: number | null } {
  const organization = me?.organization;
  if (!organization) return { isPlatform: null, orgSeats: null };

  return {
    isPlatform: "isPlatform" in organization ? (organization.isPlatform ?? null) : null,
    orgSeats: "metadata" in organization ? (organization.metadata?.orgSeats ?? null) : null,
  };
}

function buildPendoIdentity(user: Session["user"], me: Me | undefined): PendoIdentity {
  const org = user.org;
  const visitor: PendoIdentity["visitor"] = {
    id: user.id,
    email: user.email ?? null,
    full_name: user.name ?? null,
    uuid: user.uuid,
    username: user.username ?? null,
    role: user.role ?? null,
    organizationId: org?.id ?? null,
    orgRole: org?.role ?? null,
    createdDate: toIsoString(me?.createdDate),
    trialEndsAt: toIsoString(me?.trialEndsAt),
    emailVerified: toIsoString(me?.emailVerified ?? user.emailVerified),
    completedOnboarding: me?.completedOnboarding ?? user.completedOnboarding ?? null,
    identityProvider: me?.identityProvider ?? null,
    twoFactorEnabled: me?.twoFactorEnabled ?? null,
    locale: me?.locale ?? user.locale ?? null,
    timeZone: me?.timeZone ?? null,
    timeFormat: me?.timeFormat ?? null,
    weekStart: me?.weekStart ?? null,
    appTheme: me?.appTheme ?? null,
  };

  if (!org) return { visitor };

  const { isPlatform, orgSeats } = getOrganizationDetails(me);

  return {
    visitor,
    account: {
      id: org.id,
      name: org.name ?? null,
      slug: org.slug,
      isOrganization: true,
      isPlatform,
      orgSeats,
    },
  };
}

export function PendoIdentify(): null {
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated";
  const { data: me, isPending: isMePending } = trpc.viewer.me.get.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (status !== "unauthenticated" || !hasIdentifiedFlag()) return;

    // clearSession is not stubbed by the install snippet, so wait until the agent has loaded.
    let polls = 0;
    const intervalId = window.setInterval(() => {
      polls += 1;
      if (typeof pendo !== "undefined" && pendo.clearSession && pendo.isReady?.()) {
        pendo.clearSession();
        setIdentifiedFlag(false);
        window.clearInterval(intervalId);
        return;
      }
      if (polls >= AGENT_READY_MAX_POLLS) window.clearInterval(intervalId);
    }, AGENT_READY_POLL_INTERVAL_MS);

    return (): void => window.clearInterval(intervalId);
  }, [status]);

  useEffect(() => {
    if (!isAuthenticated || !session?.user || isMePending) return;
    if (typeof pendo === "undefined") return;

    pendo.identify(buildPendoIdentity(session.user, me));
    setIdentifiedFlag(true);
  }, [isAuthenticated, isMePending, session, me]);

  return null;
}
