import json
import os
import re

def normalize(s):
    if not s:
        return ""
    return re.sub(r'[^a-z0-9]+', ' ', s.lower()).strip()

def tokenize(s):
    return set(normalize(s).split())

def main():
    dataset_dir = r"D:\Projects\Nutrifit\muscle_data"
    exercises_json_path = os.path.join(dataset_dir, "exercises-dataset-main", "exercises-dataset-main", "data", "exercises.json")
    gymgifs_dir = os.path.join(dataset_dir, "ExerciseGymGifsDB-main", "ExerciseGymGifsDB-main")

    with open(exercises_json_path, "r", encoding="utf-8") as f:
        exercises_raw = json.load(f)

    # Collect gym gifs
    gym_gifs_map = {}
    for root, dirs, files in os.walk(gymgifs_dir):
        for file in files:
            if file.endswith(".gif"):
                slug = file[:-4]
                rel_path = os.path.relpath(os.path.join(root, file), gymgifs_dir).replace("\\", "/")
                gym_gifs_map[slug] = rel_path

    # Extract all exercises from FALLBACK_EXERCISES in fallbackCatalog.ts
    catalog_path = r"d:\Projects\Nutrifit\server\src\utils\fallbackCatalog.ts"
    with open(catalog_path, "r", encoding="utf-8") as f:
        catalog_content = f.read()

    # Match each exercise definition in FALLBACK_EXERCISES
    # pattern: id: 'ex-...', name: '...', aliases: [...], discipline: '...'
    ex_pattern = re.compile(
        r"id:\s*['\"](ex-[^'\"]+)['\"],\s*"
        r"name:\s*['\"]([^'\"]+)['\"]"
        r"(?:,\s*aliases:\s*\[(.*?)\])?"
        r"(?:.*?discipline:\s*['\"]([^'\"]+)['\"])?"
        r"(?:.*?primarySubPartId:\s*['\"]([^'\"]+)['\"])?"
        r"(?:.*?primarySubPart:\s*\{[^}]*name:\s*['\"]([^'\"]+)['\"][^}]*name:\s*['\"]([^'\"]+)['\"])?",
        re.DOTALL
    )

    matches = ex_pattern.findall(catalog_content)
    print(f"Parsed {len(matches)} exercises from FALLBACK_EXERCISES.")

    verified_catalog_map = {}

    for ex_id, name, aliases_raw, discipline, subpart_id, subpart_name, bodypart_name in matches:
        aliases = [a.strip().strip("'\"") for a in aliases_raw.split(",") if a.strip()] if aliases_raw else []

        search_terms = [name] + aliases
        if "overhead press" in name.lower() or "ohp" in [a.lower() for a in aliases]:
            search_terms.extend(["standing military press", "barbell standing military press", "barbell military press", "overhead press", "barbell shoulder press"])
        if "bench press" in name.lower():
            search_terms.extend(["barbell bench press", "bench press"])
        if "incline dumbbell press" in name.lower():
            search_terms.extend(["dumbbell incline bench press", "incline dumbbell press", "dumbbell incline press"])
        if "cable crossover" in name.lower() or "cable fly" in name.lower():
            search_terms.extend(["cable standing up straight crossovers", "cable upper chest crossovers", "cable cross over variation"])
        if "lateral raise" in name.lower():
            search_terms.extend(["dumbbell lateral raise", "side lateral raise"])
        if "bent-over row" in name.lower() or "barbell row" in name.lower():
            search_terms.extend(["barbell bent over row", "barbell row"])
        if "lat pulldown" in name.lower():
            search_terms.extend(["cable lat pulldown", "lat pulldown"])
        if "back squat" in name.lower() or "barbell squat" in name.lower():
            search_terms.extend(["barbell squat", "barbell full squat"])
        if "romanian deadlift" in name.lower() or "rdl" in [a.lower() for a in aliases]:
            search_terms.extend(["barbell romanian deadlift", "romanian deadlift"])
        if "bicep curl" in name.lower() or "incline curl" in name.lower():
            search_terms.extend(["dumbbell incline curl", "incline hammer curls", "dumbbell bicep curl"])
        if "tricep pushdown" in name.lower() or "rope pushdown" in name.lower():
            search_terms.extend(["cable pushdown", "cable one arm tricep pushdown", "triceps pushdown"])
        if "deadlift" in name.lower() and "romanian" not in name.lower():
            search_terms.extend(["barbell deadlift", "deadlift"])
        if "pull-up" in name.lower() or "pull up" in name.lower():
            search_terms.extend(["pull-up", "pull up", "chin-up"])
        if "push-up" in name.lower() or "push up" in name.lower():
            search_terms.extend(["push-up", "push up", "close-grip push-up"])

        best_ex = None
        best_score = -1

        for query in search_terms:
            q_norm = normalize(query)
            q_tokens = tokenize(query)

            for raw_ex in exercises_raw:
                raw_name = raw_ex.get("name", "")
                raw_norm = normalize(raw_name)
                raw_tokens = tokenize(raw_name)

                score = 0.0

                # 1. Exact string match
                if q_norm == raw_norm:
                    score = 10.0
                # 2. Contains full query phrase
                elif q_norm in raw_norm:
                    score = 5.0 + (len(q_norm) / len(raw_norm))
                # 3. Raw name contained in query
                elif raw_norm in q_norm:
                    score = 4.0 + (len(raw_norm) / len(q_norm))
                else:
                    # Token overlap
                    inter = q_tokens.intersection(raw_tokens)
                    union = q_tokens.union(raw_tokens)
                    score = len(inter) / len(union) if union else 0.0

                # Body part / target consistency bonus
                raw_bp = (raw_ex.get("body_part") or raw_ex.get("category") or "").lower()
                raw_target = (raw_ex.get("target") or "").lower()
                bp_check = (bodypart_name or "").lower()

                if bp_check and (bp_check in raw_bp or bp_check in raw_target or raw_target in bp_check):
                    score += 0.5
                elif bp_check and (raw_bp and bp_check not in raw_bp and raw_target not in bp_check and bp_check not in raw_target):
                    # Penalty for wrong body part (e.g. chest vs shoulders)
                    score -= 1.0

                if score > best_score:
                    best_score = score
                    best_ex = raw_ex

        if best_ex:
            raw_eid = str(best_ex.get("id", "")).zfill(4)
            raw_slug = re.sub(r'[^a-z0-9]+', '-', best_ex.get("name", "").lower()).strip("-")
            gym_gif_rel = gym_gifs_map.get(raw_slug)

            videos = []
            if gym_gif_rel:
                thumb_rel = gym_gif_rel[:-4] + ".thumb.webp"
                videos.append({
                    "id": f"v-{ex_id}-sync",
                    "title": "Primary Biomechanical Sync",
                    "subtitle": f"{best_ex['name']} • Optimal Biomechanical Cadence",
                    "url": f"/media/gymgifs/{gym_gif_rel}",
                    "thumbUrl": f"/media/gymgifs/{thumb_rel}",
                    "badge": "Perfect Sync",
                    "isBest": True,
                    "perspective": "Front / Main Execution"
                })
            else:
                videos.append({
                    "id": f"v-{ex_id}-sync",
                    "title": "Kinematic Motion Cycle",
                    "subtitle": f"{best_ex['name']} • Optimal Biomechanical Cadence",
                    "url": f"/media/exercises/{raw_eid}.gif",
                    "thumbUrl": f"/media/images/{best_ex.get('image', '')}" if best_ex.get('image') else "",
                    "badge": "Perfect Sync",
                    "isBest": True,
                    "perspective": "Main Execution"
                })

            verified_catalog_map[ex_id] = {
                "id": ex_id,
                "name": name,
                "slug": normalize(name).replace(" ", "-"),
                "matchedDatasetId": raw_eid,
                "matchedDatasetName": best_ex.get("name"),
                "target": best_ex.get("target"),
                "bodyPart": best_ex.get("body_part") or best_ex.get("category"),
                "equipment": best_ex.get("equipment"),
                "secondaryMuscles": best_ex.get("secondary_muscles") or [],
                "instructions": best_ex.get("instructions"),
                "videos": videos,
                "primaryVideo": videos[0]
            }

            # Also index by exact name and slug
            name_key = normalize(name).replace(" ", "-")
            verified_catalog_map[name_key] = verified_catalog_map[ex_id]

            print(f"[EX-MATCH] {name} ({ex_id}) -> {best_ex['name']} (Score: {best_score:.2f}) => {videos[0]['url']}")

    # Save to catalogMediaMap.json
    output_path = r"d:\Projects\Nutrifit\client\src\data\catalogMediaMap.json"
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(verified_catalog_map, f, indent=2)

    print(f"\nSaved {len(verified_catalog_map)} verified mappings to {output_path}")

if __name__ == "__main__":
    main()
