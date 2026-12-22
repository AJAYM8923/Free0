"""PostgreSQL-compatible approximate distance helpers (Haversine).

Uses pure Django ORM math functions so PostGIS is not required in MVP.
"""
import math

from django.db.models import ExpressionWrapper, F, FloatField, QuerySet, Value
from django.db.models.functions import ACos, Cast, Cos, Greatest, Least, Radians, Sin

EARTH_RADIUS_KM = 6371.0


def filter_and_annotate_nearby(
    queryset: QuerySet,
    *,
    latitude: float,
    longitude: float,
    radius_km: float,
) -> QuerySet:
    """Filter listings within radius_km and annotate approximate distance_km."""
    lat_delta = radius_km / 111.0
    cos_lat = max(math.cos(math.radians(latitude)), 0.01)
    lon_delta = radius_km / (111.0 * cos_lat)

    min_lat = max(-90.0, latitude - lat_delta)
    max_lat = min(90.0, latitude + lat_delta)
    min_lon = max(-180.0, longitude - lon_delta)
    max_lon = min(180.0, longitude + lon_delta)

    # Bounding-box pre-filter reduces rows before trigonometry.
    bounded = queryset.filter(
        latitude__isnull=False,
        longitude__isnull=False,
        latitude__gte=min_lat,
        latitude__lte=max_lat,
        longitude__gte=min_lon,
        longitude__lte=max_lon,
    )

    lat_rad = Radians(Cast(F("latitude"), output_field=FloatField()))
    lon_rad = Radians(Cast(F("longitude"), output_field=FloatField()))
    query_lat_rad = Radians(Value(latitude, output_field=FloatField()))
    query_lon_rad = Radians(Value(longitude, output_field=FloatField()))

    cosine_expr = (
        Sin(query_lat_rad) * Sin(lat_rad)
        + Cos(query_lat_rad) * Cos(lat_rad) * Cos(lon_rad - query_lon_rad)
    )
    # Clamp to [-1.0, 1.0] to prevent floating-point ACos domain errors in PostgreSQL.
    clamped = Greatest(
        Value(-1.0, output_field=FloatField()),
        Least(Value(1.0, output_field=FloatField()), cosine_expr),
    )
    distance_expr = ExpressionWrapper(
        Value(EARTH_RADIUS_KM, output_field=FloatField()) * ACos(clamped),
        output_field=FloatField(),
    )

    return bounded.annotate(
        distance_km=distance_expr,
    ).filter(
        distance_km__lte=radius_km,
    ).order_by("distance_km", "-created_at")
