// Seed de las 2 rutinas reales.
// Sincroniza en el sitio para conservar IDs de rutinas/días y no romper el historial.
// Ejecutar:  npm run db:seed:routines
// Env opcional: OWNER_EL (def. daniel), OWNER_ELLA (def. ELENA), ONLY=el|ella. Usa SUPABASE_SERVICE_ROLE_KEY.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

function parseEnv(file) {
  const out = {};
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

const env = parseEnv(".env.local");
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
  process.exit(1);
}
const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false },
});

const OWNER_EL = (process.env.OWNER_EL || "daniel").trim();
const OWNER_ELLA = (process.env.OWNER_ELLA || "ELENA").trim();

// Ejercicios propios que no están en Free Exercise DB (o variantes de uno que sí).
// `base` copia músculos/imágenes de un ejercicio del catálogo; `images` usa
// ilustraciones servidas desde /public/exercises.
const CUSTOM_EXERCISES = [
  {
    base: "Leg_Press",
    slug: "Single-Leg_Leg_Press",
    name: "Single-Leg Leg Press",
    name_es: "Prensa unilateral",
    instructions: [
      "Sit on the machine and place one foot in the center of the platform.",
      "Release the safety catches while keeping your back and hips supported.",
      "Lower the platform under control until reaching a comfortable depth.",
      "Push through the whole foot without locking the knee, then repeat on the other leg.",
    ],
    instructions_es: [
      "Siéntate y coloca un pie en el centro de la plataforma.",
      "Libera los seguros manteniendo la espalda y la cadera apoyadas.",
      "Baja de forma controlada hasta una profundidad cómoda.",
      "Empuja con todo el pie sin bloquear la rodilla y repite con la otra pierna.",
    ],
    tips: "Usa bastante menos peso que en la prensa bilateral. Mantén la rodilla alineada con el pie y no levantes la cadera del respaldo.",
  },
  {
    slug: "Towel_Hang",
    name: "Towel Hang",
    name_es: "Colgarse de toalla",
    force: "static",
    level: "intermediate",
    mechanic: "isolation",
    equipment: "other",
    category: "strength",
    primary_muscles: ["forearms"],
    secondary_muscles: ["lats", "middle back"],
    images: ["/exercises/towel-hang-1.svg", "/exercises/towel-hang-2.svg"],
    instructions: [
      "Loop one or two towels over a pull-up bar.",
      "Grip one end in each hand, squeezing as if holding a gi collar.",
      "Lift your feet and hang with shoulders engaged, not shrugged.",
      "Hold for the target time and step down under control.",
    ],
    instructions_es: [
      "Pasa una o dos toallas por encima de la barra de dominadas.",
      "Agarra un extremo con cada mano, apretando como si cogieras el cuello del kimono.",
      "Levanta los pies y cuélgate con los hombros activos, sin encogerlos.",
      "Aguanta el tiempo marcado y baja controlando.",
    ],
    tips: "Sin toalla: cuélgate de la barra normal o con agarres gruesos. Si aguantas más de 45 s, súbete un poco y haz pull-ups parciales con la toalla.",
  },
  {
    slug: "Dead_Hang",
    name: "Dead Hang",
    name_es: "Colgarse de la barra",
    force: "static",
    level: "beginner",
    mechanic: "isolation",
    equipment: "body only",
    category: "strength",
    primary_muscles: ["forearms"],
    secondary_muscles: ["lats", "shoulders"],
    images: ["/exercises/towel-hang-1.svg", "/exercises/towel-hang-2.svg"],
    instructions: [
      "Grip a pull-up bar with hands shoulder-width apart.",
      "Lift your feet and hang with shoulders slightly engaged, not shrugged.",
      "Hold for the target time and step down under control.",
    ],
    instructions_es: [
      "Agarra la barra de dominadas a la anchura de los hombros.",
      "Levanta los pies y cuélgate con los hombros un poco activos, sin encogerlos.",
      "Aguanta el tiempo marcado y baja controlando.",
    ],
    tips: "Si aguantas más de 40 s con facilidad, prueba con una toalla o con agarre más grueso.",
  },
  {
    slug: "Copenhagen_Plank",
    name: "Copenhagen Plank",
    name_es: "Plancha Copenhague",
    force: "static",
    level: "intermediate",
    mechanic: "isolation",
    equipment: "body only",
    category: "strength",
    primary_muscles: ["adductors"],
    secondary_muscles: ["abdominals"],
    images: ["/exercises/copenhagen-plank-1.svg", "/exercises/copenhagen-plank-2.svg"],
    instructions: [
      "Lie on your side next to a bench, supported on your forearm.",
      "Place the inside of your top leg on the bench (knee for the easy version, ankle for the hard one).",
      "Lift your hips until your body forms a straight line; the bottom leg hangs free or lifts to the bench.",
      "Hold, then switch sides.",
    ],
    instructions_es: [
      "Túmbate de lado junto a un banco, apoyado en el antebrazo.",
      "Apoya la cara interna de la pierna de arriba en el banco (rodilla = fácil, tobillo = difícil).",
      "Sube la cadera hasta formar una línea recta; la pierna de abajo cuelga o sube hacia el banco.",
      "Aguanta y cambia de lado.",
    ],
    tips: "Empieza con la rodilla apoyada. Protege la ingle y fortalece el aductor para cerrar la guardia.",
  },
];

