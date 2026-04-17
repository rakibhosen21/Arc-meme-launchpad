// Uploads a File to IPFS via Pinata. Requires VITE_PINATA_JWT (upload-only JWT
// from pinata.cloud — safe to expose client-side if scoped to pinning only).
// Returns a gateway URL. If no JWT is configured, throws and the caller falls
// back to the raw URL input.

const PINATA_JWT = import.meta.env.VITE_PINATA_JWT as string | undefined;
const PINATA_GATEWAY = (import.meta.env.VITE_PINATA_GATEWAY as string | undefined)
  ?? 'https://gateway.pinata.cloud/ipfs';

export const hasIpfsUpload = () => !!PINATA_JWT;

export async function uploadToIPFS(file: File): Promise<string> {
  if (!PINATA_JWT) throw new Error('VITE_PINATA_JWT not set — cannot upload.');
  const form = new FormData();
  form.append('file', file);
  form.append(
    'pinataMetadata',
    JSON.stringify({ name: file.name, keyvalues: { app: 'arc-meme-launchpad' } })
  );

  const res = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
    method: 'POST',
    headers: { Authorization: `Bearer ${PINATA_JWT}` },
    body: form,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Pinata upload failed (${res.status}): ${text}`);
  }
  const { IpfsHash } = (await res.json()) as { IpfsHash: string };
  return `${PINATA_GATEWAY}/${IpfsHash}`;
}

/// Resolve any URI (http, https, ipfs://, or plain CID) to a displayable URL.
export function resolveImageURI(uri?: string): string {
  if (!uri) return '';
  if (uri.startsWith('ipfs://')) return `${PINATA_GATEWAY}/${uri.replace('ipfs://', '')}`;
  return uri;
}
