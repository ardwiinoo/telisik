"use client";

import { Footnote, Notice, ResultSection, RowList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_IP, parseIp } from "@/lib/ip";
import type { ReverseResult } from "./types";

export function ReverseDns() {
  return (
    <ServerTool<ReverseResult>
      slug="reverse-dns"
      field="ip"
      label="IP address"
      button="Look up"
      verb="Looking up"
      example="8.8.8.8"
      parse={parseIp}
      invalid={INVALID_IP}
      title={(result) => result.ip}
      filename={(result) => (result.names.length > 0 ? `telisik-reverse-${result.ip.replaceAll(":", "-")}.json` : null)}
    >
      {({ names, checkedAt }) => (
        <>
          <Summary names={names} />
          {names.length > 0 && (
            <ResultSection title="Names">
              <RowList
                what="name"
                items={names.map(({ name, confirmed }) => ({
                  value: name,
                  note: confirmed === null ? "not checked" : confirmed ? "points back" : "does not point back",
                }))}
              />
            </ResultSection>
          )}
          <Footnote checkedAt={checkedAt}>
            The network that owns the address chooses its name. It often names the hosting company, not the website that runs there.
          </Footnote>
        </>
      )}
    </ServerTool>
  );
}

function Summary({ names }: { names: ReverseResult["names"] }) {
  if (names.length === 0)
    return (
      <Notice tone="neutral" title="No name">
        The owner of this address has not given it a name. That is common for home connections, but mail servers without a name are often refused.
      </Notice>
    );
  const confirmed = names.find((name) => name.confirmed);
  if (confirmed) return <Notice title={confirmed.name}>This name points back to the address, so both owners agree.</Notice>;
  if (names.some((name) => name.confirmed === null)) return <Notice tone="neutral" title={names[0].name}>Whether this name points back could not be checked. Look up again to retry.</Notice>;
  return (
    <Notice tone="danger" title={names[0].name}>
      This name does not point back to the address. Anyone can write any name here, so it is no proof of who runs it.
    </Notice>
  );
}
