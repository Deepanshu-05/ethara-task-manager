"""
AI Priority Engine - NLP-based task priority suggestion
Uses keyword analysis and heuristics to suggest task priority
"""
import re
from models.task import TaskPriority

CRITICAL_KEYWORDS = [
    "urgent", "critical", "asap", "immediately", "emergency", "blocker",
    "production down", "security", "breach", "crash", "data loss", "outage",
    "deadline today", "hotfix", "P0", "severity 1"
]

HIGH_KEYWORDS = [
    "important", "high priority", "soon", "breaking", "regression",
    "customer", "client", "revenue", "release", "launch", "deadline",
    "bug", "error", "failure", "performance", "blocked", "P1"
]

MEDIUM_KEYWORDS = [
    "feature", "improvement", "enhance", "update", "moderate",
    "next sprint", "planned", "scheduled", "review", "feedback", "P2"
]

LOW_KEYWORDS = [
    "nice to have", "minor", "low priority", "someday", "cleanup",
    "refactor", "documentation", "docs", "style", "cosmetic", "P3", "later"
]

def analyze_priority(title: str, description: str = "") -> TaskPriority:
    """
    Analyze task title and description to suggest priority using NLP keywords.
    Returns a TaskPriority enum value.
    """
    text = f"{title} {description or ''}".lower()
    text = re.sub(r'[^\w\s]', ' ', text)
    words = text.split()
    text_joined = " ".join(words)

    def score_keywords(keywords):
        score = 0
        for kw in keywords:
            if kw.lower() in text_joined:
                score += 1
        return score

    critical_score = score_keywords(CRITICAL_KEYWORDS)
    high_score = score_keywords(HIGH_KEYWORDS)
    medium_score = score_keywords(MEDIUM_KEYWORDS)
    low_score = score_keywords(LOW_KEYWORDS)

    scores = {
        TaskPriority.critical: critical_score * 4,
        TaskPriority.high: high_score * 3,
        TaskPriority.medium: medium_score * 2,
        TaskPriority.low: low_score * 1,
    }

    # Length heuristic - longer descriptions often mean more complex/important tasks
    desc_length = len(description or "")
    if desc_length > 200:
        scores[TaskPriority.high] += 1
    elif desc_length > 100:
        scores[TaskPriority.medium] += 1

    # Default to medium if no keywords found
    if all(v == 0 for v in scores.values()):
        return TaskPriority.medium

    suggested = max(scores, key=scores.get)
    return suggested

def get_priority_explanation(title: str, description: str = "") -> dict:
    """Returns priority suggestion with explanation"""
    priority = analyze_priority(title, description)
    text = f"{title} {description or ''}".lower()

    matched_keywords = []
    all_keywords = {
        "critical": CRITICAL_KEYWORDS,
        "high": HIGH_KEYWORDS,
        "medium": MEDIUM_KEYWORDS,
        "low": LOW_KEYWORDS
    }
    for level, kws in all_keywords.items():
        for kw in kws:
            if kw in text:
                matched_keywords.append(kw)

    return {
        "suggested_priority": priority,
        "matched_keywords": matched_keywords[:5],
        "confidence": "high" if matched_keywords else "low",
        "explanation": f"Based on analysis of task content, suggested priority is '{priority}'" +
                       (f" (keywords: {', '.join(matched_keywords[:3])})" if matched_keywords else " (default based on content length)")
    }
