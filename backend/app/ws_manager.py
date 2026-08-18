from typing import Dict
from fastapi import WebSocket

class WebSocketManager:
    def __init__(self):
        # Mapping session_id to WebSocket
        self.active_sessions: Dict[str, WebSocket] = {}
        # Mapping session_id to trust score
        self.session_trust: Dict[str, float] = {}
        
    async def connect(self, session_id: str, websocket: WebSocket):
        await websocket.accept()
        self.active_sessions[session_id] = websocket
        self.session_trust[session_id] = 1.0 # Initial trust score
        
    def disconnect(self, session_id: str):
        if session_id in self.active_sessions:
            del self.active_sessions[session_id]
        if session_id in self.session_trust:
            del self.session_trust[session_id]
            
    async def terminate_session(self, session_id: str):
        if session_id in self.active_sessions:
            ws = self.active_sessions[session_id]
            await ws.send_json({"type": "session_terminated", "message": "Session hijacked! Locked."})
            await ws.close()
            self.disconnect(session_id)

    async def broadcast_telemetry_to_admins(self, data: dict, admins: list[WebSocket]):
        for admin_ws in admins:
            await admin_ws.send_json(data)

ws_manager = WebSocketManager()
