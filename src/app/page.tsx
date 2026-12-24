import { SmartInput } from "@/components/smart-input";
import { ToolList } from "@/components/tool-list";

export default function HomePage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Check before you trust</h1>
      <SmartInput />

      <h2 className="mt-14 mb-3 text-lg font-semibold">All tools</h2>
      <ToolList />
    </>
  );
}
