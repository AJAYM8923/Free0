"""Shared initial category definitions used by migration and seed command."""

INITIAL_CATEGORIES: list[tuple[str, str, str, int]] = [
    ("Electronics", "electronics", "phone-portrait-outline", 1),
    ("Books", "books", "book-outline", 2),
    ("Furniture", "furniture", "bed-outline", 3),
    ("Clothing", "clothing", "shirt-outline", 4),
    ("Sports equipment", "sports-equipment", "football-outline", 5),
    ("Musical instruments", "musical-instruments", "musical-notes-outline", 6),
    ("Home and kitchen", "home-and-kitchen", "home-outline", 7),
    ("Tools", "tools", "construct-outline", 8),
    ("Toys", "toys", "game-controller-outline", 9),
    ("Vehicles and accessories", "vehicles-and-accessories", "bicycle-outline", 10),
    ("Others", "others", "grid-outline", 11),
]
