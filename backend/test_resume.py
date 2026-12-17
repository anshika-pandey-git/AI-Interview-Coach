
import json
import uuid
from io import BytesIO

import httpx
from reportlab.pdfgen import canvas
from pypdf import PdfReader, PdfWriter

BASE_URL = "http://127.0.0.1:8000"
passed = 0


def check(condition, message):
    global passed

    if not condition:
        raise AssertionError(message)

    passed += 1
    print(f"PASS: {message}")


def create_pdf(text=None, pages=1):
    buffer = BytesIO()
    pdf = canvas.Canvas(buffer)

    for _ in range(pages):
        if text:
            pdf.drawString(50, 750, text)

        pdf.showPage()

    pdf.save()
    return buffer.getvalue()


with httpx.Client(timeout=90) as client:

    email = f"resume_test_{uuid.uuid4().hex[:10]}@example.com"
    password = "InterviewTest@123"

    response = client.post(
        f"{BASE_URL}/auth/register",
        json={
            "name": "Resume Test User",
            "email": email,
            "password": password
        }
    )

    check(
        response.is_success,
        "Test account registration"
    )

    response = client.post(
        f"{BASE_URL}/auth/login",
        json={
            "email": email,
            "password": password
        }
    )

    response.raise_for_status()

    token = response.json()["access_token"]

    headers = {
        "Authorization": f"Bearer {token}"
    }

    check(bool(token), "Authentication")

    pdf_content = create_pdf(
        "Computer Science student skilled in Python, React, "
        "FastAPI, MongoDB and C++."
    )

    endpoint = f"{BASE_URL}/interviews/resume/extract"

    def upload(content, filename="resume.pdf", auth=True):
        return client.post(
            endpoint,
            headers=headers if auth else {},
            files={
                "file": (
                    filename,
                    content,
                    "application/pdf"
                )
            }
        )

    response = upload(pdf_content, auth=False)

    check(
        response.status_code == 401,
        "Unauthorized upload rejected"
    )

    response = upload(pdf_content)

    check(
        response.status_code == 200,
        "Valid PDF accepted"
    )

    data = response.json()

    check(
        "Python" in data["resume_text"],
        "PDF text extracted correctly"
    )

    expected_skills = {
        "Python",
        "React",
        "FastAPI",
        "MongoDB",
        "C++"
    }

    check(
        expected_skills.issubset(
            set(data["detected_skills"])
        ),
        "Technical skills detected correctly"
    )

    resume_text = data["resume_text"]

    response = upload(
        pdf_content,
        filename="resume.txt"
    )

    check(
        response.status_code == 415,
        "Unsupported file extension rejected"
    )

    response = upload(b"This is not a PDF")

    check(
        response.status_code == 415,
        "Fake PDF rejected"
    )

    response = upload(b"")

    check(
        response.status_code == 400,
        "Empty file rejected"
    )

    response = upload(create_pdf())

    check(
        response.status_code == 422,
        "PDF without readable text rejected"
    )

    response = upload(
        b"%PDF-1.7\n" + b"x" * (5 * 1024 * 1024)
    )

    check(
        response.status_code == 413,
        "Oversized PDF rejected"
    )

    response = upload(
        create_pdf("Python developer resume", pages=21)
    )

    check(
        response.status_code == 400,
        "PDF exceeding page limit rejected"
    )

    response = upload(b"%PDF-1.7\ncorrupted content")

    check(
        response.status_code == 422,
        "Corrupted PDF rejected"
    )

    reader = PdfReader(BytesIO(pdf_content))
    writer = PdfWriter()

    for pdf_page in reader.pages:
        writer.add_page(pdf_page)

    writer.encrypt("TestPassword123")

    encrypted = BytesIO()
    writer.write(encrypted)

    response = upload(encrypted.getvalue())

    check(
        response.status_code == 400,
        "Encrypted PDF rejected"
    )

    response = client.post(
        f"{BASE_URL}/interviews/generate",
        headers=headers,
        json={
            "title": "PDF Resume Interview Test",
            "topic": "Python",
            "difficulty": "medium",
            "number_of_questions": 5,
            "adaptive": True,
            "resume_text": resume_text
        }
    )

    check(
        response.status_code == 200,
        "Resume-based interview generated"
    )

    interview = response.json()

    check(
        len(interview["questions"]) == 5,
        "Correct number of questions generated"
    )

    check(
        expected_skills.issubset(
            set(interview["detected_skills"])
        ),
        "Resume skills used in interview generation"
    )

    interview_id = interview["interview_id"]

    response = client.get(
        f"{BASE_URL}/interviews/{interview_id}",
        headers=headers
    )

    check(
        response.status_code == 200,
        "Generated interview retrieved from database"
    )

    check(
        response.json()["resume_based"] is True,
        "Resume-based interview flag saved"
    )

print("\n================================")
print(f"ALL {passed} RESUME CHECKS PASSED")
print("================================")
