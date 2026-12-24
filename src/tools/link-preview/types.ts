import type { Report } from "@/lib/report";

export type PreviewReport = Report & {
  preview: {
    site: string;
    title: string | null;
    description: string | null;
    /** The image itself, so that the browser does not have to ask the site for it. */
    image: string | null;
    /** Why there is no image. */
    imageProblem: string | null;
    imageAlt: string | null;
  };
};
