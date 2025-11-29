"""FastAPI application for LeetCode AI Assistant."""

import json
import logging
from typing import List, Optional
import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.config import (
    CSV_FILE_PATH,
    CORS_ORIGINS,
    DEFAULT_SIMILARITY_THRESHOLD
)
from backend.matcher import TextMatcher
from backend.models import (
    Approach,
    ProblemResponse,
    MatchResponse,
    ErrorResponse,
    MatchRequest,
    SolutionRequest
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="LeetCode AI Assistant API",
    description="API for matching LeetCode problems and retrieving solutions",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables for data and matcher
problems_df: Optional[pd.DataFrame] = None
matcher: Optional[TextMatcher] = None


def load_problems_data():
    """Load problems dataset from CSV file."""
    global problems_df, matcher
    
    try:
        logger.info(f"Loading problems from {CSV_FILE_PATH}")
        # Use Python engine which is more forgiving with malformed CSV
        # and handle fields with commas, quotes, and newlines properly
        try:
            problems_df = pd.read_csv(
                CSV_FILE_PATH,
                quotechar='"',
                doublequote=True,
                skipinitialspace=True,
                engine='python',
                on_bad_lines='skip'
            )
        except TypeError:
            # Older pandas versions don't have on_bad_lines, use error_bad_lines instead
            problems_df = pd.read_csv(
                CSV_FILE_PATH,
                quotechar='"',
                doublequote=True,
                skipinitialspace=True,
                engine='python',
                error_bad_lines=False,
                warn_bad_lines=True
            )
        logger.info(f"Loaded {len(problems_df)} problems")
        
        # Ensure problem_statement column exists
        if 'problem_statement' not in problems_df.columns:
            raise ValueError("CSV file must contain 'problem_statement' column")
        
        # Initialize text matcher
        logger.info("Initializing text matcher...")
        matcher = TextMatcher(problems_df, threshold=DEFAULT_SIMILARITY_THRESHOLD)
        logger.info("Text matcher initialized successfully")
        
    except FileNotFoundError:
        logger.error(f"CSV file not found: {CSV_FILE_PATH}")
        raise
    except Exception as e:
        logger.error(f"Error loading problems data: {str(e)}")
        raise


def parse_tags(tags_str: str) -> List[str]:
    """Parse tags from JSON string or comma-separated string."""
    if pd.isna(tags_str) or not tags_str:
        return []
    try:
        if tags_str.startswith('['):
            return json.loads(tags_str)
        return [tag.strip() for tag in str(tags_str).split(',')]
    except:
        return [tags_str]


def parse_steps(steps_str: str) -> List[str]:
    """Parse steps from JSON string or newline-separated string."""
    if pd.isna(steps_str) or not steps_str:
        return []
    try:
        if steps_str.startswith('['):
            return json.loads(steps_str)
        return [step.strip() for step in str(steps_str).split('\n') if step.strip()]
    except:
        return [steps_str]


def parse_list(list_str: str) -> List[str]:
    """Parse list from JSON string or comma-separated string."""
    if pd.isna(list_str) or not list_str:
        return []
    try:
        if list_str.startswith('['):
            return json.loads(list_str)
        return [item.strip() for item in str(list_str).split(',') if item.strip()]
    except:
        return [list_str]


def create_approach_from_row(row: pd.Series, approach_num: int) -> Optional[Approach]:
    """Create an Approach object from a row in the dataframe."""
    prefix = f"approach_{approach_num}_"
    
    name_col = f"{prefix}name"
    if name_col not in row.index or pd.isna(row[name_col]):
        return None
    
    time_complexity = {
        "best": str(row.get(f"{prefix}time_best", "N/A")),
        "average": str(row.get(f"{prefix}time_avg", "N/A")),
        "worst": str(row.get(f"{prefix}time_worst", "N/A"))
    }
    
    return Approach(
        name=str(row[name_col]),
        pattern=str(row.get(f"{prefix}pattern", "")),
        explanation=str(row.get(f"{prefix}explanation", "")),
        steps=parse_steps(str(row.get(f"{prefix}steps", ""))),
        time_complexity=time_complexity,
        space_complexity=str(row.get(f"{prefix}space", "N/A")),
        code=str(row.get(f"{prefix}code", ""))
    )


def create_problem_response(question_id: str) -> ProblemResponse:
    """Create a ProblemResponse object from question ID."""
    if matcher is None or problems_df is None:
        raise HTTPException(status_code=500, detail="Data not loaded")
    
    problem = matcher.get_problem_by_id(question_id)
    if problem is None:
        raise HTTPException(status_code=404, detail=f"Problem with ID {question_id} not found")
    
    # Extract approaches
    approaches = []
    for i in range(1, 4):  # Check for approach_1, approach_2, approach_3
        approach = create_approach_from_row(problem, i)
        if approach:
            approaches.append(approach)
    
    return ProblemResponse(
        question_id=str(problem['question_id']),
        title=str(problem['title']),
        difficulty=str(problem['difficulty']),
        tags=parse_tags(str(problem.get('tags', ''))),
        problem_statement=str(problem['problem_statement']),
        approaches=approaches,
        real_world_usecases=parse_list(str(problem.get('real_world_usecases', ''))),
        edge_cases=parse_list(str(problem.get('edge_cases', ''))),
        example_input=str(problem.get('example_input', '')),
        example_output=str(problem.get('example_output', ''))
    )


@app.on_event("startup")
async def startup_event():
    """Initialize data on startup in background."""
    import asyncio
    import threading
    
    def init_background():
        """Initialize data in background thread."""
        try:
            logger.info("Starting background initialization...")
            load_problems_data()
            logger.info("Backend initialization completed successfully")
        except Exception as e:
            logger.error(f"Error during startup: {str(e)}", exc_info=True)
            # Don't raise - let the app continue running
            # API endpoints will handle the error gracefully
    
    # Start initialization in background thread so server can start immediately
    init_thread = threading.Thread(target=init_background, daemon=True)
    init_thread.start()
    logger.info("Server started, initialization running in background...")


@app.get("/")
def root():
    """Root endpoint - simple test (sync)."""
    return {"message": "LeetCode AI Assistant API is running", "version": "1.0.0"}


@app.get("/test")
def test():
    """Ultra-simple test endpoint."""
    return {"test": "ok"}


@app.get("/api/health")
def health_check():
    """Health check endpoint - should respond immediately (sync for simplicity)."""
    try:
        # Minimal computation - avoid accessing len() if possible
        matcher_init = matcher is not None
        data_loaded = problems_df is not None
        
        # Safely get problems count
        try:
            problems_count = len(problems_df) if data_loaded else 0
        except:
            problems_count = 0
        
        is_ready = matcher_init and data_loaded
        
        response = {
            "status": "healthy" if is_ready else "initializing",
            "ready": is_ready,
            "matcher_initialized": matcher_init,
            "data_loaded": data_loaded,
            "problems_loaded": problems_count
        }
        return response
    except Exception as e:
        # Return error response without logging to avoid any blocking
        return {
            "status": "error",
            "error": str(e),
            "ready": False,
            "matcher_initialized": False,
            "data_loaded": False,
            "problems_loaded": 0
        }


@app.post("/api/match-question", response_model=MatchResponse)
async def match_question(request: MatchRequest, threshold: Optional[float] = Query(None)):
    """
    Match a problem text to a question in the dataset.
    
    Args:
        request: Request containing problem_text
        threshold: Optional similarity threshold override
    
    Returns:
        MatchResponse with question_id, similarity_score, and title
    """
    if matcher is None:
        raise HTTPException(status_code=500, detail="Text matcher not initialized")
    
    threshold = threshold or DEFAULT_SIMILARITY_THRESHOLD
    result = matcher.match_question(request.problem_text, threshold=threshold)
    
    if result is None:
        raise HTTPException(
            status_code=404,
            detail=f"No matching problem found (similarity below threshold: {threshold})"
        )
    
    question_id, similarity_score, title = result
    return MatchResponse(
        question_id=question_id,
        similarity_score=similarity_score,
        title=title
    )


@app.get("/api/solution/{question_id}", response_model=ProblemResponse)
async def get_solution(question_id: str):
    """
    Get full problem data including all solution approaches.
    
    Args:
        question_id: ID of the problem
    
    Returns:
        ProblemResponse with complete problem data
    """
    try:
        return create_problem_response(question_id)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting solution for {question_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/get-solution", response_model=ProblemResponse)
async def get_solution_by_text(request: SolutionRequest, threshold: Optional[float] = Query(None)):
    """
    Convenience endpoint that matches problem text and returns solution in one call.
    
    Args:
        request: Request containing problem_text
        threshold: Optional similarity threshold override
    
    Returns:
        ProblemResponse with complete problem data
    """
    if matcher is None or problems_df is None:
        logger.error("Matcher or problems_df not initialized")
        raise HTTPException(status_code=500, detail="Backend not fully initialized. Please check server logs.")
    
    try:
        threshold = threshold or DEFAULT_SIMILARITY_THRESHOLD
        result = matcher.match_question(request.problem_text, threshold=threshold)
        
        if result is None:
            raise HTTPException(
                status_code=404,
                detail=f"No matching problem found (similarity below threshold: {threshold})"
            )
        
        question_id, similarity_score, title = result
        logger.info(f"Matched '{title}' (ID: {question_id}, Score: {similarity_score:.4f})")
        
        return create_problem_response(question_id)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in get_solution_by_text: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.get("/api/problem/{question_id}/approaches", response_model=List[Approach])
async def get_approaches(question_id: str):
    """
    Get all approaches for a specific problem.
    
    Args:
        question_id: ID of the problem
    
    Returns:
        List of Approach objects
    """
    try:
        problem_response = create_problem_response(question_id)
        return problem_response.approaches
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting approaches for {question_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.exception_handler(404)
async def not_found_handler(request, exc):
    """Custom 404 handler."""
    return JSONResponse(
        status_code=404,
        content={"error": "Not Found", "message": str(exc.detail)}
    )


@app.exception_handler(500)
async def internal_error_handler(request, exc):
    """Custom 500 handler."""
    logger.error(f"Internal server error: {str(exc)}")
    return JSONResponse(
        status_code=500,
        content={"error": "Internal Server Error", "message": "An unexpected error occurred"}
    )


if __name__ == "__main__":
    import uvicorn
    from backend.config import API_HOST, API_PORT
    
    uvicorn.run(
        "backend.main:app",
        host=API_HOST,
        port=API_PORT,
        reload=True
    )

