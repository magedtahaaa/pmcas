import { HttpError } from './store.ts';

/** Largest partner logo accepted, in decoded bytes. Logos travel inside report responses as data URLs. */
export const MAX_LOGO_BYTES = 300 * 1024;

type ImageType = 'png' | 'jpeg' | 'webp';

/** The image type from the file's own first bytes; the declared type is never trusted. */
function sniffImage(bytes: Buffer): ImageType | null {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg';
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString('latin1') === 'RIFF' && bytes.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return null;
}

/**
 * Accepts a PNG, JPEG or WebP data URL and returns it in a canonical form. SVG is refused: it can carry script.
 * Throws a 400 HttpError the client can show.
 */
export function normalizeLogoDataUrl(value: string): string {
  const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value.trim());
  if (!match) {
    throw new HttpError(400, 'INVALID_LOGO', 'The logo must be a PNG, JPEG or WebP image. SVG is not accepted.');
  }
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length === 0 || bytes.length > MAX_LOGO_BYTES) {
    throw new HttpError(400, 'INVALID_LOGO', 'The logo must be smaller than 300 KB.');
  }
  const type = sniffImage(bytes);
  if (!type) {
    throw new HttpError(400, 'INVALID_LOGO', 'The logo must be a PNG, JPEG or WebP image. SVG is not accepted.');
  }
  return `data:image/${type};base64,${bytes.toString('base64')}`;
}
