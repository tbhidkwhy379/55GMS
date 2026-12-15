import "dotenv/config";

export const inCodespaces = process.env.CODESPACES === "true";

// Accounts, chat, billing and cloud saves have been removed. Everything the
// site keeps now lives in the browser's local storage. The build reads these
// flags to leave any old feature links out of the built pages.
export function configuredFeatures() {
  return {
    accounts: false,
    chat: false,
    billing: false,
  };
}
