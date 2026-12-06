# SmartQueue Predictor

An intelligent, full-stack queue management system that helps organizations manage customer queues, track service tokens, monitor counters, and estimate waiting times using machine learning.

Built with **FastAPI, React, TypeScript, PostgreSQL, and Scikit-learn**.

---

## Live Demo

- **Frontend:** https://smart-queue-predictor-frontend.onrender.com
- **Backend API:** https://smart-queue-predictor.onrender.com
- **API Documentation:** https://smart-queue-predictor.onrender.com/docs

---

## Overview

SmartQueue Predictor is designed to improve the customer queuing experience by reducing uncertainty around waiting times and helping staff manage service operations efficiently.

The system provides separate access for administrators, staff, and customers.

- Administrators can manage departments, service counters, and queue operations.
- Staff can process customer tokens and manage service workflows.
- Customers can register, log in, generate tokens, and track their queue status.
- The system uses a machine learning model to estimate customer waiting times based on queue conditions.

The application is deployed using Render, with PostgreSQL as its database.

## Key Features

- **User Authentication:** JWT-based authentication and secure password hashing using Argon2.
- **Role-Based Access Control:** Separate permissions for administrators, staff, and customers.
- **Customer Registration:** New customers can create accounts.
- **Password Reset:** Forgot-password functionality with email-based password reset.
- **Department Management:** Create and manage service departments.
- **Counter Management:** Manage service counters.
- **Token Generation:** Customers can generate tokens for available departments.
- **Queue Management:** Staff can call the next token and complete customer service.
- **Token History:** Customers can view their previous tokens.
- **Token Deletion:** Authorized staff and administrators can permanently delete completed tokens.
- **Wait-Time Prediction:** Estimate customer waiting times using a trained Random Forest model.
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
| Deployment | Render |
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

1. Users access the application through the frontend.
2. Users register or sign in using their credentials.
3. The backend validates credentials and issues a JWT access token.
4. Role-based permissions control access to protected operations.
5. Customers select a department and generate a service token.
6. The backend estimates the waiting time using queue information and the trained ML model.
7. Staff manage the queue by calling and completing tokens.
8. Queue information is made available to the frontend for monitoring.

## Machine Learning

The project uses a trained **Random Forest Regression** model to estimate customer waiting times.

The prediction service uses queue-related inputs such as:

- Number of customers waiting.
- Number of active service counters.
- Average historical service time.
- Peak-hour indicator.
- Day of the week.

The backend loads the trained model using Joblib and returns an estimated waiting time during token generation.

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
│       ├── App.css
│       └── config.ts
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

Example configuration:

```env
DATABASE_URL=postgresql+psycopg://<username>:<password>@localhost:5432/smart_queue_db
TEST_DATABASE_URL=postgresql+psycopg://<username>:<password>@localhost:5432/smart_queue_test_db

TESTING=false

SECRET_KEY=your_long_random_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

For email-based password reset, configure the SMTP settings required by the application:

```env
SMTP_EMAIL=your_email@gmail.com
SMTP_APP_PASSWORD=your_email_app_password
FRONTEND_URL=http://localhost:5173
```

Use an email provider's appropriate SMTP credentials. Never commit your `.env` file or expose passwords, app passwords, or secret keys.

Create two separate PostgreSQL databases:

- `smart_queue_db` — development database.
- `smart_queue_test_db` — automated testing database.

**Important:** Never use your development or production database for automated tests. The backend includes safeguards to prevent tests from running against an unintended database.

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

After testing, switch back to normal development mode:

```powershell
$env:TESTING = "false"
```

### Build the Frontend

From the `frontend` directory:

```powershell
npm.cmd run build
```

### Run Frontend Lint

From the `frontend` directory:

```powershell
npm.cmd run lint
```

### Latest Verification

The following checks have been successfully completed:

| Check | Result |
|---|---|
| Backend automated tests | 33 passed |
| TypeScript compilation | Passed |
| Vite production build | Passed |
| Admin authentication | Verified |
| Customer authentication | Verified |
| Password reset workflow | Verified |
| ML token wait-time prediction | Verified |
| GitHub deployment commit | Pushed successfully |
| Backend deployment | Live |
| Frontend deployment | Live |

## API Documentation

FastAPI provides interactive API documentation through Swagger UI.

Start the backend and visit:

`http://127.0.0.1:8000/docs`

Use the documentation to explore available API endpoints, inspect request schemas, and test API operations.

The deployed API documentation is also available at:

https://smart-queue-predictor.onrender.com/docs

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

## Deployment

The application is deployed using Render.

- **Frontend:** Render Static Site.
- **Backend:** Render Web Service.
- **Database:** PostgreSQL.

Production frontend environment variables:

```env
VITE_API_URL=https://smart-queue-predictor.onrender.com
VITE_WS_URL=wss://smart-queue-predictor.onrender.com/api/ws/queue
```

The frontend uses these variables to communicate with the deployed backend and WebSocket endpoint.

## Future Improvements

- Improve prediction accuracy using larger real-world queue datasets.
- Implement CI/CD automation for testing and deployment.
- Add advanced analytics and reporting.
- Improve mobile responsiveness and accessibility.
- Expand real-time customer notifications.
- Add more comprehensive ML model evaluation and monitoring.

## Author

**DARSHAN S AYYANAGOUDA**

GitHub: https://github.com/darshan165432

Project Repository: https://github.com/darshan165432/Smart-Queue-Predictor

## License

This project is developed for educational and portfolio purposes.