// Récupère les collections Discogs au moment du build et les écrit dans
// public/collection.json, que l'app charge ensuite comme un fichier statique.
//
// Depuis le 1er décembre 2026, Discogs refuse les appels API sans authentification.
// Les identifiants restent ici, côté build : ils ne sont jamais injectés dans le
// JS envoyé au navigateur (pas de préfixe VITE_).
//
// Variables lues (environnement, puis .env.local, puis .env) :
//   DISCOGS_TOKEN            token personnel Discogs
//   ou DISCOGS_CONSUMER_KEY + DISCOGS_CONSUMER_SECRET  (application Discogs,
//                            suffisant pour les collections publiques)
//   DISCOGS_COLLECTIONS  "utilisateur:Libellé,..." (libellé facultatif)
//   DISCOGS_BASE_URL     URL de l'API (défaut : https://api.discogs.com)
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = resolve(ROOT, "public/collection.json");
const USER_AGENT = "VinyleCollection/1.0";
const PER_PAGE = 100;
const MAX_RETRIES = 3;

// Les variables déjà définies (CI, docker) ne sont jamais écrasées par les fichiers.
for (const file of [".env.local", ".env"]) {
  const path = resolve(ROOT, file);
  if (existsSync(path)) process.loadEnvFile(path);
}

const baseUrl = (process.env.DISCOGS_BASE_URL || "https://api.discogs.com").replace(/\/+$/, "");
const token = process.env.DISCOGS_TOKEN?.trim();
const consumerKey = process.env.DISCOGS_CONSUMER_KEY?.trim();
const consumerSecret = process.env.DISCOGS_CONSUMER_SECRET?.trim();

// Token personnel en priorité, sinon clé/secret de l'application.
const authorization = token
  ? `Discogs token=${token}`
  : consumerKey && consumerSecret
    ? `Discogs key=${consumerKey}, secret=${consumerSecret}`
    : undefined;

// "laureanne.leneel:Laure-Anne,shookete:Jeremy" -> [{ username, label }, ...]
const collections = (process.env.DISCOGS_COLLECTIONS ?? "")
  .split(",")
  .map((entry) => entry.trim())
  .filter(Boolean)
  .map((entry) => {
    const [username, ...rest] = entry.split(":");
    const label = rest.join(":").trim();
    return { username: username.trim(), label: label || username.trim() };
  });

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

class HttpError extends Error {
  constructor(status, url) {
    super(`Discogs a répondu ${status} pour ${url}`);
    this.status = status;
  }
}

async function fetchJson(url) {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, {
      headers: {
        Authorization: authorization,
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
    });

    if (response.ok) return response.json();

    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt >= MAX_RETRIES) throw new HttpError(response.status, url);

    // Limite Discogs : 60 requêtes / minute (fenêtre glissante).
    const retryAfter = Number(response.headers.get("Retry-After"));
    const wait = retryAfter > 0 ? retryAfter * 1000 : response.status === 429 ? 60_000 : 2_000 * (attempt + 1);
    console.warn(`  ${response.status}, nouvel essai dans ${Math.round(wait / 1000)} s…`);
    await sleep(wait);
  }
}

async function fetchUserReleases(username) {
  const releases = [];
  let url = `${baseUrl}/users/${encodeURIComponent(username)}/collection/folders/0/releases?per_page=${PER_PAGE}`;
  while (url) {
    const page = await fetchJson(url);
    releases.push(...page.releases);
    url = page.pagination?.urls?.next;
  }
  return releases;
}

async function main() {
  if (!authorization) {
    if (existsSync(OUTPUT)) {
      console.warn("⚠ Identifiants Discogs absents : on garde le public/collection.json existant.");
      return;
    }
    throw new Error(
      "Identifiants Discogs manquants : DISCOGS_TOKEN, ou DISCOGS_CONSUMER_KEY + DISCOGS_CONSUMER_SECRET " +
        "(https://www.discogs.com/settings/developers). À mettre dans .env.local (en local) " +
        "ou dans les secrets GitHub / docker (en CI).",
    );
  }
  if (collections.length === 0) throw new Error("DISCOGS_COLLECTIONS est vide.");

  const items = [];
  for (const { username, label } of collections) {
    try {
      const releases = await fetchUserReleases(username);
      for (const release of releases) items.push({ ...release, user_name: label });
      console.log(`✓ ${label} (${username}) : ${releases.length} disques`);
    } catch (error) {
      // Collection privée ou utilisateur inconnu : on continue avec les autres.
      if (error instanceof HttpError && (error.status === 403 || error.status === 404)) {
        console.warn(`⚠ ${username} ignoré : ${error.message}`);
        continue;
      }
      if (error instanceof HttpError && error.status === 401) {
        throw new Error("Discogs a refusé les identifiants (401). Vérifie DISCOGS_TOKEN ou DISCOGS_CONSUMER_KEY/SECRET.", { cause: error });
      }
      throw error;
    }
  }

  items.sort((a, b) => {
    const artistA = a.basic_information.artists.at(0)?.name ?? "";
    const artistB = b.basic_information.artists.at(0)?.name ?? "";
    return artistA < artistB ? -1 : artistA > artistB ? 1 : 0;
  });

  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, JSON.stringify({ generated_at: new Date().toISOString(), items }));
  console.log(`→ ${items.length} disques écrits dans ${relative(ROOT, OUTPUT)}`);
}

main().catch((error) => {
  console.error(`✗ ${error.message}`);
  process.exit(1);
});
