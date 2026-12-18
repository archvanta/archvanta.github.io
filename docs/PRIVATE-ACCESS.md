# Private access for client projects

The data-centre projects are public as redacted case studies. People you choose can sign in with a
username and password and see the full material: client, site, team, extra text and drawings.

## How it stays private

GitHub Pages serves every file in the repository to anyone, so a password check in the page alone would
protect nothing. Instead, the private material is **encrypted on your computer** before it is committed:

- `private/` (ignored by git) holds the readable material and the list of users. It never leaves your computer.
- `npm run private:seal` encrypts it with AES-256-GCM under a fresh random key and writes only ciphertext to
  `public/private/` (`vault.json` and `a/*.bin`).
- For each user, that key is locked with their username and password (PBKDF2-SHA-256, 600 000 rounds).
  The browser unlocks it after sign-in and decrypts in memory. The site stays signed in until the tab closes
  or the person presses **Sign out**.

Limits to know:

- Anyone with a username and password can save what they see. Give access only to people you trust.
- Removing someone takes effect for the current site after you re-seal and push, but older sealed copies stay
  in git history, and their old password still opens those. If that matters, also change what is in the
  material, or rewrite history.
- The vault can be attacked offline by guessing passwords, so the script requires at least 12 characters.
  Use long, random passwords (a password manager can make them).

The repository holds an empty placeholder `public/private/vault.json` (no people, no projects), so the site
never requests a missing file. Until you seal real material, the client projects show their usual withheld note.

## Steps

1. Run `npm run private:seal` once. It creates `private/` with an example.
2. Put the people in `private/users.json`:
   ```json
   [
     { "username": "sara", "password": "a long random password" },
     { "username": "reviewer2", "password": "another long random password" }
   ]
   ```
3. For each project, add `private/projects/<slug>.json` (the slug is the end of the project's address, e.g.
   `modular-data-centre`) and put its images in `private/projects/<slug>/`:
   ```json
   {
     "en": { "facts": [["Client", "…"], ["Site", "…"]], "paragraphs": ["…"] },
     "fa": { "facts": [["کارفرما", "…"], ["محل", "…"]], "paragraphs": ["…"] },
     "images": [{ "file": "ground-floor.png", "alt": { "en": "Ground floor plan", "fa": "پلان طبقهٔ همکف" } }]
   }
   ```
   Images can be PNG, JPG, WebP, AVIF or SVG. Files starting with `_` are skipped.
4. Run `npm run private:seal` again, then commit `public/private/` and push.
5. Send each person their username and password privately, one by one.

To add or remove someone, or change the material, edit `private/` and repeat steps 4 and 5. Each seal uses a
new key, so everyone signs in again.

Keep a backup of `private/` somewhere safe: it is the only readable copy.
