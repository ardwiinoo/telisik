import { CopyButton } from "@/components/copy-button";
import { buttonVariants } from "@/components/ui/button";
import { PROFILES } from "./profiles";

export function ProfileLink({ platform, username }: { platform: keyof typeof PROFILES; username: string }) {
  const { name, page } = PROFILES[platform];
  const url = page(username);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <a href={url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ className: "h-11 px-4" })}>
        Open profile
        <span className="sr-only"> on {name} (opens in a new tab)</span>
      </a>
      <span className="flex min-w-0 items-center gap-x-2">
        <span className="min-w-0 font-mono text-sm wrap-anywhere">{url}</span>
        <CopyButton value={url} what={`${name} link`} />
      </span>
    </div>
  );
}
