"use client";

import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { ExportJsonButton } from "@/components/export-json-button";
import { ExampleButton, Notice, ResultSection } from "@/components/result";
import { Textarea } from "@/components/ui/textarea";
import { decodeJwt, formatJson, type DecodedToken, type DecodeResult } from "./decode";
import { EXAMPLE_TOKEN } from "./example";

export function JwtDecoder() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<DecodeResult | null>(null);

  function change(value: string) {
    setText(value);
    setResult(value.trim() ? decodeJwt(value, Date.now()) : null);
  }

  return (
    <>
      <label htmlFor="token" className="mb-2 block text-sm text-muted-foreground">
        JSON Web Token
      </label>
      <Textarea
        id="token"
        value={text}
        onChange={(event) => change(event.target.value)}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-describedby="token-hint"
        className="field-sizing-fixed h-36 font-mono text-base break-all md:text-sm"
      />
      <p id="token-hint" className="mt-2 text-sm text-muted-foreground">
        <ExampleButton onClick={() => change(EXAMPLE_TOKEN)}>Try an example</ExampleButton>
      </p>

      <div aria-live="polite" className="mt-8">
        {result && !result.ok && <Notice tone="danger">{result.message}</Notice>}
        {result?.ok && <Validity token={result.token} />}
      </div>
      {result?.ok && <Details token={result.token} />}
    </>
  );
}

const VALIDITY = {
  expired: "This token has expired",
  not_yet_valid: "This token is not valid yet",
  in_period: "This token is within its validity period",
  no_expiry: "This token has no expiry time",
};

function Validity({ token }: { token: DecodedToken }) {
  const unsigned = token.algorithm?.toLowerCase() === "none";
  return (
    <div className="space-y-4">
      {unsigned && (
        <Notice tone="danger" title="This token is unsigned">
          Its algorithm is none, so anyone could have written it. A server should never accept it.
        </Notice>
      )}
      <Notice tone={token.validity === "expired" ? "danger" : "accent"} title={VALIDITY[token.validity]}>
        The signature is not checked here, so the contents could have been changed. Only the server that issued the
        token can confirm it.
      </Notice>
    </div>
  );
}

const formatTime = (time: Date | null) =>
  time ? time.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "long" }) : "Not a valid time";

function Details({ token }: { token: DecodedToken }) {
  return (
    <>
      {token.times.length > 0 && (
        <ResultSection title="Times">
          <dl className="divide-y border-y">
            {token.times.map(({ name, label, time }) => (
              <div key={name} className="grid grid-cols-[8rem_1fr] py-2 text-sm leading-7">
                <dt className="text-muted-foreground">
                  {label} <span className="font-mono">({name})</span>
                </dt>
                <dd>{formatTime(time)}</dd>
              </div>
            ))}
          </dl>
        </ResultSection>
      )}
      <Json title="Header" json={token.header} />
      <Json title="Payload" json={token.payload} />
      <div className="mt-6">
        <ExportJsonButton
          json={formatJson(`{"header":${token.header},"payload":${token.payload}}`)}
          filename="telisik-jwt.json"
        />
      </div>
    </>
  );
}

function Json({ title, json }: { title: string; json: string }) {
  return (
    <ResultSection title={title} action={<CopyButton value={json} what={title} />}>
      <pre className="border-y py-3 font-mono text-sm leading-6 wrap-anywhere whitespace-pre-wrap">{json}</pre>
    </ResultSection>
  );
}