async function ensureCustomExercises() {
  for (const def of CUSTOM_EXERCISES) {
    let source = {};
    if (def.base) {
      const { data, error } = await supabase
        .from("exercises")
        .select(
          "force, level, mechanic, equipment, primary_muscles, secondary_muscles, category, image_start, image_end, video_url",
        )
        .eq("slug", def.base)
        .single();
      if (error) throw error;
      source = data;
    }
    const { base, images, ...rest } = def;
    const values = {
      force: null,
      level: null,
      mechanic: null,
      equipment: null,
      primary_muscles: [],
      secondary_muscles: [],
      category: "strength",
      video_url: null,
      ...source,
      ...rest,
      image_start: images?.[0] ?? source.image_start ?? null,
      image_end: images?.[1] ?? source.image_end ?? null,
      is_custom: false,
      owner_id: null,
    };

    const { data: existing, error: existingError } = await supabase
      .from("exercises")
      .select("id")
      .eq("slug", values.slug)
      .maybeSingle();
    if (existingError) throw existingError;

    const { error } = existing
      ? await supabase.from("exercises").update(values).eq("id", existing.id)
      : await supabase.from("exercises").insert({ id: randomUUID(), ...values });
    if (error) throw error;
  }
}

// Día de cardio compartido (catálogo cardio; sin series/reps, duración en notes).
const CARDIO_DAY = {
  name: "Cardio (opcional · 2-3×/semana)",
  focus: "Base suave para recuperar forma y para el fondo de combate/pole",
  exercises: [
    ["Jogging_Treadmill", null, null, null, "20-35 min a ritmo cómodo (puedes hablar). Elige UNA opción de este día."],
    ["Bicycling_Stationary", null, null, null, "Alternativa a la cinta. 20-35 min suave."],
    ["Elliptical_Trainer", null, null, null, "Alternativa de bajo impacto. 20-35 min suave."],
  ],
};

