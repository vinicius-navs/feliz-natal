# Feliz Natal

Site estático (HTML, CSS e JavaScript puros), sem build e sem dependências.

## Rodar localmente

```
python -m http.server 8080
```

Abra http://localhost:8080

## Publicar

- **GitHub Pages:** Settings → Pages → Deploy from branch → `main` / root.
- **Vercel:** importe o repositório em vercel.com/new (Framework: Other, sem build). O `vercel.json` já está pronto.

## Estrutura

- `index.html` — as cinco etapas
- `css/style.css` — visual e animações
- `js/main.js` — lógica, neve, partículas e música
- `fotos/` — as cinco fotos
- `audio/musica.mp3` — trilha
