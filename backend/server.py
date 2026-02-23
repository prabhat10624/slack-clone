from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import bcrypt
from jose import jwt, JWTError

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'slack_clone')]

# JWT Config
SECRET_KEY = os.environ.get('JWT_SECRET', 'slack-clone-secret-key-2025')
ALGORITHM = "HS256"

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# --- Pydantic Models ---

class UserRegister(BaseModel):
    name: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    avatar: str = ""
    status: str = ""
    statusEmoji: str = ""
    online: bool = True
    title: str = ""
    createdAt: str = ""

class ChannelCreate(BaseModel):
    name: str
    description: str = ""
    isPrivate: bool = False

class ChannelResponse(BaseModel):
    id: str
    name: str
    description: str = ""
    isPrivate: bool = False
    members: List[str] = []
    memberCount: int = 0
    topic: str = ""
    createdBy: str = ""
    createdAt: str = ""
    starred: bool = False

class MessageCreate(BaseModel):
    channelId: str
    text: str

class MessageResponse(BaseModel):
    id: str
    channelId: str
    userId: str
    text: str
    timestamp: str
    reactions: list = []
    threadCount: int = 0
    threadUsers: List[str] = []

class ThreadReplyCreate(BaseModel):
    text: str

class ReactionToggle(BaseModel):
    emoji: str

class DMCreate(BaseModel):
    userId: str

class DMMessageCreate(BaseModel):
    text: str

class StatusUpdate(BaseModel):
    status: str = ""
    statusEmoji: str = ""

# --- Auth Helpers ---

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    return jwt.encode({"sub": user_id}, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.split(" ")[1]
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

AVATAR_COLORS = ['#E91E63', '#9C27B0', '#673AB7', '#3F51B5', '#2196F3', '#009688', '#4CAF50', '#FF9800', '#795548', '#607D8B']

def generate_avatar_url(name: str) -> str:
    initials = ''.join([w[0].upper() for w in name.split()[:2]])
    return f"https://ui-avatars.com/api/?name={name.replace(' ', '+')}&background=random&color=fff&size=150&bold=true"

# --- Auth Routes ---

@api_router.post("/auth/register")
async def register(data: UserRegister):
    existing = await db.users.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    user_doc = {
        "id": user_id,
        "name": data.name,
        "email": data.email.lower(),
        "password": hash_password(data.password),
        "avatar": generate_avatar_url(data.name),
        "status": "",
        "statusEmoji": "",
        "online": True,
        "title": "",
        "createdAt": now,
    }
    await db.users.insert_one(user_doc)
    
    # Auto-join general channel if it exists
    general = await db.channels.find_one({"name": "general"})
    if general:
        if user_id not in general.get("members", []):
            await db.channels.update_one(
                {"id": general["id"]},
                {"$addToSet": {"members": user_id}, "$inc": {"memberCount": 1}}
            )
    
    token = create_token(user_id)
    user_doc.pop("password")
    user_doc.pop("_id", None)
    return {"user": user_doc, "token": token}

@api_router.post("/auth/login")
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email.lower()})
    if not user or not verify_password(data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    await db.users.update_one({"id": user["id"]}, {"$set": {"online": True}})
    token = create_token(user["id"])
    user.pop("password")
    user.pop("_id", None)
    user["online"] = True
    return {"user": user, "token": token}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    current_user.pop("password", None)
    current_user.pop("_id", None)
    return current_user

# --- Users ---

@api_router.get("/users")
async def list_users(current_user: dict = Depends(get_current_user)):
    users_list = await db.users.find({}, {"password": 0, "_id": 0}).to_list(1000)
    return users_list

@api_router.put("/users/me/status")
async def update_status(data: StatusUpdate, current_user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"status": data.status, "statusEmoji": data.statusEmoji}}
    )
    return {"ok": True}

# --- Channels ---

