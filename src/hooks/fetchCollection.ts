import type { Collection, ItemType } from "../types/collection";
import { appConfig } from "../config";

const PER_PAGE = 100;

// Tous les appels Discogs passent par ici. La clé/secret est envoyée en paramètres
// d'URL plutôt qu'en en-tête Authorization : ça évite une requête CORS preflight.
// Pour passer par un proxy plus tard, il suffit de changer VITE_DISCOGS_BASE_URL
// et de vider la clé/secret : le reste du code ne bouge pas.
function discogsUrl(path: string, params: Record<string, string | number> = {}): string {
  const url = new URL(`${appConfig.discogsBaseUrl}${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }
  if (appConfig.discogsConsumerKey && appConfig.discogsConsumerSecret) {
    url.searchParams.set("key", appConfig.discogsConsumerKey);
    url.searchParams.set("secret", appConfig.discogsConsumerSecret);
  }
  return url.toString();
}

async function fetchCollectionPage(user: string, page: number): Promise<Collection | null> {
  const response = await fetch(
    discogsUrl(`/users/${encodeURIComponent(user)}/collection/folders/0/releases`, { page, per_page: PER_PAGE }),
  );
  if (!response.ok) {
    console.error(`Discogs a répondu ${response.status} pour la collection de ${user}`);
    return null;
  }

  return response.json();
}

// On construit nous-mêmes l'URL de chaque page (au lieu de suivre pagination.urls.next,
// qui pointe toujours vers api.discogs.com) pour rester compatible avec un proxy.
export async function fetchUserCollection(user: string): Promise<ItemType[]> {
  const items: ItemType[] = [];
  let page = 1;
  let pages = 1;

  do {
    const collection = await fetchCollectionPage(user, page);
    if (collection === null) {
      break;
    }

    items.push(...collection.releases);
    pages = collection.pagination.pages;
    page++;
  } while (page <= pages);

  return items;
}

export async function fetchAllItemsForAllCollection() {
  const items: ItemType[] = [];

  for (const { username, label } of appConfig.collections) {
    const userItems = await fetchUserCollection(username);
    for (const item of userItems) {
      item.user_name = label;
      items.push(item);
    }
  }

  return items.sort((a, b) => {
    const firstArtistA = a.basic_information.artists.at(0)?.name ?? "";
    const firstArtistB = b.basic_information.artists.at(0)?.name ?? "";

    if (firstArtistA < firstArtistB) {
      return -1;
    }

    if (firstArtistA > firstArtistB) {
      return 1;
    }

    return 0;
  });
}
