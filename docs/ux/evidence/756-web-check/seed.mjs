// #756: synthetic members for the sign-in, setup and settings check. The workspace keeps only its
// default portfolio, so the first-run setup step (M02) shows in every fresh browser context.
// Members: EN, DE (language DE), and an EN member with two-factor authentication (M23).
// Usage: TMW_API=… node seed.mjs <env file to append the TOTP secret to>
import { appendFileSync } from 'node:fs';
import { totp } from './totp.mjs';

const API = process.env.TMW_API;
const e = process.env;
async function call(method, path, body, token) {
  const res = await fetch(API + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: 'Bearer ' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}
const setup = await call('POST', '/api/v1/setup/administrator', {
  email: e.TMW_ADMIN_EMAIL,
  password: e.TMW_ADMIN_PASSWORD,
  workspaceName: null,
  currencyCode: 'CHF',
});
for (const [email, password, language] of [
  [e.TMW_EMAIL, e.TMW_PASSWORD, 'EN'],
  [e.TMW_DE_EMAIL, e.TMW_DE_PASSWORD, 'DE'],
  [e.TMW_MFA_EMAIL, e.TMW_MFA_PASSWORD, 'EN'],
]) {
  await call('POST', '/api/v1/admin/users', { email, password, role: 'STANDARD_USER', language }, setup.accessToken);
}
const token = (await call('POST', '/api/v1/auth/login', { email: e.TMW_MFA_EMAIL, password: e.TMW_MFA_PASSWORD })).tokens.accessToken;
const enrol = await call('POST', '/api/v1/users/me/mfa/enroll', { password: e.TMW_MFA_PASSWORD }, token);
await call('POST', '/api/v1/users/me/mfa/confirm', { code: totp(enrol.secret) }, token);
appendFileSync(process.argv[2], `TMW_TOTP_SECRET=${enrol.secret}\n`);
const again = await call('POST', '/api/v1/auth/login', { email: e.TMW_MFA_EMAIL, password: e.TMW_MFA_PASSWORD });
console.log('mfaRequired:', again.mfaRequired);
