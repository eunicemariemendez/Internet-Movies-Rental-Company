/*
Author: Rupinder Kaur
Date: November 28, 2026
This hook tracks whether someone is signed in to the movie portal.
It receives session updates from Supabase Auth.
It stores the latest session and removes the listener when the component closes.
It returns undefined while checking, null for a guest, or the signed-in session.
*/

"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  // Listen for the initial session, sign-in, sign-out, and token refresh.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    // Stop listening when the component using this hook is removed.
    return () => data.subscription.unsubscribe();
  }, []);

  return session;
}