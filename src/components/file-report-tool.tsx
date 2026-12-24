"use client";

import { ExportJsonButton } from "@/components/export-json-button";
import { FileField, FileStatus, useOpenedFile } from "@/components/file-field";
import { ReportView } from "@/components/report-tool";
import { VerdictAura, VerdictRegion } from "@/components/verdict-aura";
import type { Report } from "@/lib/report";
import { failedCheck } from "@/lib/verdict";

type Options = {
  slug: string;
  label: string;
  accept?: string;
  hint: string;
  /** Also takes a picture from the clipboard. */
  paste?: boolean;
  sample: { label: string; file: string; name?: string };
  maxMegabytes: number;
  /** Small print under the result: what it does not cover. */
  about?: string;
  /** The tool judges a risk: every report of it has a level. */
  risk?: true;
  /** Throws FileError when the file cannot be used. */
  read: (file: File) => Promise<Report>;
};

/** Makes the page of a tool that reads a file in the browser and answers with a report. */
export function fileReportTool({ slug, label, accept, hint, paste, sample, maxMegabytes, about, risk, read }: Options) {
  return function FileReportTool() {
    const { state, open } = useOpenedFile(read, maxMegabytes * 1024 * 1024);
    return (
      <>
        <FileField label={label} accept={accept} hint={hint} paste={paste} sample={sample} onFile={(getFile) => void open(getFile)} />
        {risk ? (
          <VerdictRegion>
            {state.status === "loading" && <VerdictAura key="aura" loading="Reading the file" />}
            {state.status === "failed" && <VerdictAura key="aura" {...failedCheck(state.message)} />}
            {state.status === "done" && state.result.notice.level && <VerdictAura key="aura" {...state.result.notice} />}
          </VerdictRegion>
        ) : (
          <FileStatus state={state} />
        )}
        {state.status === "done" && (
          <div key={state.turn}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="min-w-0 font-mono font-medium wrap-anywhere">{state.name}</h2>
              <ExportJsonButton data={state.result} filename={`telisik-${slug}.json`} />
            </div>
            <ReportView report={state.result} about={about} />
          </div>
        )}
      </>
    );
  };
}
