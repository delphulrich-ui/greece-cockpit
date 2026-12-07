# Grèce en famille — cockpit de voyage (bêta)

Application React installable (PWA) pour le voyage : carte et trajet de la journée, prochaine étape, bouton Waze, étapes à cocher,
notes, adresses des hébergements, synchronisation chiffrée entre deux téléphones.

## Démarrer en local

```bash
npm install
npm run dev        # http://localhost:5173 (accessible depuis le téléphone sur le même Wi-Fi)
npm run build      # produit dist/
npm run preview    # teste la version compilée (service worker actif)
```

## Structure

```
src/data/places.json   lieux : coordonnées, requête GPS, durée de visite, intérêt enfants, description
src/data/days.json     8 jours : tracé, étapes (heure, titre, texte, lieu), km, nuit
src/data/greece.json   contour de la carte
src/lib/store.js       état local + fusion par donnée (la modification la plus récente gagne)
src/lib/sync.js        chiffrement AES-GCM et client du Worker
src/components/        carte, étapes, carnet, réglages
worker/                Worker Cloudflare + schéma D1
public/photos/         photos des étapes (voir LISEZMOI.txt)
```

Pour modifier l'itinéraire, éditez `days.json` et `places.json` : aucune ligne de code à toucher.

## Déploiement sur GitLab Pages

1. Créez le projet GitLab et poussez ce dossier sur la branche par défaut.
2. Le fichier `.gitlab-ci.yml` construit l'application et la publie (Déploiement > Pages pour trouver l'adresse).
3. Ouvrez l'adresse HTTPS sur chaque téléphone, puis installez l'application :
   iPhone : Partager > Sur l'écran d'accueil. Android : menu > Installer l'application.
4. Ouvrez-la une première fois avec du réseau : elle fonctionne ensuite hors connexion.

## Synchronisation Cloudflare (Worker + D1)

```bash
cd worker
npx wrangler d1 create greece-cockpit          # copiez database_id dans wrangler.toml
npx wrangler d1 execute greece-cockpit --remote --file=schema.sql
npx wrangler deploy                            # donne l'adresse https://greece-cockpit-sync.<compte>.workers.dev
```

Dans `wrangler.toml`, remplacez `ALLOWED_ORIGIN` par l'adresse de votre GitLab Pages (par exemple `https://monuser.gitlab.io`) puis redéployez.

Sur le premier téléphone : Réglages > Synchronisation, saisissez l'adresse du Worker, appuyez sur « Générer un code », Enregistrer.
Sur le second : mêmes adresse et code. Le code ne peut pas être récupéré : notez-le.

Principe : chaque note, case cochée ou adresse est une ligne `{nom, valeur, date}` chiffrée sur le téléphone (clé dérivée du code par PBKDF2, AES-GCM).
Le Worker ne voit que des lignes opaques et ne garde que la plus récente par donnée. Deux téléphones modifiant des données différentes ne s'écrasent pas.
Deux voyages ayant des codes différents sont totalement isolés.

## Limites de la bêta

- Photos : à ajouter dans `public/photos/`.
- Tracés : indicatifs (lignes droites entre étapes), sans calcul d'itinéraire.
- GPS : Waze, par recherche de nom. Les lieux de nuit utilisent l'adresse saisie dans Réglages.
- Pas de suppression de données de synchronisation côté serveur : pour repartir de zéro, changez le code voyage.
- Horaires, tarifs et jours de fermeture des sites sont à vérifier avant le départ. Pâque orthodoxe 2027 : 2 mai.
