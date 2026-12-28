import { loadEnv } from "vite";

// Vite's public web SDK key must be supplied at build time. Never print it.
const env = loadEnv("production", process.cwd(), "VITE_");
const key = (process.env.VITE_MAPPLS_WEB_KEY ?? env.VITE_MAPPLS_WEB_KEY ?? "").trim();
if (!key || /^(your[_ -]|paste[_ -]|replace[_ -]|<)/i.test(key)) {
  const message = [
    "Mappls is not configured for this local Android build.",
    "Create .env.local in the repository root with VITE_MAPPLS_WEB_KEY set to your authorized Mappls Web SDK key.",
    "Vercel production environment variables are not automatically available on your computer.",
    "Never commit the key or use a Mappls private client secret. Consult docs/mobile-mappls-key.md."
  ].join("\n");
  if (process.env.OLD_TOUCH_ALLOW_NO_MAPPLS === "1") console.warn(message + "\nContinuing with Mappls disabled for testing.");
  else { console.error(message); process.exitCode = 1; }
} else console.log("Mappls Web SDK key is configured for this build (value hidden).");
