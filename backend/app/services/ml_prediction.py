
from pathlib import Path

import joblib
import pandas as pd

# Get the backend directory independently of the current working directory
BACKEND_DIR = Path(__file__).resolve().parents[2]

# Path to the trained Random Forest model
MODEL_PATH = BACKEND_DIR / "ml" / "queue_wait_random_forest.pkl"

# Load the trained ML model
model = joblib.load(MODEL_PATH)


def predict_queue_wait(
    waiting_customers: int,
    active_counters: int,
    average_service_time: float,
    peak_hour: int,
    day_of_week: int
):
    input_data = pd.DataFrame([{
        "waiting_customers": waiting_customers,
        "active_counters": active_counters,
        "average_service_time": average_service_time,
        "peak_hour": peak_hour,
        "day_of_week": day_of_week
    }])

    prediction = model.predict(input_data)

    return max(0, round(float(prediction[0])))
