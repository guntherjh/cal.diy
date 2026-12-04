import type { Session } from "next-auth";
import type { getPendoUserMetadata } from "./actions";

type PendoUserMetadata = Awaited<ReturnType<typeof getPendoUserMetadata>>;

let isInitialized = false;
let isAgentReady = false;
let hasPendingClearSession = false;

const toIsoString = (value: Date | string | null | undefined): string | null => {
  if (!value) return null;
  return new Date(value).toISOString();
};

// Transforms run on every URL the SDK records, so each key is gated on the page that carries it.
const QUERY_CREDENTIALS_BY_PATH: { pattern: RegExp; keys: string[] }[] = [
  { pattern: /^\/signup\/?$/, keys: ["token"] },
  { pattern: /^\/auth\/verify-email-change\/?$/, keys: ["token"] },
  { pattern: /^\/auth\/oauth2\/authorize\/?$/, keys: ["state"] },
  { pattern: /^\/apps\/[^/]+\/setup\/?$/, keys: ["code"] },
];

const PASSWORD_RESET_PATH = /^\/auth\/forgot-password\/[^/]+/;

const locationTransforms: PendoLocationTransform[] = [
  {
    attr: "search",
    action: "ExcludeKeys",
    data: (_search, url): string[] => {
      const pathname = String(url?.pathname ?? "");
      const match = QUERY_CREDENTIALS_BY_PATH.find(({ pattern }) => pattern.test(pathname));
      if (!match) return [];
      return match.keys;
    },
  },
  {
    attr: "pathname",
    action: "Replace",
    data: (pathname): string => {
      const value = String(pathname ?? "");
      if (!PASSWORD_RESET_PATH.test(value)) return value;
      return value.replace(PASSWORD_RESET_PATH, "/auth/forgot-password/redacted");
    },
  },
];

export function initializePendo(): void {
  if (isInitialized || !window.pendo) return;
  isInitialized = true;

  window.pendo.initialize({
    visitor: { id: "" },
    location: { transforms: locationTransforms },
    events: {
      ready: (): void => {
        isAgentReady = true;
        if (!hasPendingClearSession) return;
        hasPendingClearSession = false;
        window.pendo?.clearSession?.();
      },
    },
  });
}

export function clearPendoSession(): void {
  if (!window.pendo) return;
  if (!isAgentReady) {
    hasPendingClearSession = true;
    return;
  }
  window.pendo.clearSession?.();
}

export function identifyPendoVisitor(sessionUser: Session["user"], metadata: PendoUserMetadata): void {
  if (!window.pendo) return;

  const user = metadata?.user;
  const organization = metadata?.organization;
  const billing = organization?.organizationBilling;
  const settings = organization?.organizationSettings;
  const org = sessionUser.org;

  window.pendo.identify({
    visitor: {
      id: sessionUser.id,
      uuid: sessionUser.uuid,
      email: sessionUser.email,
      full_name: sessionUser.name,
      username: sessionUser.username,
      role: sessionUser.role,
      organizationId: user?.organizationId,
      orgRole: org?.role,
      createdDate: toIsoString(user?.createdDate),
      lastActiveAt: toIsoString(user?.lastActiveAt),
      trialEndsAt: toIsoString(user?.trialEndsAt),
      emailVerified: toIsoString(user?.emailVerified ?? sessionUser.emailVerified),
      completedOnboarding: sessionUser.completedOnboarding,
      identityProvider: user?.identityProvider,
      twoFactorEnabled: user?.twoFactorEnabled,
      locale: sessionUser.locale,
      timeZone: user?.timeZone,
      weekStart: user?.weekStart,
      timeFormat: user?.timeFormat,
      appTheme: user?.appTheme,
      hideBranding: user?.hideBranding,
      verified: user?.verified,
      locked: user?.locked,
      isPlatformManaged: user?.isPlatformManaged,
      creationSource: user?.creationSource,
      belongsToActiveTeam: sessionUser.belongsToActiveTeam,
      allowDynamicBooking: user?.allowDynamicBooking,
      receiveMonthlyDigestEmail: user?.receiveMonthlyDigestEmail,
    },
    ...(org && {
      account: {
        id: org.id,
        name: org.name ?? organization?.name,
        slug: org.slug,
        createdAt: toIsoString(organization?.createdAt),
        isOrganization: organization?.isOrganization,
        isPlatform: organization?.isPlatform,
        isPrivate: organization?.isPrivate,
        pendingPayment: organization?.pendingPayment,
        timeZone: organization?.timeZone,
        planName: billing?.planName,
        status: billing?.status,
        billingPeriod: billing?.billingPeriod,
        billingMode: billing?.billingMode,
        paidSeats: billing?.paidSeats,
        subscriptionStart: toIsoString(billing?.subscriptionStart),
        subscriptionTrialEnd: toIsoString(billing?.subscriptionTrialEnd),
        subscriptionEnd: toIsoString(billing?.subscriptionEnd),
        isOrganizationVerified: settings?.isOrganizationVerified,
        isAdminReviewed: settings?.isAdminReviewed,
        isAdminAPIEnabled: settings?.isAdminAPIEnabled,
      },
    }),
  });
}
