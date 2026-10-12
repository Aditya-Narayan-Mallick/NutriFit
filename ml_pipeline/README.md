# Nutrifit Exercise & Muscle Machine Learning Pipeline

A machine learning pipeline and recommendation engine trained on the consolidated `muscle_dataset` for Nutrifit.

---

## 📌 Dataset Overview

- **Source Location**: `muscle_dataset/`
  - `All Muscle Training Exercises Dataset/exercise_dataset.csv` (168 exercises)
  - `All Muscle Training Exercises Dataset/All seperate/*.csv` (19 muscle group files)
  - `Gym Exercises Dataset.xlsx` (471 detailed gym exercises with ratings and sequence images)
  - `3rddata/programs_detailed_boostcamp_kaggle.csv` (over 3,200 unique exercises, sets/reps patterns, intensity distributions)
  - `3rddata/program_summary.csv` (1,000+ curated workout programs with weekly volume and split breakdowns)
- **Consolidated Corpus**: **3,610 unique exercises** and **1,000 curated workout programs**
- **Target Muscles (20)**: `Chest`, `Biceps`, `Triceps`, `Quadriceps`, `Hamstrings`, `Glutes`, `Lats`, `Shoulders`, `Traps`, `Abs`, `Calves`, `Forearms`, `Lower Back`, `Middle Back`, `Upper Back`, `Abductors`, `Adductors`, `Neck/Traps`, `Cardio`, `General Conditioning`
- **Body Parts (9)**: `Arms`, `Chest`, `Back`, `Shoulders`, `Upper Legs`, `Lower Legs`, `Core`, `Neck`, `Cardio`
- **Equipment Types (18)**: `Barbell`, `Dumbbell`, `Cable`, `Machine`, `Bodyweight`, `Bands`, `Kettlebell`, `Medicine Ball`, `Stability Ball`, `E-Z Bar`, `Smith Machine`, `Cardio Machine`, `Weight Bench`, `Assisted`, `Weighted`, `Other`

---

## 🧠 Model Architecture

1. **Feature Extraction**:
   - `TfidfTextVectorizer` utilizing word n-grams ($1-3$), word-boundary character n-grams ($3-5$), sublinear TF scaling ($1 + \log(\text{tf})$), and L2 unit-vector normalization.
2. **Target Muscle Classifier**:
   - `MultinomialClassifier` (Laplace smoothed Naive Bayes) predicting probability distribution across 20 muscle groups.
3. **Body Part & Equipment Classifiers**:
   - Multi-class predictors estimating primary anatomical region and required workout equipment.
4. **Hybrid Semantic Recommender & Program Search**:
   - Cosine Similarity search over 3,610 exercise vector embeddings combined with user rating weighting and equipment/muscle constraint filters.
   - Curated Program Search engine over 1,000 Boostcamp training routines.

---

## 📊 Evaluation & Benchmark Metrics

Evaluated on an **unseen stratified test set (20%)**:

| Metric | Score |
|---|---|
| **Target Muscle Top-1 Accuracy** | **76.61%** |
| **Target Muscle Top-3 Accuracy** | **93.56%** |
| **Target Muscle Top-5 Accuracy** | **97.20%** |
| **Body Part Top-1 Accuracy** | **81.51%** |
| **Equipment Top-1 Accuracy** | **69.47%** |
| **Equipment Top-3 Accuracy** | **96.36%** |

---

## 🚀 How to Run

### 1. Retrain the Model
```bash
cd ml_pipeline
python train.py
```
This trains the pipeline on all 3 datasets and exports the bundle to `ml_pipeline/models/exercise_model_bundle.json`.

### 2. Run Single Exercise Prediction (CLI)
```bash
python predict.py -q "Barbell Deadlift"
```

### 3. Search & Recommend Exercises with Filters
```bash
# Dumbbell exercises for Chest
python predict.py -q "bench press" -m "Chest" -e "Dumbbell" -k 3
```

### 4. Search Curated Workout Programs (from 3rddata)
```bash
# Search for Upper/Lower splits or Bodybuilding routines
python predict.py -p "Upper Lower" -k 3
python predict.py -p "Hypertrophy" --level "Intermediate" -k 3
```

### 5. Generate a Custom Workout Routine
```bash
# Generate a Push routine with dumbbells
python predict.py -r Chest Triceps Shoulders -e Dumbbell -k 2
```

---

## 💻 Programmatic Python API

```python
from model import ExerciseModelPipeline
from predict import load_trained_model

# Load model
model = load_trained_model()

# 1. Predict muscle, body part, equipment
pred = model.predict("Incline Dumbbell Bench Press")
print("Target Muscle:", pred['predicted_muscle'])
print("Confidence:", pred['muscle_confidence'])

# 2. Get recommendations & substitutions
recs = model.recommend("curl", target_muscle="Biceps", equipment="Dumbbell", top_k=3)
for ex in recs:
    print(ex['name'], ex['rating'], ex['image_url'])
```
