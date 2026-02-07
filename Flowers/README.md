# Flower Garden Rails Port

This app is a Rails conversion of the original React + Flask flower breeding project at https://github.com/Siderskini/Flowers using ChatGPT codex.

## What Was Ported

- Frontend UI is now served directly by Rails (`/`).
- Backend genetics logic is now Ruby services under `app/services/genetics`.
- Flower data is stored in SQLite (`db/*.sqlite3`) via the `flowers` table.
- CSV seed data from the old Flask app is in `db/seed_data`.
- Flower sprites from the old React app are in `app/assets/images/flower_pics`.

## Run

From `RoR`:

1. `bundle install` may require you to manually sudo install some gems, as it requires write access to /usr/local/bin
2. `bin/rails db:migrate`
3. `bin/rails db:seed`
4. `bin/rails server`

Then open `http://127.0.0.1:3000`.

## API Endpoints

- `GET /api/flowers`
- `GET /api/child?gene1=...&gene2=...&species=...`
- `GET /api/flowers_by_color_species?color=...&species=...`
- `GET /api/parent_probas?flowerid=...&species=...`
- `POST /api/populate`

The API returns the same top-level `execution.status` / `execution.message` shape as the Flask app.
