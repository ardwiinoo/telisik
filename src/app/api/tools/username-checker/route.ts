import { searchUsername } from "@/server/username-search";
import type { Site } from "@/tools/username-checker/check";
import data from "@/tools/username-checker/sites.json";

export const POST = (request: Request) => searchUsername(request, { slug: "username-checker", sites: data.sites as Site[], keep: true });
