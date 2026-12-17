
# AI Interview Coach

An AI-powered full-stack interview preparation platform designed to help candidates practice technical interviews, receive personalized feedback, track performance, and improve their technical skills.

## Key Features

- JWT-based user authentication and registration.
- AI-generated interview questions using Google Gemini.
- Easy, medium, and hard difficulty levels.
- Adaptive difficulty based on candidate performance.
- Resume-based personalized interviews.
- PDF resume extraction and skill detection.
- Voice-to-text answer input.
- AI-powered answer evaluation and scoring.
- Personalized feedback and model answers.
- Performance analytics dashboard.
- Detailed interview performance reports.
- Interview history with search, filtering, and deletion.
- Recovery of incomplete interview sessions.
- Personalized learning roadmap with progress tracking.
- Offline question generation and heuristic evaluation.
- Responsive user interface with protected routes.
- Lazy-loaded frontend pages.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite, CSS |
| Backend | Python, FastAPI, Uvicorn |
| Database | MongoDB, PyMongo |
| Artificial Intelligence | Google Gemini API |
| Authentication | JWT, PyJWT, bcrypt |
| Data Visualization | Recharts |
| Animations | Framer Motion |
| API Communication | Axios, REST APIs |
| PDF Processing | pypdf |
| Frontend Testing | Playwright |
| Backend Testing | Python, HTTPX |

## System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[FastAPI REST API]
    C --> D[JWT Authentication]
    C --> E[Interview Engine]
    C --> F[Resume Processing]
    E --> G[Google Gemini API]
    E --> H[Offline Question Bank]
    C --> I[MongoDB]
    E --> J[Evaluation and Reports]
    J --> K[Learning Roadmap]
```

## Interview Workflow

1. Register or log in.
2. Select an interview topic.
3. Choose difficulty and number of questions.
4. Optionally upload a resume.
5. Generate interview questions.
6. Submit typed or voice-transcribed answers.
7. Receive AI-generated feedback.
8. Adapt upcoming questions based on performance.
9. Complete the interview.
10. Review performance reports.
11. Follow a personalized learning roadmap.

## Supported Interview Topics

- Python
- Data Structures and Algorithms
- Database Management Systems
- JavaScript
- React
- FastAPI
- MongoDB
- Software Engineering

## Project Structure

```text
AI-Interview-Coach/
|-- backend/
|   |-- app/
|   |   |-- api/
|   |   |-- core/
|   |   |-- database/
|   |   |-- schemas/
|   |   |-- main.py
|   |-- requirements.txt
|   |-- .env.example
|   |-- test_security.py
|   |-- test_live_ai.py
|   |-- test_resume.py
|
|-- Frontend/
|   |-- src/
|   |   |-- components/
|   |   |-- context/
|   |   |-- layouts/
|   |   |-- pages/
|   |   |-- services/
|   |   |-- App.jsx
|   |-- package.json
|   |-- .env.example
|   |-- vite.config.js
|
|-- .gitignore
|-- README.md
```

## Local Installation

### Prerequisites

- Python
- Node.js and npm
- MongoDB Community Server or MongoDB Atlas
- Google Gemini API key for live AI functionality
- Git

### Backend Setup

Open a PowerShell terminal in the project directory.

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Configure the backend `.env` file.

```env
MONGO_URI=mongodb://localhost:27017
GEMINI_API_KEY=your_gemini_api_key
AI_PROVIDER=gemini
USE_MOCK_AI=false
GEMINI_MODEL=gemini-3.1-flash-lite
JWT_SECRET_KEY=your_secure_random_secret
```

Generate a secure JWT secret:

```powershell
python -c "import secrets; print(secrets.token_hex(32))"
```

Replace the JWT secret placeholder with the generated value.

Ensure MongoDB is running and use a Gemini model supported by your API account.

For offline practice, set `USE_MOCK_AI=true`.

Start the backend server:

```powershell
python -m uvicorn app.main:app
```

- Backend: http://127.0.0.1:8000
- API Documentation: http://127.0.0.1:8000/docs
- Health Check: http://127.0.0.1:8000/health

### Frontend Setup

Open another terminal in the project directory.

```powershell
cd Frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Frontend URL: http://localhost:5173

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /auth/register | Register user |
| POST | /auth/login | Authenticate user |
| GET | /auth/me | Retrieve user profile |
| POST | /interviews/ | Create interview |
| POST | /interviews/generate | Generate interview questions |
| GET | /interviews/ | Retrieve interviews |
| GET | /interviews/history | Retrieve interview history |
| GET | /interviews/analytics | Retrieve analytics |
| GET | /interviews/{id} | Retrieve interview details |
| PUT | /interviews/{id} | Update interview |
| POST | /interviews/{id}/answer | Submit answer |
| POST | /interviews/{id}/evaluate/{index} | Evaluate answer |
| POST | /interviews/{id}/result | Generate report |
| POST | /interviews/{id}/complete | Complete interview |
| POST | /interviews/resume/extract | Extract resume text |
| DELETE | /interviews/{id} | Delete interview |
| GET | /health | Backend health check |

## AI Evaluation Engine

The live AI evaluation engine assesses answers across four dimensions:

- Technical accuracy
- Relevance
- Completeness
- Communication

The evaluation includes:

- Overall score
- Detailed feedback
- Strengths
- Improvement areas
- Model answers

Offline heuristic feedback is distinguished from live AI evaluation and should not be treated as verified technical accuracy.

