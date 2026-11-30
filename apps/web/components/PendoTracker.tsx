"use client";

import { getPendoUserMetadata } from "@lib/pendo/actions";
import { clearPendoSession, identifyPendoVisitor, initializePendo } from "@lib/pendo/client";
import { useSession } from "next-auth/react";
import { useEffect, useRef } from "react";

export function PendoTracker(): null {
  const { data: session, status } = useSession();
  const identifiedUserIdRef = useRef<number | null>(null);

  useEffect(() => {
    initializePendo();
  }, []);

  useEffect(() => {
    if (status === "loading") return;

    if (!session) {
      if (identifiedUserIdRef.current === null) return;
      identifiedUserIdRef.current = null;
      clearPendoSession();
      return;
    }

    const sessionUser = session.user;
    if (identifiedUserIdRef.current === sessionUser.id) return;
    identifiedUserIdRef.current = sessionUser.id;

    getPendoUserMetadata()
      .catch(() => null)
      .then((metadata) => {
        // The visitor may have signed out or switched accounts while the metadata was loading.
        if (identifiedUserIdRef.current !== sessionUser.id) return;
        identifyPendoVisitor(sessionUser, metadata);
      });
  }, [status, session]);

  return null;
}
