

import { NextResponse } from "next/server";
import { z } from "zod";
import { requireMovieAccess } from "@/lib/auth";
import { movieSchema } from "@/schemas/movie";

const MOVIE_COLUMNS = "id, title, actors, release_year";

interface RouteContext {
  params: Promise<{ id: string }>;
}

// Reuse the form's title and year rules. The API receives actors as an array.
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

// Accept positive whole-number IDs from the URL.
function parseMovieId(value: string): number | null {
  const id = Number(value);
  return /^\d+$/.test(value) && Number.isSafeInteger(id) && id > 0 ? id : null;
}

// A signed-in user can view one movie.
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

// An admin can update one or more fields on an existing movie.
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

// An admin can delete one movie by its ID.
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