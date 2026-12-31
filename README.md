# Folhear website

Public web pages for **Folhear**, an Android reading app for EPUB and PDF books with on-device narration and translation.

Live site: https://nexforge-dev.github.io/folhear-site/

| Page | Purpose |
|---|---|
| `index.html` | Product overview |
| `privacidade.html` | Privacy policy |
| `termos.html` | Terms of use |
| `apagar-conta.html` | Account deletion request |
| `parar-emails.html` | Stops the tips and offers by e-mail (opened from the e-mail) |

The pages are plain HTML, CSS and JavaScript, with no build step, no cookies and no trackers. They follow the visitor's light or dark theme. The content is in Brazilian Portuguese; the page that stops the e-mails also speaks English and Spanish.

## Running locally

```bash
python -m http.server 8791 --bind 127.0.0.1
```

Then open http://127.0.0.1:8791.

## Publishing

GitHub Pages serves the `main` branch, so every push to it goes live within a few minutes.
