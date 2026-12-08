import { useEffect, useRef, type FC } from "react";

type IconProps = {
  className?: string;
};

// Loupe dessinée en SVG : elle prend la couleur du texte (currentColor).
export const SearchIcon: FC<IconProps> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    className={className}
  >
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

type SearchBarProps = {
  value: string;
  onChange: (value: string) => void;
  // Échap ferme la recherche
  onClose: () => void;
};

// Champ de recherche sur le titre ou l'artiste, affiché quand on clique sur la loupe.
const SearchBar: FC<SearchBarProps> = ({ value, onChange, onClose }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  // Le champ prend le focus dès qu'il apparaît (le clavier s'ouvre sur mobile).
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div role="search" className="relative">
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            onClose();
          }
        }}
        placeholder="Titre ou artiste…"
        aria-label="Rechercher un titre ou un artiste"
        autoComplete="off"
        enterKeyHint="search"
        className="w-full rounded-full border border-surface-border bg-surface py-2 pl-9 pr-10 text-base text-fg outline-none transition placeholder:text-fg-subtle focus:border-primary sm:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value !== "" && (
        <button
          type="button"
          aria-label="Effacer la recherche"
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
          className="absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-fg-muted transition hover:bg-surface-hover hover:text-fg"
        >
          ✕
        </button>
      )}
    </div>
  );
};

export default SearchBar;
