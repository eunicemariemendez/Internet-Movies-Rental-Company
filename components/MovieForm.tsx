/*
File name: MovieForm.tsx
Author: Eunice Mendez
Date: November 23, 2026
Updated by: Rupinder Kaur on November 28, 2026

This file displays the form for adding a movie.
It receives an onAdd callback and collects the title, actors, and release year.
It validates the inputs, converts the actor names into an array, and waits for MovieBoard to confirm the save.
It shows validation errors beside the fields and clears the form after a successful save.
*/

"use client";

import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { movieSchema, splitActors, type MovieInputs } from "@/schemas/movie";

// MovieBoard returns true after the API confirms the movie was saved.
interface MovieFormProps {
  onAdd: (
    title: string,
    actors: string[],
    release_year: number,
  ) => Promise<boolean>;
}

const MovieForm = ({ onAdd }: MovieFormProps) => {
  // Start with empty fields and validate them using the movie schema.
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MovieInputs>({
    resolver: zodResolver(movieSchema),
    defaultValues: { title: "", actors: "", release_year: undefined },
  });

  // Send valid inputs to MovieBoard and clear the form after a successful save.
  const onSubmit: SubmitHandler<MovieInputs> = async (data) => {
    const actorList = splitActors(data.actors);
    const saved = await onAdd(data.title, actorList, data.release_year);

    if (saved) reset();
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mb-8 max-w-lg rounded-2xl bg-white p-6 shadow-md"
    >
      <h2 className="mb-4 text-lg font-bold">Add a movie</h2>

      {/* Movie title and its validation message. */}
      <label htmlFor="add-movie-title" className="mb-1 block text-sm font-medium">
        Title
      </label>
      <input
        id="add-movie-title"
        {...register("title")}
        placeholder="Inception"
        className="w-full rounded-lg border border-neutral-300 px-4 py-2 focus:border-red-600 focus:outline-none"
      />
      {errors.title && (
        <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
      )}

      {/* Actor names are entered as a comma-separated list. */}
      <label htmlFor="add-movie-actors" className="mb-1 mt-4 block text-sm font-medium">
        Actors (separate with commas)
      </label>
      <input
        id="add-movie-actors"
        {...register("actors")}
        placeholder="Leonardo DiCaprio, Elliot Page"
        className="w-full rounded-lg border border-neutral-300 px-4 py-2 focus:border-red-600 focus:outline-none"
      />
      {errors.actors && (
        <p className="mt-1 text-sm text-red-600">{errors.actors.message}</p>
      )}

      {/* Convert the release year to a number before validation. */}
      <label htmlFor="add-movie-year" className="mb-1 mt-4 block text-sm font-medium">
        Release year
      </label>
      <input
        id="add-movie-year"
        type="number"
        {...register("release_year", { valueAsNumber: true })}
        placeholder="2010"
        className="w-full rounded-lg border border-neutral-300 px-4 py-2 focus:border-red-600 focus:outline-none"
      />
      {errors.release_year && (
        <p className="mt-1 text-sm text-red-600">
          {errors.release_year.message}
        </p>
      )}

      {/* Prevent another submission while the save is in progress. */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-6 cursor-pointer rounded-lg bg-red-600 px-4 py-2 font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
      >
        {isSubmitting ? "Saving…" : "Save movie"}
      </button>
    </form>
  );
};

export default MovieForm;