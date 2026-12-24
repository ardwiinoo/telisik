import { TOOLS, type ToolMeta } from "./registry";

const searchable = ({ name, summary, category, alsoKnownAs = "" }: ToolMeta) =>
  `${name} ${summary} ${category} ${alsoKnownAs}`.toLowerCase();

/** Tools that contain every word of the query, in any order, and belong to the category if one is given. */
export function searchTools(query: string, category = "", tools = TOOLS): ToolMeta[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return tools.filter((tool) => {
    if (category && tool.category !== category) return false;
    const text = searchable(tool);
    return words.every((word) => text.includes(word));
  });
}
