import { runTool } from "@/server/run-tool";
import { usernameSchema } from "@/server/username-search";
import { canEmbed } from "@/tools/social-account-checker/tiktok";

export const POST = (request: Request) =>
  runTool(request, {
    slug: "social-account-checker:tiktok",
    schema: usernameSchema,
    limit: { max: 30, windowSeconds: 600 },
    handler: async ({ username }) => ({ canEmbed: await canEmbed(username) }),
  });
