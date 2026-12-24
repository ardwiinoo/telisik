import Link from "next/link";
import { SmartInput } from "@/components/smart-input";
import { CATEGORIES, toolHref, TOOLS, type ToolMeta } from "@/tools/registry";

export default function HomePage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Check before you trust</h1>
      <SmartInput />

      <h2 className="mt-14 mb-3 text-lg font-semibold">All tools</h2>
      <div className="divide-y border-y">
        {CATEGORIES.map((category) => (
          <section key={category} className="py-3 sm:grid sm:grid-cols-[8rem_1fr]">
            <h3 className="mb-1 font-mono text-sm leading-6 text-muted-foreground">{category}</h3>
            <ul className="space-y-1.5">
              {TOOLS.filter((tool) => tool.category === category).map((tool) => (
                <ToolRow key={tool.slug} tool={tool} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

function ToolRow({ tool }: { tool: ToolMeta }) {
  return (
    <li className="text-sm leading-6 sm:grid sm:grid-cols-[12rem_1fr_auto] sm:gap-x-4">
      {tool.available ? (
        <Link
          href={toolHref(tool.slug)}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {tool.name}
        </Link>
      ) : (
        <span className="font-medium">{tool.name}</span>
      )}
      <p className="text-muted-foreground">{tool.summary}</p>
      {!tool.available && <span className="text-xs leading-6 text-muted-foreground">Not available yet</span>}
    </li>
  );
}
