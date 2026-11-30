/*
Author: Rupinder Kaur
Date: November 28, 2026
This component manages the movie catalogue and its account controls.
It receives the current session, the movie list, and the user's role from Supabase.
It loads the catalogue, connects the forms to the API, and updates the list after a successful save or deletion.
It displays the catalogue, role-based controls, and any loading or error messages.
*/

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import EditMovieForm from "@/components/EditMovieForm";
import MovieForm from "@/components/MovieForm";
import MovieList from "@/components/MovieList";
import type { Movie } from "@/data/movies";
import { supabase } from "@/lib/supabase";
import { useSession } from "@/lib/use-session";

// Send movie requests and turn API errors into messages the board can display.
async function requestMovieData<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`/api/movie${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new Error(data?.error ?? "The movie request failed.");
  }

  return data as T;
}

export default function MovieBoard() {
  const session = useSession();
  const userId = session?.user.id;
  const token = session?.access_token;

  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const actionPending = useRef(false);

  const [profile, setProfile] = useState<{
    userId: string;
    role?: string;
    error?: string;
  }>();
  const [editing, setEditing] = useState<{ userId: string; movie: Movie }>();

  const currentProfile = profile?.userId === userId ? profile : undefined;
  const isAdmin = currentProfile?.role === "admin";
  const editingMovie =
    isAdmin && editing?.userId === userId ? editing?.movie : undefined;

  // Load the public movie list when the board opens.
  useEffect(() => {
    const controller = new AbortController();

    requestMovieData<Movie[]>("", { signal: controller.signal })
      .then((catalogue) => {
        if (!controller.signal.aborted) setMovies(catalogue);
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  // Read the signed-in user's role from their own Supabase profile.
  useEffect(() => {
    if (!userId) return;

    const accountId = userId;
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", accountId)
          .abortSignal(controller.signal)
          .maybeSingle();

        if (error || !data)
          throw new Error("Could not load your account role.");
        if (!controller.signal.aborted) {
          setProfile({ userId: accountId, role: data.role });
        }
      } catch {
        if (!controller.signal.aborted) {
          setProfile({
            userId: accountId,
            error: "Could not load your account role.",
          });
        }
      }
    }

    void loadProfile();
    return () => controller.abort();
  }, [userId]);

  // Allow one action at a time and report any error above the forms.
  async function runAction(action: () => Promise<void>) {
    if (actionPending.current) return false;

    actionPending.current = true;
    setBusy(true);
    setActionError("");

    try {
      await action();
      return true;
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "The action failed.",
      );
      return false;
    } finally {
      actionPending.current = false;
      setBusy(false);
    }
  }

  // Update the list after the API confirms each movie change.
  function addMovie(title: string, actors: string[], release_year: number) {
    return runAction(async () => {
      const movie = await requestMovieData<Movie>(
        "",
        {
          method: "POST",
          body: JSON.stringify({ title, actors, release_year }),
        },
        token,
      );

      setMovies((list) => [...list, movie]);
    });
  }

  function saveMovie(
    id: number,
    title: string,
    actors: string[],
    release_year: number,
  ) {
    return runAction(async () => {
      const updated = await requestMovieData<Movie>(
        `/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ title, actors, release_year }),
        },
        token,
      );

      setMovies((list) =>
        list.map((movie) => (movie.id === id ? updated : movie)),
      );
      setEditing(undefined);
    });
  }

  function deleteMovie(id: number) {
    if (!window.confirm("Delete this movie from the catalogue?")) return;

    void runAction(async () => {
      await requestMovieData(`/${id}`, { method: "DELETE" }, token);
      setMovies((list) => list.filter((movie) => movie.id !== id));
      setEditing(undefined);
    });
  }

  function signOut() {
    void runAction(async () => {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;

      setEditing(undefined);
      setProfile(undefined);
    });
  }

  // Show account controls, allowed forms, and the public catalogue.
  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Movie catalogue</h1>

        {session === undefined ? (
          <p role="status">Checking sign-in…</p>
        ) : session ? (
          <div className="flex items-center gap-3">
            <span>
              {isAdmin
                ? "Signed in as admin"
                : currentProfile?.role === "staff"
                  ? "Signed in as staff"
                  : "Signed in"}
            </span>
            <button
              type="button"
              onClick={signOut}
              disabled={busy}
              className="rounded-lg border px-4 py-2 disabled:opacity-50"
            >
              Sign out
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white"
          >
            Sign in as staff
          </Link>
        )}
      </div>

      {currentProfile?.error && (
        <p role="alert" className="mb-4 text-red-700">
          {currentProfile.error}
        </p>
      )}
      {actionError && (
        <p role="alert" className="mb-4 text-red-700">
          {actionError}
        </p>
      )}
      {busy && (
        <p role="status" className="mb-4">
          Working…
        </p>
      )}

      {session && !loading && !loadError && (
        <fieldset disabled={busy}>
          {editingMovie ? (
            <EditMovieForm
              key={editingMovie.id}
              movie={editingMovie}
              onSave={saveMovie}
              onDelete={deleteMovie}
              onCancel={() => setEditing(undefined)}
            />
          ) : (
            <MovieForm key={userId} onAdd={addMovie} />
          )}
        </fieldset>
      )}

      {loadError ? (
        <p role="alert" className="text-red-700">
          {loadError}
        </p>
      ) : (
        <MovieList
          movies={movies}
          loading={loading}
          signedIn={Boolean(session)}
          onEdit={
            isAdmin && userId && !busy
              ? (movie) => setEditing({ userId, movie })
              : undefined
          }
          onDelete={isAdmin && !busy ? deleteMovie : undefined}
        />
      )}
    </section>
  );
}
