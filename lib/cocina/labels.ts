export const MEAL_LABEL: Record<string, string> = {
  desayuno: "Desayuno",
  comida: "Comida o cena",
  snack: "Snack",
  postre: "Postre",
};

export const TAG_LABEL: Record<string, string> = {
  sano: "Sano",
  "alto-proteina": "Alta en proteína",
  "para-dejar-hecho": "Para dejar hecha",
  veggie: "Veggie",
  rapida: "Rápida",
};

export const CATEGORY_LABEL: Record<string, string> = {
  carne: "Carne",
  pescado: "Pescado",
  marisco: "Marisco",
  huevos: "Huevos",
  lacteos: "Lácteos",
  verdura: "Verdura",
  fruta: "Fruta",
  legumbres: "Legumbres",
  cereales: "Cereales",
  "pasta-arroz": "Pasta y arroz",
  panaderia: "Panadería",
  "frutos-secos": "Frutos secos",
  especias: "Especias",
  "salsas-condimentos": "Salsas y condimentos",
  conservas: "Conservas",
  congelados: "Congelados",
  dulces: "Dulces",
  bebidas: "Bebidas",
  otros: "Otros",
};

/** Orden de pasillos aproximado de un súper, para la lista de la compra. */
export const CATEGORY_ORDER = [
  "fruta", "verdura", "carne", "pescado", "marisco", "huevos", "lacteos",
  "panaderia", "cereales", "pasta-arroz", "legumbres", "conservas",
  "salsas-condimentos", "especias", "frutos-secos", "dulces", "congelados",
  "bebidas", "otros",
];
