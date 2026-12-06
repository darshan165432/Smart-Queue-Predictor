# Smart Queue Predictor

A full-stack intelligent queue management system that manages customer queues, tracks tokens in real time, and predicts estimated waiting times using machine learning.

## Overview

Smart Queue Predictor combines a FastAPI backend, React frontend, PostgreSQL database, and machine learning to support queue management and real-time monitoring.

## Key Features

- JWT-based user authentication
- Role-based access control
- Department and service counter management
- Customer token generation and tracking
- Queue management
- Real-time updates using WebSockets
- Machine learning-based waiting-time prediction
- Dashboard with queue statistics and reports
- Automated backend tests

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Python, FastAPI |
| Database | PostgreSQL, SQLAlchemy |
| Authentication | JWT, Argon2 |
| Machine Learning | Pandas, Scikit-learn, Joblib |
| Real-time Communication | WebSockets |
| Testing | Pytest, HTTPX |
| Charts | Recharts |

## Prerequisites

- Python
- Node.js and npm
- PostgreSQL
- Git

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/darshan165432/Smart-Queue-Predictor.git
cd Smart-Queue-Predictor
```

### 2. Backend Setup

Open PowerShell in the project directory:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

The virtual environment can be used directly without activation.

### 3. Environment Configuration

Create your local environment file:

```powershell
Copy-Item .env.example .env
```

Update `.env` with your PostgreSQL username, password, and a strong secret key.

Required environment variables:

```env
DATABASE_URL=postgresql+psycopg://<username>:<password>@localhost:5432/smart_queue_db
TEST_DATABASE_URL=postgresql+psycopg://<username>:<password>@localhost:5432/smart_queue_test_db
TESTING=false
SECRET_KEY=your_long_random_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

Create two separate PostgreSQL databases:

- `smart_queue_db`
- `smart_queue_test_db`

Never use the development database for automated tests.

### 4. Start the Backend

From the backend directory:

```powershell
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Backend URL: http://127.0.0.1:8000

Interactive API documentation: http://127.0.0.1:8000/docs

### 5. Create an Administrator Account

After configuring the database, run:

```powershell
.\venv\Scripts\python.exe create_admin.py
```

Follow the prompts to create an administrator account.

### 6. Frontend Setup

Open a separate terminal in the project directory:

```powershell
cd frontend
npm install
npm run dev
```

Frontend URL: http://localhost:5173

### 7. Run Backend Tests

From the backend directory:

```powershell
$env:TESTING = "true"
.\venv\Scripts\python.exe -m pytest -v
```

Tests use the dedicated `smart_queue_test_db` database.

**Important:** Never configure the test database to point to your development or production database. The project includes safeguards to prevent tests from running against an unintended database.

## Project Structure

```text
Smart-Queue-Predictor/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── websocket/
│   │   └── main.py
│   ├── ml/
│   │   ├── generate_dataset.py
│   │   ├── train_model.py
│   │   ├── train_random_forest.py
│   │   ├── queue_wait_random_forest.pkl
│   │   └── queue_training_data.csv
│   ├── tests/
│   ├── create_admin.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   └── src/
│       ├── assets/
│       └── pages/
├── .gitignore
└── README.md
```

## API Documentation

Once the backend is running, open:

http://127.0.0.1:8000/docs

## Screenshots

Add screenshots of the following pages to showcase the application:

- Dashboard
- Queue Management
- Departments
- Counters
- Reports

## Future Improvements

- Improve prediction accuracy using additional real-world queue data
- Add advanced analytics and reporting
- Improve frontend responsiveness
- Add deployment and CI/CD automation

## Author

**DARSHAN S AYYANAGOUDA**

GitHub: https://github.com/darshan165432

## License

This project is intended for educational and portfolio purposes.
