import { searchUsername } from "@/server/username-search";
import { SOCIAL_SITES } from "@/tools/social-account-checker/sites";

export const POST = (request: Request) => searchUsername(request, { slug: "social-account-checker", sites: SOCIAL_SITES, keep: false });
