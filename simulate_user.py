import asyncio
import websockets
import json
import time
import random

async def simulate_user():
    uri = "ws://localhost:8000/ws/telemetry/simulated_user_99"
    while True:
        try:
            async with websockets.connect(uri) as websocket:
                print("Connected to telemetry. Sending mock keystrokes...")
                while True:
                    payload = {
                        "event": "keypress",
                        "key": random.choice("abcdefghijklmnopqrstuvwxyz "),
                        "timestamp": time.time(),
                        "flight_time": random.uniform(50, 150),
                        "dwell_time": random.uniform(20, 80),
                        "mock_attack": False
                    }
                    await websocket.send(json.dumps(payload))
                    response = await websocket.recv()
                    await asyncio.sleep(1.0)
        except Exception as e:
            print(f"Reconnecting... {e}")
            await asyncio.sleep(2)

if __name__ == "__main__":
    asyncio.run(simulate_user())
