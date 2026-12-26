import type { Detection, InputKind } from "@/lib/detect-input";

// Metadata only. The browser loads this file on every page, so do not import
// tool components or server code here.

/** In the order of the home page: what most people come for first. */
export const CATEGORIES = ["Anti-fraud", "Domain", "Email", "Network", "Website", "Account", "File", "Username", "Developer", "Encoding", "Research", "Guide"] as const;

export type ToolMeta = {
  slug: string;
  name: string;
  summary: string;
  category: (typeof CATEGORIES)[number];
  /** Indonesian names and other words people search for. */
  alsoKnownAs?: string;
  /** Kinds of home page input this tool is suggested for. */
  accepts: InputKind[];
  runsIn: "browser" | "server" | "both";
  /** Third-party service it depends on, or null when it needs none. */
  service: string | null;
  /** The service only works with an API key, which may be missing. */
  needsKey?: true;
  /** Answers a narrow question, so it is suggested after the general tools. */
  narrow?: true;
  available: boolean;
};

export const TOOLS: ToolMeta[] = [
  { slug: "dns-lookup", name: "DNS Lookup", summary: "See where a domain points and who runs its DNS and email.", category: "Domain", alsoKnownAs: "cek dns", accepts: ["domain"], runsIn: "server", service: "Cloudflare DoH", available: true },
  { slug: "whois", name: "WHOIS / RDAP", summary: "Find out when a domain was registered and through whom.", category: "Domain", alsoKnownAs: "cek umur domain pemilik tanggal daftar", accepts: ["domain"], runsIn: "server", service: "domain registries (RDAP)", available: true },
  { slug: "subdomain-finder", name: "Subdomain Finder", summary: "List subdomains seen in public certificates.", category: "Domain", alsoKnownAs: "cari subdomain", accepts: ["domain"], runsIn: "server", service: "crt.sh", available: true },
  { slug: "email-auth-checker", name: "SPF/DMARC Checker", summary: "Check whether a domain is protected against email spoofing.", category: "Email", alsoKnownAs: "cek email palsu dkim", accepts: ["domain"], runsIn: "server", service: "Cloudflare DoH", available: true },
  { slug: "email-header-analyzer", name: "Email Header Analyzer", summary: "Trace the route an email took and spot forged senders.", category: "Email", alsoKnownAs: "analisis header email", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "ip-info", name: "IP Info", summary: "See open ports and known weaknesses of an IP address.", category: "Network", alsoKnownAs: "cek ip port", accepts: ["ip"], runsIn: "server", service: "Shodan InternetDB", available: true },
  { slug: "ip-reputation", name: "IP Reputation", summary: "Check whether an IP address was reported for abuse.", category: "Network", alsoKnownAs: "reputasi ip", accepts: ["ip"], runsIn: "server", service: "AbuseIPDB", needsKey: true, available: true },
  { slug: "job-offer-checker", name: "Job Offer Checker", summary: "Find signs of a scam in a job offer.", category: "Anti-fraud", alsoKnownAs: "cek loker lowongan kerja palsu penipuan", accepts: [], runsIn: "both", service: "domain registries (RDAP)", available: true },
  { slug: "url-scanner", name: "URL Scanner", summary: "Open a suspicious link in a remote browser instead of yours.", category: "Anti-fraud", alsoKnownAs: "pindai cek link mencurigakan", accepts: ["url", "domain"], runsIn: "server", service: "urlscan.io", needsKey: true, available: true },
  { slug: "file-hash-checker", name: "File Hash Checker", summary: "Check a file against known malware without uploading it.", category: "Anti-fraud", alsoKnownAs: "cek file virus berkas", accepts: [], runsIn: "both", service: "VirusTotal", needsKey: true, available: true },
  { slug: "short-link-expander", name: "Short Link Expander", summary: "See where a short link leads before opening it.", category: "Anti-fraud", alsoKnownAs: "buka link pendek", accepts: ["url"], runsIn: "server", service: null, available: true },
  { slug: "security-headers", name: "Security Headers", summary: "Check which browser protections a website turns on.", category: "Website", alsoKnownAs: "cek keamanan situs web", accepts: ["url", "domain"], runsIn: "server", service: null, available: true },
  { slug: "tech-detector", name: "Tech Detector", summary: "Identify the software a website is built with.", category: "Website", alsoKnownAs: "teknologi situs web", accepts: ["url", "domain"], runsIn: "server", service: null, available: true },
  { slug: "web-archive", name: "Web Archive", summary: "Find older copies of a web page.", category: "Website", alsoKnownAs: "arsip web", accepts: ["url", "domain"], runsIn: "server", service: "Wayback Machine", available: true },
  { slug: "username-checker", name: "Username Checker", summary: "See which sites have an account with a given username.", category: "Username", alsoKnownAs: "cek nama pengguna", accepts: ["username"], runsIn: "server", service: "the public pages of about 270 sites", available: true },
  { slug: "password-breach-check", name: "Password Breach Check", summary: "Check whether a password has appeared in a data breach.", category: "Account", alsoKnownAs: "cek kata sandi bocor", accepts: [], runsIn: "browser", service: "Pwned Passwords", available: true },
  { slug: "password-generator", name: "Password Generator", summary: "Create a strong random password.", category: "Account", alsoKnownAs: "buat kata sandi", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "exif-reader", name: "EXIF Reader & Remover", summary: "See and remove hidden data in a photo, such as its location.", category: "File", alsoKnownAs: "hapus metadata foto lokasi", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "jwt-decoder", name: "JWT Decoder", summary: "Read the contents and expiry of a JSON Web Token.", category: "Developer", alsoKnownAs: "baca token", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "dork-builder", name: "Dork Builder", summary: "Build precise search engine queries.", category: "Research", alsoKnownAs: "pencarian google", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "lost-phone-guide", name: "Lost Phone Guide", summary: "Steps to secure your accounts after losing your phone.", category: "Guide", alsoKnownAs: "hp hilang ponsel dicuri", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "lookalike-characters", name: "Lookalike Characters", summary: "Find letters that imitate others, and invisible ones.", category: "Anti-fraud", alsoKnownAs: "karakter tiruan homoglyph punycode huruf palsu", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "tracking-link-cleaner", name: "Tracking Link Cleaner", summary: "Remove trackers from a link before you share it.", category: "Anti-fraud", alsoKnownAs: "pembersih link pelacak utm fbclid", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "text-hash", name: "Text Hash", summary: "Compute the MD5 and SHA hashes of a text.", category: "Encoding", alsoKnownAs: "hash teks md5 sha1 sha256 sha512", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "hmac", name: "HMAC", summary: "Sign a message with a secret key.", category: "Encoding", alsoKnownAs: "tanda tangan webhook", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "base64", name: "Base64", summary: "Encode text as Base64, or decode it.", category: "Encoding", alsoKnownAs: "ubah encode decode", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "base32", name: "Base32", summary: "Encode text as Base32, or decode it.", category: "Encoding", alsoKnownAs: "ubah encode decode", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "hex-binary", name: "Hex & Binary", summary: "Convert text to hexadecimal and binary, and back.", category: "Encoding", alsoKnownAs: "heksadesimal biner", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "url-encoder", name: "URL Encoder", summary: "Encode text for use in a web address, or decode it.", category: "Encoding", alsoKnownAs: "url encode decode persen", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "html-entities", name: "HTML Entities", summary: "Turn special characters into HTML codes, or back.", category: "Encoding", alsoKnownAs: "html entity escape", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "rot13", name: "ROT13", summary: "Hide or reveal text by moving letters 13 places.", category: "Encoding", alsoKnownAs: "sandi caesar", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "morse-code", name: "Morse Code", summary: "Translate text to Morse code, or back.", category: "Encoding", alsoKnownAs: "sandi morse", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "hash-identifier", name: "Hash Identifier", summary: "Find out what kind of hash you are looking at.", category: "Encoding", alsoKnownAs: "identifikasi jenis hash", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "url-defanger", name: "URL Defanger", summary: "Make dangerous links safe to share in a report.", category: "Research", alsoKnownAs: "defang url ioc jinakkan link", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "log-extractor", name: "Log Extractor", summary: "Pull links, IP addresses and emails out of a log.", category: "Research", alsoKnownAs: "ekstrak url ip email dari log ioc", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "json-formatter", name: "JSON Formatter", summary: "Indent or minify JSON, and find mistakes in it.", category: "Developer", alsoKnownAs: "rapikan json validasi beautify", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "xml-formatter", name: "XML Formatter", summary: "Indent or minify XML, and find mistakes in it.", category: "Developer", alsoKnownAs: "rapikan xml validasi beautify", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "sql-formatter", name: "SQL Formatter", summary: "Lay out an SQL query so that it is easy to read.", category: "Developer", alsoKnownAs: "rapikan query database beautify", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "yaml-converter", name: "YAML Converter", summary: "Convert YAML to JSON and back, or tidy it.", category: "Developer", alsoKnownAs: "ubah yml rapikan", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "json-to-csv", name: "JSON to CSV", summary: "Turn a list in JSON into a table for a spreadsheet.", category: "Developer", alsoKnownAs: "ubah json tabel excel", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "regex-tester", name: "Regex Tester", summary: "Try a regular expression on a text.", category: "Developer", alsoKnownAs: "uji regex pola teks", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "text-diff", name: "Text Diff", summary: "See which lines differ between two texts.", category: "Developer", alsoKnownAs: "diff bandingkan perbedaan teks", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "uuid-generator", name: "UUID Generator", summary: "Make random UUIDs, or read when one was made.", category: "Developer", alsoKnownAs: "buat uuid guid", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "timestamp-converter", name: "Timestamp Converter", summary: "Convert Unix time to a date, and back.", category: "Developer", alsoKnownAs: "ubah waktu epoch tanggal unix", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "cron-explainer", name: "Cron Explainer", summary: "Read a cron schedule in words, with its next runs.", category: "Developer", alsoKnownAs: "jadwal cron crontab", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "user-agent-parser", name: "User-Agent Parser", summary: "Find out which browser and system a user agent claims.", category: "Developer", alsoKnownAs: "baca user agent peramban", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "chmod-calculator", name: "Chmod Calculator", summary: "Work out the permissions of a file on Linux or macOS.", category: "Developer", alsoKnownAs: "hitung izin berkas hak akses", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "bcrypt", name: "Bcrypt", summary: "Hash a password, or check one against a hash.", category: "Encoding", alsoKnownAs: "hash kata sandi", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "aes-encryption", name: "AES Encryption", summary: "Encrypt text with a password, or decrypt it.", category: "Encoding", alsoKnownAs: "enkripsi dekripsi teks rahasia", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "reverse-dns", name: "Reverse DNS", summary: "Find the name that belongs to an IP address.", category: "Domain", alsoKnownAs: "ptr nama host dari ip", accepts: ["ip"], runsIn: "server", service: "Cloudflare DoH", available: true },
  { slug: "mx-lookup", name: "MX Lookup", summary: "See which servers receive the email of a domain.", category: "Domain", alsoKnownAs: "cek server email surat", accepts: ["domain"], runsIn: "server", service: "Cloudflare DoH", available: true },
  { slug: "txt-lookup", name: "TXT Lookup", summary: "Read the TXT records of a domain and what they are for.", category: "Domain", alsoKnownAs: "verifikasi domain catatan teks", accepts: ["domain"], runsIn: "server", service: "Cloudflare DoH", available: true },
  { slug: "ns-lookup", name: "NS Lookup", summary: "See which name servers run a domain, and whether they exist.", category: "Domain", alsoKnownAs: "cek nameserver nslookup", accepts: ["domain"], runsIn: "server", service: "Cloudflare DoH", available: true },
  { slug: "caa-lookup", name: "CAA Lookup", summary: "See who may make certificates for a domain.", category: "Domain", alsoKnownAs: "izin penerbit sertifikat ssl", accepts: ["domain"], runsIn: "server", service: "Cloudflare DoH", available: true },
  { slug: "dns-propagation", name: "DNS Propagation", summary: "Compare what public DNS services answer after a change.", category: "Domain", alsoKnownAs: "propagasi dns perubahan menyebar", accepts: ["domain"], runsIn: "server", service: "six public DNS services", available: true },
  { slug: "dnssec-checker", name: "DNSSEC Checker", summary: "Check whether the DNS of a domain is signed and valid.", category: "Domain", alsoKnownAs: "cek tanda tangan dns", accepts: ["domain"], runsIn: "server", service: "Cloudflare DoH", available: true },
  { slug: "domain-age", name: "Domain Age", summary: "Find out how old a domain is.", category: "Domain", alsoKnownAs: "umur domain usia kapan dibuat", accepts: ["domain"], runsIn: "server", service: "domain registries (RDAP)", available: true },
  { slug: "domain-availability", name: "Domain Availability", summary: "Check whether a domain name is still free.", category: "Domain", alsoKnownAs: "ketersediaan domain kosong tersedia beli", accepts: [], runsIn: "server", service: "Cloudflare DoH and domain registries (RDAP)", available: true },
  { slug: "punycode-converter", name: "Punycode Converter", summary: "Convert international domain names to xn-- and back.", category: "Domain", alsoKnownAs: "ubah domain idn xn", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "dkim-checker", name: "DKIM Checker", summary: "Look up the keys that sign the email of a domain.", category: "Email", alsoKnownAs: "cek dkim selector kunci email", accepts: ["domain"], runsIn: "server", service: "Cloudflare DoH", available: true },
  { slug: "bimi-checker", name: "BIMI Checker", summary: "Check the logo that mail apps show for a domain.", category: "Email", alsoKnownAs: "cek logo email", accepts: ["domain"], runsIn: "server", service: "Cloudflare DoH and the site with the logo", available: true },
  { slug: "spf-generator", name: "SPF Generator", summary: "Write an SPF record for your domain.", category: "Email", alsoKnownAs: "buat spf record email", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "dmarc-generator", name: "DMARC Generator", summary: "Write a DMARC record for your domain.", category: "Email", alsoKnownAs: "buat dmarc record email", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "disposable-email-checker", name: "Disposable Email Checker", summary: "Find out whether an address is from a throwaway email service.", category: "Email", alsoKnownAs: "email sekali pakai sementara temp mail", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "up-or-down", name: "Up or Down", summary: "Find out whether a website is down for everyone or just for you.", category: "Website", alsoKnownAs: "cek web down mati error tidak bisa dibuka uptime", accepts: ["url","domain"], narrow: true, runsIn: "server", service: null, available: true },
  { slug: "response-time", name: "Response Time", summary: "Measure how fast a website answers.", category: "Website", alsoKnownAs: "waktu respons kecepatan web lambat ttfb", accepts: ["url","domain"], narrow: true, runsIn: "server", service: null, available: true },
  { slug: "http-headers", name: "HTTP Headers", summary: "Read the headers a website sends, with explanations.", category: "Website", alsoKnownAs: "lihat header http respons", accepts: ["url","domain"], narrow: true, runsIn: "server", service: null, available: true },
  { slug: "redirect-checker", name: "Redirect Checker", summary: "Follow the redirects of a page and find mistakes in them.", category: "Website", alsoKnownAs: "rantai pengalihan redirect chain 301 302 www", accepts: ["url","domain"], narrow: true, runsIn: "server", service: null, available: true },
  { slug: "ssl-checker", name: "SSL Checker", summary: "Check the certificate of a website and when it expires.", category: "Website", alsoKnownAs: "cek sertifikat ssl tls https kedaluwarsa", accepts: ["domain"], narrow: true, runsIn: "server", service: null, available: true },
  { slug: "robots-txt-checker", name: "Robots.txt Checker", summary: "See which search engines and AI crawlers may visit a page.", category: "Website", alsoKnownAs: "cek robots txt crawler perayap", accepts: ["url","domain"], narrow: true, runsIn: "server", service: null, available: true },
  { slug: "sitemap-checker", name: "Sitemap Checker", summary: "Find the sitemap of a website, count its pages and spot mistakes.", category: "Website", alsoKnownAs: "cek peta situs sitemap xml", accepts: ["url","domain"], narrow: true, runsIn: "server", service: null, available: true },
  { slug: "link-preview", name: "Link Preview", summary: "See how a link looks when you share it.", category: "Website", alsoKnownAs: "pratinjau link meta og open graph whatsapp", accepts: ["url","domain"], narrow: true, runsIn: "server", service: null, available: true },
  { slug: "cookie-checker", name: "Cookie Checker", summary: "List the cookies a website sets before you agree to anything.", category: "Website", alsoKnownAs: "cek kuki pelacak consent", accepts: ["url","domain"], narrow: true, runsIn: "server", service: null, available: true },
  { slug: "hsts-checker", name: "HSTS Checker", summary: "Check whether browsers always use HTTPS for a domain.", category: "Website", alsoKnownAs: "cek hsts preload https", accepts: ["domain"], narrow: true, runsIn: "server", service: "hstspreload.org", available: true },
  { slug: "compression-checker", name: "Compression Checker", summary: "See how much smaller gzip and Brotli make a page.", category: "Website", alsoKnownAs: "cek kompresi gzip brotli zstd ukuran", accepts: ["url","domain"], narrow: true, runsIn: "server", service: null, available: true },
  { slug: "security-txt-checker", name: "Security.txt Checker", summary: "Find out where to report a security problem of a website.", category: "Website", alsoKnownAs: "cek security txt lapor celah kontak keamanan", accepts: ["domain"], narrow: true, runsIn: "server", service: null, available: true },
  { slug: "my-ip", name: "My IP", summary: "See the address that websites see when you visit.", category: "Network", alsoKnownAs: "ip saya alamat ip publik", accepts: [], runsIn: "server", service: null, available: true },
  { slug: "asn-lookup", name: "ASN Lookup", summary: "Find out which network an IP address belongs to.", category: "Network", alsoKnownAs: "cek asn penyedia internet isp jaringan pemilik ip", accepts: ["ip"], runsIn: "server", service: "Team Cymru, through Cloudflare DoH, and RIPEstat", available: true },
  { slug: "email-blocklist-checker", name: "Email Blocklist Checker", summary: "Check whether a mail server is on a spam list.", category: "Network", alsoKnownAs: "cek blacklist ip email daftar hitam rbl dnsbl", accepts: ["ip"], narrow: true, runsIn: "server", service: "ten blocklists, through Cloudflare DoH", available: true },
  { slug: "subnet-calculator", name: "Subnet Calculator", summary: "Work out the addresses of a network, and split it.", category: "Network", alsoKnownAs: "kalkulator subnet mask netmask hitung", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "cidr-converter", name: "CIDR Converter", summary: "Turn network blocks into ranges, and ranges into blocks.", category: "Network", alsoKnownAs: "cidr ke range rentang ip", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "ipv4-to-ipv6", name: "IPv4 to IPv6", summary: "Write an IPv4 address in its IPv6 forms, and back.", category: "Network", alsoKnownAs: "ubah ipv4 ke ipv6 konversi", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "mac-vendor", name: "MAC Vendor", summary: "Find the maker of a device from its MAC address.", category: "Network", alsoKnownAs: "cek vendor mac address pembuat perangkat oui", accepts: [], runsIn: "server", service: null, available: true },
  { slug: "lookalike-domains", name: "Lookalike Domains", summary: "Find registered domains that resemble yours, or see whom a domain imitates.", category: "Anti-fraud", alsoKnownAs: "cek domain mirip brand palsu tiruan typosquatting", accepts: ["domain"], narrow: true, runsIn: "server", service: "Cloudflare DoH", available: true },
  { slug: "qr-code-reader", name: "QR Code Reader", summary: "See what a QR code holds before you open or pay it.", category: "Anti-fraud", alsoKnownAs: "baca pindai scan qr decoder qris palsu barcode", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "scam-chat-checker", name: "Scam Chat Checker", summary: "Find signs of a scam in a message.", category: "Anti-fraud", alsoKnownAs: "cek pola chat penipuan wa whatsapp sms otp undangan apk", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "social-account-checker", name: "Social Account Checker", summary: "See which social platforms a username is on, and look at the profile.", category: "Anti-fraud", alsoKnownAs: "cek akun sosmed medsos media sosial instagram tiktok facebook palsu", accepts: ["username"], runsIn: "server", service: "TikTok and the public pages of about 115 platforms", available: true },
  { slug: "scam-number-checker", name: "Scam Number Checker", summary: "Judge a message from an unknown number, and find where to look it up.", category: "Anti-fraud", alsoKnownAs: "cek nomor penipu hp telepon wa whatsapp aduan nomor lapor", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "phishing-quiz", name: "Phishing Quiz", summary: "Practise telling fake messages from real ones.", category: "Anti-fraud", alsoKnownAs: "kuis phishing latihan belajar penipuan", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "online-shop-checklist", name: "Online Shop Checklist", summary: "Check a shop step by step before you pay.", category: "Anti-fraud", alsoKnownAs: "checklist cek toko online olshop penipu rekening", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "pdf-metadata", name: "PDF Metadata", summary: "See who made a PDF, with what, and whether it was changed later.", category: "File", alsoKnownAs: "lihat metadata pdf penulis berkas dokumen", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "office-metadata", name: "Office Metadata", summary: "Find names, comments and hidden parts in Word, Excel and PowerPoint files.", category: "File", alsoKnownAs: "lihat metadata word excel powerpoint docx xlsx pptx dokumen", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "file-checksum", name: "File Checksum", summary: "Calculate the hashes of a file and compare them.", category: "File", alsoKnownAs: "hash file berkas md5 sha256 checksum integritas", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "file-type-checker", name: "File Type Checker", summary: "See what a file really is, whatever its name says.", category: "File", alsoKnownAs: "cek tipe jenis file berkas ekstensi palsu magic bytes apk", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "passphrase-generator", name: "Passphrase Generator", summary: "Create a strong password out of ordinary words.", category: "Account", alsoKnownAs: "buat frasa sandi passphrase diceware kata", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "password-strength", name: "Password Strength", summary: "See how long a password would stand up to guessing.", category: "Account", alsoKnownAs: "cek kekuatan password kata sandi kuat lemah", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "totp-codes", name: "TOTP Codes", summary: "Get the one-time codes for a two-step login key.", category: "Account", alsoKnownAs: "kode totp otp authenticator 2fa verifikasi dua langkah", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "image-redactor", name: "Image Redactor", summary: "Cover private parts of an image for good.", category: "File", alsoKnownAs: "sensor gambar foto ktp blur tutup", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "image-compare", name: "Image Compare", summary: "See whether two images are the same and where they differ.", category: "File", alsoKnownAs: "banding gambar foto perbedaan mirip", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "error-level-analysis", name: "Error Level Analysis", summary: "Look for traces of editing in a photo.", category: "File", alsoKnownAs: "ela foto editan manipulasi forensik", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "video-frames", name: "Video Frames", summary: "Save sharp still images from a video.", category: "File", alsoKnownAs: "frame video potong ambil gambar screenshot", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "text-from-image", name: "Text from Image", summary: "Copy the text out of a screenshot or photo.", category: "File", alsoKnownAs: "ocr teks dari gambar tulisan foto", accepts: [], runsIn: "browser", service: null, available: true },
];

