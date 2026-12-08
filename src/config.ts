export type CollectionConfig = {
  username: string;
  label: string;
};

export type AppConfig = {
  discogsBaseUrl: string;
  collections: CollectionConfig[];
  // Clé/secret d'une application Discogs. Depuis le 1er décembre 2026, l'API refuse
  // les appels non authentifiés. Ces valeurs se retrouvent dans le JS public : pour
  // les cacher, faire pointer VITE_DISCOGS_BASE_URL vers un proxy qui ajoute
  // l'authentification lui-même, et laisser ces deux variables vides.
  discogsConsumerKey?: string;
  discogsConsumerSecret?: string;
};

// "laureanne.leneel:Laure-Anne,shookete:Jeremy" -> [{ username, label }, ...]
const parseCollections = (value = ""): CollectionConfig[] =>
  value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [username, ...rest] = entry.split(":");
      const label = rest.join(":").trim();
      return { username: username.trim(), label: label || username.trim() };
    });

export const appConfig: AppConfig = {
  discogsBaseUrl: (import.meta.env.VITE_DISCOGS_BASE_URL || "https://api.discogs.com").replace(/\/+$/, ""),
  collections: parseCollections(import.meta.env.VITE_DISCOGS_COLLECTIONS),
  discogsConsumerKey: import.meta.env.VITE_DISCOGS_CONSUMER_KEY?.trim() || undefined,
  discogsConsumerSecret: import.meta.env.VITE_DISCOGS_CONSUMER_SECRET?.trim() || undefined,
};
