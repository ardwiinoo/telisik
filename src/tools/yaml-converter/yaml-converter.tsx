"use client";

import { textTool } from "@/components/text-tool";
import { jsonToYaml, tidyYaml, yamlToJson } from "./convert";

const RUN = { yaml: yamlToJson, json: jsonToYaml, tidy: tidyYaml };
const example = "# Settings\nservice:\n    name: telisik\n    ports: [80, 443]\n    debug: false\n";

export const YamlConverter = textTool({
  label: "Input",
  modes: [
    { id: "yaml", label: "YAML to JSON", example },
    { id: "json", label: "JSON to YAML", example: '{"service":{"name":"telisik","ports":[80,443],"debug":false}}' },
    { id: "tidy", label: "Tidy YAML", example },
  ],
  modesLabel: "Convert",
  maxInput: 200_000,
  about: "Read as YAML 1.2, where yes and no are ordinary words. JSON has no comments, so they are lost in it.",
  run: (text, { mode }) => RUN[mode](text),
});
