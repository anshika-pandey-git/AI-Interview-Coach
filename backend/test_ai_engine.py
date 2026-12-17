
from app.core.ai import (
    generate_interview_questions,
    evaluate_answer
)

import json

print("\n===== QUESTION GENERATION TEST =====")

questions = generate_interview_questions(
    topic="Python",
    difficulty="medium",
    number_of_questions=5
)

for i, question in enumerate(questions, 1):
    print(f"{i}. {question}")

print("\n===== ANSWER EVALUATION TEST =====")

result = evaluate_answer(
    question="What is the difference between a list and a tuple?",
    answer=(
        "A list is mutable, whereas a tuple is immutable. "
        "For example, we can append elements to a list "
        "but cannot modify the elements of a tuple directly."
    )
)

print(json.dumps(result, indent=4))

print("\n===== ALL TESTS COMPLETED =====")
