# Reglas del contenido de Cocina

Para quien añada recetas (personas o agentes).

## Principios
- Recetas **reales**: cada una sale de una fuente que existe (TheMealDB o una web de cocina española reconocida) y lleva `source_url` a esa receta concreta. Nunca inventadas.
- Pasos e ingredientes en español de España, **con nuestras palabras** (no copiar el texto de la fuente). Pasos breves y claros, 3–8 pasos.
- Público: una pareja que entrena (BJJ y pole). Se prioriza comida sana, buena proteína, cosas que se encuentran en Mercadona.

## Formato (`recipes/<lote>.json`, un array)
```json
{
  "id": "pollo-al-curry-con-arroz-52795",
  "title_es": "Pollo al curry con arroz",
  "summary": "Una línea que dé ganas de hacerla.",
  "minutes": 35,
  "difficulty": "sencilla",
  "meal": "comida",
  "tags": ["sano", "alto-proteina"],
  "servings": 2,
  "protein_g": null,
  "image_url": "https://…",
  "image_credit": "TheMealDB",
  "source_name": "TheMealDB",
  "source_url": "https://www.themealdb.com/meal/52795",
  "steps": ["…", "…"],
  "ingredients": [
    { "ingredient_id": "pechuga-pollo", "quantity": "400 g" },
    { "ingredient_id": "leche-coco", "quantity": "200 ml", "note": "light" },
    { "ingredient_id": "cilantro", "quantity": "1 puñado", "optional": true }
  ]
}
```
- `id`: kebab-case del título en español, sin tildes; en TheMealDB, terminado en `-<idMeal>`.
- `difficulty`: `sencilla` (≤ 8 ingredientes no básicos y técnica fácil) o `elaborada`.
- `meal`: `desayuno`, `comida` (comida o cena), `snack` o `postre`.
- `tags` (solo estas): `sano`, `alto-proteina` (≈ 25 g o más por ración), `para-dejar-hecho` (aguanta 3–4 días en táper o se congela bien), `veggie` (sin carne ni pescado), `rapida` (≤ 20 min).
- `quantity`: métrico y en español: `200 g`, `1 cda`, `1 cdta`, `2 dientes`, `1 lata (400 g)`, `al gusto`.
- `protein_g`: solo si la fuente lo da; si no, `null`.
- Los ingredientes básicos (sal, aceite, pimienta, especias secas) se ponen igualmente: la app ya sabe que se tienen.

## Ingredientes
- Usar **siempre** los `id` de `ingredients.json`. Buscar antes por nombre y sinónimos.
- Si de verdad no existe, añadirlo en `ingredients-<lote>.json` (mismo formato que el catálogo) — nunca editar `ingredients.json` desde un lote.

## Comprobar
`node supabase/seed/cocina/check-file.mjs recipes/<lote>.json ingredients-<lote>.json` debe decir `OK`.
