import os
import json
import random
import numpy as np
from collections import defaultdict
from typing import List, Dict, Any, Tuple

try:
    from dataset_loader import load_dataset, load_workout_programs
    from model import ExerciseModelPipeline
except ImportError:
    from .dataset_loader import load_dataset, load_workout_programs
    from .model import ExerciseModelPipeline

def stratified_train_test_split(exercises: List[Dict[str, Any]], test_ratio: float = 0.2, seed: int = 42) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """
    Performs stratified split based on target muscle to ensure all muscle groups are represented.
    """
    random.seed(seed)
    by_muscle = defaultdict(list)
    for ex in exercises:
        by_muscle[ex['target_muscle']].append(ex)

    train_data = []
    test_data = []

    for muscle, items in by_muscle.items():
        random.shuffle(items)
        n_test = max(1, int(len(items) * test_ratio)) if len(items) > 3 else (1 if len(items) > 1 else 0)
        test_data.extend(items[:n_test])
        train_data.extend(items[n_test:])

    random.shuffle(train_data)
    random.shuffle(test_data)
    return train_data, test_data

def evaluate_classifier(pipeline: ExerciseModelPipeline, test_data: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Evaluates top-1, top-3, and top-5 accuracy for Target Muscle, Body Part, and Equipment.
    """
    test_names = [ex['name'] for ex in test_data]
    X_test = pipeline.vectorizer.transform(test_names)
    
    # 1. Target Muscle Evaluation
    y_true_muscle = [ex['target_muscle'] for ex in test_data]
    muscle_top3 = pipeline.muscle_classifier.predict_top_k(X_test, k=3)
    muscle_top5 = pipeline.muscle_classifier.predict_top_k(X_test, k=5)
    
    muscle_top1_correct = sum(1 for true, top in zip(y_true_muscle, muscle_top3) if top and top[0][0] == true)
    muscle_top3_correct = sum(1 for true, top in zip(y_true_muscle, muscle_top3) if true in [t[0] for t in top])
    muscle_top5_correct = sum(1 for true, top in zip(y_true_muscle, muscle_top5) if true in [t[0] for t in top])
    
    # 2. Body Part Evaluation
    y_true_bodypart = [ex['body_part'] for ex in test_data]
    bodypart_top2 = pipeline.bodypart_classifier.predict_top_k(X_test, k=2)
    bodypart_top1_correct = sum(1 for true, top in zip(y_true_bodypart, bodypart_top2) if top and top[0][0] == true)
    
    # 3. Equipment Evaluation
    y_true_equip = [ex['equipment'] for ex in test_data]
    equip_top3 = pipeline.equipment_classifier.predict_top_k(X_test, k=3)
    equip_top1_correct = sum(1 for true, top in zip(y_true_equip, equip_top3) if top and top[0][0] == true)
    equip_top3_correct = sum(1 for true, top in zip(y_true_equip, equip_top3) if true in [t[0] for t in top])
    
    total = len(test_data)
    
    # Detailed per-class precision/recall for target muscle
    class_stats = defaultdict(lambda: {'tp': 0, 'fp': 0, 'fn': 0})
    for true, top in zip(y_true_muscle, muscle_top3):
        pred = top[0][0] if top else ''
        if pred == true:
            class_stats[true]['tp'] += 1
        else:
            class_stats[pred]['fp'] += 1
            class_stats[true]['fn'] += 1

    per_class_metrics = {}
    for c, stats in class_stats.items():
        tp, fp, fn = stats['tp'], stats['fp'], stats['fn']
        prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = (2 * prec * rec) / (prec + rec) if (prec + rec) > 0 else 0.0
        per_class_metrics[c] = {'precision': round(prec, 4), 'recall': round(rec, 4), 'f1': round(f1, 4), 'support': tp + fn}

    return {
        'total_test_samples': total,
        'muscle_accuracy_top1': round(muscle_top1_correct / total, 4),
        'muscle_accuracy_top3': round(muscle_top3_correct / total, 4),
        'muscle_accuracy_top5': round(muscle_top5_correct / total, 4),
        'bodypart_accuracy_top1': round(bodypart_top1_correct / total, 4),
        'equipment_accuracy_top1': round(equip_top1_correct / total, 4),
        'equipment_accuracy_top3': round(equip_top3_correct / total, 4),
        'per_class_metrics': per_class_metrics
    }

def run_training():
    dataset_dir = r"d:\Projects\Nutrifit\muscle_dataset"
    models_dir = r"d:\Projects\Nutrifit\ml_pipeline\models"
    os.makedirs(models_dir, exist_ok=True)
    
    print("=" * 65)
    print("NUTRIFIT ML MODEL TRAINING PIPELINE")
    print("=" * 65)
    
    # 1. Load Data
    print(f"[*] Loading exercise datasets from: {dataset_dir} ...")
    exercises = load_dataset(dataset_dir)
    print(f"[+] Total exercises loaded & normalized: {len(exercises)}")
    
    programs = load_workout_programs(dataset_dir, limit=1000)
    print(f"[+] Curated workout programs loaded: {len(programs)}")
    
    # 2. Stratified Split
    train_data, test_data = stratified_train_test_split(exercises, test_ratio=0.2, seed=42)
    print(f"[+] Dataset Split: {len(train_data)} Train samples ({round(len(train_data)/len(exercises)*100, 1)}%) | {len(test_data)} Test samples ({round(len(test_data)/len(exercises)*100, 1)}%)")
    
    # 3. Fit Pipeline on Training Data
    print("\n[*] Fitting TF-IDF Vectorizer and Classifiers on training dataset...")
    pipeline_eval = ExerciseModelPipeline()
    pipeline_eval.fit(train_data)
    
    # 4. Evaluate on Test Data
    print("[*] Evaluating model performance on unseen test dataset...")
    eval_results = evaluate_classifier(pipeline_eval, test_data)
    
    print("\n" + "-" * 50)
    print("MODEL EVALUATION RESULTS (Unseen Test Set)")
    print("-" * 50)
    print(f"* Target Muscle Top-1 Accuracy : {eval_results['muscle_accuracy_top1'] * 100:.2f}%")
    print(f"* Target Muscle Top-3 Accuracy : {eval_results['muscle_accuracy_top3'] * 100:.2f}%")
    print(f"* Target Muscle Top-5 Accuracy : {eval_results['muscle_accuracy_top5'] * 100:.2f}%")
    print(f"* Body Part Top-1 Accuracy     : {eval_results['bodypart_accuracy_top1'] * 100:.2f}%")
    print(f"* Equipment Top-1 Accuracy     : {eval_results['equipment_accuracy_top1'] * 100:.2f}%")
    print(f"* Equipment Top-3 Accuracy     : {eval_results['equipment_accuracy_top3'] * 100:.2f}%")
    
    # 5. Full Pipeline Fit on Complete Corpus for Production
    print(f"\n[*] Training final production model on full corpus ({len(exercises)} exercises & {len(programs)} programs)...")
    final_pipeline = ExerciseModelPipeline()
    final_pipeline.fit(exercises, workout_programs=programs)
    
    # 6. Export Model Bundle
    bundle_path = os.path.join(models_dir, "exercise_model_bundle.json")
    print(f"[*] Exporting serialized model bundle to: {bundle_path} ...")
    with open(bundle_path, "w", encoding="utf-8") as f:
        json.dump(final_pipeline.to_dict(), f, indent=2)
        
    print(f"[+] Successfully exported model bundle ({os.path.getsize(bundle_path) / 1024:.1f} KB)!")

    # 7. Sample Inference Benchmark
    print("\n" + "=" * 65)
    print("LIVE INFERENCE VALIDATION & SAMPLE RECOMMENDATIONS")
    print("=" * 65)
    sample_queries = [
        "Incline Dumbbell Bench Press",
        "Barbell Deadlift",
        "Standing Cable Biceps Curl",
        "Leg Extension Machine",
        "Hanging Leg Raises",
        "Overhead Triceps Rope Extension",
        "Lateral Dumbbell Shoulder Raise"
    ]
    
    for q in sample_queries:
        pred = final_pipeline.predict(q)
        recs = final_pipeline.recommend(q, top_k=2)
        print(f"\nQuery: '{q}'")
        print(f"  -> Predicted Muscle : {pred['predicted_muscle']} (confidence: {pred['muscle_confidence'] * 100:.1f}%)")
        print(f"  -> Body Part        : {pred['predicted_body_part']}")
        print(f"  -> Typical Equip    : {pred['recommended_equipment']}")
        print(f"  -> Top Matching Exercise Variations:")
        for r in recs:
            print(f"     * {r['name']} [{r['equipment']}] (Score: {r['recommendation_score']}, Rating: {r.get('rating')})")

    print("\n" + "=" * 65)
    print("MODEL TRAINING COMPLETE AND READY FOR USE!")
    print("=" * 65)

if __name__ == '__main__':
    run_training()