@api_router.post("/channels")
async def create_channel(data: ChannelCreate, current_user: dict = Depends(get_current_user)):
    # Check duplicate name
    existing = await db.channels.find_one({"name": data.name.lower().replace(" ", "-")})
    if existing:
        raise HTTPException(status_code=400, detail="Channel name already exists")
    
    channel_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    channel_doc = {
        "id": channel_id,
        "name": data.name.lower().replace(" ", "-"),
        "description": data.description,
        "isPrivate": data.isPrivate,
        "members": [current_user["id"]],
        "memberCount": 1,
        "topic": data.description,
        "createdBy": current_user["id"],
        "createdAt": now,
    }
    await db.channels.insert_one(channel_doc)
    channel_doc.pop("_id", None)
    return channel_doc

@api_router.get("/channels")
async def list_channels(current_user: dict = Depends(get_current_user)):
    # Public channels + private channels user is member of
    channels_list = await db.channels.find(
        {"$or": [
            {"isPrivate": False},
            {"members": current_user["id"]}
        ]},
        {"_id": 0}
    ).to_list(1000)
    return channels_list

@api_router.post("/channels/{channel_id}/join")
async def join_channel(channel_id: str, current_user: dict = Depends(get_current_user)):
    channel = await db.channels.find_one({"id": channel_id})
    if not channel:
        raise HTTPException(status_code=404, detail="Channel not found")
    if channel.get("isPrivate") and current_user["id"] not in channel.get("members", []):
        raise HTTPException(status_code=403, detail="Cannot join private channel")
    
    if current_user["id"] not in channel.get("members", []):
        await db.channels.update_one(
            {"id": channel_id},
            {"$addToSet": {"members": current_user["id"]}, "$inc": {"memberCount": 1}}
        )
    return {"ok": True}

@api_router.get("/channels/{channel_id}/members")
async def get_channel_members(channel_id: str, current_user: dict = Depends(get_current_user)):
    channel = await db.channels.find_one({"id": channel_id})
    if not channel:
        raise HTTPException(status_code=404, detail="Channel not found")
    member_ids = channel.get("members", [])
    members = await db.users.find({"id": {"$in": member_ids}}, {"password": 0, "_id": 0}).to_list(1000)
    return members

# --- Messages ---

@api_router.post("/messages")
async def send_message(data: MessageCreate, current_user: dict = Depends(get_current_user)):
    msg_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    msg_doc = {
        "id": msg_id,
        "channelId": data.channelId,
        "userId": current_user["id"],
        "text": data.text,
        "timestamp": now,
        "reactions": [],
        "threadCount": 0,
        "threadUsers": [],
    }
    await db.messages.insert_one(msg_doc)
    msg_doc.pop("_id", None)
    return msg_doc

@api_router.get("/messages/{channel_id}")
async def get_messages(channel_id: str, current_user: dict = Depends(get_current_user)):
    msgs = await db.messages.find(
        {"channelId": channel_id},
        {"_id": 0}
    ).sort("timestamp", 1).to_list(1000)
    return msgs

@api_router.post("/messages/{message_id}/reactions")
async def toggle_reaction(message_id: str, data: ReactionToggle, current_user: dict = Depends(get_current_user)):
    msg = await db.messages.find_one({"id": message_id})
    if not msg:
        # Try DM messages
        msg = await db.dm_messages.find_one({"id": message_id})
        if not msg:
            raise HTTPException(status_code=404, detail="Message not found")
        collection = db.dm_messages
    else:
        collection = db.messages
    
    reactions = msg.get("reactions", [])
    found = False
    for r in reactions:
        if r["emoji"] == data.emoji:
            found = True
            if current_user["id"] in r["users"]:
                r["users"].remove(current_user["id"])
                if not r["users"]:
                    reactions.remove(r)
            else:
                r["users"].append(current_user["id"])
            break
    if not found:
        reactions.append({"emoji": data.emoji, "users": [current_user["id"]]})
    
    await collection.update_one({"id": message_id}, {"$set": {"reactions": reactions}})
    return {"reactions": reactions}

# --- Threads ---

@api_router.get("/messages/{message_id}/thread")
async def get_thread(message_id: str, current_user: dict = Depends(get_current_user)):
    replies = await db.thread_messages.find(
        {"parentMessageId": message_id},
        {"_id": 0}
    ).sort("timestamp", 1).to_list(1000)
    return replies

