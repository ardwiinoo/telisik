import { isIP } from "node:net";
import { connect, type DetailedPeerCertificate } from "node:tls";
import { checkedLookup, explain, privateAddress, PUBLIC_WEB, type Policy } from "./safe-fetch";

export type TlsAnswer = {
  /** The certificate of the site, with the ones that signed it under `issuerCertificate`. */
  certificate: DetailedPeerCertificate;
  /** Why the certificate is not trusted, as a code of Node. Null when it is. */
  problem: string | null;
  /** Such as TLSv1.3. */
  protocol: string;
  cipher: string;
  /** What the site speaks after the handshake, such as h2. */
  speaks: string | null;
};

/**
 * Shakes hands with a site that a user named, to read its certificate, and hangs up. Certificates that
 * are not valid are accepted, because showing what is wrong is the point. Nothing is sent afterwards.
 */
export async function readTls(domain: string, { port = 443, timeoutMs = 10_000 } = {}, policy: Policy = PUBLIC_WEB): Promise<TlsAnswer> {
  // An address is never looked up, so the lookup below cannot refuse it.
  if (isIP(domain) && !policy.isAllowedAddress(domain)) throw privateAddress();
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    return await new Promise<TlsAnswer>((resolve, reject) => {
      const socket = connect({
        host: domain,
        servername: domain,
        port,
        lookup: checkedLookup(policy),
        rejectUnauthorized: false,
        ALPNProtocols: ["h2", "http/1.1"],
      });
      const stop = () => socket.destroy(Object.assign(new Error(), { code: "ETIMEDOUT" }));
      signal.addEventListener("abort", stop, { once: true });
      socket.on("error", reject);
      socket.on("close", () => {
        signal.removeEventListener("abort", stop);
        reject(new Error("closed"));
      });
      socket.on("secureConnect", () => {
        const { authorizationError: problem } = socket;
        resolve({
          certificate: socket.getPeerCertificate(true),
          problem: socket.authorized ? null : String((problem as { code?: unknown } | null)?.code ?? problem),
          protocol: socket.getProtocol() ?? "unknown",
          cipher: socket.getCipher().standardName ?? socket.getCipher().name,
          speaks: socket.alpnProtocol || null,
        });
        socket.destroy();
      });
    });
  } catch (error) {
    throw explain(error, signal);
  }
}
