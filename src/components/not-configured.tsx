"use client";

import { Notice } from "./result";
import { useServices } from "./use-services";

/** Says up front that a tool cannot work yet, because its service needs a key Telisik does not have. */
export function NotConfigured({ slug, service }: { slug: string; service: string | null }) {
  // Using the tool gives the same message, so a failure here can stay silent.
  const services = useServices();
  const missing = services.status === "done" && services.answer.notConfigured.includes(slug);

  return (
    <div role="status">
      {missing && (
        <div className="mb-6">
          <Notice tone="neutral" title="Not configured">
            Telisik has no access to {service} yet, so this tool cannot give results from it.
          </Notice>
        </div>
      )}
    </div>
  );
}
