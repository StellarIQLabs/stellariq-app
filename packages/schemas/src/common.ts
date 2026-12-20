import { z } from 'zod';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STRKEY_LENGTH = 56;
const STRKEY_PAYLOAD_BYTES = 35;
const VERSION_ACCOUNT = 6 << 3;
const VERSION_CONTRACT = 2 << 3;

/** Unpadded RFC 4648 base32 decode; null when a character is outside the alphabet. */
function base32Decode(input: string): Uint8Array | null {
  const out: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of input) {
    const index = BASE32_ALPHABET.indexOf(ch);
    if (index < 0) return null;
    buffer = ((buffer << 5) | index) & 0xffff;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >>> bits) & 0xff);
    }
  }
  return Uint8Array.from(out);
}

/** CRC-16/XMODEM, the checksum appended to every strkey payload. */
function crc16xmodem(bytes: Uint8Array): number {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

/** Checks the version byte (G = account, C = contract) and the trailing checksum. */
function isValidStrKey(value: string): boolean {
  const bytes = base32Decode(value);
  if (!bytes || bytes.length !== STRKEY_PAYLOAD_BYTES) return false;
  const expectedVersion = value.startsWith('G') ? VERSION_ACCOUNT : VERSION_CONTRACT;
  if (bytes[0] !== expectedVersion) return false;
  const checksum = (bytes[33] ?? 0) | ((bytes[34] ?? 0) << 8);
  return checksum === crc16xmodem(bytes.subarray(0, 33));
}

/** `?page=&limit=` pagination, capped to protect the API. */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** Consistent error envelope returned by every endpoint. */
export const apiErrorSchema = z.object({
  error: z.string(),
  message: z.string(),
  statusCode: z.number().int(),
});

/**
 * A Stellar account (G...) or contract (C...) address, checked for length,
 * prefix and the strkey checksum. Use it for every address path or body field.
 */
export const stellarAddressSchema = z
  .string()
  .length(STRKEY_LENGTH, `Stellar address must be ${STRKEY_LENGTH} characters.`)
  .regex(/^[GC]/, 'Stellar address must start with G or C.')
  .refine(isValidStrKey, 'Stellar address checksum is invalid.');

export type StellarAddress = z.infer<typeof stellarAddressSchema>;
