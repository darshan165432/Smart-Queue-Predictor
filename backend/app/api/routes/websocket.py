from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.websocket.manager import manager

router = APIRouter(
    prefix="/api",
    tags=["WebSocket"]
)


@router.websocket("/ws/queue")
async def queue_websocket(websocket: WebSocket):
    print("WebSocket connection request received")

    await manager.connect(websocket)

    print("WebSocket connected successfully")

    try:
        while True:
            await websocket.receive_text()

    except WebSocketDisconnect:
        manager.disconnect(websocket)
        print("WebSocket disconnected")