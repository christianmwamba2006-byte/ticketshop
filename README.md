# ticketshop

Application mobile-web sécurisée avec authentification permettant de configurer, générer et télécharger des tickets de charge.

## Spécifications fonctionnelles & techniques — Générateur de Tickets de Charge (v1)

### 1. Stack technique

- **Frontend (Mobile-Web / PWA) :** HTML5, CSS3, Bootstrap 5 et JavaScript vanilla.
- **Backend :** Node.js et Express.
- **Authentification :** JWT et bcrypt.
- **Base de données :** MySQL avec `mysql2/promise`.
- **Exports côté client :** jsPDF au format A4 et html2canvas pour l’export PNG.

### 2. Base de données MySQL

La définition initiale des tables se trouve dans `backend/database/schema.sql`.

- Table `users` :
  - `id` (clé primaire auto-incrémentée)
  - `username` (unique)
  - `password_hash`
  - `establishment_name`
  - `charge_price`
  - `lost_token_price`
  - `theme_color`
  - `last_ticket_number` (compteur persistant par utilisateur)
  - `created_at`
- Table `generation_batches` :
  - `id` (clé primaire auto-incrémentée)
  - `user_id` (clé étrangère vers `users.id`)
  - `quantity`, `start_number` et `end_number`
  - `token_width_mm` et `token_height_mm` (dimensions avec deux décimales)
  - `grid_cols` et `grid_rows`
  - `snapshot_config` (JSON de la configuration utilisée pour le lot)
  - `created_at`

### 3. Parcours utilisateur & règles métier

1. **Authentification :** inscription et connexion sécurisées par JWT. Les routes de configuration et de génération exigent un JWT valide.
2. **Configuration du modèle :** l’utilisateur peut enregistrer le nom de l’établissement, les prix de charge et de perte, et la couleur du jeton. La configuration est conservée dans son profil.
3. **Génération et mise en page A4 :**
   - L’utilisateur choisit une quantité, une largeur et une hauteur en millimètres, ou un préréglage.
   - Les dimensions tiennent compte de marges de 5 mm et d’un espacement de 2 mm. La génération est bloquée si la quantité ne tient pas sur une page A4.
   - Chaque jeton affiche l’établissement, les mentions CHARGE et PERTE JETON avec leurs prix, son numéro et la couleur configurée.
4. **Numérotation continue :**
   - L’aperçu indique les prochains numéros sans modifier le compteur.
   - Un clic sur **Générer & télécharger PDF** ou **Générer & télécharger PNG** enregistre la configuration, puis appelle `POST /api/tickets/generate`.
   - Dans une transaction SQL avec verrouillage `FOR UPDATE`, le backend réserve une plage continue, met à jour le compteur et enregistre le lot.
   - Le frontend exporte les tickets avec la plage confirmée par le backend.
5. **Navigation et compte :** le tableau de bord, l’historique des lots et la gestion du compte sont accessibles depuis le menu. Le nom d’utilisateur et le mot de passe peuvent être modifiés depuis la page du compte ; le mot de passe actuel est requis pour en enregistrer un nouveau.
6. **Thème :** le thème clair ou sombre est mémorisé dans le navigateur et appliqué à toutes les pages.

Les routes `PUT /api/auth/account/username` et `PUT /api/auth/account/password` nécessitent un JWT valide. Le changement de nom retourne un nouveau JWT afin de garder le profil de session à jour.

## Prérequis

- Node.js et npm.
- Un serveur MySQL, un compte administrateur pour initialiser le schéma et un compte applicatif `ticketshop_app` limité à la base `ticket_shop`.

## Installation et lancement

Créer `backend/.env` depuis le modèle et renseigner les paramètres MySQL ainsi qu’un secret JWT privé :

```powershell
Copy-Item .\backend\.env.example .\backend\.env
```

`DB_ALLOW_PUBLIC_KEY_RETRIEVAL` est désactivé par défaut. Pour un MySQL local sans TLS qui utilise `caching_sha2_password`, il peut être activé dans `backend/.env`. Pour une base distante, utiliser TLS ou une clé publique serveur de confiance.

Avec un compte administrateur, exécuter `backend/database/schema.sql` dans MySQL Workbench ou avec le client MySQL. Depuis la racine du projet :

```powershell
Get-Content .\backend\database\schema.sql | mysql -u root -p
```

Le backend utilise un compte séparé. Créer ce compte après la base avec un secret privé :

```sql
CREATE USER 'ticketshop_app'@'localhost' IDENTIFIED BY 'remplacer-par-un-secret-long';
GRANT SELECT, INSERT, UPDATE ON ticket_shop.* TO 'ticketshop_app'@'localhost';
```

Reporter ce compte et son secret dans `backend/.env`. Il n’a pas besoin de droits de création ou de suppression de tables.

Puis installer les dépendances et démarrer Express :

```powershell
cd backend
npm.cmd install
npm.cmd start
```

Ouvrir `http://localhost:3000`. Le serveur Express sert l’interface et l’API depuis la même origine. `GET /api/health` vérifie que le serveur HTTP répond ; l’inscription, la connexion et la génération nécessitent également un accès MySQL valide.

Sur d’autres systèmes, remplacer `npm.cmd` par `npm`.

## Accès depuis un téléphone Android sur le Wi-Fi local

1. Démarrer MySQL dans XAMPP, puis le backend avec `npm.cmd start`.
2. Sur le PC, lancer `ipconfig` et relever l’adresse IPv4 de l’adaptateur Wi-Fi ou Ethernet.
3. Relier le téléphone au même réseau Wi-Fi et ouvrir `http://ADRESSE_IPV4_DU_PC:3000` dans Chrome. Sur le téléphone, `localhost` désignerait le téléphone lui-même.
4. Si la page ne s’ouvre pas, autoriser Node.js ou le port TCP `3000` dans le pare-feu Windows pour le réseau privé.

Le téléphone parle uniquement au backend sur le port `3000` ; ne rends pas le port MySQL `3306` accessible au réseau. L’accès HTTP par adresse IP convient pour essayer l’application dans Chrome. Le service worker et l’installation PWA demandent un contexte sécurisé HTTPS, sauf sur `localhost` ; pour installer l’application depuis le téléphone, il faudra ensuite la publier derrière HTTPS.

## Base de données existante

Si `generation_batches` existe déjà avec des dimensions de type `INT`, exécuter une fois `backend/database/migrate-decimal-dimensions.sql` avant de générer des jetons. La création des nouvelles tables utilise directement `DECIMAL(6,2)`.

## Déploiement séparé du frontend

Par défaut, les appels API utilisent la même origine que le frontend. Pour héberger l’API séparément, définir `window.TICKETSHOP_API_BASE` avant le chargement de `frontend/js/api.js`.

## Structure

- `frontend/` : pages, styles, scripts, manifeste, icône et service worker.
- `backend/` : serveur Express, routes, contrôleurs et scripts SQL.
- `backend/.env.example` : modèle de configuration locale.
