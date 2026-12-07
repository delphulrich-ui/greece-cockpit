-- Base D1 : lignes chiffrées côté téléphone. Le serveur ne voit ni les noms ni les valeurs.
CREATE TABLE IF NOT EXISTS items (
  space TEXT NOT NULL,   -- SHA-256 du code voyage (identifiant opaque du voyage)
  id    TEXT NOT NULL,   -- SHA-256 tronqué de (code + nom de la donnée)
  t     INTEGER NOT NULL,-- date de modification côté téléphone (la plus récente gagne)
  srv   INTEGER NOT NULL,-- date d'écriture côté serveur (sert à la synchronisation incrémentale)
  blob  TEXT NOT NULL,   -- AES-GCM : {nom, valeur, t}
  PRIMARY KEY (space, id)
);
CREATE INDEX IF NOT EXISTS items_srv ON items (space, srv);
