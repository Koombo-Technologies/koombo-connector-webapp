/** Public authentication settings safe to read in browser bundles. */
const configuredGoogleClientId = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim();
export const GOOGLE_CLIENT_ID = /your_|your-google|example|placeholder/i.test(configuredGoogleClientId)
  ? ""
  : configuredGoogleClientId;

/** Facebook OAuth configuration */
const configuredFacebookAppId = (process.env.NEXT_PUBLIC_FACEBOOK_APP_ID || "1935891804065786").trim();
export const FACEBOOK_APP_ID = /your_|example|placeholder/i.test(configuredFacebookAppId)
  ? ""
  : configuredFacebookAppId;

/** Resolve the public backend origin used by browser-side authentication requests. */
export { getApiBaseUrl } from './api-config';
