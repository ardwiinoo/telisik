export type IpInfo = { ip: string; checkedAt: string } & (
  | { status: "unknown" }
  | { status: "found"; ports: number[]; hostnames: string[]; software: string[]; tags: string[]; vulnerabilities: string[] }
);

const PORTS: Record<number, string> = {
  21: "FTP", 22: "SSH", 23: "Telnet", 25: "Mail (SMTP)", 53: "DNS", 80: "Web (HTTP)", 110: "Mail (POP3)", 123: "NTP", 143: "Mail (IMAP)",
  161: "SNMP", 389: "LDAP", 443: "Web (HTTPS)", 445: "Windows file sharing", 465: "Mail (SMTPS)", 587: "Mail (submission)", 993: "Mail (IMAPS)",
  995: "Mail (POP3S)", 1194: "OpenVPN", 1433: "SQL Server", 1723: "PPTP", 2082: "cPanel", 2083: "cPanel", 2086: "WHM", 2087: "WHM", 3306: "MySQL",
  3389: "Remote Desktop", 5432: "PostgreSQL", 5900: "VNC", 6379: "Redis", 8080: "Web (alternative)", 8443: "Web (alternative)", 9200: "Elasticsearch",
  11211: "Memcached", 27017: "MongoDB",
};
/** What usually runs on a port. Any program can use any port. */
export const usualService = (port: number) => PORTS[port];
