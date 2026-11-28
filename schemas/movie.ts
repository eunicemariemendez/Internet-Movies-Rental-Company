/*
Author: Rupinder Kaur
Date: November 28, 2026
This file defines the validation rules for movie inputs.
It receives a title, comma-separated actor names, and a release year.
It trims text, checks for at least one actor, and validates the year.
It exports the schema, its TypeScript input type, and a helper for splitting actor names.
*/

import { z } from "zod";

// Split comma-separated actor names and skip empty entries.
export function splitActors(value: string): string[] {
  return value
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name.length > 0);
}

// Validate the fields used by the add and edit forms.
export const movieSchema = z.object({
  title: z.string().trim().min(1, "Enter a movie title."),
  actors: z.string().refine((value) => splitActors(value).length > 0, {
    message: "Enter at least one actor.",
  }),
  release_year: z
    .number({ error: "Enter a release year." })
    .int("Enter a whole release year.")
    .min(1888, "Release year must be 1888 or later.")
    .max(new Date().getFullYear() + 5, "Release year is too far in the future."),
});

// Keep the form's TypeScript type in sync with the schema.
export type MovieInputs = z.infer<typeof movieSchema>;