@api_router.post("/messages/{message_id}/thread")
async def add_thread_reply(message_id: str, data: ThreadReplyCreate, current_user: dict = Depends(get_current_user)):
    reply_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    reply_doc = {
        "id": reply_id,
        "parentMessageId": message_id,
        "userId": current_user["id"],
        "text": data.text,
        "timestamp": now,
    }
    await db.thread_messages.insert_one(reply_doc)
    
    # Update parent message thread count
    msg = await db.messages.find_one({"id": message_id})
    if msg:
        thread_users = list(set(msg.get("threadUsers", []) + [current_user["id"]]))
        await db.messages.update_one(
            {"id": message_id},
            {"$inc": {"threadCount": 1}, "$set": {"threadUsers": thread_users}}
        )
    
    reply_doc.pop("_id", None)
    return reply_doc

# --- Direct Messages ---

@api_router.post("/dm")
async def create_dm(data: DMCreate, current_user: dict = Depends(get_current_user)):
    # Check if DM conversation already exists
    existing = await db.dm_conversations.find_one({
        "$or": [
            {"user1": current_user["id"], "user2": data.userId},
            {"user1": data.userId, "user2": current_user["id"]}
        ]
    })
    if existing:
        existing.pop("_id", None)
        return existing
    
    dm_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    dm_doc = {
        "id": dm_id,
        "user1": current_user["id"],
        "user2": data.userId,
        "createdAt": now,
    }
    await db.dm_conversations.insert_one(dm_doc)
    dm_doc.pop("_id", None)
    return dm_doc

@api_router.get("/dm")
async def list_dm_conversations(current_user: dict = Depends(get_current_user)):
    dms = await db.dm_conversations.find(
        {"$or": [{"user1": current_user["id"]}, {"user2": current_user["id"]}]},
        {"_id": 0}
    ).to_list(1000)
    
    # Add last message and unread info
    result = []
    for dm in dms:
        other_user_id = dm["user2"] if dm["user1"] == current_user["id"] else dm["user1"]
        other_user = await db.users.find_one({"id": other_user_id}, {"password": 0, "_id": 0})
        last_msg = await db.dm_messages.find_one(
            {"dmId": dm["id"]}, sort=[("timestamp", -1)]
        )
        result.append({
            **dm,
            "userId": other_user_id,
            "user": other_user,
            "lastMessage": last_msg.get("text", "") if last_msg else "",
            "unread": 0,
        })
    return result

@api_router.get("/dm/{dm_id}/messages")
async def get_dm_messages(dm_id: str, current_user: dict = Depends(get_current_user)):
    msgs = await db.dm_messages.find(
        {"dmId": dm_id}, {"_id": 0}
    ).sort("timestamp", 1).to_list(1000)
    return msgs

@api_router.post("/dm/{dm_id}/messages")
async def send_dm_message(dm_id: str, data: DMMessageCreate, current_user: dict = Depends(get_current_user)):
    msg_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    msg_doc = {
        "id": msg_id,
        "dmId": dm_id,
        "userId": current_user["id"],
        "text": data.text,
        "timestamp": now,
        "reactions": [],
    }
    await db.dm_messages.insert_one(msg_doc)
    msg_doc.pop("_id", None)
    return msg_doc

# --- Health ---

@api_router.get("/")
async def root():
    return {"message": "Slack Clone API"}

# Include router & middleware
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create indexes on startup
@app.on_event("startup")
async def create_indexes():
    await db.users.create_index("id", unique=True)
    await db.users.create_index("email", unique=True)
    await db.channels.create_index("id", unique=True)
    await db.channels.create_index("name", unique=True)
    await db.messages.create_index("id", unique=True)
    await db.messages.create_index("channelId")
    await db.thread_messages.create_index("parentMessageId")
    await db.dm_conversations.create_index("id", unique=True)
    await db.dm_messages.create_index("dmId")
    logger.info("Database indexes created")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