// e=[slug, sets, repsMin, repsMax, notes]  ·  movilidad: slug=null (custom)
const ROUTINES = [
  {
    username: OWNER_EL,
    name: "Entreno · Él",
    description: "Fuerza para BJJ: 3 días mixtos (+1 opcional) compatibles con 3 sesiones de tatami. Cadena posterior, agarre, aductor y gemelo. Ejercicios principales compartidos con Elena.",
    days: [
      {
        name: "Día 1 — Tirón y bisagra",
        focus: "Cadena posterior y agarre · jalón y remo compartidos con Elena",
        exercises: [
          ["Romanian_Deadlift", 3, 6, 8, "Cadera atrás, espalda neutra, barra pegada a las piernas. Para el puente y la postura en guardia. Evítalo pesado el día antes de BJJ duro."],
          ["Wide-Grip_Lat_Pulldown", 4, 6, 10, ""],
          ["Leverage_Iso_Row", 3, 8, 12, "Misma máquina que Elena; ajustad asiento y carga para cada uno."],
          ["Barbell_Curl", 3, 8, 12, ""],
          ["Farmers_Walk", 3, null, null, "30-40 m por serie con mancuernas o kettlebells pesadas. Erguido, hombros abajo, aprieta fuerte."],
          ["Standing_Calf_Raises", 3, 10, 15, "Pausa 1 s abajo en estiramiento y 1 s arriba."],
        ],
      },
      {
        name: "Día 2 — Pierna y core",
        focus: "Pierna, aductor para la guardia y core anti-rotación",
        exercises: [
          ["Leg_Press", 4, 6, 10, ""],
          ["Barbell_Hip_Thrust", 3, 8, 12, "Pausa un segundo arriba."],
          ["Lying_Leg_Curls", 3, 10, 12, ""],
          ["Thigh_Adductor", 3, 12, 15, "Guardia cerrada y triángulos. Controla la apertura."],
          ["Seated_Calf_Raise", 3, 12, 20, "Sóleo. Rango completo, sin rebotes."],
          ["Pallof_Press", 3, null, null, "30-45 s por lado. Core anti-rotación."],
        ],
      },
      {
        name: "Día 3 — Empuje y espalda",
        focus: "Pecho, hombro, dominadas y agarre de kimono",
        exercises: [
          ["Leverage_Incline_Chest_Press", 4, 6, 10, "Ajusta el asiento para que las asas queden a la altura del pecho superior. No eleves los hombros."],
          ["Pullups", 3, 5, 10, "Si no llegas a 5, usa goma o la máquina asistida. Si pasas de 10, añade lastre."],
          ["Leverage_Shoulder_Press", 3, 8, 12, ""],
          ["Seated_Cable_Rows", 3, 8, 12, ""],
          ["Side_Lateral_Raise", 3, 12, 20, "En máquina o polea si está disponible; no encojas los hombros."],
          ["Hanging_Leg_Raise", 3, 10, 15, ""],
          ["Towel_Hang", 2, null, null, "30-45 s. Toalla propia en la barra de dominadas; sin toalla, cuélgate de la barra."],
        ],
      },
      {
        name: "Día 4 — Opcional · Accesorios",
        focus: "Solo semanas de 4 días · unilateral, brazos, gemelo y prevención",
        exercises: [
          ["Single-Leg_Leg_Press", 3, 10, 12, "Por pierna. Empieza con bastante menos peso que en la prensa normal y no levantes la cadera del respaldo."],
          ["Seated_Leg_Curl", 3, 10, 15, ""],
          ["Butterfly", 3, 10, 15, ""],
          ["Parallel_Bar_Dip", 3, 8, 12, ""],
          ["Hammer_Curls", 2, 10, 12, ""],
          ["Reverse_Cable_Curl", 2, 10, 15, "Agarre prono. Antebrazo y braquiorradial."],
          ["Standing_Calf_Raises", 3, 10, 15, "Tercer estímulo semanal de gemelo."],
          ["Copenhagen_Plank", 2, null, null, "20-30 s por lado. Empieza con la rodilla en el banco."],
          ["Isometric_Neck_Exercise_-_Front_And_Back", 2, null, null, "Opcional. 15-20 s por dirección empujando con la mano, sin mover la cabeza."],
        ],
      },
      CARDIO_DAY,
    ],
  },
  {
    username: OWNER_ELLA,
    name: "Entreno · Ella",
    description: "2 días completos (A y B) que cubren todo el cuerpo con prioridad de glúteo y pierna, más un día C complementario para semanas de 3. Tirón, hombro, agarre y core pensados para pole.",
    days: [
      {
        name: "Día A — Pierna y tirón",
        focus: "Siempre · glúteo, pierna, espalda y core",
        exercises: [
          ["Barbell_Hip_Thrust", 3, 8, 12, "Pausa un segundo arriba."],
          ["Leg_Press", 3, 10, 12, ""],
          ["Lying_Leg_Curls", 3, 10, 12, ""],
          ["Wide-Grip_Lat_Pulldown", 3, 8, 12, "Fuerza para trepar e invertir en la barra."],
          ["Leverage_Iso_Row", 3, 10, 12, "Misma máquina que Daniel; ajustad asiento y carga para cada uno."],
          ["Hanging_Leg_Raise", 3, 10, 15, "Core para los inverts."],
        ],
      },
      {
        name: "Día B — Glúteo y empuje",
        focus: "Siempre · glúteo, isquio, pecho, hombro y core",
        exercises: [
          ["Single-Leg_Leg_Press", 3, 10, 12, "Por pierna."],
          ["Seated_Leg_Curl", 3, 10, 15, ""],
          ["Thigh_Abductor", 3, 15, 20, ""],
          ["Leverage_Incline_Chest_Press", 3, 8, 12, "Ajusta el asiento para que las asas queden a la altura del pecho superior."],
          ["Leverage_Shoulder_Press", 3, 10, 12, "Hombro fuerte para el pole."],
          ["Side_Bridge", 3, null, null, "30-45 s por lado."],
        ],
      },
      {
        name: "Día C — Complementario",
        focus: "Solo semanas de 3 días · glúteo extra, hombro posterior, brazos, agarre y core",
        exercises: [
          ["Glute_Kickback", 3, 12, 15, ""],
          ["Reverse_Machine_Flyes", 3, 12, 20, "Hombro posterior: protege el hombro en el pole."],
          ["Barbell_Curl", 2, 10, 12, ""],
          ["Triceps_Pushdown", 2, 12, 15, ""],
          ["Dead_Hang", 2, null, null, "20-40 s colgada de la barra con los hombros activos. Agarre para el pole."],
          ["Ab_Roller", 3, null, null, "3 series. Rango que controles."],
        ],
      },
      CARDIO_DAY,
    ],
  },
];

