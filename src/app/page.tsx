import { RecentTools } from "@/components/recent-tools";
import { SmartInput } from "@/components/smart-input";
import { ToolList } from "@/components/tool-list";
import { HomeSearch } from "@/components/tool-search";

export default function HomePage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Check before you trust</h1>
      <SmartInput />
      <RecentTools />
      <HomeSearch />

      <h2 className="sr-only">All tools</h2>
      <div className="mt-4 sm:mt-8 sm:border-t sm:pt-6">
        <ToolList />
      </div>
    </>
  );
}
