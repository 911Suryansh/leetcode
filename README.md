# Smart LeetCode AI Assistant

**Auto Question Reader with Solutions & Explanations (Bookmarklet Version)**

A lightweight browser-based tool that automatically detects which LeetCode problem you're viewing and provides instant solutions with detailed explanations, multiple approaches, complexity analysis, and real-world use cases.

## Features

* **Automatic Question Detection** — No copy-paste needed, works seamlessly with LeetCode's interface
* **Real-Time Solutions** — Get solutions and explanations instantly (< 500ms response time)
* **Intelligent Matching** — Uses ML-based TF-IDF text similarity to accurately identify problems
* **Multiple Solution Approaches** — Each problem includes 2-3 approaches with detailed breakdowns
* **Pattern-Based Classification** — Approaches categorized by technique (Two Pointer, Sliding Window, DP, Greedy, etc.)
* **Comprehensive Problem Data** — Includes tags, problem statement, complexity analysis, real-world use cases, edge cases, and examples
* **Accordion UI** — Clean, expandable interface for exploring different approaches
* **Configurable Similarity Threshold** — Adjustable for accuracy vs. coverage balance
* **Cross-Browser Compatible** — Works on Chrome, Firefox, Edge, and other modern browsers
* **No Installation Required** — Just a simple bookmarklet, no Chrome Store or paid extensions needed

## Technology Stack

* **Backend**: Python 3.9+, FastAPI, Scikit-learn (TF-IDF vectorization)
* **Frontend**: JavaScript Bookmarklet with responsive overlay UI
* **Data Storage**: CSV file (10 sample problems, scalable to thousands)
* **ML Techniques**: TF-IDF Vectorization, Cosine Similarity, NLP preprocessing

## Installation

### Prerequisites

* Python 3.9 or higher
* pip package manager
* Any modern web browser (Chrome, Firefox, Edge)

### Backend Setup

1. **Clone or download this repository**

2. **Install Python dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Download NLTK stopwords** (if using stopword removal):
   ```bash
   python -c "import nltk; nltk.download('stopwords'); nltk.download('punkt')"
   ```

4. **Start the FastAPI server**:
   
   **Windows:**
   ```bash
   # Double-click start_backend.bat or run:
   start_backend.bat
   ```
   
   **Linux/Mac:**
   ```bash
   python start_backend.py
   ```
   
   **Or manually:**
   ```bash
   uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
   ```
   
   **Important:** The server MUST be running before using the bookmarklet!

5. The backend API will be available at `http://localhost:8000`

   Verify it's running by visiting: `http://localhost:8000/api/health`
   
   You should see:
   ```json
   {
     "status": "healthy",
     "ready": true,
     "matcher_initialized": true,
     "data_loaded": true
   }
   ```

### Bookmarklet Setup

1. **Open the `frontend/bookmarklet.txt` file** and copy the entire one-line JavaScript code (it starts with `javascript:`)

2. **Create a new bookmark in your browser**:

   **Chrome/Edge:**
   - Right-click the bookmarks bar → "Add page"
   - Name it "LeetCode AI"
   - Paste the code from `bookmarklet.txt` as the URL
   - Save

   **Firefox:**
   - Right-click the bookmarks toolbar → "New Bookmark"
   - Name it "LeetCode AI"
   - Paste the code from `bookmarklet.txt` in the Location field
   - Save

   **Alternative Method (Any Browser):**
   - Create a bookmark to any page
   - Edit the bookmark and replace the URL with the code from `bookmarklet.txt`

## Usage

1. **IMPORTANT: Start the backend server FIRST**:
   
   **Windows:** Double-click `start_backend.bat` or run it from command prompt
   
   **Linux/Mac:** Run `python start_backend.py`
   
   You should see:
   ```
   INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
   INFO:     Started reloader process
   INFO:     Started server process
   INFO:     Waiting for application startup.
   INFO:     Application startup complete.
   ```
   
   **Keep this terminal window open** - the server must be running for the bookmarklet to work!

