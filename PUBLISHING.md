# Putting OnIce online (GitHub Pages)

## Decide first
A published GitHub Pages site is **public**, and with a free account the repository must be public too.

- **Your face** is in the game (the office worker and the badge). Anyone can see and download it.
- **Your email address** is inside the commit history. To hide it, turn on *Settings → Emails → Keep my email addresses
  private* on GitHub, and ask Claude to rewrite the commits to your `noreply` address **before the first push**.
- The project notes (`CLAUDE.md`, `GAMES.md` and so on) are published as well. The original photos in `art-source/` are not.
- A private repository with Pages needs GitHub Pro, included in the free GitHub Student Developer Pack.

## Publish the first time
1. On <https://github.com/new>: name the repository `onice`, choose **Public**, and leave "Add a README", ".gitignore"
   and "license" **unticked**. Click **Create repository**.
2. In this folder, rebuild the offline list and commit it:

   ```
   node tools/make-sw.mjs
   git add sw.js src/data/asset-files.js
   git commit -m "Rebuild offline list"
   ```

3. Connect and push (replace `YOUR-NAME` with your GitHub user name):

   ```
   git remote add origin https://github.com/YOUR-NAME/onice.git
   git push -u origin master
   ```

4. On the repository page: **Settings → Pages**. Under *Build and deployment* choose **Deploy from a branch**, branch
   **master**, folder **/ (root)**, then **Save**.
5. After a minute or two the page shows the address: `https://YOUR-NAME.github.io/onice/`.

## Put it on the iPad
Open that address in **Safari** → Share → **Add to Home Screen**. Open it from the Home Screen once while online, so it
can save itself for offline play. The camera badge reader and the microphone work here, because the address is HTTPS.
Then follow the **iPad checklist** in `README.md`.

## Updating later
```
node tools/make-sw.mjs
git add -u
git commit -m "Describe the change"
git push
```
New files must be added by name with `git add` too. On the iPad, the new version downloads when the game is opened and
shows up the time after that.
