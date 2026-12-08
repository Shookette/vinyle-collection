import type { ItemType } from "../types/collection";

// Minuscules et sans accents : "Beyoncé" et "beyonce" donnent la même chose.
const normalize = (value: string): string =>
  value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

// Vrai si le titre ou l'un des artistes contient le texte recherché.
export const matchesSearch = (item: ItemType, search: string): boolean => {
  const query = normalize(search);
  if (query === "") {
    return true;
  }

  const { title, artists } = item.basic_information;
  return [title, ...artists.map((artist) => artist.name)].some((text) => normalize(text).includes(query));
};