2. **Open any LeetCode problem page** (e.g., `https://leetcode.com/problems/two-sum/`)

3. **Click the "LeetCode AI" bookmarklet** in your bookmarks bar

4. **The solution appears in a popup overlay** with:
   * Main question card showing title, difficulty badge, tags, and problem statement
   * Expandable accordions for each solution approach (pattern, explanation, steps, complexity, code)
   * Additional accordions for real-world use cases, edge cases, and example input/output

5. **Click accordion headers** to expand/collapse different sections

6. **Close the overlay** by:
   * Clicking the × button in the top-right
   * Clicking outside the modal (on the backdrop)
   * Pressing the ESC key

## API Endpoints

### Health Check
```
GET /api/health
```
Returns backend status and number of loaded problems.

**Response:**
```json
{
  "status": "healthy",
  "problems_loaded": 10,
  "matcher_initialized": true
}
```

### Match Question
```
POST /api/match-question
Content-Type: application/json

{
  "problem_text": "Given an array of integers..."
}
```
Matches problem text to question in dataset. Returns question ID and similarity score.

**Query Parameters:**
- `threshold` (optional): Similarity threshold override (default: 0.2)

**Response:**
```json
{
  "question_id": "1",
  "similarity_score": 0.85,
  "title": "Two Sum"
}
```

### Get Solution
```
POST /api/get-solution
Content-Type: application/json

{
  "problem_text": "Given an array of integers..."
}
```
Convenience endpoint that matches and returns full solution in one call.

**Query Parameters:**
- `threshold` (optional): Similarity threshold override (default: 0.2)

**Response:**
```json
{
  "question_id": "1",
  "title": "Two Sum",
  "difficulty": "Easy",
  "tags": ["Array", "Hash Table"],
  "problem_statement": "...",
  "approaches": [...],
  "real_world_usecases": [...],
  "edge_cases": [...],
  "example_input": "...",
  "example_output": "..."
}
```

### Get Solution by ID
```
GET /api/solution/{question_id}
```
Returns full problem data for a specific question ID.

**Response:** Same as `/api/get-solution`

### Get Approaches Only
```
GET /api/problem/{question_id}/approaches
```
Returns only the solution approaches for a specific problem.

**Response:**
```json
[
  {
    "name": "Hash Map",
    "pattern": "Hash Table",
    "explanation": "...",
    "steps": [...],
    "time_complexity": {
      "best": "O(1)",
      "average": "O(n)",
      "worst": "O(n)"
    },
    "space_complexity": "O(n)",
    "code": "..."
  }
]
```

## Dataset

The current dataset includes **10 sample problems**:

**Easy (3 problems):**
- Two Sum
- Valid Parentheses
- Best Time to Buy and Sell Stock

**Medium (4 problems):**
- Longest Substring Without Repeating Characters
- Container With Most Water
- 3Sum
- Group Anagrams

**Hard (3 problems):**
- Merge k Sorted Lists
- Trapping Rain Water
- N-Queens

Each problem includes:
- 2-3 solution approaches with detailed explanations
- Step-by-step algorithm breakdown
- Time and space complexity analysis (best, average, worst cases)
- Complete code implementation
- Real-world use cases
- Edge cases
- Example input/output

To add more problems, edit `data/leetcode_problems.csv` following the same structure.

## Configuration

Edit `backend/config.py` to customize:

* **Similarity Threshold**: Default is 0.2 (20%). Lower values = more matches, higher values = stricter matching
* **API Host/Port**: Default is `0.0.0.0:8000`
* **CORS Origins**: Default allows all origins (`*`) for development

For production, consider:
* Setting specific CORS origins
* Adding authentication
* Using a database instead of CSV
* Implementing caching (Redis, LRU cache)

## Troubleshooting

### Bookmarklet doesn't work

**Problem**: "Could not extract problem text"
- **Solution**: Make sure you're on a LeetCode problem page (not the list page). The bookmarklet tries multiple selectors but may not work if LeetCode changes their HTML structure.

