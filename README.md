# Smart Queue Predictor

An intelligent, full-stack queue management system that helps organizations manage customer queues, track service tokens, monitor counters, and estimate waiting times using machine learning.

Built with **FastAPI, React, TypeScript, PostgreSQL, and Scikit-learn**.

---

## Overview

Smart Queue Predictor is designed to improve the customer queuing experience by reducing uncertainty around waiting times and helping staff manage service operations efficiently.

Administrators can manage departments and service counters, staff can process queues, and customers can generate and track their tokens.

The system uses a machine learning model to estimate customer waiting times based on queue conditions and historical service information.

## Key Features

- **Authentication:** JWT-based login and secure password hashing with Argon2.
- **Role-Based Access Control:** Separate permissions for administrators, staff, and customers.
- **Department Management:** Create and manage service departments.
- **Counter Management:** Manage service counters and their availability.
- **Token Generation:** Generate customer tokens and track their status.
- **Queue Management:** Call and complete tokens through the service workflow.
- **Wait-Time Prediction:** Estimate waiting times using a trained Random Forest model.
- **Real-Time Communication:** WebSocket support for queue updates.
- **Dashboard and Reports:** Monitor queue statistics and visualize operational data.
- **Automated Testing:** Backend API and authorization tests using Pytest.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Backend | Python, FastAPI |
| Database | PostgreSQL, SQLAlchemy |
| Authentication | JWT, Argon2 |
| Machine Learning | Scikit-learn, Pandas, Joblib |
| Real-Time Communication | WebSockets |
| Charts | Recharts |
| Testing | Pytest, HTTPX |
| Version Control | Git, GitHub |

## System Architecture

```mermaid
flowchart TD
    A[Customer / Staff / Admin] --> B[React + TypeScript Frontend]
    B --> C[FastAPI Backend]
    C --> D[JWT Authentication and Authorization]
    C --> E[PostgreSQL Database]
    C --> F[ML Prediction Service]
    F --> G[Random Forest Model]
    C --> H[WebSocket Communication]
    E --> C
    C --> B
```

### Application Workflow

1. Users sign in through the frontend.
2. The backend validates credentials and issues a JWT access token.
3. Role-based permissions control access to protected operations.
4. Customers generate tokens for available departments.
5. The backend calculates an estimated waiting time using queue information and the trained ML model.
6. Staff manage the queue by calling and completing tokens.
7. Queue information is available to the frontend for monitoring.

## Machine Learning

The project uses a trained **Random Forest Regression** model to estimate customer waiting times.

The prediction service uses queue-related inputs such as:

- Number of customers waiting.
- Number of active service counters.
- Average historical service time.
- Peak-hour indicator.
- Day of the week.

The backend loads the trained model using Joblib and returns an estimated waiting time when a customer generates a token.

The prediction is intended as an estimate, not a guaranteed service time. Accuracy can be improved with more representative real-world queue data.

## Project Structure

```text
Smart-Queue-Predictor/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── websocket/
│   │   └── main.py
│   │
│   ├── ml/
│   │   ├── generate_dataset.py
│   │   ├── train_model.py
│   │   ├── train_random_forest.py
│   │   ├── queue_wait_random_forest.pkl
│   │   └── queue_training_data.csv
│   │
│   ├── tests/
│   ├── create_admin.py
│   ├── reset_admin_password.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   └── src/
│       ├── auth/
│       ├── assets/
│       ├── pages/
│       ├── App.tsx
│       └── App.css
│
├── docs/
│   └── screenshots/
│       ├── dashboard.png
│       ├── departments.png
│       ├── counters.png
│       ├── queue-management.png
│       ├── tokens.png
│       └── reports.png
│
├── .gitignore
└── README.md
```

## Prerequisites

Install the following before setting up the project:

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

### 3. Configure Environment Variables

Create a local environment file:

```powershell
Copy-Item .env.example .env
```

Update `backend/.env` with your PostgreSQL credentials and a strong, randomly generated secret key.

Required variables:

```env
DATABASE_URL=postgresql+psycopg://<username>:<password>@localhost:5432/smart_queue_db
TEST_DATABASE_URL=postgresql+psycopg://<username>:<password>@localhost:5432/smart_queue_test_db
TESTING=false
SECRET_KEY=your_long_random_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

Create two separate PostgreSQL databases:

- `smart_queue_db` — development database.
- `smart_queue_test_db` — automated testing database.

**Important:** Never use your development or production database for automated tests. The backend includes safeguards to prevent tests from running against an unintended database.

Never commit your `.env` file or expose your secret key.

### 4. Start the Backend

From the `backend` directory:

```powershell
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Backend:

`http://127.0.0.1:8000`

Interactive API documentation:

`http://127.0.0.1:8000/docs`

### 5. Create an Administrator Account

From the `backend` directory:

```powershell
.\venv\Scripts\python.exe create_admin.py
```

Follow the prompts to create an administrator account.

### 6. Start the Frontend

Open a separate terminal in the project directory:

```powershell
cd frontend
npm install
npm run dev
```

Frontend:

`http://localhost:5173`

Keep both the backend and frontend terminals running while using the application.

## Testing and Quality Checks

### Run Backend Tests

From the `backend` directory:

```powershell
$env:TESTING = "true"
.\venv\Scripts\python.exe -m pytest -v
```

The test suite uses the dedicated `smart_queue_test_db` database.

### Run Frontend Lint

From the `frontend` directory:

```powershell
npm.cmd run lint
```

### Build the Frontend

```powershell
npm.cmd run build
```

### Latest Verification

The project has successfully passed the following checks in the development environment:

| Check | Result |
|---|---|
| Backend automated tests | 33 passed |
| Frontend ESLint | Passed |
| TypeScript compilation | Passed |
| Vite production build | Passed |
| Admin authentication | Verified |
| ML token wait-time prediction | Verified |

## API Documentation

FastAPI provides interactive API documentation through Swagger UI.

Start the backend and visit:

`http://127.0.0.1:8000/docs`

Use the documentation to explore available API endpoints, inspect request schemas, and test API operations.

## Screenshots

The following screenshots demonstrate the application's main features and workflows.

### 1. Dashboard

![Smart Queue Predictor Dashboard](docs/screenshots/dashboard.png)

### 2. Department Management

![Department Management](docs/screenshots/departments.png)

### 3. Counter Management

![Counter Management](docs/screenshots/counters.png)

### 4. Queue Management

![Queue Management](docs/screenshots/queue-management.png)

### 5. Token Management and ML Wait-Time Prediction

![Token Management and ML Wait-Time Prediction](docs/screenshots/tokens.png)

### 6. Reports and Analytics

![Reports and Analytics](docs/screenshots/reports.png)

## Future Improvements

- Improve prediction accuracy using real-world queue datasets.
- Deploy the application to cloud infrastructure.
- Add continuous integration and deployment pipelines.
- Improve responsive design for mobile devices.
- Add advanced analytics and reporting.
- Expand real-time notifications and customer-facing features.

## Author

**DARSHAN S AYYANAGOUDA**

GitHub: https://github.com/darshan165432

Project Repository: https://github.com/darshan165432/Smart-Queue-Predictor

## License

This project is developed for educational and portfolio purposes.