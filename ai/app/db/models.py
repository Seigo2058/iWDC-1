from sqlalchemy import Boolean, Column, Integer, String, Table, Text
from app.db.postgres import Base # Adjust this import if your Base is stored in app.config

class FoodItem(Base):
    __tablename__ = "food_items2"

    food_id = Column(Integer, primary_key=True, index=True)
    name_en = Column(Text, index=True)
    name_th = Column(Text)
    name_jp = Column(Text)
    country = Column(Text)
    description_en = Column(Text)
    description_th = Column(Text)
    description_jp = Column(Text)
    spicy_level = Column(String)
    # Estimated per-serving ranges.
    calories_kcal_min = Column(Integer)
    calories_kcal_max = Column(Integer)
    protein_g_min = Column(Integer)
    protein_g_max = Column(Integer)
    carbohydrate_g_min = Column(Integer)
    carbohydrate_g_max = Column(Integer)
    fat_g_min = Column(Integer)
    fat_g_max = Column(Integer)
    audience = Column(String)  # "Adult" or "Both" (adults and children)
    how_to_eat_en = Column(Text)
    how_to_eat_th = Column(Text)
    how_to_eat_jp = Column(Text)
    source_url = Column(Text)
    search_text = Column(Text)
    image_url = Column(Text)

    # We use 'item_metadata' because 'metadata' is a reserved word in SQLAlchemy
    item_metadata = Column(Text)
    food_story = Column(Text)
    ingredient_details = Column(Text)
    not_for_kids_reason = Column(Text)  # English
    not_for_kids_reason_th = Column(Text)
    not_for_kids_reason_jp = Column(Text)


# The tables below hold their lists in numbered columns, so they are declared
# as plain tables rather than one attribute per column.
INGREDIENT_ALLERGY_SLOTS = 15
FOOD_INGREDIENT_SLOTS = 30
FOOD_ALLERGEN_SLOTS = 30

allergies = Table(
    "allergy",
    Base.metadata,
    Column("allergy_id", Integer, primary_key=True),
    Column("allergy_code", Text),
)

ingredients = Table(
    "Ingredients",
    Base.metadata,
    Column("ingredient_id", Integer, primary_key=True),
    Column("ingredient_en", Text),
    Column("ingredient_th", Text),
    Column("ingredient_ja", Text),
    Column("vegan", Boolean),
    Column("vegetarian", Boolean),
    *[Column(f"allergy_{n}", Integer) for n in range(1, INGREDIENT_ALLERGY_SLOTS + 1)],
)

food_ingredients = Table(
    "food_ingredients",
    Base.metadata,
    Column("food_id", Integer, primary_key=True),
    *[
        column
        for n in range(1, FOOD_INGREDIENT_SLOTS + 1)
        for column in (
            Column(f"ingredient_{n}", Integer),
            Column(f"ingredient_{n}_generally_included", Boolean),
        )
    ],
)


def _allergen_table(name: str) -> Table:
    return Table(
        name,
        Base.metadata,
        Column("food_id", Integer, primary_key=True),
        *[Column(f"allergy_{n}", Integer) for n in range(1, FOOD_ALLERGEN_SLOTS + 1)],
    )


allergens_generally_included = _allergen_table("allergens_generally_included")
allergens_possibly_included = _allergen_table("allergens_possibly_included")
