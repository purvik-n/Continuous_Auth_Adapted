import os
from fastapi import FastAPI, Depends, HTTPException, status, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv

from . import models, auth
from .ws_manager import ws_manager
from .ml.engine import MLEngine

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./continuous_auth.db")

engine = create_engine(
    DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Enterprise Continuous Auth SOC")

origins = os.getenv("CORS_ORIGINS", "http://localhost,http://localhost:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")
ml_engine = MLEngine()

# Admin WS connections
admin_connections = []

@app.on_event("startup")
def startup_event():
    # Seed the admin user if not exists
    db = SessionLocal()
    admin = db.query(models.User).filter(models.User.username == "purvik_admin").first()
    if not admin:
        hashed_pw = auth.get_password_hash("SVCE_Secure2026!")
        new_admin = models.User(
            username="purvik_admin",
            hashed_password=hashed_pw,
            role="admin",
            name="Purvik N Gowda",
            institution="Sri Venkateshwara College of Engineering (SVCE)"
        )
        db.add(new_admin)
        db.commit()
    db.close()

@app.post("/token", response_model=auth.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(
        data={"sub": user.username, "role": user.role}
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/register")
def register(username: str, password: str, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == username).first()
    if user:
        raise HTTPException(status_code=400, detail="Username already registered")
    hashed_pw = auth.get_password_hash(password)
    new_user = models.User(username=username, hashed_password=hashed_pw, role="user")
    db.add(new_user)
    db.commit()
    return {"msg": "User registered"}

@app.websocket("/ws/telemetry/{session_id}")
async def websocket_telemetry(websocket: WebSocket, session_id: str):
    await ws_manager.connect(session_id, websocket)
    try:
        while True:
            data = await websocket.receive_json()
            # Process telemetry
            confidence = ml_engine.predict_confidence(data)
            current_trust = ws_manager.session_trust.get(session_id, 1.0)
            
            # If a mock attack flag is sent in data, drastically reduce confidence
            if data.get("mock_attack") == True:
                confidence = 0.1
                
            new_trust = ml_engine.calculate_trust_score(current_trust, confidence)
            ws_manager.session_trust[session_id] = new_trust
            
            # Send updated score to user
            await websocket.send_json({"trust_score": new_trust})
            
            # Broadcast to admins
            await ws_manager.broadcast_telemetry_to_admins(
                {
                    "session_id": session_id,
                    "trust_score": new_trust,
                    "confidence": confidence,
                    "metrics": data
                },
                admin_connections
            )
            
            # Check threshold
            if new_trust < ml_engine.trust_threshold:
                await ws_manager.terminate_session(session_id)
                break
                
    except WebSocketDisconnect:
        ws_manager.disconnect(session_id)

@app.websocket("/ws/admin")
async def websocket_admin(websocket: WebSocket):
    # In a real app, verify admin JWT here
    await websocket.accept()
    admin_connections.append(websocket)
    try:
        while True:
            data = await websocket.receive_json()
            if data.get("action") == "terminate":
                target_session = data.get("session_id")
                await ws_manager.terminate_session(target_session)
    except WebSocketDisconnect:
        admin_connections.remove(websocket)
