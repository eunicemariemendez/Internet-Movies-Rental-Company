

import { connection, NextResponse } from "next/server";
import { requireMovieAccess } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const MOVIE_COLUMNS = "id, title, actors, release_year";

// Return the current movie catalogue to all visitors.
export async function GET() {
  await connection();

  try {
    const { data, error } = await supabase
      .from("movies")
      .select(MOVIE_COLUMNS)
      .order("id", { ascending: true });

    if (error) {
      return NextResponse.json(
        { error: "Could not load movies from Supabase." },
        { status: 500 },
      );
    }

    return NextResponse.json(data ?? []);
  } catch {
    return NextResponse.json(
      { error: "Could not load movies from Supabase." },
      { status: 500 },
    );
  }
}

// Verify the session before accepting a new movie.
export async function POST(request: Request) {
  const client = await requireMovieAccess(request, "staff");
  if (client instanceof NextResponse) return client;

  // Read the JSON body before checking each movie field.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Send the movie details as a JSON object." },
      { status: 400 },
    );
  }

  const { title, actors, release_year } = body as Record<string, unknown>;

  if (typeof title !== "string" || title.trim() === "") {
    return NextResponse.json(
      { error: "Enter a movie title." },
      { status: 400 },
    );
  }

  if (!Array.isArray(actors) || !actors.every((name) => typeof name === "string")) {
    return NextResponse.json(
      { error: "Actors must be a list of names." },
      { status: 400 },
    );
  }

  const cleanActors = actors.map((name) => name.trim()).filter(Boolean);
  if (cleanActors.length === 0) {
    return NextResponse.json(
      { error: "Enter at least one actor." },
      { status: 400 },
    );
  }

  const latestYear = new Date().getFullYear() + 5;
  if (
    typeof release_year !== "number" ||
    !Number.isInteger(release_year) ||
    release_year < 1888 ||
    release_year > latestYear
  ) {
    return NextResponse.json(
      { error: `Enter a whole release year between 1888 and ${latestYear}.` },
      { status: 400 },
    );
  }

  // Save the cleaned values using the signed-in user's database permissions.
  try {
    const { data, error } = await client
      .from("movies")
      .insert({
        title: title.trim(),
        actors: cleanActors,
        release_year,
      })
      .select(MOVIE_COLUMNS)
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: "Could not save the movie in Supabase." },
        { status: 500 },
      );
    }

    return NextResponse.json(data, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not save the movie in Supabase." },
      { status: 500 },
    );
  }
}