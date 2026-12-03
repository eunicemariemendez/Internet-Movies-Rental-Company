/*
Author: Rupinder Kaur
Date: November 28, 2026
This component lets staff and administrators sign in to the movie portal.
It receives the email and password entered in the form.
It sends those credentials to Supabase Auth and waits for a result.
It redirects successful sign-ins to the catalogue or shows an error.
*/

"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginForm() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);

  // Check the submitted credentials with Supabase.
  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);

    setErrorMessage("");
    setIsSigningIn(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: String(fields.get("email") ?? "").trim(),
        password: String(fields.get("password") ?? ""),
      });

      if (error) {
        setErrorMessage("Sign-in failed. Check your email and password.");
        return;
      }

      form.reset();
      router.replace("/");
    } catch {
      setErrorMessage("Could not connect. Please try again.");
    } finally {
      setIsSigningIn(false);
    }
  }

  // Display the form and show feedback while sign-in is in progress.
  return (
    <form
      onSubmit={handleSignIn}
      className="max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-md"
    >
      <h1 className="text-2xl font-bold">Staff sign-in</h1>

      <label className="block">
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          className="block w-full rounded-lg border border-neutral-300 px-4 py-2"
        />
      </label>

      <label className="block">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="block w-full rounded-lg border border-neutral-300 px-4 py-2"
        />
      </label>

      {errorMessage && (
        <p role="alert" className="text-sm text-red-700">
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isSigningIn}
        className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
      >
        {isSigningIn ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
