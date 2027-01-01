import { X509Certificate } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { generate } from 'selfsigned';

/**
 * A certificate for this computer's Wi-Fi addresses. Phones give the camera only to https pages.
 * It is made here, never leaves the .data folder, and is renewed when the address changes or it nears expiry.
 */
export async function certificate(file: string, ips: string[]): Promise<{ key: string; cert: string }> {
  if (existsSync(file)) {
    const saved = JSON.parse(readFileSync(file, 'utf8')) as { key: string; cert: string };
    const x = new X509Certificate(saved.cert);
    if (ips.every((ip) => x.checkIP(ip)) && Date.parse(x.validTo) > Date.now() + 7 * 864e5) return saved;
  }
  const made = await generate([{ name: 'commonName', value: 'Kuya on this computer' }], {
    algorithm: 'sha256',
    notAfterDate: new Date(Date.now() + 365 * 864e5),
    extensions: [
      { name: 'basicConstraints', cA: false },
      { name: 'extKeyUsage', serverAuth: true },
      { name: 'subjectAltName', altNames: [{ type: 2, value: 'localhost' }, ...ips.map((ip) => ({ type: 7 as const, ip }))] },
    ],
  });
  const pair = { key: made.private, cert: made.cert };
  writeFileSync(file, JSON.stringify(pair), { mode: 0o600 });
  return pair;
}