**Problem**: "Could not connect to API"
- **Solution**: Ensure the backend server is running on `http://localhost:8000`. Check by visiting `http://localhost:8000/api/health` in your browser.

**Problem**: No matching problem found
- **Solution**: The problem may not be in the dataset. Check if the problem exists in `data/leetcode_problems.csv`. You can also try lowering the similarity threshold.

### Backend issues

**Problem**: ModuleNotFoundError
- **Solution**: Make sure all dependencies are installed: `pip install -r requirements.txt`

**Problem**: CSV file not found
- **Solution**: Ensure `data/leetcode_problems.csv` exists. The file path is relative to the project root.

**Problem**: NLTK download errors
- **Solution**: Run `python -c "import nltk; nltk.download('stopwords'); nltk.download('punkt')"`

### Performance issues

**Problem**: Slow matching
- **Solution**: The TF-IDF matrix is computed on startup. For large datasets, consider implementing caching or using a database with precomputed vectors.

## Development

### Project Structure

```
leet/
├── backend/
│   ├── main.py          # FastAPI application
│   ├── models.py        # Pydantic data models
│   ├── matcher.py      # TF-IDF text matching
│   ├── preprocessor.py  # NLP preprocessing
│   └── config.py        # Configuration settings
├── data/
│   └── leetcode_problems.csv  # Problem dataset
├── frontend/
│   ├── bookmarklet.js   # Source code (readable)
│   └── bookmarklet.txt  # Minified bookmarklet (one line)
├── requirements.txt     # Python dependencies
├── .gitignore
└── README.md
```

### Running in Development Mode

1. Start backend with auto-reload:
   ```bash
   uvicorn backend.main:app --reload
   ```

2. Make changes to bookmarklet:
   - Edit `frontend/bookmarklet.js`
   - Re-minify to update `frontend/bookmarklet.txt` if needed

3. View API documentation:
   - Visit `http://localhost:8000/docs` for interactive Swagger UI
   - Visit `http://localhost:8000/redoc` for ReDoc documentation

## Extending the Dataset

To add more problems:

1. Edit `data/leetcode_problems.csv`
2. Add a new row with the following columns:
   - `question_id`: Unique identifier
   - `title`: Problem title
   - `difficulty`: Easy, Medium, or Hard
   - `tags`: JSON array or comma-separated string
   - `problem_statement`: Full problem description
   - `approach_1_name`, `approach_1_pattern`, `approach_1_explanation`, etc.
   - `approach_2_*`, `approach_3_*`: (Optional) Additional approaches
   - `real_world_usecases`: JSON array or comma-separated string
   - `edge_cases`: JSON array or comma-separated string
   - `example_input`, `example_output`: Example values

3. Restart the backend server to reload the dataset

## Future Enhancements

Potential improvements:

* **Dynamic AI Generation**: Integrate with GPT/Claude to generate explanations on-the-fly
* **Database Backend**: Migrate from CSV to PostgreSQL/SQLite for scalability
* **User Preferences**: Save favorite approaches, custom similarity thresholds
* **Problem Statistics**: Track solve rates, popular approaches
* **Dark Mode**: Theme support for the overlay UI
* **Code Execution**: Run code snippets in the browser (with safety checks)
* **Problem Discussions**: Link to LeetCode discussion threads
* **Video Explanations**: Embed YouTube links to video solutions

## Ethical Considerations

This tool is designed as a **learning aid** to help developers understand problem-solving approaches. Users are encouraged to:

* Attempt problems independently before consulting solutions
* Study and understand the explanations rather than copy-pasting code
* Use the tool to learn patterns and techniques, not to cheat on interviews
* Respect LeetCode's terms of service

## License

This project is open source and available for educational purposes.

## Contributing

Contributions are welcome! Areas for contribution:

* Adding more problems to the dataset
* Improving text matching accuracy
* Enhancing the UI/UX
* Adding new features
* Fixing bugs

## Support

For issues or questions:
1. Check the Troubleshooting section
2. Review the API documentation at `/docs`
3. Open an issue on the repository

---

**Happy Coding! 🚀**

