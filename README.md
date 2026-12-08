# Vinyle Collection

Affiche les collections Discogs d'un ou plusieurs utilisateurs.

## Authentification Discogs

Depuis le 1er décembre 2026, l'API Discogs refuse tout appel sans authentification.
Les collections sont donc récupérées **au moment du build** par
`scripts/fetch-collections.mjs`, avec un token personnel, puis écrites dans
`public/collection.json` (ignoré par git) que l'app charge comme un fichier statique.
Le token n'est jamais envoyé au navigateur.

Deux façons de s'authentifier, sur https://www.discogs.com/settings/developers :

- **Application Discogs** (clé + secret) : suffit pour des collections **publiques**.
  `DISCOGS_CONSUMER_KEY=…` et `DISCOGS_CONSUMER_SECRET=…`
- **Token personnel** : donne aussi accès à ta propre collection si elle est privée.
  `DISCOGS_TOKEN=…` (prioritaire si les deux sont définis)

En local, les mettre dans `.env.local` (jamais commité). En CI, créer les secrets GitHub
du même nom (Settings > Secrets and variables > Actions).

Le site se met à jour à chaque déploiement, et un build planifié tourne chaque nuit
pour récupérer les nouveaux disques. `npm run collection` régénère le fichier à la main.

## Développement

```sh
npm install
npm run dev   # récupère d'abord les collections (predev)
```

## Configuration

Les variables sont lues au build par le script (sans préfixe `VITE_`, donc jamais
exposées à l'app). Les valeurs par défaut sont dans `.env` ; pour les surcharger
sans les commiter, créer un `.env.local` (ignoré par git).

| Variable              | Description                                                                |
| --------------------- | -------------------------------------------------------------------------- |
| `DISCOGS_TOKEN`       | Token personnel Discogs (uniquement dans `.env.local`/secrets)             |
| `DISCOGS_CONSUMER_KEY` / `DISCOGS_CONSUMER_SECRET` | Clé/secret d'une application Discogs (alternative au token) |
| `DISCOGS_BASE_URL`    | URL de l'API Discogs (défaut : `https://api.discogs.com`)                  |
| `DISCOGS_COLLECTIONS` | Liste `utilisateur:Libellé` séparée par des virgules (libellé facultatif) |

## Déploiement Docker (ex : NAS)

L'image est construite avec les valeurs du `.env` / `.env.local`, puis servie par nginx.
Changer une valeur nécessite de reconstruire l'image.

### Avec docker compose

```sh
DISCOGS_TOKEN=xxxxxxxx docker compose up -d --build
```

(ou mettre `DISCOGS_TOKEN` dans `.env.local`). Le token passe par un secret BuildKit :
il n'est pas conservé dans l'image.

Puis ouvrir http://localhost:8080. Les `build.args` de `docker-compose.yml` permettent
de surcharger les valeurs du `.env`.

### Avec docker build

```sh
DISCOGS_TOKEN=xxxxxxxx docker build -t vinyle-collection \
  --secret id=discogs_token,env=DISCOGS_TOKEN \
  --build-arg DISCOGS_COLLECTIONS="laureanne.leneel:Laure-Anne,shookete:Jeremy" .
docker run -d -p 8080:80 vinyle-collection
```
