# Cocina — diseño

## Por qué
Daniel y Elena compran una o dos veces al mes (sobre todo Mercadona). Quieren:
- decirle a la app qué tienen en nevera/despensa y que les diga qué pueden cocinar;
- o simplemente ideas de recetas, sencillas o elaboradas, incluidos postres sanos;
- que lo que falte para una receta vaya a una lista de la compra.

Referencia de estilo de uso: mob.co.uk (colecciones por momento, tarjeta con foto + minutos + etiqueta, buscador único, favoritas). No se copia su contenido ni su aspecto: la app mantiene su estilo editorial.

## Objetivos
- Muchas recetas **reales** desde el primer día (no inventadas por IA).
- Foto en cada receta.
- "Tengo esto": recetas ordenadas por cuántos ingredientes tenéis, con lo que falta.
- Sinónimos: patata/papa, nata/crema de leche…; sin importar tildes ni plurales.
- Filtros: sencilla / elaborada, momento (desayuno, comida/cena, snack, postre), sano.
- Lista de la compra compartida entre los dos, con "+ a la lista" desde cada receta.
- Favoritas y foto propia que sustituye a la de la receta.

## No objetivos
- Precios o pedido online del Mercadona (no hay API pública).
- Planificador semanal de menús (posible fase 2; la lista ya lo prepara).
- Contar calorías/macros detallados (solo proteína aproximada si la fuente la da).

## Anti-objetivos
- Recetas inventadas o generadas por IA presentadas como reales.
- Aspecto "IA": se usa el mismo estilo editorial del resto de la app.

## Enfoques considerados
- **A. Recetario propio con fuentes reales** ← elegido.
- B. Solo Gemini generando recetas: descartado, inventa (anti-objetivo).
- C. Recetario sin ayuda de búsqueda flexible: descartado, sin sinónimos ni "casi lo tienes" no sirve para lo que quieren.

## De dónde salen las recetas (decisión tomada por mí, a confirmar)
1. **TheMealDB** (themealdb.com): base libre de recetas reales con foto propia de cada plato. Unas 300 recetas. La clave de prueba "1" está permitida para apps personales que no se publican en tiendas de apps (es nuestro caso). Se importa una vez con un script, se traduce al español y se adaptan los ingredientes a nombres de supermercado español. Se marca "sano" a las que lo son; las que no encajan (fritos, muy calóricos) se excluyen o se dejan sin la etiqueta.
2. **Recetas españolas y fit conocidas** (lentejas, tortilla, pisto, gazpacho, crema de calabacín, overnight oats, tortitas de avena, postres sanos…): recetas clásicas/tradicionales, cada una con **enlace a una receta original** de una web española reconocida ("Ver receta original"). Ingredientes y pasos escritos con nuestras palabras (los textos de otras webs no se copian). Foto libre de Wikimedia Commons parecida al plato (Pexels/Unsplash piden clave de API).
3. Gemini **no** genera recetas. Como mucho, más adelante, un botón "¿y con esto qué hago?" claramente marcado como sugerencia.

Objetivo inicial: 250–400 recetas en total.

## Modelo de datos (Supabase, nueva migración)
- `ingredients` (id, name_es, aliases text[], is_staple bool, category: carne, pescado, verdura, fruta, lácteos, despensa…). Staples = sal, aceite, pimienta, especias básicas: no cuentan como "falta".
- `recipes` (id, slug, title_es, summary, minutes, difficulty: sencilla|elaborada, meal: desayuno|comida|snack|postre, tags text[], servings, protein_g null, image_url, image_credit, source_name, source_url, steps text[]).
- `recipe_ingredients` (recipe_id, ingredient_id, quantity, unit, note, optional bool).
- `households` + `household_members` (Daniel y Elena en el mismo hogar).
- `pantry_items` (household_id, ingredient_id) — lo que hay en casa.
- `shopping_items` (household_id, ingredient_id null, text, quantity, done, from_recipe_id null).
- `recipe_favorites` (user_id, recipe_id), `recipe_photos` (household_id, recipe_id, storage path).
RLS: recetas e ingredientes de solo lectura para usuarios logueados; despensa, lista y fotos por hogar.

Búsqueda: normalización (minúsculas, sin tildes, singular básico) en el cliente contra `name_es` + `aliases`. Puntuación de receta = ingredientes no-staple que tenéis / total no-staple; se muestran las de ≥ 60 % con "te faltan: …".

## Pantallas
- Nueva pestaña **Cocina** en la barra inferior (6 pestañas; se comprueba que cabe a 375 px).
- `/cocina`: buscador arriba, filtros (Sencilla/Elaborada · Desayuno/Comida/Snack/Postre · Sano), colecciones horizontales (Altas en proteína, Para dejar hechas, Postres sanos, Rápidas <20 min), tarjeta = foto, título serif, minutos, etiqueta.
- `/cocina/despensa`: lo que tenéis (añadir con autocompletado de sinónimos) → "Qué puedo hacer" con recetas ordenadas.
- `/cocina/[slug]`: foto, ingredientes con check de "lo tengo", botón "+ faltan a la lista", pasos, fuente con enlace, favorito, subir foto propia.
- `/cocina/lista`: lista de la compra compartida, agrupada por categoría, marcar comprado.

## A cargo de quien construye
- Script de importación (`supabase/seed/seed-recipes.mjs`), traducción y mapeo de ingredientes: se hace una vez, el resultado queda como JSON revisable en el repo.
- Cómo aplicar la migración en el proyecto de Supabase (el conector no ve este proyecto; probablemente desde el editor SQL del panel con la sesión de Daniel).
- Diseño visual dentro del estilo editorial existente.