export const findTool = (slug: string) => TOOLS.find((tool) => tool.slug === slug);

export type Suggestion = { tool: ToolMeta; input: string };

/**
 * Tools that fit the input, each with the input in the form it takes. Available ones come first, then
 * general tools before narrow ones, tools for the whole input before tools for the domain in it, and
 * tools that work without a key.
 */
export function suggestTools({ kind, value, domain }: Detection): Suggestion[] {
  return TOOLS.flatMap((tool): Suggestion[] => {
    if (tool.accepts.includes(kind)) return [{ tool, input: value }];
    if (domain && tool.accepts.includes("domain")) return [{ tool, input: domain }];
    return [];
  }).sort((a, b) => rank(a) - rank(b));
  function rank({ tool, input }: Suggestion) {
    return (tool.available ? 0 : 8) + (tool.narrow ? 4 : 0) + (input === value ? 0 : 2) + (tool.needsKey ? 1 : 0);
  }
}

/** The input goes in the fragment, which browsers never send to the server. */
export const toolHref = (slug: string, input?: string) =>
  `/tools/${slug}${input ? `#q=${encodeURIComponent(input)}` : ""}`;

/** Tells visitors where their input goes. */
export function processingNote({ runsIn, service }: ToolMeta): string {
  if (runsIn === "server") return `Runs on Telisik's server${service ? ` and uses ${service}` : ""}.`;
  if (runsIn === "both") return `Runs partly in your browser and partly on Telisik's server${service ? `, using ${service}` : ""}.`;
  return service
    ? `Runs in your browser and uses ${service}.`
    : "Runs in your browser. Nothing you enter is sent anywhere.";
}
