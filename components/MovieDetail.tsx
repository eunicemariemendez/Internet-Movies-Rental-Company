/*
Author: Eunice Mendez
Authentication integration: Rupinder Kaur
Date: November 28, 2026
This component displays the details of a single movie.
It receives the movie ID from the page and reads the current Supabase session.
It redirects guests to sign-in and sends the user's access token when loading the movie.
It displays the movie's title, actors, and release year, or a loading or error message.
*/

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Movie } from "@/data/movies";
import { useSession } from "@/lib/use-session";

interface MovieDetailProps {
  id: string;
}

interface MovieResult {
  id: string;
  token: string;
  movie?: Movie;
  error?: string;
}

export default function MovieDetail({ id }: MovieDetailProps) {
  const router = useRouter();
  const session = useSession();
  const token = session?.access_token;
  const [result, setResult] = useState<MovieResult>();

  // Wait for the session check before redirecting guests.
  useEffect(() => {
    if (session === null) router.replace("/login");
  }, [router, session]);

  // Load this movie using the current user's access token.
  useEffect(() => {
    if (!token) return;

    const controller = new AbortController();
    const accessToken = token;

    async function loadMovie() {
      try {
        const response = await fetch(`/api/movie/${encodeURIComponent(id)}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(body?.error ?? "Could not load the movie.");
        }

        const movie: Movie = await response.json();
        if (!controller.signal.aborted) {
          setResult({ id, token: accessToken, movie });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({
            id,
            token: accessToken,
            error: error instanceof Error ? error.message : "Could not load the movie.",
          });
        }
      }
    }

    void loadMovie();
    return () => controller.abort();
  }, [id, token]);

  // Only display a result that belongs to this movie and session.
  if (!token || result?.id !== id || result.token !== token) {
    return <p role="status">Loading movie…</p>;
  }

  const { movie, error } = result;

  return (
    <section>
      <Link href="/" className="text-sm text-emerald-600 hover:underline">
        ← Back to the movie list
      </Link>

      {movie ? (
        <>
          <h1 className="mb-4 mt-4 text-2xl font-bold">{movie.title}</h1>
          <p className="text-sm font-medium">Release year</p>
          <p className="mb-4">{movie.release_year}</p>
          <p className="text-sm font-medium">Actors</p>
          <p>{movie.actors.join(", ")}</p>
        </>
      ) : (
        <p role="alert" className="mt-4 text-red-700">{error}</p>
      )}
    </section>
  );
}