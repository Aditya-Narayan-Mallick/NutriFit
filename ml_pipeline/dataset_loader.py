import os
import re
import csv
import glob
import openpyxl
from typing import List, Dict, Any

# Muscle normalization mapping to harmonize labels across both datasets
MUSCLE_MAPPING = {
    'abductors': 'Abductors',
    'adductors': 'Adductors',
    'abs': 'Abs',
    'abdominals': 'Abs',
    'biceps': 'Biceps',
    'calves': 'Calves',
    'cardiovascular system': 'Cardio',
    'cardio': 'Cardio',
    'delts': 'Shoulders',
    'shoulders': 'Shoulders',
    'forearms': 'Forearms',
    'glutes': 'Glutes',
    'hamstrings': 'Hamstrings',
    'lats': 'Lats',
    'latissimus dorsi': 'Lats',
    'levator scapulae': 'Neck/Traps',
    'neck': 'Neck/Traps',
    'traps': 'Traps',
    'pectorals': 'Chest',
    'chest': 'Chest',
    'quads': 'Quadriceps',
    'quadriceps': 'Quadriceps',
    'serratus anterior': 'Chest',
    'spine': 'Lower Back',
    'lower back': 'Lower Back',
    'middle back': 'Middle Back',
    'upper back': 'Upper Back',
    'triceps': 'Triceps',
}

BODYPART_MAPPING = {
    'upper legs': 'Upper Legs',
    'lower legs': 'Lower Legs',
    'waist': 'Core',
    'core': 'Core',
    'upper arms': 'Arms',
    'lower arms': 'Arms',
    'arms': 'Arms',
    'shoulders': 'Shoulders',
    'chest': 'Chest',
    'back': 'Back',
    'neck': 'Neck',
    'cardio': 'Cardio',
}

EQUIPMENT_MAPPING = {
    'barbell': 'Barbell',
    'barbells': 'Barbell',
    'dumbbell': 'Dumbbell',
    'dumbbells': 'Dumbbell',
    'cable': 'Cable',
    'cables': 'Cable',
    'machine': 'Machine',
    'leverage machine': 'Machine',
    'smith machine': 'Smith Machine',
    'body weight': 'Bodyweight',
    'bodyweight': 'Bodyweight',
    'body only': 'Bodyweight',
    'resistance band': 'Bands',
    'band': 'Bands',
    'bands': 'Bands',
    'kettlebell': 'Kettlebell',
    'kettlebells': 'Kettlebell',
    'medicine ball': 'Medicine Ball',
    'exercise ball': 'Stability Ball',
    'stability ball': 'Stability Ball',
    'foam roll': 'Other',
    'e-z curl bar': 'E-Z Bar',
    'ez bar': 'E-Z Bar',
    'trap bar': 'Barbell',
    'plate': 'Weighted',
    'dumbbell only': 'Dumbbell',
    'weight bench': 'Weight Bench',
    'other': 'Other',
    'full gym': 'Other',
    'garage gym': 'Other',
    'at home': 'Bodyweight',
    'assisted': 'Assisted',
    'assisted (towel)': 'Assisted',
    'weighted': 'Weighted',
    'stationary bike': 'Cardio Machine',
    'elliptical machine': 'Cardio Machine',
    'stepmill machine': 'Cardio Machine',
}

