
import joblib
import pandas as pd

MODEL_PATH = "ml/queue_wait_random_forest.pkl"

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
