import type { Worker } from "tesseract.js";
import { drawOn, openImage } from "@/lib/image";

export type Progress = { step: string; /** From 0 to 1. */ share: number };
export type Recognised = { text: string; /** From 0 to 100. */ confidence: number };

const STEPS: Record<string, string> = {
  "loading tesseract core": "Loading the reader",
  "loading language traineddata": "Loading the languages",
  "recognizing text": "Reading the text",
};

/** Small letters are read better when they are twice as large. */
const SMALL = 1_600;

/**
 * Reads text with Tesseract in a worker. Everything it loads comes from this site, see scripts/copy-ocr.mjs.
 * One reader handles one image after another; close it when the page goes away.
 */
export function createReader(onProgress: (progress: Progress) => void) {
  let worker: Promise<Worker> | null = null;

  async function start(): Promise<Worker> {
    const { createWorker, PSM } = await import("tesseract.js");
    const started = await createWorker(["ind", "eng"], 1, {
      workerPath: "/ocr/worker.min.js",
      corePath: "/ocr",
      langPath: "/ocr",
      workerBlobURL: false,
      logger: ({ status, progress }) => STEPS[status] && onProgress({ step: STEPS[status], share: progress }),
    });
    // Screenshots have blocks of text in several places. The engine writes its remarks to the console otherwise.
    await started.setParameters({ tessedit_pageseg_mode: PSM.AUTO, debug_file: "/dev/null" });
    return started;
  }

  return {
    async read(file: File): Promise<Recognised> {
      const image = await openImage(file);
      const scale = Math.max(image.width, image.height) < SMALL ? 2 : 1;
      const canvas = document.createElement("canvas");
      drawOn(canvas, image, image.width * scale, image.height * scale);
      image.close();
      worker ??= start();
      try {
        const { data } = await (await worker).recognize(canvas);
        return { text: tidy(data.text), confidence: Math.round(data.confidence) };
      } catch (error) {
        // The next try starts from nothing.
        void worker?.then((failed) => failed.terminate()).catch(() => {});
        worker = null;
        throw error;
      }
    },
    close() {
      void worker?.then((running) => running.terminate()).catch(() => {});
      worker = null;
    },
  };
}

const tidy = (text: string) => text.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
