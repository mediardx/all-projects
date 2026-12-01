import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const keyLength = 64;
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const dummySalt = randomBytes(16).toString('hex');
const dummyHash = Buffer.alloc(keyLength);

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, keyLength, options, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = await derive(password, salt);
  return `scrypt:${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash?: string) {
  const [, salt, hex] = storedHash?.split(':') ?? [];
  const target = hex ? Buffer.from(hex, 'hex') : dummyHash;
  const actual = await derive(password, salt ?? dummySalt);

  return target.length === actual.length && timingSafeEqual(target, actual) && Boolean(storedHash);
}
