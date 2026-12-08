export type AppConfig = {
  // Généré au build par scripts/fetch-collections.mjs (le token Discogs reste côté build).
  collectionUrl: string;
};

export const appConfig: AppConfig = {
  collectionUrl: `${import.meta.env.BASE_URL}collection.json`,
};
