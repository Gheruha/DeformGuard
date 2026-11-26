from app.schemas.meta import DataFreshness, DateRange, Region


def get_regions() -> list[Region]:
    """Return monitored regions from the database in iteration 2."""
    return []


def get_date_range() -> DateRange:
    """Return the available data date range in iteration 2."""
    return DateRange()


def get_data_freshness() -> DataFreshness:
    """Return ingest freshness metadata in iteration 2."""
    return DataFreshness()
