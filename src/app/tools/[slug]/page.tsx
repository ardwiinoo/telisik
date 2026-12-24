import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TOOL_COMPONENTS } from "@/tools/components";
import { findTool, TOOLS } from "@/tools/registry";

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
      <h1 className="text-2xl font-semibold tracking-tight">{tool.name}</h1>
      <p className="mt-1 mb-6 text-muted-foreground">
        {tool.summary}
        {tool.service && ` Uses ${tool.service}.`}
      </p>
      <ToolComponent />
    </>
  );
}
