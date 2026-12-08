// Serves the current one-time code of TMW_TOTP_SECRET on 127.0.0.1:8087, for Maestro's runScript.
import { createServer } from 'node:http';
import { totp } from '../756-web-check/totp.mjs';
createServer((_, res) => res.end(totp(process.env.TMW_TOTP_SECRET))).listen(8087, '127.0.0.1');
