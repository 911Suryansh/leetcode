"""TF-IDF text matching engine for LeetCode problem matching."""

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import pandas as pd
from typing import Optional, Tuple
import logging

from backend.preprocessor import preprocess_text

logger = logging.getLogger(__name__)


class TextMatcher:
    """Text matching engine using TF-IDF and cosine similarity."""
    
    def __init__(self, problems_df: pd.DataFrame, threshold: float = 0.2):
        """
        Initialize the text matcher with a dataset of problems.
        
        Args:
            problems_df: DataFrame containing problems with 'problem_statement' column
            threshold: Minimum similarity score threshold (default: 0.2)
        """
        self.threshold = threshold
        self.problems_df = problems_df.copy()
        
        # Preprocess all problem statements
        logger.info("Preprocessing problem statements...")
        self.problems_df['processed_statement'] = self.problems_df['problem_statement'].apply(
            lambda x: preprocess_text(str(x) if pd.notna(x) else "")
        )
        
        # Initialize TF-IDF vectorizer with optimized settings
        logger.info("Initializing TF-IDF vectorizer...")
        self.vectorizer = TfidfVectorizer(
            max_features=3000,  # Reduced for faster processing
            ngram_range=(1, 2),  # Use unigrams and bigrams
            min_df=1,
            max_df=0.95,
            sublinear_tf=True,  # Use sublinear term frequency scaling for better performance
            analyzer='word'  # Word analyzer is faster than char
        )
        
        # Fit and transform problem statements
        logger.info("Fitting TF-IDF vectorizer on problem statements...")
        self.tfidf_matrix = self.vectorizer.fit_transform(
            self.problems_df['processed_statement'].tolist()
        )
        
        logger.info(f"TF-IDF matrix shape: {self.tfidf_matrix.shape}")
        logger.info(f"Matcher initialized with {len(self.problems_df)} problems")
    
    def match_question(self, text: str, threshold: Optional[float] = None) -> Optional[Tuple[str, float, str]]:
        """
        Match input text to the most similar problem in the dataset.
        
        Args:
            text: Input problem text to match
            threshold: Optional similarity threshold override
        
        Returns:
            Tuple of (question_id, similarity_score, title) if match found, else None
        """
        if not text or not text.strip():
            return None
        
        threshold = threshold or self.threshold
        
        # Preprocess input text
        processed_text = preprocess_text(text)
        
        if not processed_text:
            return None
        
        # Transform input text to TF-IDF vector
        input_vector = self.vectorizer.transform([processed_text])
        
        # Compute cosine similarity with all problems
        # cosine_similarity is already optimized for sparse matrices
        similarities = cosine_similarity(input_vector, self.tfidf_matrix).flatten()
        
        # Find best match
        best_idx = np.argmax(similarities)
        best_score = float(similarities[best_idx])
        
        # Check if score meets threshold
        if best_score >= threshold:
            question_id = str(self.problems_df.iloc[best_idx]['question_id'])
            title = str(self.problems_df.iloc[best_idx]['title'])
            logger.info(f"Match found: {title} (ID: {question_id}, Score: {best_score:.4f})")
            return (question_id, best_score, title)
        else:
            logger.info(f"No match found (best score: {best_score:.4f} < threshold: {threshold})")
            return None
    
    def get_problem_by_id(self, question_id: str) -> Optional[pd.Series]:
        """
        Get a problem by its ID.
        
        Args:
            question_id: Problem ID to look up
        
        Returns:
            Series containing problem data, or None if not found
        """
        # Normalize both sides to string to handle numeric IDs stored as ints
        try:
            qid_str = str(question_id)
            matches = self.problems_df[self.problems_df['question_id'].astype(str) == qid_str]
        except Exception:
            # Fallback to direct comparison if astype or indexing fails
            matches = self.problems_df[self.problems_df['question_id'] == question_id]

        if len(matches) > 0:
            return matches.iloc[0]
        return None

