import type { CollectionFile, ItemType } from "../types/collection";
import { appConfig } from "../config";

// Les collections sont récupérées au build (Discogs exige désormais un token),
// déjà étiquetées par utilisateur et triées par artiste.
export async function fetchAllItemsForAllCollection(): Promise<ItemType[]> {
  const response = await fetch(appConfig.collectionUrl);
  if (!response.ok) {
    return [];
  }

  const data: CollectionFile = await response.json();
  return data.items;
}
