import type {
  DietType,
  FitnessLevel,
  MealOption,
  MealSlot,
  WorkoutExercise,
  WorkoutPlanDay,
} from "@/lib/types";

export const INDIAN_MEAL_CATALOG: MealOption[] = [
  // Breakfast
  {
    id: "bf-moong-chilla",
    slot: "breakfast",
    title: "2 Moong Dal Chillas + Mint Chutney",
    portion_cue: "2 medium chillas, 1 tbsp green chutney",
    diet_tag: "veg",
    protein_note: "High protein, light on stomach",
    prep_mins: 12,
    ingredients: ["moong dal", "onion", "coriander", "ginger"],
  },
  {
    id: "bf-poha-sprouts",
    slot: "breakfast",
    title: "Kanda Poha + Roasted Peanuts & Sprouts",
    portion_cue: "1 medium bowl + 1/2 katori boiled moong",
    diet_tag: "veg",
    protein_note: "Steady morning energy, low oil",
    prep_mins: 10,
    ingredients: ["poha", "peanuts", "onion", "sprouts"],
  },
  {
    id: "bf-besan-oats",
    slot: "breakfast",
    title: "Masala Oats + Curd",
    portion_cue: "1 bowl veggie oats + 1 small katori dahi",
    diet_tag: "veg",
    protein_note: "Gut-friendly fiber, zero crash",
    prep_mins: 8,
    ingredients: ["oats", "carrot", "peas", "curd"],
  },
  {
    id: "bf-egg-chilla",
    slot: "breakfast",
    title: "2 Boiled Eggs + 1 Besan Chilla",
    portion_cue: "2 whole boiled eggs + 1 thin chilla",
    diet_tag: "eggetarian",
    protein_note: "18g protein — keeps cravings away till lunch",
    prep_mins: 10,
    ingredients: ["eggs", "besan", "pepper", "onion"],
  },
  {
    id: "bf-egg-bhurji-toast",
    slot: "breakfast",
    title: "2-Egg Masala Bhurji + 1 Multigrain Toast",
    portion_cue: "2 eggs with tomato-onion + 1 slice toast",
    diet_tag: "eggetarian",
    protein_note: "Quick, filling, low-carb balance",
    prep_mins: 8,
    ingredients: ["eggs", "tomato", "onion", "bread"],
  },
  {
    id: "bf-chicken-omelette",
    slot: "breakfast",
    title: "Shredded Chicken & Egg White Wrap",
    portion_cue: "1 phulka wrap with 80g grilled chicken + 1 egg",
    diet_tag: "nonveg",
    protein_note: "26g lean protein",
    prep_mins: 12,
    ingredients: ["chicken", "eggs", "wheat roti", "capsicum"],
  },

  // Lunch
  {
    id: "ln-dal-roti-sabzi",
    slot: "lunch",
    title: "Yellow Dal + 2 Phulkas + Bhindi/Lauki + Salad",
    portion_cue: "1 katori dal, 2 thin rotis (no ghee), 1 bowl sabzi",
    diet_tag: "veg",
    protein_note: "Classic balanced thali with fiber first",
    prep_mins: 20,
    ingredients: ["toor dal", "wheat roti", "bhindi", "cucumber"],
  },
  {
    id: "ln-rajma-rice",
    slot: "lunch",
    title: "Rajma + Portion-Controlled Jeera Rice + Kachumber",
    portion_cue: "1.5 katori rajma, 1 small katori rice, lots of salad",
    diet_tag: "veg",
    protein_note: "Plant protein + resistant starch",
    prep_mins: 20,
    ingredients: ["rajma", "rice", "cucumber", "tomato"],
  },
  {
    id: "ln-paneer-bowl",
    slot: "lunch",
    title: "Sauteed Paneer + Green Sabzi + 1 Phulka",
    portion_cue: "90g low-fat paneer + 1 phulka + 1 katori dahi",
    diet_tag: "veg",
    protein_note: "High protein vegetarian fat-loss lunch",
    prep_mins: 15,
    ingredients: ["paneer", "curd", "wheat roti", "spinach"],
  },
  {
    id: "ln-egg-curry",
    slot: "lunch",
    title: "Homestyle 2-Egg Curry + 1.5 Phulka + Salad",
    portion_cue: "2 eggs in light onion-tomato gravy + 1.5 roti",
    diet_tag: "eggetarian",
    protein_note: "Satiating lunch, easy afternoon energy",
    prep_mins: 20,
    ingredients: ["eggs", "wheat roti", "tomato", "onion"],
  },
  {
    id: "ln-chicken-thali",
    slot: "lunch",
    title: "Homestyle Chicken Curry + 1 Phulka + Cucumber Salad",
    portion_cue: "120g chicken pieces (low oil) + 1 roti + salad",
    diet_tag: "nonveg",
    protein_note: "30g+ protein for muscle retention",
    prep_mins: 25,
    ingredients: ["chicken", "wheat roti", "cucumber", "onion"],
  },
  {
    id: "ln-fish-rice",
    slot: "lunch",
    title: "Tawa Fish + 1 Small Bowl Rice + Stir-Fry Greens",
    portion_cue: "120g grilled/tawa fish + 1 katori steamed rice",
    diet_tag: "nonveg",
    protein_note: "Omega-3 + lean protein",
    prep_mins: 18,
    ingredients: ["fish", "rice", "beans", "lemon"],
  },

  // Evening Snack
  {
    id: "sn-makhana-chai",
    slot: "snack",
    title: "Roasted Makhana + Unsweetened Chai / Green Tea",
    portion_cue: "1 bowl dry-roasted makhana (1 tsp ghee max)",
    diet_tag: "veg",
    protein_note: "Beats 5 PM biscuit cravings",
    prep_mins: 5,
    ingredients: ["makhana", "tea"],
  },
  {
    id: "sn-chana-chaas",
    slot: "snack",
    title: "Roasted Kala Chana + Masala Chaas",
    portion_cue: "1 handful roasted chana + 1 tall glass buttermilk",
    diet_tag: "veg",
    protein_note: "Crunchy, hydrating, high fiber",
    prep_mins: 3,
    ingredients: ["chana", "curd", "jeera"],
  },
  {
    id: "sn-fruit-nuts",
    slot: "snack",
    title: "Guava / Apple + 6 Soaked Almonds",
    portion_cue: "1 whole seasonal fruit + 6 almonds + 2 walnuts",
    diet_tag: "veg",
    protein_note: "Natural sweet fix without sugar spike",
    prep_mins: 2,
    ingredients: ["apple", "guava", "almonds"],
  },
  {
    id: "sn-boiled-egg-chaat",
    slot: "snack",
    title: "2 Boiled Egg Whites Chaat + Black Coffee/Chai",
    portion_cue: "2 boiled eggs with chaat masala, lemon, onion",
    diet_tag: "eggetarian",
    protein_note: "Low calorie, high satiety",
    prep_mins: 5,
    ingredients: ["eggs", "onion", "lemon"],
  },
  {
    id: "sn-chicken-tikka",
    slot: "snack",
    title: "Air-Fried / Tawa Chicken Tikka Bites",
    portion_cue: "80g spiced chicken cubes + mint dip",
    diet_tag: "nonveg",
    protein_note: "Clean protein snack for hungry evenings",
    prep_mins: 10,
    ingredients: ["chicken", "curd", "mint"],
  },

  // Dinner
  {
    id: "dn-moong-khichdi",
    slot: "dinner",
    title: "Moong Dal Vegetable Khichdi + Curd",
    portion_cue: "1 medium bowl light khichdi + 1/2 katori dahi",
    diet_tag: "veg",
    protein_note: "Light digestion, zero morning bloating",
    prep_mins: 18,
    ingredients: ["moong dal", "rice", "carrot", "curd"],
  },
  {
    id: "dn-paneer-tikka-salad",
    slot: "dinner",
    title: "Tawa Paneer Tikka + Stir-Fried Veggies",
    portion_cue: "100g paneer + bell peppers + cucumber-tomato bowl",
    diet_tag: "veg",
    protein_note: "Low-carb dinner ideal for belly fat loss",
    prep_mins: 14,
    ingredients: ["paneer", "capsicum", "cucumber", "tomato"],
  },
  {
    id: "dn-lauki-soup-roti",
    slot: "dinner",
    title: "Dal Soup / Palak Soup + 1 Besan Roti",
    portion_cue: "1 big bowl hot soup + 1 thin besan-wheat roti",
    diet_tag: "veg",
    protein_note: "Warm, comforting, under 350 kcal",
    prep_mins: 15,
    ingredients: ["palak", "dal", "besan", "wheat roti"],
  },
  {
    id: "dn-egg-salad-bowl",
    slot: "dinner",
    title: "2-Egg Pepper Scramble + Sauteed Veggies",
    portion_cue: "2 eggs + broccoli/beans/zucchini + 1 small roti optional",
    diet_tag: "eggetarian",
    protein_note: "Light protein-first dinner",
    prep_mins: 10,
    ingredients: ["eggs", "beans", "onion", "pepper"],
  },
  {
    id: "dn-tandoori-chicken",
    slot: "dinner",
    title: "Grilled / Tawa Tandoori Chicken + Mint Salad",
    portion_cue: "140g boneless chicken + pickled onion + cucumber",
    diet_tag: "nonveg",
    protein_note: "High protein, low carb before sleep",
    prep_mins: 18,
    ingredients: ["chicken", "curd", "cucumber", "lemon"],
  },
];