await ensureCustomExercises();

// ONLY=el | ONLY=ella sincroniza solo esa rutina (para no pisar cambios de la otra persona).
const ONLY = (process.env.ONLY || "").trim().toLowerCase();
const selected = ROUTINES.filter((routine) => {
  if (!ONLY) return true;
  if (ONLY === "el") return routine.username === OWNER_EL;
  if (ONLY === "ella") return routine.username === OWNER_ELLA;
  return false;
});
if (!selected.length) {
  console.error(`ONLY=${ONLY} no coincide con ninguna rutina (usa "el" o "ella").`);
  process.exit(1);
}

for (const routine of selected) {
  console.log(`\n── ${routine.name} (@${routine.username}) ──`);

  const { data: prof, error: pErr } = await supabase
    .from("profiles")
    .select("id")
    .ilike("username", routine.username)
    .maybeSingle();
  if (pErr || !prof) {
    console.error(`  Usuario '${routine.username}' no encontrado. Saltando.`);
    continue;
  }
  const ownerId = prof.id;

  let movilidadId = null;
  const usesMovilidad = routine.days.some((d) =>
    d.exercises.some((e) => e[0] === null),
  );
  if (usesMovilidad) {
    const slug = `custom-movilidad-${routine.username.toLowerCase()}`;
    const { data: cust, error: cErr } = await supabase
      .from("exercises")
      .upsert(
        {
          slug,
          name: routine.movilidadName ?? "Movilidad",
          is_custom: true,
          owner_id: ownerId,
          category: "stretching",
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (cErr) {
      console.error("  Error creando ejercicio de movilidad:", cErr.message);
      continue;
    }
    movilidadId = cust.id;
  }

  const slugs = [
    ...new Set(
      routine.days.flatMap((d) =>
        d.exercises.map((e) => e[0]).filter((s) => s !== null),
      ),
    ),
  ];
  const { data: cat, error: catErr } = await supabase
    .from("exercises")
    .select("id, slug")
    .in("slug", slugs);
  if (catErr) {
    console.error("  Error resolviendo slugs:", catErr.message);
    continue;
  }
  const slugToId = new Map(cat.map((r) => [r.slug, r.id]));
  const missing = slugs.filter((s) => !slugToId.has(s));
  if (missing.length) {
    console.error("  Faltan slugs en el catálogo:", missing.join(", "));
    continue;
  }

  const { data: existingRoutines, error: existingRoutineErr } = await supabase
    .from("routines")
    .select("id")
    .eq("owner_id", ownerId)
    .eq("name", routine.name)
    .order("created_at", { ascending: true })
    .limit(2);
  if (existingRoutineErr) {
    console.error("  Error buscando la rutina:", existingRoutineErr.message);
    continue;
  }

  if ((existingRoutines ?? []).length > 1) {
    console.warn("  Hay rutinas duplicadas; se sincroniza la más antigua sin borrar las demás.");
  }

  const routineId = existingRoutines?.[0]?.id ?? randomUUID();
  const routineValues = {
    name: routine.name,
    description: routine.description,
    is_active: true,
  };
  const { error: rErr } = existingRoutines?.[0]
    ? await supabase.from("routines").update(routineValues).eq("id", routineId)
    : await supabase.from("routines").insert({
        id: routineId,
        owner_id: ownerId,
        ...routineValues,
      });
  if (rErr) {
    console.error("  Error sincronizando rutina:", rErr.message);
    continue;
  }

  const { data: existingDays, error: daysErr } = await supabase
    .from("routine_days")
    .select("id, position")
    .eq("routine_id", routineId)
    .order("position");
  if (daysErr) {
    console.error("  Error buscando días:", daysErr.message);
    continue;
  }

  const daysByPosition = new Map((existingDays ?? []).map((d) => [d.position, d]));
  let exerciseCount = 0;
  let syncFailed = false;

  for (const [di, day] of routine.days.entries()) {
    const existingDay = daysByPosition.get(di);
    const dayId = existingDay?.id ?? randomUUID();
    const dayValues = {
      routine_id: routineId,
      position: di,
      name: day.name,
      focus: day.focus,
    };
    const { error: dayErr } = existingDay
      ? await supabase.from("routine_days").update(dayValues).eq("id", dayId)
      : await supabase.from("routine_days").insert({ id: dayId, ...dayValues });
    if (dayErr) {
      console.error(`  Error sincronizando día ${di + 1}:`, dayErr.message);
      syncFailed = true;
      break;
    }

    const { data: existingExercises, error: existingExercisesErr } =
      await supabase
        .from("routine_exercises")
        .select("id, position")
        .eq("day_id", dayId)
        .order("position");
    if (existingExercisesErr) {
      console.error(
        `  Error buscando ejercicios del día ${di + 1}:`,
        existingExercisesErr.message,
      );
      syncFailed = true;
      break;
    }
    const exercisesByPosition = new Map(
      (existingExercises ?? []).map((e) => [e.position, e]),
    );

    for (const [ei, exercise] of day.exercises.entries()) {
      const existingExercise = exercisesByPosition.get(ei);
      const exerciseId =
        exercise[0] === null ? movilidadId : slugToId.get(exercise[0]);
      const exerciseValues = {
        day_id: dayId,
        exercise_id: exerciseId,
        position: ei,
        target_sets: exercise[1],
        target_reps_min: exercise[2],
        target_reps_max: exercise[3],
        notes: exercise[4] || null,
      };
      const { error: exerciseErr } = existingExercise
        ? await supabase
            .from("routine_exercises")
            .update(exerciseValues)
            .eq("id", existingExercise.id)
        : await supabase.from("routine_exercises").insert({
            id: randomUUID(),
            ...exerciseValues,
          });
      if (exerciseErr) {
        console.error(
          `  Error sincronizando ejercicio ${ei + 1} del día ${di + 1}:`,
          exerciseErr.message,
        );
        syncFailed = true;
        break;
      }
      exerciseCount += 1;
    }
    if (syncFailed) break;

    const extraExerciseIds = (existingExercises ?? [])
      .filter((e) => e.position >= day.exercises.length)
      .map((e) => e.id);
    if (extraExerciseIds.length) {
      const { error: deleteExercisesErr } = await supabase
        .from("routine_exercises")
        .delete()
        .in("id", extraExerciseIds);
      if (deleteExercisesErr) {
        console.error(
          `  Error retirando ejercicios sobrantes del día ${di + 1}:`,
          deleteExercisesErr.message,
        );
        syncFailed = true;
        break;
      }
    }
  }
  if (syncFailed) continue;

  const extraDays = (existingDays ?? []).filter(
    (day) => day.position >= routine.days.length,
  );
  for (const day of extraDays) {
    const { count, error: countErr } = await supabase
      .from("workout_sessions")
      .select("id", { count: "exact", head: true })
      .eq("routine_day_id", day.id);
    if (countErr || count) {
      console.warn(
        `  No se borra el día sobrante ${day.position + 1}: tiene historial o no se pudo comprobar.`,
      );
      continue;
    }
    const { error: deleteDayErr } = await supabase
      .from("routine_days")
      .delete()
      .eq("id", day.id);
    if (deleteDayErr) {
      console.warn(`  No se pudo borrar el día sobrante ${day.position + 1}.`);
    }
  }

  console.log(`  ✓ ${routine.days.length} días, ${exerciseCount} ejercicios.`);
}

console.log("\n==> Seed de rutinas completado.");
