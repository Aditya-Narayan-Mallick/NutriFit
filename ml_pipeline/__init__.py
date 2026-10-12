"""
Nutrifit Machine Learning & Exercise Recommendation Package
"""

from .dataset_loader import load_dataset, load_workout_programs
from .features import TfidfTextVectorizer
from .model import ExerciseModelPipeline, MultinomialClassifier, ExerciseRecommender
from .predict import load_trained_model, predict_exercise, recommend_exercises, generate_workout_split, search_workout_programs

__all__ = [
    'load_dataset',
    'load_workout_programs',
    'TfidfTextVectorizer',
    'ExerciseModelPipeline',
    'MultinomialClassifier',
    'ExerciseRecommender',
    'load_trained_model',
    'predict_exercise',
    'recommend_exercises',
    'generate_workout_split',
    'search_workout_programs'
]