function isDietAllowed(mealTag: DietType, userDiet: DietType): boolean {
  if (userDiet === "veg") return mealTag === "veg";
  if (userDiet === "eggetarian") return mealTag === "veg" || mealTag === "eggetarian";
  return true;
}

function matchesDislike(meal: MealOption, dislikes: string[]): boolean {
  if (dislikes.length === 0) return false;
  const haystack = `${meal.title} ${meal.ingredients.join(" ")}`.toLowerCase();
  return dislikes.some((d) => {
    const clean = d.trim().toLowerCase();
    return clean.length > 0 && haystack.includes(clean);
  });
}

function getEligibleMeals(slot: MealSlot, dietType: DietType, dislikes: string[]): MealOption[] {
  const filtered = INDIAN_MEAL_CATALOG.filter(
    (m) => m.slot === slot && isDietAllowed(m.diet_tag, dietType) && !matchesDislike(m, dislikes)
  );
  if (filtered.length > 0) return filtered;
  return INDIAN_MEAL_CATALOG.filter((m) => m.slot === slot && isDietAllowed(m.diet_tag, dietType));
}

/** Pick a balanced 4-slot daily Indian meal plan matching dietType and avoiding dislikes. */
export function getMealsForDay(
  dietType: DietType,
  dislikes: string[] = [],
  seedOffset: number = 0
): Record<MealSlot, MealOption> {
  const slots: MealSlot[] = ["breakfast", "lunch", "snack", "dinner"];
  const result = {} as Record<MealSlot, MealOption>;

  for (const slot of slots) {
    const options = getEligibleMeals(slot, dietType, dislikes);
    // Bias slightly toward diet-specific highlight on even days so Eggetarian/Non-veg users see their requested items.
    const sorted =
      dietType === "veg"
        ? options
        : [...options].sort((a, b) => (a.diet_tag === dietType ? -1 : b.diet_tag === dietType ? 1 : 0));
    result[slot] = sorted[Math.abs(seedOffset) % sorted.length];
  }
  return result;
}

