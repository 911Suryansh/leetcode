"""Text preprocessing utilities for NLP tasks."""

import re
import string
from typing import Optional, List


def preprocess_text(text: str, remove_stopwords: bool = False) -> str:
    """
    Preprocess text for TF-IDF vectorization.
    
    Args:
        text: Raw input text
        remove_stopwords: Whether to remove stopwords (requires NLTK)
    
    Returns:
        Preprocessed text string
    """
    if not text:
        return ""
    
    # Convert to lowercase
    text = text.lower()
    
    # Remove special characters but keep alphanumeric and spaces
    # Replace multiple spaces with single space
    text = re.sub(r'[^a-z0-9\s]', ' ', text)
    text = re.sub(r'\s+', ' ', text)
    
    # Remove leading/trailing whitespace
    text = text.strip()
    
    # Optional: Remove stopwords using NLTK
    if remove_stopwords:
        try:
            from nltk.corpus import stopwords
            from nltk.tokenize import word_tokenize
            
            # Download stopwords if not available
            try:
                stop_words = set(stopwords.words('english'))
            except LookupError:
                import nltk
                nltk.download('stopwords', quiet=True)
                nltk.download('punkt', quiet=True)
                stop_words = set(stopwords.words('english'))
            
            # Tokenize and remove stopwords
            tokens = word_tokenize(text)
            filtered_tokens = [token for token in tokens if token not in stop_words]
            text = ' '.join(filtered_tokens)
        except ImportError:
            # If NLTK is not available, skip stopword removal
            pass
    
    return text


def extract_keywords(text: str, max_keywords: int = 10) -> List[str]:
    """
    Extract keywords from text (simple implementation).
    
    Args:
        text: Input text
        max_keywords: Maximum number of keywords to return
    
    Returns:
        List of keywords
    """
    preprocessed = preprocess_text(text, remove_stopwords=True)
    words = preprocessed.split()
    
    # Count word frequencies
    from collections import Counter
    word_freq = Counter(words)
    
    # Return top keywords
    return [word for word, count in word_freq.most_common(max_keywords)]