## Adaptive Difficulty

The system adjusts upcoming questions based on valid live AI evaluation scores.

| Score | Action |
|---|---|
| 8 or above | Increase difficulty |
| Below 5 | Decrease difficulty |
| 5 to below 8 | Maintain difficulty |

Difficulty remains within the easy-to-hard range.

## Resume-Based Interviews

Candidates can upload a text-based PDF resume or manually enter resume content.

The system extracts resume text, identifies relevant technical skills, and generates personalized interview questions.

Resume extraction supports:

- PDF files up to 5 MB.
- Documents containing up to 20 pages.
- Technical skill detection.
- File validation and error handling.

Resume text may be transmitted to the configured AI provider for question generation. Avoid uploading sensitive personal information.

## Offline Functionality

The application includes an offline question bank containing 240 technical questions across eight supported topics and three difficulty levels.

When live AI is unavailable, the application can provide offline questions and heuristic feedback.

Offline practice scores are separated from live AI performance metrics.

## Testing

Start the backend and frontend servers before running integration tests.

### Backend Tests

```powershell
cd backend
.\venv\Scripts\Activate.ps1
python test_security.py
python test_resume.py
python test_live_ai.py
```

Live AI tests require a valid Gemini API key and available API quota.

### Frontend Tests

```powershell
cd Frontend
npx playwright install chromium
node test-frontend.cjs
node test-voice.cjs
node test-roadmap.cjs
```

The automated tests cover:

- Authentication and authorization.
- Interview creation and recovery.
- AI evaluation.
- Resume processing.
- Voice recognition simulation.
- Learning roadmap progress.
- Input validation.
- Cross-user data protection.

Tests create synthetic user accounts and interview records. Use a dedicated development or testing database.

## Production Build

```powershell
cd Frontend
npm run build
npm run preview -- --port 4173 --strictPort
```

Local production preview: http://localhost:4173

With the backend and production preview running:

```powershell
node test-production.cjs
```

## Security Features

- Password hashing using bcrypt.
- JWT authentication with expiration.
- Protected frontend routes.
- User-specific interview authorization.
- Backend input validation.
- Resume file validation.
- Environment-based credential configuration.
- Dependency vulnerability auditing.
- Git exclusion rules for sensitive files.

Never commit real API keys, database credentials, JWT secrets, or `.env` files.

## Performance Optimization

- Route-based lazy loading.
- Separate frontend page bundles.
- Asynchronous API communication from the frontend.
- Production build verification.
- AI request timeouts and fallback handling.

## Current Limitations

- Voice recognition depends on browser support and microphone permissions.
- Physical microphone verification and additional voice edge-case tests remain pending.
- Live AI functionality depends on provider availability and API quota.
- Offline feedback is heuristic.
- Image-only scanned resumes require OCR, which is not implemented.
- Learning roadmap progress is stored locally in the browser.
- JWT tokens are stored in browser localStorage.
- Additional rate limiting and production security hardening are future improvements.
- The dashboard bundle retains a build-size warning.
- Populated production dashboard chart testing remains pending.

## Future Enhancements

- Cross-device roadmap synchronization.
- Advanced speech and communication analysis.
- Additional interview topics.
- Improved dashboard bundle optimization.
- Additional security hardening.
- Expanded automated test coverage.

## Project Objective

AI Interview Coach demonstrates practical full-stack software engineering through:

- REST API development.
- Frontend and backend integration.
- Database management.
- Authentication and authorization.
- Large Language Model integration.
- Adaptive application logic.
- Error handling and fault tolerance.
- Automated software testing.
- Performance optimization.

The project aims to make technical interview preparation more interactive, personalized, and accessible.

## AI Reliability and Deadline Protection

The AI engine implements additional reliability safeguards:

- A 20-second overall waiting deadline for each AI request.
- A bounded thread pool with two concurrent AI workers.
- Immediate offline fallback when both workers are occupied.
- Automatic fallback to a bank of 240 interview questions.
- Controlled SDK retries and resource cleanup.
- Separate identification of AI-generated and offline-generated content.

Real-network testing confirmed successful interview generation
using offline fallback in 20.09 seconds with HTTP 200.

## Additional Regression Tests

Backend:

- test_ai_deadline.py
- test_ai_saturation.py
- test_real_deadline.py

Frontend:

- test-voice-edge.cjs
- test-dashboard.cjs
- test-resume-frontend.cjs

The production dashboard was tested with completed interview
data, rendered charts, refresh persistence and browser runtime
error detection.

## Additional Known Limitations

- Physical microphone verification is pending due to a local
  microphone input issue. Automated speech recognition tests passed.
- Live Gemini connectivity may vary with network availability.
- Running network threads cannot be forcibly terminated by the
  deadline mechanism. Worker concurrency is bounded to two.
- Offline evaluation scores are practice estimates rather than
  verified technical accuracy assessments.
- Roadmap completion progress is stored locally in the browser.
- The frontend is currently intended for local execution.



## Additional Test Instructions

From the backend directory:

    python test_ai_deadline.py
    python test_ai_saturation.py
    python test_real_deadline.py

From the Frontend directory:

    node test-voice-edge.cjs
    node test-dashboard.cjs
    node test-resume-frontend.cjs

The dashboard test requires the production preview on port 4173.

The resume test requires a synthetic sample_resume.pdf in the backend directory.

Do not commit personal resumes or credentials.
