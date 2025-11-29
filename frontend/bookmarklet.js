/**
 * LeetCode AI Assistant Bookmarklet
 * Extracts problem text from LeetCode page and displays solution in overlay
 */

(function() {
    'use strict';
    
    try {
        // Configuration
        const API_BASE_URL = 'http://localhost:8000';
        const API_ENDPOINT = '/api/get-solution';
        
        // Check if overlay already exists
        if (document.getElementById('leetcode-ai-overlay')) {
            document.getElementById('leetcode-ai-overlay').remove();
            return;
        }
        
        // Quick debug - check if we're on LeetCode
        if (!window.location.href.includes('leetcode.com')) {
            alert('Please navigate to a LeetCode problem page first!\nExample: https://leetcode.com/problems/two-sum/');
            return;
        }
    
    /**
     * Extract problem text from LeetCode page using multiple selectors
     */
    function extractProblemText() {
        let titleText = '';
        let contentText = '';
        
        // Strategy 1: Try LeetCode-specific data attributes and classes
        // LeetCode uses dynamic CSS classes, so we need flexible selectors
        const titleSelectors = [
            // Data attributes (most reliable)
            '[data-cy="question-title"]',
            // Common LeetCode title patterns
            'a[href*="/problems/"][class*="title"]',
            'div[class*="title"] > a[href*="/problems/"]',
            'h3 a[href*="/problems/"]',
            'h2 a[href*="/problems/"]',
            // Headings that contain problem titles
            'h3[class*="title"]',
            'h2[class*="title"]',
            'h1[class*="title"]',
            'h3',
            'h2',
            'h1',
            // Generic patterns
            '[class*="question-title"]',
            '[class*="title__"]'
        ];
        
        const contentSelectors = [
            // Data attributes
            '[data-cy="question-content"]',
            // LeetCode content area patterns
            'div[class*="question-content"]',
            'div[class*="content__"]',
            'div[class*="description"]',
            'div[class*="problem-description"]',
            'div[class*="description__"]',
            // Main content areas
            'main div[class*="content"]',
            '[role="main"] div[class*="content"]',
            'div[class*="problem"]'
        ];
        
        // Try title selectors - look for problem links or headings
        for (const selector of titleSelectors) {
            try {
                const elements = document.querySelectorAll(selector);
                for (const el of elements) {
                    let text = el.textContent.trim();
                    
                    // If it's a link, get the text or extract from href
                    if (el.tagName === 'A' && el.href) {
                        const hrefMatch = el.href.match(/\/problems\/([^\/\?]+)/);
                        if (hrefMatch) {
                            const slug = hrefMatch[1];
                            text = slug.split('-').map(word => 
                                word.charAt(0).toUpperCase() + word.slice(1)
                            ).join(' ');
                        }
                    }
                    
                    // Filter out navigation/UI elements
                    if (text && text.length > 3 && text.length < 150 && 
                        !text.includes('Sign in') && !text.includes('LeetCode') &&
                        !text.includes('Premium') && !text.includes('Subscribe') &&
                        !text.includes('Explore') && !text.includes('Problems') &&
                        !text.match(/^\d+$/)) { // Not just a number
                        
                        // Check if it looks like a problem title
                        if (text.match(/^[A-Z][a-z]+(\s+[A-Z][a-z]+)*$/) || // Title case words
                            text.includes('.') || // Contains period (e.g., "1. Two Sum")
                            /^\d+\./.test(text)) { // Starts with number and period
                            titleText = text.replace(/^\d+\.\s*/, '').trim();
                            if (titleText) break;
                        }
                    }
                }
                if (titleText) break;
            } catch (e) {
                // Skip invalid selectors
                continue;
            }
        }
        
        // Try content selectors
        for (const selector of contentSelectors) {
            try {
                const elements = document.querySelectorAll(selector);
                for (const el of elements) {
                    // Skip if element is too small or contains navigation
                    const style = window.getComputedStyle(el);
                    if (style.display === 'none' || style.visibility === 'hidden') continue;
                    
                    const text = el.textContent.trim();
                    // Problem descriptions are usually at least 100 characters
                    if (text && text.length > 100 && 
                        !text.includes('Subscribe') && !text.includes('Premium') &&
                        !text.includes('Sign in') && !text.includes('LeetCode') &&
                        !text.includes('Explore') && 
                        // Should contain problem-like keywords
                        (text.includes('Given') || text.includes('return') || 
                         text.includes('array') || text.includes('string') ||
                         text.includes('integer') || text.includes('You'))) {
                        contentText = text;
                        break;
                    }
                }
                if (contentText) break;
            } catch (e) {
                continue;
            }
        }
        
        // Strategy 2: Look for main content area and title nearby
        if (!titleText || !contentText) {
            const mainContent = document.querySelector('main') || 
                              document.querySelector('[role="main"]') ||
                              document.querySelector('div[class*="container"]');
            
            if (mainContent) {
                // Find title in main content
                const headings = mainContent.querySelectorAll('h1, h2, h3, h4');
                for (const h of headings) {
                    const text = h.textContent.trim();
                    if (text && text.length > 3 && text.length < 150 &&
                        !titleText) {
                        titleText = text.replace(/^\d+\.\s*/, '');
                    }
                }
                
                // Get main content text (exclude navigation, buttons, etc.)
                if (!contentText) {
                    const paragraphs = mainContent.querySelectorAll('p');
                    const contentParts = [];
                    for (const p of paragraphs) {
                        const text = p.textContent.trim();
                        if (text && text.length > 20 && 
                            !text.includes('Subscribe') && 
                            !text.includes('Sign in')) {
                            contentParts.push(text);
                        }
                    }
                    if (contentParts.length > 0) {
                        contentText = contentParts.join('\n\n');
                    } else {
                        // Fallback: get all text from main content
                        const allText = mainContent.textContent.trim();
                        if (allText && allText.length > 100) {
                            contentText = allText;
                        }
                    }
                }
            }
        }
        
        // Strategy 3: Extract from URL if on LeetCode problem page
        if (!titleText) {
            const url = window.location.href;
            const match = url.match(/leetcode\.com\/problems\/([^\/]+)/);
            if (match) {
                // Convert slug to title (e.g., "two-sum" -> "Two Sum")
                const slug = match[1];
                titleText = slug.split('-').map(word => 
                    word.charAt(0).toUpperCase() + word.slice(1)
                ).join(' ');
            }
        }
        
        // Strategy 4: Look for paragraph elements in main content
        if (!contentText) {
            const allParagraphs = document.querySelectorAll('p');
            const contentParts = [];
            for (const p of allParagraphs) {
                const text = p.textContent.trim();
                const style = window.getComputedStyle(p);
                // Skip hidden paragraphs
                if (style.display === 'none' || style.visibility === 'hidden') continue;
                
                if (text && text.length > 30 && 
                    !text.includes('Subscribe') && !text.includes('Premium') &&
                    (text.includes('Given') || text.includes('You') || 
                     text.includes('return') || text.includes('Example'))) {
                    contentParts.push(text);
                }
            }
            if (contentParts.length > 0) {
                contentText = contentParts.join('\n\n');
            }
        }
        
        // Strategy 5: Aggressive fallback - find any large text block in main area
        if (!contentText) {
            const mainArea = document.querySelector('main') || 
                           document.querySelector('[role="main"]') ||
                           document.querySelector('div[class*="container"]');
            
            if (mainArea) {
                const allDivs = mainArea.querySelectorAll('div');
                for (const div of allDivs) {
                    const style = window.getComputedStyle(div);
                    if (style.display === 'none' || style.visibility === 'hidden') continue;
                    
                    const text = div.textContent.trim();
                    // Look for a div with substantial text content (likely problem description)
                    if (text && text.length > 200 && text.length < 5000 &&
                        !text.includes('Subscribe') && !text.includes('Premium') &&
                        text.includes('Given') && (text.includes('array') || text.includes('string') || 
                        text.includes('integer') || text.includes('return'))) {
                        // This looks like a problem description
                        contentText = text;
                        break;
                    }
                }
            }
        }
        
        // Combine title and content
        const problemText = titleText && contentText 
            ? `${titleText}\n\n${contentText}`.trim()
            : (contentText || titleText || '').trim();
        
        if (!problemText || problemText.length < 20) {
            const errorDetails = [];
            if (!titleText) errorDetails.push('title');
            if (!contentText) errorDetails.push('description');
            throw new Error(
                `Could not extract problem ${errorDetails.join(' and ')}. ` +
                `Please make sure you're on a LeetCode problem page (e.g., leetcode.com/problems/two-sum/). ` +
                `Current URL: ${window.location.href}`
            );
        }
        
        return problemText;
    }
    
    /**
     * Call API to get solution with timeout
     */
    async function callAPI(problemText) {
        // Create AbortController for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
        
        try {
            const response = await fetch(`${API_BASE_URL}${API_ENDPOINT}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    problem_text: problemText
                }),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
                throw new Error(errorData.message || errorData.error || `HTTP ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            clearTimeout(timeoutId);
            
            if (error.name === 'AbortError') {
                throw new Error('Request timeout. Backend server may be slow or not responding. Please check if the server is running on ' + API_BASE_URL);
            }
            
            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                throw new Error('Could not connect to API. Make sure the backend server is running on ' + API_BASE_URL + '. Run: uvicorn backend.main:app --reload');
            }
            throw error;
        }
    }
    
    /**
     * Format code block with syntax highlighting
     */
    function formatCode(code) {
        return code
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
    
    /**
     * Get difficulty color
     */
    function getDifficultyColor(difficulty) {
        const colors = {
            'Easy': '#28a745',
            'Medium': '#ffc107',
            'Hard': '#dc3545'
        };
        return colors[difficulty] || '#6c757d';
    }
    
    /**
     * Create accordion item HTML
     */
    function createAccordionItem(id, header, content, isOpen = false) {
        return `
            <div class="accordion-item">
                <div class="accordion-header" data-accordion-id="${id}">
                    <span class="accordion-title">${header}</span>
                    <span class="accordion-icon">${isOpen ? '▼' : '▶'}</span>
                </div>
                <div class="accordion-content" style="display: ${isOpen ? 'block' : 'none'};">
                    ${content}
                </div>
            </div>
        `;
    }
    
    /**
     * Display solution in overlay
     */
    function displaySolution(data) {
        const overlay = document.createElement('div');
        overlay.id = 'leetcode-ai-overlay';
        overlay.innerHTML = `
            <style>
                #leetcode-ai-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0, 0, 0, 0.7);
                    z-index: 10000;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    padding: 20px;
                    box-sizing: border-box;
                    overflow-y: auto;
                }
                .leetcode-ai-modal {
                    background: white;
                    border-radius: 8px;
                    max-width: 900px;
                    width: 100%;
                    max-height: 90vh;
                    overflow-y: auto;
                    box-shadow: 0 10px 40px rgba(0,0,0,0.3);
                    position: relative;
                }
                .leetcode-ai-header {
                    padding: 20px;
                    border-bottom: 1px solid #e0e0e0;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    position: sticky;
                    top: 0;
                    background: white;
                    z-index: 10;
                }
                .leetcode-ai-title {
                    font-size: 24px;
                    font-weight: bold;
                    margin: 0;
                    color: #333;
                }
                .close-btn {
                    background: none;
                    border: none;
                    font-size: 28px;
                    cursor: pointer;
                    color: #666;
                    padding: 0;
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 4px;
                    transition: background 0.2s;
                }
                .close-btn:hover {
                    background: #f0f0f0;
                }
                .leetcode-ai-body {
                    padding: 20px;
                }
                .question-card {
                    background: #f8f9fa;
                    border-radius: 8px;
                    padding: 20px;
                    margin-bottom: 20px;
                }
                .question-meta {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                    margin-bottom: 15px;
                    align-items: center;
                }
                .difficulty-badge {
                    padding: 4px 12px;
                    border-radius: 12px;
                    font-size: 14px;
                    font-weight: 600;
                    color: white;
                }
                .tag-chip {
                    padding: 4px 10px;
                    background: #e9ecef;
                    border-radius: 12px;
                    font-size: 12px;
                    color: #495057;
                }
                .problem-statement {
                    margin-top: 15px;
                    line-height: 1.6;
                    color: #333;
                }
                .accordion-container {
                    margin-top: 20px;
                }
                .accordion-item {
                    border: 1px solid #e0e0e0;
                    border-radius: 6px;
                    margin-bottom: 10px;
                    overflow: hidden;
                }
                .accordion-header {
                    padding: 15px;
                    background: #f8f9fa;
                    cursor: pointer;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    transition: background 0.2s;
                }
                .accordion-header:hover {
                    background: #e9ecef;
                }
                .accordion-title {
                    font-weight: 600;
                    color: #333;
                    flex: 1;
                }
                .accordion-icon {
                    color: #666;
                    font-size: 12px;
                }
                .accordion-content {
                    padding: 15px;
                    background: white;
                    border-top: 1px solid #e0e0e0;
                }
                .approach-section {
                    margin-bottom: 15px;
                }
                .approach-section:last-child {
                    margin-bottom: 0;
                }
                .approach-label {
                    font-weight: 600;
                    color: #495057;
                    margin-bottom: 8px;
                    display: block;
                }
                .approach-value {
                    color: #333;
                    line-height: 1.6;
                    margin-bottom: 15px;
                }
                .steps-list {
                    list-style: decimal;
                    padding-left: 20px;
                    margin: 10px 0;
                }
                .steps-list li {
                    margin-bottom: 8px;
                    line-height: 1.5;
                }
                .complexity-info {
                    background: #f8f9fa;
                    padding: 10px;
                    border-radius: 4px;
                    margin: 10px 0;
                    font-size: 14px;
                }
                .complexity-info span {
                    margin-right: 15px;
                }
                .code-block {
                    background: #282c34;
                    color: #abb2bf;
                    padding: 15px;
                    border-radius: 6px;
                    overflow-x: auto;
                    font-family: 'Courier New', monospace;
                    font-size: 14px;
                    line-height: 1.5;
                    margin: 10px 0;
                }
                .code-block pre {
                    margin: 0;
                    white-space: pre-wrap;
                    word-wrap: break-word;
                }
                .pattern-badge {
                    display: inline-block;
                    padding: 2px 8px;
                    background: #007bff;
                    color: white;
                    border-radius: 10px;
                    font-size: 11px;
                    font-weight: 500;
                    margin-left: 8px;
                }
                .use-case-list, .edge-case-list {
                    list-style: disc;
                    padding-left: 20px;
                    margin: 10px 0;
                }
                .use-case-list li, .edge-case-list li {
                    margin-bottom: 6px;
                    line-height: 1.5;
                }
                .example-box {
                    background: #f8f9fa;
                    padding: 12px;
                    border-radius: 4px;
                    margin: 8px 0;
                    font-family: 'Courier New', monospace;
                    font-size: 13px;
                }
                @media (max-width: 768px) {
                    .leetcode-ai-modal {
                        max-width: 100%;
                        max-height: 100vh;
                        border-radius: 0;
                    }
                    .leetcode-ai-header {
                        padding: 15px;
                    }
                    .leetcode-ai-title {
                        font-size: 20px;
                    }
                    .leetcode-ai-body {
                        padding: 15px;
                    }
                }
            </style>
            <div class="leetcode-ai-modal">
                <div class="leetcode-ai-header">
                    <h2 class="leetcode-ai-title">LeetCode AI Assistant</h2>
                    <button class="close-btn" aria-label="Close">×</button>
                </div>
                <div class="leetcode-ai-body">
                    <div class="question-card">
                        <div class="question-meta">
                            <span class="difficulty-badge" style="background: ${getDifficultyColor(data.difficulty)};">
                                ${data.difficulty}
                            </span>
                            ${data.tags.map(tag => `<span class="tag-chip">${tag}</span>`).join('')}
                        </div>
                        <div class="problem-statement">
                            <strong>Problem Statement:</strong><br>
                            ${data.problem_statement.replace(/\n/g, '<br>')}
                        </div>
                    </div>
                    
                    <div class="accordion-container">
                        ${data.approaches.map((approach, idx) => {
                            const stepsHtml = approach.steps && approach.steps.length > 0
                                ? `<div class="approach-section">
                                    <span class="approach-label">Steps:</span>
                                    <ol class="steps-list">
                                        ${approach.steps.map(step => `<li>${step}</li>`).join('')}
                                    </ol>
                                  </div>`
                                : '';
                            
                            const complexityHtml = `
                                <div class="complexity-info">
                                    <span><strong>Time Complexity:</strong> Best: ${approach.time_complexity.best || 'N/A'}, 
                                    Average: ${approach.time_complexity.average || 'N/A'}, 
                                    Worst: ${approach.time_complexity.worst || 'N/A'}</span>
                                    <span><strong>Space Complexity:</strong> ${approach.space_complexity || 'N/A'}</span>
                                </div>
                            `;
                            
                            return createAccordionItem(
                                `approach-${idx}`,
                                `${approach.name}<span class="pattern-badge">${approach.pattern}</span>`,
                                `
                                    <div class="approach-section">
                                        <span class="approach-label">Explanation:</span>
                                        <div class="approach-value">${approach.explanation}</div>
                                    </div>
                                    ${stepsHtml}
                                    ${complexityHtml}
                                    <div class="approach-section">
                                        <span class="approach-label">Code:</span>
                                        <div class="code-block">
                                            <pre>${formatCode(approach.code)}</pre>
                                        </div>
                                    </div>
                                `,
                                idx === 0
                            );
                        }).join('')}
                        
                        ${data.real_world_usecases && data.real_world_usecases.length > 0
                            ? createAccordionItem(
                                'usecases',
                                'Real-World Use Cases',
                                `<ul class="use-case-list">
                                    ${data.real_world_usecases.map(usecase => `<li>${usecase}</li>`).join('')}
                                </ul>`
                              )
                            : ''}
                        
                        ${data.edge_cases && data.edge_cases.length > 0
                            ? createAccordionItem(
                                'edgecases',
                                'Edge Cases',
                                `<ul class="edge-case-list">
                                    ${data.edge_cases.map(edge => `<li>${edge}</li>`).join('')}
                                </ul>`
                              )
                            : ''}
                        
                        ${data.example_input || data.example_output
                            ? createAccordionItem(
                                'examples',
                                'Examples',
                                `
                                    ${data.example_input ? `
                                        <div class="approach-section">
                                            <span class="approach-label">Input:</span>
                                            <div class="example-box">${data.example_input}</div>
                                        </div>
                                    ` : ''}
                                    ${data.example_output ? `
                                        <div class="approach-section">
                                            <span class="approach-label">Output:</span>
                                            <div class="example-box">${data.example_output}</div>
                                        </div>
                                    ` : ''}
                                `
                              )
                            : ''}
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(overlay);
        
        // Add event listeners
        const closeBtn = overlay.querySelector('.close-btn');
        closeBtn.addEventListener('click', () => {
            overlay.remove();
        });
        
        // Close on backdrop click
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.remove();
            }
        });
        
        // Close on ESC key
        const escHandler = (e) => {
            if (e.key === 'Escape') {
                overlay.remove();
                document.removeEventListener('keydown', escHandler);
            }
        };
        document.addEventListener('keydown', escHandler);
        
        // Accordion toggle functionality
        const accordionHeaders = overlay.querySelectorAll('.accordion-header');
        accordionHeaders.forEach(header => {
            header.addEventListener('click', () => {
                const content = header.nextElementSibling;
                const icon = header.querySelector('.accordion-icon');
                const isOpen = content.style.display === 'block';
                
                content.style.display = isOpen ? 'none' : 'block';
                icon.textContent = isOpen ? '▶' : '▼';
            });
        });
    }
    
    /**
     * Show loading state
     */
    function showLoading() {
        const overlay = document.createElement('div');
        overlay.id = 'leetcode-ai-overlay';
        overlay.innerHTML = `
            <style>
                #leetcode-ai-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0, 0, 0, 0.7);
                    z-index: 10000;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                }
                .loading-spinner {
                    background: white;
                    padding: 30px;
                    border-radius: 8px;
                    text-align: center;
                }
                .spinner {
                    border: 4px solid #f3f3f3;
                    border-top: 4px solid #007bff;
                    border-radius: 50%;
                    width: 40px;
                    height: 40px;
                    animation: spin 1s linear infinite;
                    margin: 0 auto 15px;
                }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            </style>
            <div class="loading-spinner">
                <div class="spinner"></div>
                <div>Loading solution...</div>
            </div>
        `;
        document.body.appendChild(overlay);
        return overlay;
    }
    
    /**
     * Show error message
     */
    function showError(message) {
        const overlay = document.createElement('div');
        overlay.id = 'leetcode-ai-overlay';
        overlay.innerHTML = `
            <style>
                #leetcode-ai-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0, 0, 0, 0.7);
                    z-index: 10000;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    padding: 20px;
                    box-sizing: border-box;
                }
                .error-modal {
                    background: white;
                    border-radius: 8px;
                    max-width: 500px;
                    width: 100%;
                    padding: 30px;
                    text-align: center;
                }
                .error-icon {
                    font-size: 48px;
                    color: #dc3545;
                    margin-bottom: 15px;
                }
                .error-title {
                    font-size: 20px;
                    font-weight: bold;
                    color: #333;
                    margin-bottom: 10px;
                }
                .error-message {
                    color: #666;
                    line-height: 1.6;
                    margin-bottom: 20px;
                }
                .close-btn {
                    background: #007bff;
                    color: white;
                    border: none;
                    padding: 10px 20px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 14px;
                }
                .close-btn:hover {
                    background: #0056b3;
                }
            </style>
            <div class="error-modal">
                <div class="error-icon">⚠</div>
                <div class="error-title">Error</div>
                <div class="error-message">${message}</div>
                <button class="close-btn" onclick="this.closest('#leetcode-ai-overlay').remove()">Close</button>
            </div>
        `;
        document.body.appendChild(overlay);
    }
    
    /**
     * Main execution
     */
    async function main() {
        try {
            // Show loading
            const loadingOverlay = showLoading();
            
            // Extract problem text
            const problemText = extractProblemText();
            
            // Call API
            const solution = await callAPI(problemText);
            
            // Remove loading
            loadingOverlay.remove();
            
            // Display solution
            displaySolution(solution);
        } catch (error) {
            // Remove loading if exists
            const existingOverlay = document.getElementById('leetcode-ai-overlay');
            if (existingOverlay) {
                existingOverlay.remove();
            }
            
            // Show error
            showError(error.message || 'An unexpected error occurred');
        }
    }
    
    // Execute
    main();
    } catch (error) {
        // Catch any errors and show alert
        console.error('LeetCode AI Assistant Error:', error);
        alert('Error: ' + (error.message || 'Unknown error occurred. Check browser console (F12) for details.'));
    }
})();

