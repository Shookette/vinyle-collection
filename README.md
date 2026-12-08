# Vinyle Collection

Affiche les collections Discogs d'un ou plusieurs utilisateurs.

## Authentification Discogs

Depuis le 1er décembre 2026, l'API Discogs refuse tout appel sans authentification.
L'app s'authentifie avec la clé/secret d'une **application Discogs**
(https://www.discogs.com/settings/developers), suffisante pour les collections publiques.

- En local : `VITE_DISCOGS_CONSUMER_KEY=…` et `VITE_DISCOGS_CONSUMER_SECRET=…` dans `.env.local`
- En CI : secrets GitHub `DISCOGS_CONSUMER_KEY` et `DISCOGS_CONSUMER_SECRET`
  (Settings > Secrets and variables > Actions)

⚠ Comme toute variable `VITE_`, la clé et le secret sont **visibles dans le JS public**.
Ils ne donnent pas accès au compte, mais quelqu'un pourrait les réutiliser.

### Passer par un proxy (plus tard)

Pour cacher le secret : déployer un proxy (Cloud Function Firebase, Cloudflare Worker…)
qui relaie les appels vers `https://api.discogs.com` en ajoutant la clé/secret, puis :

1. mettre l'URL du proxy dans `VITE_DISCOGS_BASE_URL` ;
2. vider `VITE_DISCOGS_CONSUMER_KEY` / `VITE_DISCOGS_CONSUMER_SECRET` ;
3. régénérer le secret de l'application Discogs (l'ancien reste dans les anciens builds).

Tous les appels passent par `src/hooks/fetchCollection.ts`, rien d'autre ne change.

## Développement

```sh
npm install
npm run dev
```

## Configuration

La configuration passe par des variables d'environnement Vite (préfixe `VITE_`),
**injectées au moment du build**. Les valeurs par défaut sont dans `.env`.
Pour les surcharger sans les commiter, créer un `.env.local` (ignoré par git).

| Variable                       | Description                                                                |
| ------------------------------ | -------------------------------------------------------------------------- |
| `VITE_DISCOGS_BASE_URL`        | URL de l'API Discogs ou du proxy (défaut : `https://api.discogs.com`)      |
| `VITE_DISCOGS_COLLECTIONS`     | Liste `utilisateur:Libellé` séparée par des virgules (libellé facultatif) |
| `VITE_DISCOGS_CONSUMER_KEY`    | Clé de l'application Discogs (dans `.env.local` / secrets)                |
| `VITE_DISCOGS_CONSUMER_SECRET` | Secret de l'application Discogs (dans `.env.local` / secrets)             |

Pour ajouter une variable : la déclarer dans `.env` et dans `src/vite-env.d.ts`,
puis l'utiliser via `import.meta.env.VITE_...`.

## Déploiement Docker (ex : NAS)

L'image est construite avec les valeurs du `.env` / `.env.local`, puis servie par nginx.
Changer une valeur nécessite de reconstruire l'image.

### Avec docker compose

```sh
docker compose up -d --build
```

La clé/secret Discogs est lue depuis `.env.local`.

Puis ouvrir http://localhost:8080. Les `build.args` de `docker-compose.yml` permettent
de surcharger les valeurs du `.env`.

### Avec docker build

```sh
docker build -t vinyle-collection \
  --build-arg VITE_DISCOGS_COLLECTIONS="laureanne.leneel:Laure-Anne,shookete:Jeremy" .
docker run -d -p 8080:80 vinyle-collection
```
