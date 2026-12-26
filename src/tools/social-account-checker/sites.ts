import type { Site } from "@/tools/username-checker/check";
import data from "@/tools/username-checker/sites.json";

const CATEGORIES = ["Social", "Video", "Images", "Blog"];

/** The sites of Username Checker where people present themselves to others. */
export const SOCIAL_SITES = (data.sites as Site[]).filter(({ category }) => CATEGORIES.includes(category));
