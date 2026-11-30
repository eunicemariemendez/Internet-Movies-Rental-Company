/*
Author: Lexter Paule
Date: November 25, 2026
This file defines the Movie data type and a starter list of sample movies.
It receives no inputs or external dependencies.
It declares the Movie interface and initializes an array of five starter movie records.
It exports the Movie type and starterMovies array for use across the application.
*/

/*
Defines the structure of a single movie record used across the application.
It specifies the numeric ID, movie title, list of actor names, and release year.
*/
export interface Movie {
  id: number;
  title: string;
  actors: string[];
  release_year: number;
}

/*
Provides a default array of five sample Movie records.
It supplies initial movie data containing IDs, titles, cast lists, and release years.
*/
export const starterMovies: Movie[] = [
  {
    id: 1,
    title: "Inception",
    actors: ["Leonardo DiCaprio", "Elliot Page", "Joseph Gordon-Levitt"],
    release_year: 2010,
  },
  {
    id: 2,
    title: "The Martian",
    actors: ["Matt Damon", "Jessica Chastain", "Donald Glover"],
    release_year: 2015,
  },
  {
    id: 3,
    title: "The Matrix",
    actors: ["Keanu Reeves", "Laurence Fishburne", "Carrie-Anne Moss"],
    release_year: 1999,
  },
  {
    id: 4,
    title: "Interstellar",
    actors: ["Matthew McConaughey", "Anne Hathaway", "Jessica Chastain"],
    release_year: 2014,
  },
  {
    id: 5,
    title: "Spider-Man: Brand New Day",
    actors: ["Tom Holland", "Sadie Sink", "Zendaya",],
    release_year: 2026,
  }
];