def clean_text(text: str) -> str:
    if not text:
        return ""
    text = text.lower().strip()
    # Replace special symbols and excessive whitespace
    text = re.sub(r'[\(\)\[\]°\-_/,\\]', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def normalize_muscle(raw: str) -> str:
    cleaned = (raw or '').lower().strip()
    return MUSCLE_MAPPING.get(cleaned, cleaned.title())

def normalize_bodypart(raw: str, muscle: str = '') -> str:
    cleaned = (raw or '').lower().strip()
    if cleaned in BODYPART_MAPPING:
        return BODYPART_MAPPING[cleaned]
    # Derive from muscle if missing
    m = muscle.lower()
    if 'bicep' in m or 'tricep' in m or 'forearm' in m or 'arm' in m:
        return 'Arms'
    if 'chest' in m or 'pectoral' in m:
        return 'Chest'
    if 'back' in m or 'lat' in m or 'trap' in m:
        return 'Back'
    if 'shoulder' in m or 'delt' in m:
        return 'Shoulders'
    if 'quad' in m or 'hamstring' in m or 'glute' in m or 'abductor' in m or 'adductor' in m:
        return 'Upper Legs'
    if 'calv' in m:
        return 'Lower Legs'
    if 'ab' in m or 'core' in m or 'waist' in m:
        return 'Core'
    if 'cardio' in m:
        return 'Cardio'
    return 'Other'

def normalize_equipment(raw: str) -> str:
    cleaned = (raw or '').lower().strip()
    if 'http' in cleaned or cleaned in ('none', 'null', 'nan', ''):
        return 'Other'
    return EQUIPMENT_MAPPING.get(cleaned, cleaned.title() if cleaned else 'Other')

def infer_muscle_from_name(name: str) -> str:
    n = name.lower()
    if any(k in n for k in ['bench press', 'chest press', 'push-up', 'push up', 'pushup', 'flye', 'fly', 'pec deck', 'chest dip', 'floor press', 'incline press', 'decline press', 'svend press', 'guillotine']):
        return 'Chest'
    if any(k in n for k in ['bicep', 'biceps', 'curl', 'chin-up', 'chin up', 'spider curl', 'preacher', 'drag curl', 'hammer curl', 'hercules curl', 'concentration curl']):
        return 'Biceps'
    if any(k in n for k in ['tricep', 'triceps', 'skull crusher', 'skullcrusher', 'pushdown', 'push down', 'tricep dip', 'french press', 'tate press', 'kickback', 'overhead extension', 'jm press']):
        return 'Triceps'
    if any(k in n for k in ['squat', 'leg extension', 'quad', 'lunge', 'step up', 'step-up', 'hack squat', 'leg press', 'sissy squat', 'goblet squat', 'wall sit', 'bulgarian']):
        return 'Quadriceps'
    if any(k in n for k in ['deadlift', 'rdl', 'leg curl', 'hamstring', 'good morning', 'nordic', 'glute ham', 'back extension', 'stiff-leg', 'stiff leg', 'romanian']):
        return 'Hamstrings'
    if any(k in n for k in ['glute', 'hip thrust', 'abduction', 'cable kickback', 'frog pump', 'donkey kick', 'clam', 'hip extension', 'fire hydrant']):
        return 'Glutes'
    if any(k in n for k in ['adduction', 'adductor', 'groin', 'copenhagen']):
        return 'Adductors'
    if any(k in n for k in ['lat pulldown', 'pull up', 'pull-up', 'pullup', 'pulldown', 'lat ', 'row', 'pullover', 't-bar', 'inverted row']):
        return 'Lats'
    if any(k in n for k in ['shoulder', 'overhead press', 'ohp', 'military press', 'lateral raise', 'side raise', 'front raise', 'arnold', 'upright row', 'face pull', 'rear delt', 'pike push', 'handstand', 'deltoid', 'lu raise']):
        return 'Shoulders'
    if any(k in n for k in ['shrug', 'trap bar shrug', 'farmer', 'yoke', 'traps', 'kelso']):
        return 'Traps'
    if any(k in n for k in ['crunch', 'plank', 'leg raise', 'knee raise', 'ab wheel', 'sit-up', 'sit up', 'situp', 'russian twist', 'hollow', 'v-up', 'toes to bar', 'woodchopper', 'pallof', 'deadbug', 'dragon flag', 'flutter kick', 'bicycle']):
        return 'Abs'
    if any(k in n for k in ['calf', 'calves', 'tibialis', 'toe raise', 'heel raise', 'slant board']):
        return 'Calves'
    if any(k in n for k in ['forearm', 'wrist curl', 'wrist extension', 'grip', 'reverse curl', 'pinch', 'plate hold']):
        return 'Forearms'
    if any(k in n for k in ['hyperextension', 'lower back', 'superman', 'bird dog', 'good morning']):
        return 'Lower Back'
    if any(k in n for k in ['stretch', 'mobility', 'cardio', 'dorsiflexion', 'rotation', 'pigeon', 'jump', 'run', 'sprint', 'bike', 'burpee', 'skip', 'rower', 'airdyne']):
        return 'Cardio'
    return 'Other'

def load_dataset(dataset_dir: str) -> List[Dict[str, Any]]:
    """
    Loads, cleans, deduplicates, and standardizes all exercises from:
    1. CSV exercise dataset
    2. 19 separate muscle CSVs
    3. Excel gym exercise dataset
    4. 3rddata Boostcamp programs dataset (over 3,200 unique exercises & variations)
    """
    exercises = []
    seen_names = set()

    # 1. Load exercise_dataset.csv
    csv_path = os.path.join(dataset_dir, "All Muscle Training Exercises Dataset", "exercise_dataset.csv")
    if os.path.exists(csv_path):
        with open(csv_path, mode='r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for row in reader:
                name = row.get('name', '').strip()
                if not name:
                    continue
                key = clean_text(name)
                target_muscle = normalize_muscle(row.get('target', ''))
                body_part = normalize_bodypart(row.get('bodyPart', ''), target_muscle)
                equipment = normalize_equipment(row.get('equipment', ''))
                
                exercises.append({
                    'name': name,
                    'clean_name': key,
                    'target_muscle': target_muscle,
                    'body_part': body_part,
                    'equipment': equipment,
                    'rating': 8.0,
                    'source': 'exercise_dataset.csv',
                    'image_url': '',
                })
                seen_names.add(key)

    # 2. Load individual separate CSVs
    sep_pattern = os.path.join(dataset_dir, "All Muscle Training Exercises Dataset", "All seperate", "*.csv")
    for sep_file in glob.glob(sep_pattern):
        with open(sep_file, mode='r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for row in reader:
                name = row.get('name', '').strip()
                if not name:
                    continue
                key = clean_text(name)
                if key in seen_names:
                    continue
                target_muscle = normalize_muscle(row.get('target', ''))
                body_part = normalize_bodypart(row.get('bodyPart', ''), target_muscle)
                equipment = normalize_equipment(row.get('equipment', ''))
                
                exercises.append({
                    'name': name,
                    'clean_name': key,
                    'target_muscle': target_muscle,
                    'body_part': body_part,
                    'equipment': equipment,
                    'rating': 8.0,
                    'source': os.path.basename(sep_file),
                    'image_url': '',
                })
                seen_names.add(key)

    # 3. Load Gym Exercises Dataset.xlsx
    excel_path = os.path.join(dataset_dir, "Gym Exercises Dataset.xlsx")
    if os.path.exists(excel_path):
        wb = openpyxl.load_workbook(excel_path, data_only=True)
        sheet = wb.active
        headers = [str(cell.value or '').strip() for cell in sheet[1]]
        for row_cells in sheet.iter_rows(min_row=2, values_only=True):
            row = dict(zip(headers, row_cells))
            name = str(row.get('Exercise_Name') or '').strip()
            if not name or name == 'None':
                continue
            key = clean_text(name)
            
            raw_muscle = str(row.get('muscle_gp') or row.get('muscle_gp_details') or '').strip()
            if 'muscle/' in raw_muscle:
                raw_muscle = raw_muscle.split('muscle/')[-1].split('/')[0]
            target_muscle = normalize_muscle(raw_muscle)
            
            raw_equip = str(row.get('Equipment') or row.get('equipment_details') or '').strip()
            if 'equipment/' in raw_equip:
                raw_equip = raw_equip.split('equipment/')[-1].split('/')[0]
            equipment = normalize_equipment(raw_equip)
            
            body_part = normalize_bodypart('', target_muscle)
            
            raw_rating = row.get('Rating')
            try:
                rating = float(raw_rating) if raw_rating else 8.0
            except (ValueError, TypeError):
                rating = 8.0
                
            img = str(row.get('Exercise_Image') or row.get('Exercise_Image1') or '')
            
            if key in seen_names:
                for ex in exercises:
                    if ex['clean_name'] == key:
                        if not ex.get('image_url') and img and img != 'None':
                            ex['image_url'] = img
                        if rating > 0:
                            ex['rating'] = rating
                        break
            else:
                exercises.append({
                    'name': name,
                    'clean_name': key,
                    'target_muscle': target_muscle,
                    'body_part': body_part,
                    'equipment': equipment,
                    'rating': rating,
                    'source': 'Gym Exercises Dataset.xlsx',
                    'image_url': img if img != 'None' else '',
                })
                seen_names.add(key)

    # 4. Load 3rddata Boostcamp detailed exercise catalog
    boostcamp_csv = os.path.join(dataset_dir, "3rddata", "programs_detailed_boostcamp_kaggle.csv")
    if os.path.exists(boostcamp_csv):
        equip_pat = re.compile(r'\((barbell|dumbbell|cable|machine|bodyweight|band|bands|kettlebell|smith machine|ez bar|e-z bar|trap bar|plate)\)', re.I)
        with open(boostcamp_csv, mode='r', encoding='utf-8', errors='ignore') as f:
            reader = csv.DictReader(f)
            for row in reader:
                raw_name = (row.get('exercise_name') or '').strip()
                if not raw_name:
                    continue
                key = clean_text(raw_name)
                if key in seen_names:
                    continue
                
                # Extract equipment from name or row
                m_eq = equip_pat.search(raw_name)
                if m_eq:
                    equipment = normalize_equipment(m_eq.group(1))
                else:
                    equipment = normalize_equipment(row.get('equipment', ''))

                # Infer muscle and bodypart
                inferred_muscle = infer_muscle_from_name(raw_name)
                if inferred_muscle == 'Other':
                    # Fallback generic body part derivation
                    target_muscle = 'General Conditioning'
                    body_part = 'Cardio' if 'cardio' in raw_name.lower() or 'stretch' in raw_name.lower() else 'Arms'
                else:
                    target_muscle = inferred_muscle
                    body_part = normalize_bodypart('', target_muscle)

                exercises.append({
                    'name': raw_name,
                    'clean_name': key,
                    'target_muscle': target_muscle,
                    'body_part': body_part,
                    'equipment': equipment,
                    'rating': 8.5,
                    'source': '3rddata/programs_detailed_boostcamp_kaggle.csv',
                    'image_url': '',
                })
                seen_names.add(key)

    return exercises

def load_workout_programs(dataset_dir: str, limit: int = 500) -> List[Dict[str, Any]]:
    """
    Loads curated workout program summaries and volume breakdowns from 3rddata.
    """
    programs_csv = os.path.join(dataset_dir, "3rddata", "program_summary.csv")
    if not os.path.exists(programs_csv):
        return []

    programs = []
    with open(programs_csv, mode='r', encoding='utf-8', errors='ignore') as f:
        reader = csv.DictReader(f)
        for idx, row in enumerate(reader):
            if idx >= limit:
                break
            title = (row.get('title') or '').strip()
            if not title:
                continue
            programs.append({
                'title': title,
                'description': (row.get('description') or '').strip(),
                'level': row.get('level', "['All Levels']"),
                'goal': row.get('goal', "['Muscle Building']"),
                'equipment': row.get('equipment', 'Full Gym'),
                'program_length_weeks': float(row.get('program_length') or 8.0),
                'time_per_workout_mins': float(row.get('time_per_workout') or 60.0),
                'total_exercises': int(float(row.get('total_exercises') or 0)),
            })
    return programs

if __name__ == '__main__':
    data_dir = r"d:\Projects\Nutrifit\muscle_dataset"
    data = load_dataset(data_dir)
    print(f"Loaded {len(data)} total consolidated exercises.")
    muscles = set(d['target_muscle'] for d in data)
    bodyparts = set(d['body_part'] for d in data)
    equipments = set(d['equipment'] for d in data)
    print(f"Target Muscles ({len(muscles)}): {sorted(list(muscles))}")
    print(f"Body Parts ({len(bodyparts)}): {sorted(list(bodyparts))}")
    print(f"Equipment ({len(equipments)}): {sorted(list(equipments))}")
