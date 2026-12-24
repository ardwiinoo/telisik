"use client";

import { useState } from "react";
import { reportTool } from "@/components/report-tool";
import { ResultSection } from "@/components/result";
import type { PreviewReport } from "./types";

export const LinkPreview = reportTool<PreviewReport>({
  slug: "link-preview",
  field: "url",
  example: "https://github.com",
  button: "Preview",
  verb: "Loading",
  about: "Every app has its own layout and may keep an old preview for days. Telisik loads the image for you, so the site does not see your visit.",
  // The image is only for the page. It would fill the file.
  exported: ({ preview: { image, ...preview }, ...report }) => ({ ...report, preview: { ...preview, hasImage: image !== null } }),
  extra: ({ preview }) => <Card key={preview.image} {...preview} />,
});

function Card({ site, title, description, image, imageProblem, imageAlt }: PreviewReport["preview"]) {
  const [size, setSize] = useState<string | null>(null);
  return (
    <ResultSection title="Preview">
      <div className="max-w-md overflow-hidden rounded-md border bg-popover">
        {image ? (
          // The image comes with the answer, so there is nothing to optimise.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={imageAlt ?? "Image of the preview"}
            onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => setSize(`${naturalWidth} by ${naturalHeight} pixels`)}
            className="aspect-[1200/630] w-full border-b object-cover"
          />
        ) : (
          <p className="flex aspect-[1200/630] items-center justify-center border-b p-6 text-center text-sm text-muted-foreground">{imageProblem}</p>
        )}
        <div className="p-3">
          <p className="text-xs wrap-anywhere text-muted-foreground">{site}</p>
          <p className="mt-1 line-clamp-2 font-medium wrap-anywhere">{title ?? "No title"}</p>
          {description && <p className="mt-1 line-clamp-2 text-sm wrap-anywhere text-muted-foreground">{description}</p>}
        </div>
      </div>
      {size && <p className="mt-2 text-sm text-muted-foreground">The image is {size}. Most apps cut it to the shape shown here, 1200 by 630.</p>}
    </ResultSection>
  );
}
