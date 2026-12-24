"use client";

import { useEffect, useState } from "react";
import { Notice } from "./result";

/** Says up front that a tool cannot work yet, because its service needs a key Telisik does not have. */
export function NotConfigured({ slug, service }: { slug: string; service: string | null }) {
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/services", { signal: controller.signal })
      .then((response) => response.json())
      .then((body: { notConfigured: string[] }) => setMissing(body.notConfigured.includes(slug)))
      // Using the tool gives the same message, so a failure here can stay silent.
      .catch(() => {});
    return () => controller.abort();
  }, [slug]);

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
