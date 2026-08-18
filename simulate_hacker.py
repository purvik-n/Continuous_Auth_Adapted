import asyncio
import websockets
import json
import time
import random

async def simulate_user():
    uri = "ws://localhost:8000/ws/telemetry/simulated_hacker_42"
    while True:
        try:
            async with websockets.connect(uri) as websocket:
                print("Connected to telemetry. Sending mock keystrokes...")
                for i in range(10):
                    payload = {
                        "event": "keypress",
                        "key": random.choice("abcdefghijklmnopqrstuvwxyz "),
                        "timestamp": time.time(),
                        "flight_time": random.uniform(50, 150),
                        "dwell_time": random.uniform(20, 80),
                        "mock_attack": False
                    }
                    await websocket.send(json.dumps(payload))
                    await websocket.recv()
                    await asyncio.sleep(1.0)
                
                print("Initiating hijack attack simulation...")
                for i in range(5):
                    payload = {
                        "event": "keypress",
                        "key": random.choice("1234567890"),
                        "timestamp": time.time(),
                        "flight_time": random.uniform(10, 20),
                        "dwell_time": random.uniform(5, 10),
                        "mock_attack": True
                    }
                    await websocket.send(json.dumps(payload))
                    response = await websocket.recv()
                    data = json.loads(response)
                    if data.get("type") == "session_terminated":
                        print("Successfully blocked by SOC!")
                        break
                    await asyncio.sleep(1.0)
        except Exception as e:
            print(f"Reconnecting in 5s... {e}")
            await asyncio.sleep(5)

if __name__ == "__main__":
    asyncio.run(simulate_user())
