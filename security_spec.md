# Spécification de Sécurité Firestore — Cotonou Maison Facile

## 1. Invariants de données
1. Un utilisateur ne peut lire ou modifier que son propre profil (`/users/{userId}`), ses favoris (`/users/{userId}/favorites/{listingId}`) et ses déblocages (`/users/{userId}/unlocks/{listingId}`).
2. Les annonces publiques (`/listings/{listingId}`) ne contiennent jamais le numéro WhatsApp complet en clair (`maskedPhone` uniquement).
3. Le numéro WhatsApp privé (`/listings/{listingId}/contact/info`) est isolé dans une sous-collection et n'est lisible que par le propriétaire, un administrateur vérifié, ou un utilisateur authentifié possédant un document `/users/{uid}/unlocks/{listingId}` valide.
4. La création d'une annonce requiert `request.auth.uid == incoming().ownerId`, `email_verified == true`, un timestamp serveur `createdAt == request.time`, et un ID alphanumérique sûr.
5. `ownerId`, `id`, et `createdAt` sont strictement immuables après création.
6. Les utilisateurs ne peuvent jamais s'auto-attribuer `isVerified: true` ni s'inscrire dans `/admins/{userId}`.
7. Les annonces archivées (`status == 'archived'`) sont verrouillées en écriture pour les non-administrateurs.

## 2. Les 12 charges utiles hostiles ("Dirty Dozen")
1. **Usurpation d'ownerId** : Créer `/listings/l1` avec `ownerId: "autre_uid"` différent de `request.auth.uid` → `PERMISSION_DENIED`.
2. **Auto-vérification frauduleuse** : Créer `/listings/l2` avec `isVerified: true` par un non-admin → `PERMISSION_DENIED`.
3. **Champ fantôme (Shadow Field)** : Modifier `/listings/l3` en injectant `isAdmin: true` → `PERMISSION_DENIED`.
4. **Poisoning d'ID** : Créer `/listings/` avec un ID de 300 caractères ou contenant `../` → `PERMISSION_DENIED`.
5. **Injection de tableau géant** : Créer `/listings/l4` avec `imageKeys` de 50 éléments → `PERMISSION_DENIED`.
6. **Lecture PII d'un tiers** : Lire `/users/victime/unlocks/l1` avec un autre compte → `PERMISSION_DENIED`.
7. **Lecture directe du WhatsApp privé** : Lire `/listings/l1/contact/info` sans être propriétaire ni avoir débloqué → `PERMISSION_DENIED`.
8. **Modification après archivage** : Modifier une annonce dont `status == 'archived'` en tant que non-admin → `PERMISSION_DENIED`.
9. **Falsification de timestamp** : Créer `/users/u1` avec `createdAt` fixé en 2020 au lieu de `request.time` → `PERMISSION_DENIED`.
10. **Escalation admin** : Créer `/admins/{monUid}` depuis le client → `PERMISSION_DENIED`.
11. **Type poisoning** : Mettre à jour `priceFcfa` avec une chaîne `"gratuit"` ou une valeur négative `-500` → `PERMISSION_DENIED`.
12. **Écriture sans email vérifié** : Créer une annonce avec `email_verified == false` → `PERMISSION_DENIED`.

## 3. Matrice de test (`firestore.rules.test.ts`)
Les règles finales dans `firestore.rules` sont conçues et auditées contre chacune des 12 charges utiles ci-dessus.
