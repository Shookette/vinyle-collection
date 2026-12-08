import { useEffect, useMemo, useState } from "react";
import "./App.css";
import type { ItemType } from "./types/collection";
import { fetchAllItemsForAllCollection } from "./hooks/fetchCollection";
import Item from "./components/Item/Item";
import Background from "./components/Background/Background";
import GenreFilter from "./components/GenreFilter/GenreFilter";
import SearchBar, { SearchIcon } from "./components/SearchBar/SearchBar";
import { matchesSearch } from "./utils/search";
import { useLoading } from "./context/LoadingContext";
import { useRandom } from "./context/RandomContext";

function App() {
  const { setLoading } = useLoading();
  const [collections, setCollections] = useState<ItemType[]>([]);
  const { showRandom } = useRandom();
  const [categorieSelected, setCategorieSelected] = useState<string | undefined>();
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");

  const categories = useMemo(
    () => [...new Set(collections.flatMap((item) => item.basic_information.genres))].sort(),
    [collections],
  );

  // Filtre par genre, puis recherche sur le titre ou l'artiste dans ce résultat.
  const collectionsFiltered = useMemo(
    () =>
      collections.filter(
        (item) =>
          (categorieSelected === undefined || item.basic_information.genres.includes(categorieSelected)) &&
          matchesSearch(item, search),
      ),
    [collections, categorieSelected, search],
  );

  // Fermer la recherche l'efface aussi, pour ne pas garder un filtre invisible.
  const closeSearch = () => {
    setSearchOpen(false);
    setSearch("");
  };

  useEffect(() => {
    setLoading(true);
    fetchAllItemsForAllCollection()
      .then((data) => setCollections(data))
      .finally(() => setLoading(false));
  }, [setLoading]);

  return (
    <>
      <Background />

      {/* Barre du haut "collante" en verre dépoli : le seul gros élément flouté de la page. */}
      <header className="sticky top-0 z-30 border-b border-glass-border bg-glass backdrop-blur-glass">
        <div className="mx-auto flex max-w-page flex-col gap-3 px-gutter py-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Vinyle Collection</h1>
              <p className="text-xs text-fg-subtle sm:text-sm">
                {collectionsFiltered.length} album{collectionsFiltered.length > 1 ? "s" : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                aria-label={searchOpen ? "Fermer la recherche" : "Rechercher"}
                aria-expanded={searchOpen}
                onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
                className={`flex size-10 items-center justify-center rounded-full border transition active:scale-95 ${
                  searchOpen
                    ? "border-primary bg-primary text-primary-fg"
                    : "border-surface-border bg-surface text-fg hover:bg-surface-hover"
                }`}
              >
                <SearchIcon className="size-5" />
              </button>
              <button
                type="button"
                // Tire un album parmi ceux affichés, donc en respectant le filtre et la recherche.
                onClick={() => showRandom(collectionsFiltered)}
                disabled={collectionsFiltered.length === 0}
                className="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-fg shadow-lg shadow-shadow transition hover:bg-primary-hover active:scale-95 disabled:opacity-40"
              >
                🎲 Random
              </button>
            </div>
          </div>

          {searchOpen && <SearchBar value={search} onChange={setSearch} onClose={closeSearch} />}

          <GenreFilter genres={categories} selected={categorieSelected} onSelect={setCategorieSelected} />
        </div>
      </header>

      {/* Grille de pochettes : 2 colonnes sur téléphone, jusqu'à 6 sur grand écran. */}
      <main className="mx-auto grid max-w-page grid-cols-2 gap-x-4 gap-y-6 px-gutter py-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {collectionsFiltered.map((collection) => (
          <Item key={`${collection.id}-${collection.user_name}`} item={collection} />
        ))}
        {search !== "" && collectionsFiltered.length === 0 && (
          <p className="col-span-full py-12 text-center text-sm text-fg-subtle">
            Aucun album ne correspond à « {search.trim()} »
          </p>
        )}
      </main>

      {/* Attribution exigée par les conditions d'utilisation de l'API Discogs. */}
      <footer className="mx-auto max-w-page px-gutter pb-6 text-center text-xs text-fg-subtle">
        Données fournies par{" "}
        <a href="https://www.discogs.com" target="_blank" rel="noreferrer" className="underline">
          Discogs
        </a>
      </footer>
    </>
  );
}

export default App;
