import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { requireSession, resolveDateParam } from "@/lib/route-helpers";
import { getMealsForDay, swapMealOption } from "@/lib/catalog";
import type { DietType, MealSlot } from "@/lib/types";

export async function GET(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;

  const url = new URL(req.url);
  const date = await resolveDateParam(url.searchParams.get("date"));
  const store = getStore();
  const [profile, mealLogs] = await Promise.all([store.getProfile(), store.getMealLogs(date)]);
  const daySeed = Number(date.replace(/-/g, "")) % 10;
  const suggestedMeals = getMealsForDay(profile.diet_type, profile.dislikes, daySeed);

  return NextResponse.json({ date, suggestedMeals, mealLogs });
}

export async function POST(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;

  const body = (await req.json()) as {
    action?: "eat" | "swap" | "custom";
    date?: string;
    slot: MealSlot;
    meal_title?: string;
    diet_tag?: DietType;
    notes?: string;
  };

  if (!body.slot) {
    return NextResponse.json({ error: "slot is required" }, { status: 400 });
  }

  const date = await resolveDateParam(body.date);
  const store = getStore();
  const profile = await store.getProfile();

  if (body.action === "swap") {
    const nextOption = swapMealOption(
      body.slot,
      body.meal_title ?? "",
      profile.diet_type,
      profile.dislikes
    );
    const meal = await store.upsertMealLog({
      date,
      slot: body.slot,
      meal_title: nextOption.title,
      diet_tag: nextOption.diet_tag,
      status: "planned",
      notes: nextOption.portion_cue,
    });
    return NextResponse.json({ meal, option: nextOption });
  }

  const meal = await store.upsertMealLog({
    date,
    slot: body.slot,
    meal_title: body.meal_title || "Home-cooked meal",
    diet_tag: body.diet_tag || profile.diet_type,
    status: body.action === "custom" ? "custom" : "eaten",
    notes: body.notes ?? "",
  });

  return NextResponse.json({ meal });
}
