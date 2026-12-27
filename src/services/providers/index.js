import apify from "./apify";
import roleradar from "./roleradar";

// Add a provider here: import it, then list it. It needs { id, label, tokenPlaceholder, testConnection, runGroups }.
export const PROVIDER_LIST = [apify, roleradar];
export const PROVIDERS = Object.fromEntries(PROVIDER_LIST.map((p) => [p.id, p]));
export const DEFAULT_PROVIDER_ID = apify.id;
export const getProvider = (id) => PROVIDERS[id] || PROVIDERS[DEFAULT_PROVIDER_ID];
