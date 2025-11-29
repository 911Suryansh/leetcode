"""Data models for the LeetCode AI Assistant API."""

from typing import List, Optional
from pydantic import BaseModel


class Approach(BaseModel):
    """Represents a single solution approach for a problem."""
    name: str
    pattern: str
    explanation: str
    steps: List[str]
    time_complexity: dict  # {"best": "O(1)", "average": "O(n)", "worst": "O(n^2)"}
    space_complexity: str
    code: str


class ProblemResponse(BaseModel):
    """Complete problem data with all solution approaches."""
    question_id: str
    title: str
    difficulty: str
    tags: List[str]
    problem_statement: str
    approaches: List[Approach]
    real_world_usecases: List[str]
    edge_cases: List[str]
    example_input: str
    example_output: str


class MatchResponse(BaseModel):
    """Response for question matching."""
    question_id: str
    similarity_score: float
    title: str


class ErrorResponse(BaseModel):
    """Error response model."""
    error: str
    message: str


class MatchRequest(BaseModel):
    """Request model for matching questions."""
    problem_text: str


class SolutionRequest(BaseModel):
    """Request model for getting solution."""
    problem_text: str

