# Crop Research Paper Visualization

This repository contains a static research-visualization website that is ready to deploy with GitHub Pages.

## Local files that power the site

- `index.html`
- `style.css`
- `script.js`
- `images/`

## Deployment

The workflow in `.github/workflows/deploy-pages.yml` publishes the site automatically whenever you push to the `main` branch.

After creating an empty GitHub repository, run:

```powershell
git remote add origin https://github.com/<your-username>/crop-research-paper-visualization.git
git push -u origin main
```

Then open the repository on GitHub and confirm:

1. `Settings` -> `Pages`
2. `Build and deployment` -> `Source`
3. `GitHub Actions` is selected

Your live site URL will be:

```text
https://<your-username>.github.io/crop-research-paper-visualization/
```
