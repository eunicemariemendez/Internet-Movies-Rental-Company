/*
Author: Lexter Paule
Date: November 25, 2026
This file defines the dynamic API route handlers for a single movie at /api/movie/[id].
It receives HTTP GET, PATCH, and DELETE requests with a movie ID route parameter and an optional JSON body.
It verifies user permissions, validates the movie ID and update payload, and queries the Supabase movies table.
It returns JSON responses containing movie data, deletion confirmation, or descriptive HTTP error messages.
*/

import { NextResponse } from "next/server";
import { z } from "zod";
import { requireMovieAccess } from "@/lib/auth";
import { movieSchema } from "@/schemas/movie";

// Database columns returned for every movie query.
const MOVIE_COLUMNS = "id, title, actors, release_year";

/*
Defines the Next.js route handler context shape for /api/movie/[id].
It provides the asynchronous URL parameters containing the movie ID string.
*/
interface RouteContext {
  params: Promise<{ id: string }>;
}

/*
Validates partial movie update payloads sent to the PATCH handler.
It reuses title and release_year rules from movieSchema, trims and filters the actors array,
and requires at least one valid field to be present in the request body.
*/
const movieUpdateSchema = z
  .object({
    title: movieSchema.shape.title,
    actors: z
      .array(z.string().trim())
      .transform((names) => names.filter(Boolean))
      .pipe(z.array(z.string()).min(1, "Enter at least one actor.")),
    release_year: movieSchema.shape.release_year,
  })
  .partial()
  .refine((fields) => Object.keys(fields).length > 0, {
    message: "Provide at least one field to update.",
  });

/*
Validates and converts a raw movie ID string from the URL.
It receives the string value extracted from the route parameters.
It checks that the value contains only digits and converts to a positive safe integer.
It returns the parsed numeric ID, or null if the value is invalid.
*/
function parseMovieId(value: string): number | null {
  const id = Number(value);
  return /^\d+$/.test(value) && Number.isSafeInteger(id) && id > 0 ? id : null;
}

/*
Handles GET requests to retrieve a single movie by its ID.
It receives the incoming Request object and the route context containing the movie ID parameter.
It verifies staff-level access, validates the ID, and queries the Supabase movies table for a matching row.
It returns a JSON response with the movie record (200), an auth error response, or a 400, 404, or 500 error.
*/
export async function GET(request: Request, { params }: RouteContext) {
  const client = await requireMovieAccess(request, "staff");
  if (client instanceof NextResponse) return client;

  const id = parseMovieId((await params).id);
  if (id === null) {
    return NextResponse.json({ error: "Invalid movie ID." }, { status: 400 });
  }

  try {
    const { data, error } = await client
      .from("movies")
      .select(MOVIE_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return NextResponse.json({ error: "Movie not found." }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Could not load the movie from Supabase." },
      { status: 500 },
    );
  }
}

/*
Handles PATCH requests to update one or more fields on an existing movie.
It receives the incoming Request object with a JSON body and the route context containing the movie ID parameter.
It verifies admin-level access, validates the ID and request body against movieUpdateSchema, and updates the row in Supabase.
It returns a JSON response with the updated movie record (200), an auth error response, or a 400, 404, or 500 error.
*/
export async function PATCH(request: Request, { params }: RouteContext) {
  const client = await requireMovieAccess(request, "admin");
  if (client instanceof NextResponse) return client;

  const id = parseMovieId((await params).id);
  if (id === null) {
    return NextResponse.json({ error: "Invalid movie ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const result = movieUpdateSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues[0]?.message ?? "Invalid movie details." },
      { status: 400 },
    );
  }

  try {
    const { data, error } = await client
      .from("movies")
      .update(result.data)
      .eq("id", id)
      .select(MOVIE_COLUMNS)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return NextResponse.json({ error: "Movie not found." }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Could not update the movie in Supabase." },
      { status: 500 },
    );
  }
}

/*
Handles DELETE requests to remove a single movie by its ID.
It receives the incoming Request object and the route context containing the movie ID parameter.
It verifies admin-level access, validates the ID, and deletes the matching row from the Supabase movies table.
It returns a JSON response with a confirmation message and the deleted movie (200), an auth error response, or a 400, 404, or 500 error.
*/
export async function DELETE(request: Request, { params }: RouteContext) {
  const client = await requireMovieAccess(request, "admin");
  if (client instanceof NextResponse) return client;

  const id = parseMovieId((await params).id);
  if (id === null) {
    return NextResponse.json({ error: "Invalid movie ID." }, { status: 400 });
  }

  try {
    const { data, error } = await client
      .from("movies")
      .delete()
      .eq("id", id)
      .select(MOVIE_COLUMNS)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return NextResponse.json({ error: "Movie not found." }, { status: 404 });
    }

    return NextResponse.json({
      message: "Movie deleted successfully.",
      movie: data,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not delete the movie from Supabase." },
      { status: 500 },
    );
  }
}