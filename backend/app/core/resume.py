
from io import BytesIO
from pypdf import PdfReader
from fastapi import HTTPException

MAX_FILE_SIZE = 5 * 1024 * 1024
MAX_PAGES = 20
MAX_TEXT_LENGTH = 20000


def extract_pdf_text(content: bytes) -> str:

    if not content:
        raise HTTPException(
            status_code=400,
            detail="The uploaded PDF is empty"
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="PDF must not exceed 5 MB"
        )

    if not content.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=415,
            detail="Invalid PDF file"
        )

    try:
        reader = PdfReader(BytesIO(content))

        if reader.is_encrypted:
            raise HTTPException(
                status_code=400,
                detail="Password-protected PDFs are not supported"
            )

        if len(reader.pages) > MAX_PAGES:
            raise HTTPException(
                status_code=400,
                detail="PDF must not exceed 20 pages"
            )

        extracted_pages = []

        for page in reader.pages:
            text = page.extract_text() or ""
            extracted_pages.append(text)

        resume_text = "\n".join(extracted_pages)

        resume_text = resume_text.replace("\x00", "").strip()

        if len(resume_text) < 30:
            raise HTTPException(
                status_code=422,
                detail=(
                    "Insufficient readable text. "
                    "Upload a text-based PDF or paste your resume."
                )
            )

        if len(resume_text) > MAX_TEXT_LENGTH:
            raise HTTPException(
                status_code=422,
                detail="Resume text exceeds 20000 characters"
            )

        return resume_text

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Unable to read the PDF. It may be damaged."
        )
