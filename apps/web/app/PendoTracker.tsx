"use client";

import { trpc } from "@calcom/trpc/react";
import { identifyPendoVisitor, initializePendo } from "@lib/pendo";
import { useSession } from "next-auth/react";
import { useEffect } from "react";

export function PendoTracker(): null {
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated";
  const { data: me, isPending } = trpc.viewer.me.get.useQuery(undefined, { enabled: isAuthenticated });

  useEffect(() => {
    initializePendo();
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !session?.user || isPending) return;
    identifyPendoVisitor(session.user, me);
  }, [isAuthenticated, session?.user, me, isPending]);

  return null;
}
