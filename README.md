# Payanam — Indian Logistics Simulator

An offline-first Indian & International logistics and transport business simulation built with React, Vite, TypeScript, and Tailwind CSS.

## Hosting on GitHub Pages

This repository is pre-configured for GitHub Pages with relative asset paths (`base: './'`), a subpath-safe PWA manifest and service worker, and an automated deployment workflow (`.github/workflows/deploy.yml`).

1. Push this project to a GitHub repository on the `main` branch.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions** (do **not** select *Deploy from a branch*, or GitHub will serve uncompiled source files and show a blank white screen).
4. Wait ~1–2 minutes for the **Deploy to GitHub Pages** workflow to finish under the **Actions** tab.
5. Open the published URL shown in **Settings → Pages** (e.g., `https://<username>.github.io/<repo-name>/`).

## Local Development

```bash
npm install
npm run dev
```

To build for production:

```bash
npm run build
npm run preview
```
