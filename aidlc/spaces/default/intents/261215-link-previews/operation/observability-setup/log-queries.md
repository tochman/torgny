# Loggar

Funktionen loggar bara när något går fel. Raderna finns i Netlify under **Logs → Edge Functions**. Sök efter `[linkPreview]`.

| Rad | Betyder |
|---|---|
| `"get" failed: TimeoutError` | Artikeln kom inte inom 1,5 sekunder |
| `"get" answered HTTP 500` | Funktionen `articles` svarade med ett fel. Se dess logg i Supabase |
| `"get" failed: InvalidArticleDataError` | Artikeln har uppgifter i fel form |
| `no preview: ...` | Ett fel i funktionen själv |

`"contributor"` i stället för `"get"` gäller en skribentprofil. En artikel som inte finns loggas inte. Raderna innehåller aldrig text från artiklar.

## Se förhandsvisningen för en adress

```bash
curl -s https://torgny.netlify.app/articles/kramen | grep 'data-preview'
```
