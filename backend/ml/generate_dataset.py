
import pandas as pd
import random

random.seed(42)

data = []

for _ in range(500):

    waiting_customers = random.randint(1, 30)
    active_counters = random.randint(1, 5)
    average_service_time = random.randint(5, 15)
    peak_hour = random.randint(0, 1)
    day_of_week = random.randint(1, 7)

    actual_wait_time = (
        waiting_customers * average_service_time
    ) / active_counters

    if peak_hour == 1:
        actual_wait_time *= 1.2

    actual_wait_time += random.uniform(-3, 3)

    actual_wait_time = max(0, round(actual_wait_time))

    data.append([
        waiting_customers,
        active_counters,
        average_service_time,
        peak_hour,
        day_of_week,
        actual_wait_time
    ])

df = pd.DataFrame(data, columns=[
    "waiting_customers",
    "active_counters",
    "average_service_time",
    "peak_hour",
    "day_of_week",
    "actual_wait_time"
])

df.to_csv(
    "ml/dataset/queue_training_data.csv",
    index=False
)

print("Dataset generated successfully!")
print("Total records:", len(df))
print(df.head())
