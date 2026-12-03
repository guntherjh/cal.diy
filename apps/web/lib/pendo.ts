import type { RouterOutputs } from "@calcom/trpc/react";
import type { Session } from "next-auth";

type MeData = RouterOutputs["viewer"]["me"]["get"];

// Pages that carry a credential in the query string, so the SDK never records it.
const CREDENTIAL_QUERY_KEYS_BY_PATH: { pattern: RegExp; keys: string[] }[] = [
  { pattern: /^\/auth\/verify-email-change\/?$/, keys: ["token"] },
  { pattern: /^\/signup\/?$/, keys: ["token"] },
  { pattern: /^\/apps\/[^/]+\/setup\/?$/, keys: ["code"] },
];

// The password reset request ID in this path works as a reset credential.
const PASSWORD_RESET_PATH = /^(\/auth\/forgot-password\/)[^/]+/;

// A throwing transform makes the SDK fall back to the untransformed URL, so these never throw.
const PENDO_LOCATION_TRANSFORMS: PendoLocationTransform[] = [
  {
    attr: "search",
    action: "ExcludeKeys",
    data: (_search, url): string[] => {
      const pathname = typeof url?.pathname === "string" ? url.pathname : "";
      return CREDENTIAL_QUERY_KEYS_BY_PATH.find(({ pattern }) => pattern.test(pathname))?.keys ?? [];
    },
  },
  {
    attr: "pathname",
    action: "Replace",
    data: (pathname): string => String(pathname ?? "").replace(PASSWORD_RESET_PATH, "$1redacted"),
  },
];

let hasInitialized = false;
let isReady = false;
const readyCallbacks: (() => void)[] = [];

function markPendoReady(): void {
  isReady = true;
  for (const callback of readyCallbacks.splice(0)) {
    callback();
  }
}

const toIsoString = (value: Date | string | null | undefined): string | null =>
  value ? new Date(value).toISOString() : null;

function buildPendoAccount(
  organizationId: number | null | undefined,
  user: Session["user"],
  me: MeData | undefined
): PendoAccount | undefined {
  if (!organizationId) return undefined;

  const organization = me?.organization;
  return {
    id: String(organizationId),
    name: user.org?.name,
    slug: user.org?.slug,
    isOrganization: true,
    isPlatform: organization && "isPlatform" in organization ? Boolean(organization.isPlatform) : undefined,
  };
}

function initializePendo(): void {
  if (hasInitialized || !window.pendo) return;
  hasInitialized = true;
  window.pendo.initialize({
    visitor: { id: "" },
    location: { transforms: PENDO_LOCATION_TRANSFORMS },
    events: { ready: markPendoReady },
  });
}

function identifyPendoVisitor(user: Session["user"], me: MeData | undefined): void {
  if (!window.pendo) return;

  const organizationId = me ? me.organizationId : user.org?.id;
  const account = buildPendoAccount(organizationId, user, me);
  window.pendo.identify({
    visitor: {
      id: String(user.id),
      uuid: user.uuid,
      email: me?.email ?? user.email,
      full_name: me?.name ?? user.name,
      username: me?.username ?? user.username,
      role: user.role,
      organizationId,
      createdDate: toIsoString(me?.createdDate),
      trialEndsAt: toIsoString(me?.trialEndsAt),
      emailVerified: toIsoString(me?.emailVerified ?? user.emailVerified),
      completedOnboarding: me?.completedOnboarding ?? user.completedOnboarding,
      identityProvider: me?.identityProvider,
      twoFactorEnabled: me?.twoFactorEnabled,
      locale: me?.locale ?? user.locale,
      timeZone: me?.timeZone,
      timeFormat: me?.timeFormat,
      weekStart: me?.weekStart,
      appTheme: me?.appTheme,
      belongsToActiveTeam: user.belongsToActiveTeam,
    },
    ...(account ? { account } : {}),
  });
}

// clearSession isn't available until the agent script has loaded, so wait for the ready event.
function clearPendoSession(): void {
  const clear = (): void => window.pendo?.clearSession?.();
  if (isReady) {
    clear();
    return;
  }
  readyCallbacks.push(clear);
}

export { clearPendoSession, identifyPendoVisitor, initializePendo };
