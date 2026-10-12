import os
import sys
import json
import argparse
try:
    from model import ExerciseModelPipeline
except ImportError:
    from .model import ExerciseModelPipeline

DEFAULT_MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "exercise_model_bundle.json")

def load_trained_model(model_path: str = DEFAULT_MODEL_PATH) -> ExerciseModelPipeline:
    if not os.path.exists(model_path):
        raise FileNotFoundError(
            f"Model bundle not found at {model_path}. Please run train.py first to train and export the model."
        )
    with open(model_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    return ExerciseModelPipeline.from_dict(data)

def predict_exercise(query: str, model_path: str = DEFAULT_MODEL_PATH) -> Dict[str, Any]:
    """
    Predicts target muscle, body part, and equipment for a given exercise name or query.
    """
    model = load_trained_model(model_path)
    return model.predict(query)

def recommend_exercises(query: str,
                        target_muscle: Optional[str] = None,
                        equipment: Optional[str] = None,
                        top_k: int = 5,
                        model_path: str = DEFAULT_MODEL_PATH) -> List[Dict[str, Any]]:
    """
    Recommends exercises matching the query, muscle group, and equipment constraints.
    """
    model = load_trained_model(model_path)
    return model.recommend(query=query, target_muscle=target_muscle, equipment=equipment, top_k=top_k)

def generate_workout_split(muscles: List[str],
                           equipment_preference: Optional[str] = None,
                           exercises_per_muscle: int = 2,
                           model_path: str = DEFAULT_MODEL_PATH) -> Dict[str, Any]:
    """
    Generates a personalized workout routine targeting specified muscle groups.
    """
    model = load_trained_model(model_path)
    routine = {}
    
    for muscle in muscles:
        recs = model.recommend(query=muscle, target_muscle=muscle, equipment=equipment_preference, top_k=exercises_per_muscle)
        routine[muscle] = recs
        
    return {
        'target_muscles': muscles,
        'equipment_preference': equipment_preference or 'Any',
        'routine': routine
    }

def search_workout_programs(query: str = "", goal: Optional[str] = None, level: Optional[str] = None, top_k: int = 5, model_path: str = DEFAULT_MODEL_PATH) -> List[Dict[str, Any]]:
    """
    Searches curated workout programs from Boostcamp dataset.
    """
    model = load_trained_model(model_path)
    return model.search_programs(query=query, goal=goal, level=level, top_k=top_k)

def main():
    parser = argparse.ArgumentParser(description="Nutrifit Muscle & Exercise ML Inference CLI")
    parser.add_argument("--query", "-q", type=str, help="Exercise name or workout query to classify/recommend")
    parser.add_argument("--muscle", "-m", type=str, default=None, help="Target muscle filter (e.g., Chest, Biceps, Lats)")
    parser.add_argument("--equipment", "-e", type=str, default=None, help="Equipment filter (e.g., Dumbbell, Barbell, Bodyweight)")
    parser.add_argument("--top_k", "-k", type=int, default=5, help="Number of recommendations to return")
    parser.add_argument("--routine", "-r", nargs="+", help="Generate routine for a list of muscle groups (e.g. -r Chest Triceps Shoulders)")
    parser.add_argument("--program", "-p", type=str, help="Search curated workout programs (e.g. -p 'Upper Lower' or -p 'Hypertrophy')")
    parser.add_argument("--goal", "-g", type=str, default=None, help="Goal filter for program search (e.g., Bodybuilding, Strength, Powerlifting)")
    parser.add_argument("--level", "-l", type=str, default=None, help="Experience level filter (e.g., Beginner, Intermediate, Advanced)")
    parser.add_argument("--json", action="store_true", help="Output results as JSON for programmatic / API consumption")
    
    args = parser.parse_args()
    
    if args.program is not None:
        programs = search_workout_programs(query=args.program, goal=args.goal, level=args.level, top_k=args.top_k)
        if args.json:
            print(json.dumps({'query': args.program, 'programs': programs}, indent=2))
            return
        print(f"\n[+] Searching Curated Workout Programs for '{args.program}'...")
        if not programs:
            print("  No matching programs found.")
            return
        for idx, p in enumerate(programs, 1):
            print(f"\n[{idx}] {p['title']}")
            print(f"    Goal: {p['goal']} | Level: {p['level']} | Equip: {p['equipment']}")
            print(f"    Length: {p['program_length_weeks']} weeks | Time/Session: {p['time_per_workout_mins']} mins | Exercises: {p['total_exercises']}")
            if p.get('description'):
                short_desc = p['description'].split('\n')[0][:120]
                print(f"    Desc: {short_desc}...")
        return

    if args.routine:
        routine_data = generate_workout_split(args.routine, equipment_preference=args.equipment, exercises_per_muscle=args.top_k)
        if args.json:
            print(json.dumps(routine_data, indent=2))
            return
        print(f"\n[+] Generating Workout Routine for muscles: {', '.join(args.routine)}")
        for muscle, exercises in routine_data['routine'].items():
            print(f"\n[Muscle: {muscle}]")
            for idx, ex in enumerate(exercises, 1):
                print(f"  {idx}. {ex['name']} | Equip: {ex['equipment']} | Rating: {ex.get('rating')}")
        return

    query = args.query
    if not query:
        query = input("Enter exercise name or workout query (or 'quit' to exit): ").strip()
        if not query or query.lower() == 'quit':
            return

    model = load_trained_model()
    prediction = model.predict(query)
    recommendations = model.recommend(query=query, target_muscle=args.muscle, equipment=args.equipment, top_k=args.top_k)

    if args.json:
        out = {
            'prediction': prediction,
            'recommendations': recommendations
        }
        print(json.dumps(out, indent=2))
        return

    print("\n" + "=" * 55)
    print(f"NUTRIFIT ML PREDICTION: '{query}'")
    print("=" * 55)
    print(f"* Target Muscle       : {prediction['predicted_muscle']} ({prediction['muscle_confidence'] * 100:.1f}% confidence)")
    print(f"* Body Part           : {prediction['predicted_body_part']} ({prediction['body_part_confidence'] * 100:.1f}%)")
    print(f"* Recommended Equip  : {prediction['recommended_equipment']} ({prediction['equipment_confidence'] * 100:.1f}%)")
    
    print("\nTop Muscle Probabilities:")
    for item in prediction['top_muscles']:
        print(f"  - {item['muscle']:<15}: {item['confidence'] * 100:.1f}%")

    print(f"\nTop {len(recommendations)} Recommended Exercises & Substitutions:")
    for idx, r in enumerate(recommendations, 1):
        img_info = f" [Image: {r['image_url']}]" if r.get('image_url') else ""
        print(f"  {idx}. {r['name']} ({r['target_muscle']} - {r['equipment']})")
        print(f"     Match Score: {r['recommendation_score']} | Rating: {r.get('rating')}{img_info}")

if __name__ == '__main__':
    main()
