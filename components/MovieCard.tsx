/*
File name: MovieCard.tsx
Author: Eunice Mendez
Date: November 22, 2026

Overview: This file shows one movie as a card on the movie list.
Inputs: It gets four props from MovieList, the movie, signedIn, onEdit and onDelete. The onEdit and onDelete props are only
given when the user is an admin.
Processing: It joins the actors into one line. It only shows the View details link if the user is signed in, and it only shows
the Edit and Delete buttons if onEdit and onDelete were given.
Output: It shows the title, the release year in a red badge, the actors, and the link and buttons that the user is allowed to see.
*/

import Link from "next/link";
import type { Movie } from "@/data/movies";

// describe the props received from MovieList
interface MovieCardProps {
  movie: Movie;
  signedIn: boolean;
  onEdit?: (movie: Movie) => void;
  onDelete?: (id: number) => void;
}

const MovieCard = ({ movie, signedIn, onEdit, onDelete }: MovieCardProps) => {
  return (
    <article className="rounded-2xl bg-white p-6 shadow-md">
      {/* movie title */}
      <h3 className="mb-2 text-2xl font-bold">{movie.title}</h3>

      {/* release year badge */}
      <span className="mb-3 inline-block rounded-full bg-red-600 px-4 py-1 text-sm text-white">
        {movie.release_year}
      </span>

      {/* the actors on one line */}
      <p className="mb-4 text-base text-neutral-500">
        {movie.actors.join(", ")}
      </p>

      {/* link and button, only for the users who are allowed to see them */}
      <div className="flex items-center gap-4">
        {signedIn && (
          <Link
            href={"/movie/" + movie.id}
            className="text-base font-medium text-emerald-600 hover:text-emerald-700"
          >
            View details
          </Link>
        )}
        {onEdit && (
          <button
            onClick={() => onEdit(movie)}
            className="cursor-pointer text-base font-medium text-red-600 hover:text-red-700"
          >
            Edit
          </button>
        )}
        {onDelete && (
          <button
            onClick={() => onDelete(movie.id)}
            className="cursor-pointer text-base font-medium text-neutral-500 hover:text-red-600"
          >
            Delete
          </button>
        )}
      </div>
    </article>
  );
};

export default MovieCard;