/** Cycle to the next eligible meal option in a given slot. */
export function swapMealOption(
  slot: MealSlot,
  currentTitle: string,
  dietType: DietType,
  dislikes: string[] = []
): MealOption {
  const options = getEligibleMeals(slot, dietType, dislikes);
  const idx = options.findIndex((m) => m.title === currentTitle);
  if (idx === -1) return options[0];
  return options[(idx + 1) % options.length];
}

export const LAZY_DAY_ROUTINE: WorkoutExercise[] = [
  {
    id: "lazy-march",
    name: "Gentle March in Place",
    target: "Warm-up & Circulation",
    duration_sec: 60,
    form_cue: "Swing arms lightly, breathe steady through nose",
    swap_option: "Seated knee lifts on bed or chair",
  },
  {
    id: "lazy-bridges",
    name: "Glute Bridges",
    target: "Lower Belly & Thighs",
    duration_sec: 45,
    form_cue: "Squeeze glutes at top, keep ribs tucked down",
    swap_option: "Pillow squeeze bridges (inner thigh focus)",
  },
  {
    id: "lazy-wall-sit",
    name: "Wall Sit (or Half Squat Hold)",
    target: "Thigh Toning",
    duration_sec: 45,
    form_cue: "Back flat against wall, knees above ankles",
    swap_option: "Shallow chair stand-and-sit (slow)",
  },
  {
    id: "lazy-knee-raises",
    name: "Standing Cross-Body Knee Raises",
    target: "Lower Belly & Waist",
    duration_sec: 45,
    form_cue: "Pull belly button gently toward spine on each lift",
    swap_option: "Slow standing marches",
  },
  {
    id: "lazy-plank",
    name: "Incline Wall / Sofa Plank",
    target: "Deep Core",
    duration_sec: 45,
    form_cue: "Hands on wall or sturdy sofa, straight line head to heel",
    swap_option: "Dead bug heel taps lying flat",
  },
];

