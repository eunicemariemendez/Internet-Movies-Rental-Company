/*
Author: Rupinder Kaur
Date: November 28, 2026
This file checks who can use the protected movie API routes.
It receives an HTTP request and the access level required for that action.
It verifies the user's access token with Supabase and checks their profile for admin actions.
It returns a Supabase client for the signed-in user or an HTTP error response.
*/

import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function requireMovieAccess(
  request: Request,
  requiredRole: "staff" | "admin",
) {
  // Read the access token that the browser sends with the request.
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];

  if (!token) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return NextResponse.json(
      { error: "Supabase settings are missing." },
      { status: 500 },
    );
  }

  try {
    // Use this user's token so Supabase applies their database permissions.
    const client = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const { data, error } = await client.auth.getUser(token);

    if (error?.status && error.status >= 500) {
      return NextResponse.json(
        { error: "Could not verify your session. Try again." },
        { status: 503 },
      );
    }

    if (error || !data.user) {
      return NextResponse.json(
        { error: "Sign in again to continue." },
        { status: 401 },
      );
    }

    // Only the role stored in the database can grant admin access.
    if (requiredRole === "admin") {
      const { data: profile, error: profileError } = await client
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError) {
        return NextResponse.json(
          { error: "Could not check your role. Try again." },
          { status: 503 },
        );
      }

      if (profile?.role !== "admin") {
        return NextResponse.json(
          { error: "Administrator access is required." },
          { status: 403 },
        );
      }
    }

    return client;
  } catch {
    return NextResponse.json(
      { error: "Could not verify your access. Try again." },
      { status: 503 },
    );
  }
}