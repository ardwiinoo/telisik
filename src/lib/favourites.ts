import { storedList } from "./stored-list";

const favourites = storedList("telisik-favourites");

/** Slugs of the starred tools, in the order they were starred. */
export const useFavourites = favourites.useList;
export const toggled = (list: string[], slug: string) => (list.includes(slug) ? list.filter((other) => other !== slug) : [...list, slug]);
export const toggleFavourite = (slug: string) => favourites.change((list) => toggled(list, slug));
