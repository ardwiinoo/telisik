"use client";

import { StarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleFavourite, useFavourites } from "@/lib/favourites";

/** `compact` leaves out the visible text, for use in a list. */
export function FavouriteButton({ slug, name, compact = false }: { slug: string; name: string; compact?: boolean }) {
  const isFavourite = useFavourites().includes(slug);
  const icon = <StarIcon aria-hidden className={isFavourite ? "fill-primary text-primary" : undefined} />;
  if (compact)
    return (
      <Button variant="ghost" size="icon-sm" aria-pressed={isFavourite} aria-label={`Favourite ${name}`} onClick={() => toggleFavourite(slug)} className="text-muted-foreground">
        {icon}
      </Button>
    );
  return (
    <Button variant="ghost" size="sm" aria-pressed={isFavourite} onClick={() => toggleFavourite(slug)} className="-mx-2.5 text-muted-foreground">
      {icon}
      Favourite
    </Button>
  );
}
