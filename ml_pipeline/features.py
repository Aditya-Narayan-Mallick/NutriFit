import math
import re
from collections import Counter
import numpy as np
from typing import List, Dict, Tuple, Optional

class TfidfTextVectorizer:
    """
    High-performance TF-IDF text vectorizer with word n-grams,
    sublinear term frequency scaling, and L2 normalization.
    """
    def __init__(self, 
                 ngram_range: Tuple[int, int] = (1, 3),
                 char_ngram_range: Tuple[int, int] = (3, 5),
                 min_df: int = 1,
                 max_features: Optional[int] = 5000):
        self.ngram_range = ngram_range
        self.char_ngram_range = char_ngram_range
        self.min_df = min_df
        self.max_features = max_features
        self.vocabulary_: Dict[str, int] = {}
        self.idf_diag_: Optional[np.ndarray] = None
        self.feature_names_: List[str] = []

    def _tokenize_words(self, text: str) -> List[str]:
        cleaned = re.sub(r'[^a-zA-Z0-9\s]', ' ', text.lower())
        tokens = [t for t in cleaned.split() if t]
        return tokens

    def _extract_ngrams(self, text: str) -> List[str]:
        words = self._tokenize_words(text)
        features = []
        
        # Word n-grams (1-gram to 3-gram) - strongly weighted
        min_n, max_n = self.ngram_range
        for n in range(min_n, max_n + 1):
            for i in range(len(words) - n + 1):
                phrase = " ".join(words[i:i + n])
                # Boost whole words and multi-word phrases (e.g. 'leg extension', 'bench press')
                for _ in range(4):
                    features.append("w:" + phrase)
                
        # Word-boundary character n-grams (e.g. '<squat>', '<curl>')
        c_min, c_max = self.char_ngram_range
        for w in words:
            padded = f"<{w}>"
            for n in range(c_min, min(c_max + 1, len(padded) + 1)):
                for i in range(len(padded) - n + 1):
                    features.append("c:" + padded[i:i + n])
                
        return features

    def fit(self, raw_documents: List[str]) -> 'TfidfTextVectorizer':
        doc_count = len(raw_documents)
        df_counter = Counter()

        for doc in raw_documents:
            features = set(self._extract_ngrams(doc))
            for f in features:
                df_counter[f] += 1

        # Filter by min_df
        valid_features = [(feat, count) for feat, count in df_counter.items() if count >= self.min_df]
        
        # Sort by frequency descending
        valid_features.sort(key=lambda x: (-x[1], x[0]))
        if self.max_features is not None:
            valid_features = valid_features[:self.max_features]

        self.vocabulary_ = {feat: idx for idx, (feat, _) in enumerate(valid_features)}
        self.feature_names_ = [feat for feat, _ in valid_features]

        # Calculate Smooth IDF: idf = log((1 + N) / (1 + df)) + 1
        idf = np.zeros(len(self.vocabulary_), dtype=np.float32)
        for feat, idx in self.vocabulary_.items():
            df = df_counter[feat]
            idf[idx] = math.log((1.0 + doc_count) / (1.0 + df)) + 1.0

        self.idf_diag_ = idf
        return self

    def transform(self, raw_documents: List[str]) -> np.ndarray:
        if self.idf_diag_ is None:
            raise ValueError("Vectorizer has not been fitted yet.")

        n_docs = len(raw_documents)
        n_features = len(self.vocabulary_)
        matrix = np.zeros((n_docs, n_features), dtype=np.float32)

        for doc_idx, doc in enumerate(raw_documents):
            features = self._extract_ngrams(doc)
            term_counts = Counter(features)
            
            for term, count in term_counts.items():
                if term in self.vocabulary_:
                    term_idx = self.vocabulary_[term]
                    # Sublinear TF scaling: 1 + log(tf)
                    tf = 1.0 + math.log(count)
                    matrix[doc_idx, term_idx] = tf * self.idf_diag_[term_idx]

            # L2 Normalization
            norm = np.linalg.norm(matrix[doc_idx])
            if norm > 0:
                matrix[doc_idx] /= norm

        return matrix

    def fit_transform(self, raw_documents: List[str]) -> np.ndarray:
        return self.fit(raw_documents).transform(raw_documents)

    def to_dict(self) -> Dict[str, Any]:
        return {
            'ngram_range': self.ngram_range,
            'char_ngram_range': self.char_ngram_range,
            'min_df': self.min_df,
            'max_features': self.max_features,
            'vocabulary_': self.vocabulary_,
            'idf_diag_': self.idf_diag_.tolist() if self.idf_diag_ is not None else None,
            'feature_names_': self.feature_names_
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'TfidfTextVectorizer':
        vec = cls(
            ngram_range=tuple(data['ngram_range']),
            char_ngram_range=tuple(data['char_ngram_range']),
            min_df=data['min_df'],
            max_features=data['max_features']
        )
        vec.vocabulary_ = data['vocabulary_']
        vec.feature_names_ = data['feature_names_']
        if data['idf_diag_'] is not None:
            vec.idf_diag_ = np.array(data['idf_diag_'], dtype=np.float32)
        return vec
