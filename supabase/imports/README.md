# Authorized baseline ranking imports

Use `baseline-ranking.example.csv` as the interchange format for a licensed API response or an export supplied by the ranking owner.

Required columns:

- `source_name`: display attribution, such as `CaptainCoaster`
- `source_id`: the source's stable coaster identifier
- `source_rank`: positive integer; this becomes the site's default order
- `source_url`: canonical source page
- `name`, `park`, `country_code`: coaster identity and location

Optional columns:

- `source_score`, `source_updated_on`, `manufacturer`, `city`, `region`

Do not place image URLs in this import. Add independently licensed images and attribution through the normal coaster media fields.

Before importing, verify that:

1. The source authorized database reuse or provided the export.
2. Exactly one row exists per `source_name` and `source_id`.
3. Ranks are unique within the imported list.
4. Existing coasters are matched by source ID first, then manually reviewed by name and park.
5. The import is run through an admin-only script or direct database connection—not from the public browser client.

CaptainCoaster's published terms prohibit mass extraction, so this repository deliberately contains only the schema and empty template. An authorized API token or owner-supplied CSV can be mapped into this format without changing the app.