function ex(
  id: string,
  name: string,
  target: string,
  duration_sec: number,
  reps: string,
  form_cue: string,
  swap_option: string
): WorkoutExercise {
  return { id, name, target, duration_sec, reps, form_cue, swap_option };
}

export function getDefaultPlanForLevel(level: FitnessLevel): WorkoutPlanDay[] {
  const dur = level === "intermediate" ? 50 : 40;
  const now = new Date().toISOString();

  return [
    {
      id: "day-0",
      day_index: 0,
      title: "Sunday Gentle Stretch & Walk",
      focus_area: "rest",
      is_active: true,
      updated_at: now,
      exercises: [
        ex("sun-1", "Hip Flexor & Hamstring Stretch", "Thigh Recovery", 60, "30s each side", "Keep spine tall, never force stretch", "Seated forward reach"),
        ex("sun-2", "Cat-Cow Belly Breath", "Core Mobility", 60, "10 slow breaths", "Exhale deeply and draw navel in", "Seated spine twist"),
      ],
    },
    {
      id: "day-1",
      day_index: 1,
      title: "Belly & Lower Core Burn",
      focus_area: "belly_core",
      is_active: true,
      updated_at: now,
      exercises: [
        ex("mon-1", "Brisk March + Arm Swings", "Fat Burn Warm-Up", 60, "1 min continuous", "Lift knees comfortably to raise heart rate", "Low-pace march"),
        ex("mon-2", "Dead Bug Heel Taps", "Lower Belly", dur, "12–16 slow reps", "Press lower back flat into the mat", "Single-leg bent knee taps"),
        ex("mon-3", "Standing Oblique Crunches", "Side Waist", dur, "15 each side", "Bring elbow toward knee without pulling neck", "Side bends with light reach"),
        ex("mon-4", "Forearm / Incline Plank", "Deep Core", dur, "30–45s hold", "Squeeze glutes, don't let hips sag", "Wall plank hold"),
        ex("mon-5", "Reverse Crunch / Knee Tucks", "Lower Abs", dur, "12 controlled reps", "Curl hips slightly off mat using abs, not momentum", "Seated knee tucks"),
      ],
    },
    {
      id: "day-2",
      day_index: 2,
      title: "Thigh & Glute Sculpt",
      focus_area: "thigh_glutes",
      is_active: true,
      updated_at: now,
      exercises: [
        ex("tue-1", "Bodyweight Sumo Squats", "Inner Thighs", dur, "15 slow reps", "Toes turned slightly out, push through heels", "Box/chair sumo squats"),
        ex("tue-2", "Glute Bridge + Inner Pillow Squeeze", "Thighs & Glutes", dur, "16 reps", "Squeeze pillow between knees the entire time", "Standard glute bridges"),
        ex("tue-3", "Side-Lying Inner Thigh Lifts", "Inner Thighs", dur, "15 each side", "Keep top leg bent in front, lift bottom leg steady", "Standing inner leg sweeps"),
        ex("tue-4", "Reverse Lunges (Hold Chair if Needed)", "Front & Back Thighs", dur, "10 each leg", "Step back softly, front knee stays over ankle", "Split squat small pulses"),
        ex("tue-5", "Wall Sit Finisher", "Thigh Endurance", dur, "35–45s hold", "Keep chest proud and breathe steadily", "Half-depth wall hold"),
      ],
    },
    {
      id: "day-3",
      day_index: 3,
      title: "10K Step Focus + Mobility",
      focus_area: "active_walk",
      is_active: true,
      updated_at: now,
      exercises: [
        ex("wed-1", "Post-Meal 15-Min Brisk Walk", "Fat Burn", 60, "15 min walk", "Walk fast enough to feel warm while able to talk", "Indoor room walking"),
        ex("wed-2", "Standing Calf & Quad Stretch", "Leg Recovery", 60, "30s each side", "Hold wall for balance", "Ankle circles seated"),
      ],
    },
    {
      id: "day-4",
      day_index: 4,
      title: "Full-Body Low-Impact Melt",
      focus_area: "full_body",
      is_active: true,
      updated_at: now,
      exercises: [
        ex("thu-1", "Step Jacks (Zero Jump)", "Cardio Burn", 50, "45s steady", "Step side-to-side while raising arms overhead", "Arm raises + march"),
        ex("thu-2", "Squat to Knee Drive", "Thighs & Belly", dur, "14 alternating", "Squat light, stand and pull knee toward chest", "Chair squat + knee lift"),
        ex("thu-3", "Incline Push-Ups (Wall/Counter)", "Upper Body", dur, "10–12 reps", "Body in one straight line, elbows 45 degrees", "Wall push-ups"),
        ex("thu-4", "Mountain Climbers (Slow / Incline)", "Belly & Cardio", dur, "20 alternating", "Hands on sturdy sofa/bed if floor feels tough", "Standing fast high knees"),
      ],
    },
    {
      id: "day-5",
      day_index: 5,
      title: "Belly + Inner Thigh Combo",
      focus_area: "thigh_glutes",
      is_active: true,
      updated_at: now,
      exercises: [
        ex("fri-1", "Curtsy Lunges (Controlled)", "Outer & Inner Thighs", dur, "10 each side", "Small step back and across, keep hips square", "Reverse step-back tap"),
        ex("fri-2", "Bicycle Crunches (Slow)", "Belly & Obliques", dur, "16 slow reps", "Rotate shoulder toward opposite knee, no neck pull", "Seated torso twists"),
        ex("fri-3", "Frog Pumps (Feet Together)", "Glutes & Thighs", dur, "20 reps", "Soles of feet together, knees open, drive hips up", "Standard glute bridges"),
        ex("fri-4", "Plank Shoulder Taps", "Core Stability", dur, "12–16 taps", "Keep hips still—spread feet wider for balance", "Incline sofa shoulder taps"),
      ],
    },
    {
      id: "day-6",
      day_index: 6,
      title: "Weekend Brisk Walk & Core Flow",
      focus_area: "belly_core",
      is_active: true,
      updated_at: now,
      exercises: [
        ex("sat-1", "30-Min Outdoor / Terrace Walk", "Fat Loss", 60, "Aim 3,500+ steps", "Put on a favorite playlist or podcast", "Indoor walk breaks (3x10 min)"),
        ex("sat-2", "Bird-Dog Holds", "Core & Posture", dur, "10 each side", "Extend opposite arm and leg slowly, core tight", "Single-arm reach on fours"),
        ex("sat-3", "Lying Leg Raises (Bent Knee)", "Lower Belly", dur, "12 slow reps", "Lower heels slowly without arching back", "Single-leg bent lowers"),
      ],
    },
  ];
}
