import { InputError, type TextResult } from "@/lib/text-tool";

/** Checked in this order, because browsers claim to be others: Edge says it is Chrome, and Chrome says it is Safari. */
const BROWSERS: [RegExp, string][] = [
  [/\bInstagram ([\d.]+)/, "Instagram, inside the app"],
  [/\bFBAV\/([\d.]+)/, "Facebook, inside the app"],
  [/\b(?:musical_ly|BytedanceWebview|trill)\w*[_/ ]([\d.]+)/, "TikTok, inside the app"],
  [/\bLine\/([\d.]+)/, "LINE, inside the app"],
  [/\b(?:Edg|EdgA|EdgiOS|Edge)\/([\d.]+)/, "Edge"],
  [/\b(?:OPR|OPX|OPT|Opera)\/([\d.]+)/, "Opera"],
  [/\bSamsungBrowser\/([\d.]+)/, "Samsung Internet"],
  [/\bUC ?Browser\/([\d.]+)/, "UC Browser"],
  [/\bYaBrowser\/([\d.]+)/, "Yandex Browser"],
  [/\bVivaldi\/([\d.]+)/, "Vivaldi"],
  [/\bMiuiBrowser\/([\d.]+)/, "Mi Browser"],
  [/\bDuckDuckGo\/([\d.]+)/, "DuckDuckGo"],
  [/\bFxiOS\/([\d.]+)/, "Firefox"],
  [/\bFirefox\/([\d.]+)/, "Firefox"],
  [/\bCriOS\/([\d.]+)/, "Chrome"],
  [/\bHeadlessChrome\/([\d.]+)/, "Chrome without a window, used by programs"],
  [/; wv\).*\bChrome\/([\d.]+)/, "Android WebView, inside an app"],
  [/\bChrome\/([\d.]+)/, "Chrome or a browser based on it"],
  [/\bVersion\/([\d.]+).*\bSafari\//, "Safari"],
  [/\bMSIE ([\d.]+)/, "Internet Explorer"],
  [/\bTrident\/.*\brv:([\d.]+)/, "Internet Explorer"],
];
const PROGRAMS: [RegExp, string][] = [
  [/^curl\/([\d.]+)/, "curl"], [/^Wget\/([\d.]+)/, "Wget"], [/^python-requests\/([\d.]+)/, "Python Requests"], [/^Python-urllib\/([\d.]+)/, "Python urllib"], [/^okhttp\/([\d.]+)/, "OkHttp, an Android library"],
  [/^Go-http-client\/([\d.]+)/, "Go"], [/^PostmanRuntime\/([\d.]+)/, "Postman"], [/^axios\/([\d.]+)/, "Axios"], [/^node(?:-fetch)?(?:\/([\d.]+))?$/, "Node.js"], [/^Java\/([\d._]+)/, "Java"], [/^WhatsApp\/([\d.]+)/, "WhatsApp, for link previews"], [/^sqlmap\/([\d.]+)/, "sqlmap, a hacking tool"],
];
/** The name of a bot: a word that ends in bot, crawler or spider. */
const BOT = /\b([\w-]{0,40}(?:bot|crawler|spider|externalhit|Slurp|preview))\b(?:\/([\d.]+))?/i;
const WINDOWS: Record<string, string> = { "10.0": "10 or 11", "6.3": "8.1", "6.2": "8", "6.1": "7", "6.0": "Vista", "5.1": "XP" };

type Row = { label: string; value: string };

function readSystem(text: string): { system: string | null; note?: string } {
  const windows = /Windows NT ([\d.]+)/.exec(text);
  if (windows) return { system: `Windows ${WINDOWS[windows[1]] ?? `NT ${windows[1]}`}`, note: windows[1] === "10.0" ? "Windows 11 also says Windows NT 10.0." : undefined };
  const ios = /\b(?:iPhone )?OS (\d+(?:_\d+)*) like Mac OS X/.exec(text);
  if (ios) return { system: `${/iPad/.test(text) ? "iPadOS" : "iOS"} ${ios[1].replaceAll("_", ".")}` };
  const android = /Android(?: ([\d.]+))?/.exec(text);
  if (android)
    return { system: `Android${android[1] ? ` ${android[1]}` : ""}`, note: /Android 10; K\)/.test(text) ? "Chrome hides the real Android version and model behind “Android 10; K”." : undefined };
  const mac = /Mac OS X (\d+(?:[._]\d+)*)/.exec(text);
  if (mac) {
    const version = mac[1].replaceAll("_", ".");
    return version.startsWith("10.15") ? { system: "macOS 10.15 or newer", note: "Newer versions of macOS also say 10.15. An iPad can look like a Mac too." } : { system: `macOS ${version}` };
  }
  if (/CrOS/.test(text)) return { system: "ChromeOS" };
  const linux = /\b(Ubuntu|Fedora|Debian)\b/.exec(text);
  return { system: linux ? `Linux (${linux[1]})` : /Linux|X11/.test(text) ? "Linux" : null };
}

function readEngine(text: string): string | null {
  if (/\bTrident\//.test(text)) return "Trident";
  // Apple requires its own engine on iPhones and iPads, whatever the browser is called.
  if (/\b(?:iPhone|iPad|iPod)\b/.test(text)) return "WebKit";
  if (/\bGecko\/[\d.]+/.test(text) && /\bFirefox\//.test(text)) return "Gecko";
  if (/\bChrome\//.test(text)) return "Blink";
  return /\bAppleWebKit\//.test(text) ? "WebKit" : null;
}

function readDevice(text: string): string | null {
  if (/iPad|Tablet|Android(?!.*Mobile)/.test(text)) return "Tablet or TV";
  if (/iPhone|iPod|Mobile/.test(text)) return "Phone";
  return /Windows NT|Macintosh|X11|CrOS/.test(text) ? "Computer" : null;
}

const named = (list: [RegExp, string][], text: string): string | null => {
  for (const [pattern, name] of list) {
    const match = pattern.exec(text);
    if (match) return match[1] ? `${name}, version ${match[1]}` : name;
  }
  return null;
};

export function parseUserAgent(input: string): TextResult {
  const text = input.trim().replace(/^User-Agent:\s*/i, "");
  if (!text) throw new InputError("Enter a user agent.");
  if (text.length > 2_000) throw new InputError("This is too long for a user agent. Enter one at a time.");
  const row = (label: string, value: string | null): Row[] => (value ? [{ label, value }] : []);

  const program = named(PROGRAMS, text);
  const bot = program ? null : BOT.exec(text);
  if (program) return { rows: row("Program", program) };
  const { system, note } = readSystem(text);
  if (bot)
    return {
      notice: { title: "This says it is a bot", text: "Anyone can copy the name of a well-known bot. Google and Bing explain how to check the IP address behind it." },
      rows: [...row("Bot", bot[2] ? `${bot[1]}, version ${bot[2]}` : bot[1]), ...row("System", system)],
    };

  const model = /Android [\d.]+; (?:[a-z]{2}-[a-z]{2}; )?([^;)]{2,60}?)(?: Build\/[^;)]*)?[;)]/i.exec(text)?.[1];
  const rows = [...row("Browser", named(BROWSERS, text)), ...row("Engine", readEngine(text)), ...row("System", system), ...row("Device", readDevice(text)), ...row("Model", model && !/^(?:K|wv|Mobile|Tablet)$/.test(model) ? model : null)];
  if (rows.length === 0) throw new InputError("Nothing in this user agent is known. It may belong to a small program, or be made up.");
  return { notice: note ? { tone: "neutral", title: "Not everything can be known", text: note } : undefined, rows };
}
