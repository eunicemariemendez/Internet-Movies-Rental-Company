/*
File name: page.tsx
Author: Eunice Mendez
Date: November 22, 2026
Updated by: Rupinder Kaur on November 28, 2026

This page opens the details for one movie.
It receives the movie ID through the route parameters from Next.js.
It waits for the ID inside a Suspense boundary and passes it to MovieDetail.
It displays a loading message while waiting and then renders the movie detail component.
*/

import { Suspense } from "react";
import MovieDetail from "@/components/MovieDetail";

interface PageProps {
  params: Promise<{ id: string }>;
}

// Read the movie ID from the URL and pass it to the detail component.
async function MovieDetailsForRoute({ params }: PageProps) {
  const { id } = await params;
  return <MovieDetail id={id} />;
}

// Show a loading message while Next.js resolves the route parameters.
export default function MoviePage({ params }: PageProps) {
  return (
    <Suspense fallback={<p role="status">Loading movie…</p>}>
      <MovieDetailsForRoute params={params} />
    </Suspense>
  );
}