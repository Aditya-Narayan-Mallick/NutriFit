import json
import os
import re

def main():
    dataset_dir = r"D:\Projects\Nutrifit\muscle_data"
    exercises_json_path = os.path.join(dataset_dir, "exercises-dataset-main", "exercises-dataset-main", "data", "exercises.json")
    gymgifs_dir = os.path.join(dataset_dir, "ExerciseGymGifsDB-main", "ExerciseGymGifsDB-main")

    if not os.path.exists(exercises_json_path):
        print(f"Error: {exercises_json_path} does not exist.")
        return

    with open(exercises_json_path, "r", encoding="utf-8") as f:
        exercises_raw = json.load(f)

    print("Loaded raw exercises:", len(exercises_raw))

    def to_slug(name):
        s = name.lower()
        s = re.sub(r"[^a-z0-9]+", "-", s)
        return s.strip("-")

    gym_gifs_map = {}
    for root, dirs, files in os.walk(gymgifs_dir):
        for file in files:
            if file.endswith(".gif"):
                slug = file[:-4]
                rel_path = os.path.relpath(os.path.join(root, file), gymgifs_dir).replace("\\", "/")
                gym_gifs_map[slug] = rel_path

    registry = {}
    by_slug = {}
    by_target = {}

    for ex in exercises_raw:
        eid = str(ex.get("id", "")).zfill(4)
        name = ex.get("name", "")
        slug = to_slug(name)
        target = ex.get("target", "")
        body_part = ex.get("body_part") or ex.get("category") or ""
        equipment = ex.get("equipment", "")
        secondary = ex.get("secondary_muscles") or []
        instructions = ex.get("instructions")
        if isinstance(instructions, dict):
            inst_text = instructions.get("en", "")
        elif isinstance(instructions, list):
            inst_text = " ".join(instructions)
        else:
            inst_text = str(instructions or "")

        videos = []
        gym_gif_rel = gym_gifs_map.get(slug)

        if gym_gif_rel:
            thumb_rel = gym_gif_rel[:-4] + ".thumb.webp"
            videos.append({
                "id": f"v-{eid}-sync",
                "title": "Primary Biomechanical Sync",
                "subtitle": "Optimal Range of Motion & Cadence",
                "url": f"/media/gymgifs/{gym_gif_rel}",
                "thumbUrl": f"/media/gymgifs/{thumb_rel}",
                "badge": "Perfect Sync",
                "isBest": True,
                "perspective": "Front / Main Execution"
            })
        else:
            # Fallback to exercise animation GIF
            img_file = ex.get("image", "")
            videos.append({
                "id": f"v-{eid}-sync",
                "title": "Biomechanical Motion Cycle",
                "subtitle": "Kinematic Execution & Cadence",
                "url": f"/media/exercises/{eid}.gif",
                "thumbUrl": f"/media/images/{img_file}" if img_file else "",
                "badge": "Perfect Sync",
                "isBest": True,
                "perspective": "Main Execution"
            })

        entry = {
            "id": eid,
            "name": name,
            "slug": slug,
            "target": target,
            "bodyPart": body_part,
            "equipment": equipment,
            "secondaryMuscles": secondary,
            "instructions": inst_text,
            "videos": videos,
            "primaryVideo": videos[0],
        }

        registry[eid] = entry
        by_slug[slug] = entry

        if target not in by_target:
            by_target[target] = []
        by_target[target].append(eid)

    output_dir = r"d:\Projects\Nutrifit\client\src\data"
    os.makedirs(output_dir, exist_ok=True)
    output_path = os.path.join(output_dir, "exerciseMediaRegistry.json")

    with open(output_path, "w", encoding="utf-8") as f:
        json.dump({
            "exercises": registry,
            "bySlug": by_slug,
            "byTarget": by_target
        }, f, indent=2)

    print(f"Successfully generated {output_path} with {len(registry)} exercises!")

if __name__ == "__main__":
    main()
