import numpy as np
from typing import List, Dict, Any, Tuple, Optional
try:
    from features import TfidfTextVectorizer
except ImportError:
    from .features import TfidfTextVectorizer

class MultinomialClassifier:
    """
    Multinomial Naive Bayes classifier with Laplace smoothing,
    prior probability handling, and class confidence scoring.
    """
    def __init__(self, alpha: float = 0.5):
        self.alpha = alpha
        self.classes_: List[str] = []
        self.class_priors_: Optional[np.ndarray] = None
        self.feature_log_prob_: Optional[np.ndarray] = None

    def fit(self, X: np.ndarray, y: List[str]) -> 'MultinomialClassifier':
        self.classes_ = sorted(list(set(y)))
        class_to_idx = {c: i for i, c in enumerate(self.classes_)}
        n_classes = len(self.classes_)
        n_features = X.shape[1]

        # Count samples per class
        class_counts = np.zeros(n_classes, dtype=np.float32)
        feature_counts = np.zeros((n_classes, n_features), dtype=np.float32)

        for i, label in enumerate(y):
            c_idx = class_to_idx[label]
            class_counts[c_idx] += 1
            feature_counts[c_idx] += X[i]

        # Prior probabilities log(P(c))
        total_samples = len(y)
        self.class_priors_ = np.log(class_counts / total_samples)

        # Feature probabilities with Laplace smoothing: log((count + alpha) / (total + alpha * n_features))
        smoothed_fc = feature_counts + self.alpha
        smoothed_cc = smoothed_fc.sum(axis=1, keepdims=True)
        self.feature_log_prob_ = np.log(smoothed_fc / smoothed_cc)

        return self

    def predict_log_proba(self, X: np.ndarray) -> np.ndarray:
        if self.feature_log_prob_ is None or self.class_priors_ is None:
            raise ValueError("Classifier not fitted.")
        # log P(c|x) ~ log P(c) + sum(x_i * log P(w_i|c))
        return X @ self.feature_log_prob_.T + self.class_priors_

    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        log_prob = self.predict_log_proba(X)
        # Numerical stability via log-sum-exp trick
        max_log = np.max(log_prob, axis=1, keepdims=True)
        exp_prob = np.exp(log_prob - max_log)
        return exp_prob / np.sum(exp_prob, axis=1, keepdims=True)

    def predict(self, X: np.ndarray) -> List[str]:
        log_prob = self.predict_log_proba(X)
        best_indices = np.argmax(log_prob, axis=1)
        return [self.classes_[idx] for idx in best_indices]

    def predict_top_k(self, X: np.ndarray, k: int = 3) -> List[List[Tuple[str, float]]]:
        proba = self.predict_proba(X)
        results = []
        for p_row in proba:
            top_indices = np.argsort(p_row)[::-1][:k]
            results.append([(self.classes_[idx], float(p_row[idx])) for idx in top_indices])
        return results

    def to_dict(self) -> Dict[str, Any]:
        return {
            'alpha': self.alpha,
            'classes': self.classes_,
            'class_priors': self.class_priors_.tolist() if self.class_priors_ is not None else None,
            'feature_log_prob': self.feature_log_prob_.tolist() if self.feature_log_prob_ is not None else None
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'MultinomialClassifier':
        clf = cls(alpha=data['alpha'])
        clf.classes_ = data['classes']
        if data['class_priors'] is not None:
            clf.class_priors_ = np.array(data['class_priors'], dtype=np.float32)
        if data['feature_log_prob'] is not None:
            clf.feature_log_prob_ = np.array(data['feature_log_prob'], dtype=np.float32)
        return clf


class ExerciseRecommender:
    """
    Hybrid semantic exercise recommender using vector similarity,
    muscle/equipment constraints, and user rating weights.
    """
    def __init__(self, vectorizer: TfidfTextVectorizer):
        self.vectorizer = vectorizer
        self.exercises_: List[Dict[str, Any]] = []
        self.exercise_vectors_: Optional[np.ndarray] = None

    def fit(self, exercises: List[Dict[str, Any]]) -> 'ExerciseRecommender':
        self.exercises_ = exercises
        # Build search corpus combining name, muscle, bodypart, and equipment
        corpus = []
        for ex in exercises:
            text = f"{ex['name']} {ex['target_muscle']} {ex['body_part']} {ex['equipment']}"
            corpus.append(text)
            
        self.exercise_vectors_ = self.vectorizer.transform(corpus)
        return self

    def recommend(self,
                  query: str,
                  target_muscle: Optional[str] = None,
                  body_part: Optional[str] = None,
                  equipment: Optional[str] = None,
                  top_k: int = 5) -> List[Dict[str, Any]]:
        """
        Recommends top matching exercises based on text query, optional filters,
        and cosine similarity scores.
        """
        if self.exercise_vectors_ is None:
            raise ValueError("Recommender not fitted.")

        query_vec = self.vectorizer.transform([query])[0]
        query_norm = np.linalg.norm(query_vec)
        
        if query_norm > 0:
            similarities = self.exercise_vectors_ @ query_vec
        else:
            similarities = np.zeros(len(self.exercises_), dtype=np.float32)

        candidates = []
        for idx, ex in enumerate(self.exercises_):
            sim = float(similarities[idx])
            
            # Apply filter constraints
            if target_muscle and ex['target_muscle'].lower() != target_muscle.lower():
                continue
            if body_part and ex['body_part'].lower() != body_part.lower():
                continue
            if equipment and equipment.lower() != 'all':
                if ex['equipment'].lower() != equipment.lower():
                    continue

            # Hybrid score: 80% semantic similarity + 20% normalized rating
            rating_score = (ex.get('rating', 8.0) / 10.0)
            final_score = (0.75 * sim) + (0.25 * rating_score)
            
            # Exact or partial word match bonus
            clean_q = query.lower()
            if ex['name'].lower() in clean_q or clean_q in ex['name'].lower():
                final_score += 0.5

            candidates.append({
                'exercise': ex,
                'similarity': sim,
                'final_score': final_score
            })

        # Sort by final score descending
        candidates.sort(key=lambda x: x['final_score'], reverse=True)
        
        top_results = []
        for item in candidates[:top_k]:
            ex_data = dict(item['exercise'])
            ex_data['similarity_score'] = round(item['similarity'], 4)
            ex_data['recommendation_score'] = round(item['final_score'], 4)
            top_results.append(ex_data)

        return top_results


class ExerciseModelPipeline:
    """
    Consolidated Machine Learning pipeline bundling the vectorizer,
    target muscle classifier, body part classifier, equipment classifier,
    and semantic recommender.
    """
    def __init__(self):
        self.vectorizer = TfidfTextVectorizer(ngram_range=(1, 3), char_ngram_range=(3, 5), max_features=5000)
        self.muscle_classifier = MultinomialClassifier(alpha=0.2)
        self.bodypart_classifier = MultinomialClassifier(alpha=0.2)
        self.equipment_classifier = MultinomialClassifier(alpha=0.3)
        self.recommender: Optional[ExerciseRecommender] = None
        self.exercises_catalog: List[Dict[str, Any]] = []
        self.workout_programs: List[Dict[str, Any]] = []

    def fit(self, exercises: List[Dict[str, Any]], workout_programs: Optional[List[Dict[str, Any]]] = None) -> 'ExerciseModelPipeline':
        self.exercises_catalog = exercises
        self.workout_programs = workout_programs or []
        names = [ex['name'] for ex in exercises]
        
        # 1. Fit Vectorizer on exercise names & aliases
        X = self.vectorizer.fit_transform(names)
        
        # 2. Fit Muscle Classifier
        y_muscle = [ex['target_muscle'] for ex in exercises]
        self.muscle_classifier.fit(X, y_muscle)
        
        # 3. Fit Body Part Classifier
        y_bodypart = [ex['body_part'] for ex in exercises]
        self.bodypart_classifier.fit(X, y_bodypart)
        
        # 4. Fit Equipment Classifier
        y_equip = [ex['equipment'] for ex in exercises]
        self.equipment_classifier.fit(X, y_equip)
        
        # 5. Fit Recommender
        self.recommender = ExerciseRecommender(self.vectorizer)
        self.recommender.fit(exercises)
        
        return self

    def predict(self, query: str) -> Dict[str, Any]:
        """
        Predicts target muscle, body part, equipment recommendations, and confidence distribution.
        """
        X = self.vectorizer.transform([query])
        
        top_muscles = self.muscle_classifier.predict_top_k(X, k=3)[0]
        top_bodyparts = self.bodypart_classifier.predict_top_k(X, k=2)[0]
        top_equipments = self.equipment_classifier.predict_top_k(X, k=3)[0]
        
        return {
            'query': query,
            'predicted_muscle': top_muscles[0][0],
            'muscle_confidence': round(top_muscles[0][1], 4),
            'top_muscles': [{'muscle': m, 'confidence': round(c, 4)} for m, c in top_muscles],
            'predicted_body_part': top_bodyparts[0][0],
            'body_part_confidence': round(top_bodyparts[0][1], 4),
            'recommended_equipment': top_equipments[0][0],
            'equipment_confidence': round(top_equipments[0][1], 4),
            'top_equipments': [{'equipment': eq, 'confidence': round(c, 4)} for eq, c in top_equipments]
        }

    def recommend(self, query: str, target_muscle: Optional[str] = None, equipment: Optional[str] = None, top_k: int = 5) -> List[Dict[str, Any]]:
        if self.recommender is None:
            raise ValueError("Recommender not initialized.")
        return self.recommender.recommend(query=query, target_muscle=target_muscle, equipment=equipment, top_k=top_k)

    def search_programs(self, query: str = "", goal: Optional[str] = None, level: Optional[str] = None, top_k: int = 5) -> List[Dict[str, Any]]:
        """
        Searches curated workout programs from the 3rd dataset matching user goals and search query.
        """
        if not self.workout_programs:
            return []
        
        clean_q = query.lower().strip()
        matched = []
        for p in self.workout_programs:
            title_clean = p['title'].lower()
            desc_clean = p['description'].lower()
            
            # Match query
            score = 0
            if clean_q:
                if clean_q in title_clean:
                    score += 10
                elif any(w in title_clean for w in clean_q.split()):
                    score += 5
                elif clean_q in desc_clean:
                    score += 2
                else:
                    continue
            else:
                score = 1

            # Match filters
            if goal and goal.lower() not in p['goal'].lower():
                continue
            if level and level.lower() not in p['level'].lower():
                continue
                
            matched.append((score, p))
            
        matched.sort(key=lambda x: x[0], reverse=True)
        return [p for _, p in matched[:top_k]]

    def to_dict(self) -> Dict[str, Any]:
        return {
            'vectorizer': self.vectorizer.to_dict(),
            'muscle_classifier': self.muscle_classifier.to_dict(),
            'bodypart_classifier': self.bodypart_classifier.to_dict(),
            'equipment_classifier': self.equipment_classifier.to_dict(),
            'exercises_catalog': self.exercises_catalog,
            'workout_programs': self.workout_programs
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'ExerciseModelPipeline':
        pipeline = cls()
        pipeline.vectorizer = TfidfTextVectorizer.from_dict(data['vectorizer'])
        pipeline.muscle_classifier = MultinomialClassifier.from_dict(data['muscle_classifier'])
        pipeline.bodypart_classifier = MultinomialClassifier.from_dict(data['bodypart_classifier'])
        pipeline.equipment_classifier = MultinomialClassifier.from_dict(data['equipment_classifier'])
        pipeline.exercises_catalog = data['exercises_catalog']
        pipeline.workout_programs = data.get('workout_programs', [])
        
        pipeline.recommender = ExerciseRecommender(pipeline.vectorizer)
        pipeline.recommender.fit(pipeline.exercises_catalog)
        return pipeline
