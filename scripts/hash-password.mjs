// Aufruf: ADMIN_PASSWORD='…' node scripts/hash-password.mjs  →  Wert für VITE_ADMIN_HASH
import { pbkdf2Sync, randomBytes } from 'node:crypto';

const password = process.env.ADMIN_PASSWORD;
if (!password || password.length < 8) throw new Error('ADMIN_PASSWORD (mind. 8 Zeichen) setzen');
const salt = randomBytes(16);
console.log(`310000:${salt.toString('hex')}:${pbkdf2Sync(password, salt, 310000, 32, 'sha256').toString('hex')}`);
