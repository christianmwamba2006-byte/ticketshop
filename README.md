# ticketshop
Application mobile-web sécurisée (avec authentification) permettant de générer et télécharger des tickets de charge
## Spécifications fonctionnelles & techniques — Générateur de Tickets de Charge (v1)

### 1. Stack technique
- **Frontend (Mobile-Web / PWA) :** HTML5, CSS3, Bootstrap 5, JavaScript vanilla.
- **Backend :** Node.js + Express.
- **Authentification :** JWT (JSON Web Token) + bcrypt.
- **Base de données :** MySQL (`mysql2/promise`).
- **Exports côté client :** `jsPDF` (format A4) et `html2canvas` (export PNG).

### 2. Base de données MySQL
- Table `users` :
  - `id` (PK, AUTO_INCREMENT)
  - `username` (UNIQUE)
  - `password_hash`
  - `establishment_name` (VARCHAR, nom de l'établissement)
  - `charge_price` (VARCHAR ou DECIMAL + devise, ex: "1000 FC")
  - `lost_token_price` (VARCHAR ou DECIMAL + devise, ex: "5 $")
  - `theme_color` (VARCHAR, code hex ex: "#0d6efd")
  - `last_ticket_number` (INT, défaut `0`, compteur persistant par utilisateur)
  - `created_at` (TIMESTAMP)
- Table `generation_batches` (historique des générations) :
  - `id` (PK, AUTO_INCREMENT)
  - `user_id` (FK -> `users.id`)
  - `quantity` (INT)
  - `start_number` (INT)
  - `end_number` (INT)
  - `token_width_mm` (INT)
  - `token_height_mm` (INT)
  - `snapshot_data` (JSON : nom établissement, prix charge, prix perte, couleur au moment de l'export)
  - `created_at` (TIMESTAMP)

### 3. Parcours utilisateur & règles métier
1. **Authentification :**
   - Inscription (avec initialisation du profil) et Connexion sécurisée via JWT.
   - Toutes les routes de configuration et de génération sont protégées par middleware JWT.

2. **Formulaire de configuration du modèle de jeton (par utilisateur) :**
   - L'utilisateur peut remplir/modifier à tout moment :
     - Nom de l'établissement
     - Prix de la charge (montant + devise)
     - Prix de la perte du jeton (montant + devise)
     - Couleur principale du jeton (sélecteur de couleur)
   - Ces paramètres sont sauvegardés dans son profil en base de données et pré-remplis à sa prochaine connexion.

3. **Paramètres de génération & mise en page sur une seule feuille A4 (210mm x 297mm) :**
   - L'utilisateur choisit :
     - La **quantité `X`** de jetons à générer.
     - La **taille du jeton** (largeur × hauteur en mm, ou préréglages Petit / Moyen / Grand en mm).
   - **Règle de contrainte A4 :** Tous les `X` jetons doivent tenir sur **une seule page A4**.
     - Calculer automatiquement le nombre maximum de colonnes et de lignes possibles dans `210mm × 297mm` (en tenant compte des marges et de l'espacement entre jetons).
     - Afficher un message clair et bloquer/alerter si `X` dépasse la capacité d'une feuille A4 pour la taille choisie (ou proposer d'ajuster la taille/quantité).
   - **Rendu visuel de chaque jeton :**
     - Affiche le nom de l'établissement, la mention et le prix de la **CHARGE**, la mention et le prix de **PERTE JETON**, le numéro séquentiel (`1`, `2`, `3`...), et applique la couleur choisie (bordure / en-tête / accent lisible à l'impression).

4. **Numérotation séquentielle continue & transaction atomique :**
   - En mode **Aperçu** : afficher la plage prévisionnelle (`last_ticket_number + 1` à `last_ticket_number + X`) **sans** incrémenter le compteur en base.
   - Au clic sur **Générer & Télécharger (PDF ou PNG)** :
     - Appeler une route backend `POST /api/tickets/generate` exécutée dans une **transaction SQL** (`FOR UPDATE` sur la ligne utilisateur) :
       1. Lire `last_ticket_number`.
       2. Calculer `start = last_ticket_number + 1` et `end = last_ticket_number + X`.
       3. Mettre à jour `users.last_ticket_number = end`.
       4. Insérer l'enregistrement dans `generation_batches`.
       5. Retourner la plage validée `[start..end]` au frontend.
     - Le frontend génère ensuite le fichier **PDF (A4 via jsPDF)** ou **PNG (haute résolution via html2canvas)** avec les numéros validés.