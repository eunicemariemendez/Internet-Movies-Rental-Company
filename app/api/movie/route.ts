/*
Author: Lexter Paule
Date: November 25, 2026
This file defines the API route handlers for the movie collection at /api/movie.
It receives HTTP GET requests with no parameters and HTTP POST requests with a JSON movie payload.
It loads the public movie catalogue from Supabase on GET, and verifies staff access, validates fields, and inserts a new movie on POST.
It returns JSON responses containing the movie list, the newly created movie record, or descriptive HTTP error messages.
*/

import { connection, NextResponse } from "next/server";
import { requireMovieAccess } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

// Database columns returned for every movie query.
const MOVIE_COLUMNS = "id, title, actors, release_year";

/*
Handles GET requests to retrieve the full movie catalogue for all visitors.
It receives no request parameters.
It opts into dynamic request handling with connection() and queries all rows from the Supabase movies table ordered by ascending ID.
It returns a JSON array of movie records (200), or a 500 error response if the query fails.
*/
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

/*
Handles POST requests to add a new movie to the catalogue.
It receives the incoming Request object containing a JSON payload with title, actors, and release_year.
It verifies staff-level access, validates and cleans all movie fields, and inserts the new row into Supabase using the signed-in user's permissions.
It returns a JSON response with the created movie record (201), an auth error response, or a 400 or 500 error.
*/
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