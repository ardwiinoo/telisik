import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FavouriteButton } from "@/components/favourite-button";
import { NotConfigured } from "@/components/not-configured";
import { TOOL_COMPONENTS } from "@/tools/components";
import { findTool, processingNote, TOOLS } from "@/tools/registry";

type Props = { params: Promise<{ slug: string }> };

// Unknown and unavailable tools are not in this list, so they respond with 404.
export const dynamicParams = false;
export const generateStaticParams = () =>
  TOOLS.filter((tool) => tool.available).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tool = findTool((await params).slug);
  return tool ? { title: tool.name, description: tool.summary } : {};
}

export default async function ToolPage({ params }: Props) {
  const tool = findTool((await params).slug);
  if (!tool?.available) notFound();
  const ToolComponent = TOOL_COMPONENTS[tool.slug];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h1 className="text-2xl font-semibold tracking-tight">{tool.name}</h1>
        <FavouriteButton slug={tool.slug} name={tool.name} />
      </div>
      <p className="mt-1">{tool.summary}</p>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{processingNote(tool)}</p>
      {tool.needsKey && <NotConfigured slug={tool.slug} service={tool.service} />}
      <ToolComponent />
    </>
  );
}
