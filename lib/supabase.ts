/*
Author: Lexter Paule
Date: November 25, 2026
This file initializes and exports the shared Supabase client.
It reads NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from environment variables.
It verifies that both required variables are defined, throwing an error if either is missing, and creates the client instance.
It exports the configured supabase client for use across the application.
*/

import { createClient } from "@supabase/supabase-js";

// Read the public Supabase project URL and anonymous key from the environment.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Fail early if the required Supabase environment variables are not configured.
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local",
  );
}

/*
Shared Supabase client instance initialized with the public project URL and anonymous key.
It provides database and authentication access across the application.
*/
export const supabase = createClient(supabaseUrl, supabaseAnonKey);