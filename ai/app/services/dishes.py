"""Builds the dish shape shared by /analyze-food, /foods and /foods/{food_id},
so the web app parses them all the same way."""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.db import models
from app.db.models import FoodItem


def _slots(row, count: int) -> list[int]:
    return [value for n in range(1, count + 1) if (value := row.get(f"allergy_{n}")) is not None]


def _range(low: int | None, high: int | None) -> str | None:
    values = [value for value in (low, high) if value is not None]
    if not values:
        return None
    return str(values[0]) if len(set(values)) == 1 else f"{values[0]} - {values[1]}"


async def _rows_by_food(db: AsyncSession, table, food_ids: list[int]) -> dict:
    result = await db.execute(select(table).where(table.c.food_id.in_(food_ids)))
    return {row["food_id"]: row for row in result.mappings()}


async def to_dishes(db: AsyncSession, items: list[FoodItem]) -> list[dict]:
    food_ids = [item.food_id for item in items]
    links = await _rows_by_food(db, models.food_ingredients, food_ids)
    generally = await _rows_by_food(db, models.allergens_generally_included, food_ids)
    possibly = await _rows_by_food(db, models.allergens_possibly_included, food_ids)
    codes = {
        row["allergy_id"]: row["allergy_code"]
        for row in (await db.execute(select(models.allergies))).mappings()
    }
    ingredients = {
        row["ingredient_id"]: row
        for row in (await db.execute(select(models.ingredients))).mappings()
    }

    def to_codes(ids: set[int]) -> list[str]:
        return [codes[i] for i in sorted(ids) if i in codes]

    dishes = []
    for item in items:
        contained = set(_slots(generally.get(item.food_id, {}), models.FOOD_ALLERGEN_SLOTS))
        possible = set(_slots(possibly.get(item.food_id, {}), models.FOOD_ALLERGEN_SLOTS))

        parts = []
        link = links.get(item.food_id, {})
        for n in range(1, models.FOOD_INGREDIENT_SLOTS + 1):
            row = ingredients.get(link.get(f"ingredient_{n}"))
            if row is None:
                continue
            # Unknown counts as included, the cautious reading.
            included = link.get(f"ingredient_{n}_generally_included") is not False
            allergen_ids = set(_slots(row, models.INGREDIENT_ALLERGY_SLOTS))
            # The dish's allergen lists don't name everything its
            # ingredients carry, so both are combined.
            (contained if included else possible).update(allergen_ids)
            english = row["ingredient_en"]
            parts.append({
                "name": {
                    "en": english,
                    "th": row["ingredient_th"] or english,
                    "jp": row["ingredient_ja"] or english,
                },
                "generally_included": included,
                "vegan": bool(row["vegan"]),
                "vegetarian": bool(row["vegetarian"]),
                "allergens": to_codes(allergen_ids),
            })

        dishes.append({
            "food_id": item.food_id,
            "name_en": item.name_en,
            "name_th": item.name_th,
            "name_jp": item.name_jp,
            "description": {"en": item.description_en, "th": item.description_th, "jp": item.description_jp},
            "ingredients": {lang: [part["name"][lang] for part in parts] for lang in ("en", "th", "jp")},
            "ingredient_items": parts,
            "allergens": to_codes(contained),
            "possible_allergens": to_codes(possible - contained),
            "spicy_level": item.spicy_level,
            # "Adult" or "Both" (adults and children), and the dish's country
            # ("Thailand", "Japan").
            "audience": item.audience,
            "not_for_kids_reason": {
                "en": item.not_for_kids_reason,
                "th": item.not_for_kids_reason_th,
                "jp": item.not_for_kids_reason_jp,
            },
            "country": item.country,
            "calories": _range(item.calories_kcal_min, item.calories_kcal_max),
            "protein": _range(item.protein_g_min, item.protein_g_max),
            "carbs": _range(item.carbohydrate_g_min, item.carbohydrate_g_max),
            "fat": _range(item.fat_g_min, item.fat_g_max),
            "how_to_eat": {"en": item.how_to_eat_en, "th": item.how_to_eat_th, "jp": item.how_to_eat_jp},
            "source_url": item.source_url,
            "image_url": item.image_url,
        })
    return dishes
