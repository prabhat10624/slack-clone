from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header, UploadFile, File
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
from jose import jwt, JWTError
import shutil
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'slack_clone')]

# JWT Config
SECRET_KEY = os.environ.get('JWT_SECRET', 'slack-clone-secret-key-2025')
ALGORITHM = "HS256"

# Workspace config
WORKSPACE_NAME = "lead-chatapp"

# Retention config (7 days in seconds)
RETENTION_DAYS = 7
RETENTION_SECONDS = RETENTION_DAYS * 24 * 60 * 60  # 604800

# Upload directory for images
UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Serve uploaded files
app.mount("/api/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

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

class ChannelCreate(BaseModel):
    name: str
    description: str = ""
    isPrivate: bool = False

class MessageCreate(BaseModel):
    channelId: str
    text: str
    imageUrl: Optional[str] = None

class ThreadReplyCreate(BaseModel):
    text: str

class ReactionToggle(BaseModel):
    emoji: str

class DMCreate(BaseModel):
    userId: str

class DMMessageCreate(BaseModel):
    text: str
    imageUrl: Optional[str] = None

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

def generate_avatar_url(name: str) -> str:
    return f"https://ui-avatars.com/api/?name={name.replace(' ', '+')}&background=random&color=fff&size=150&bold=true"

# --- Workspace ---

@api_router.get("/workspace")
async def get_workspace():
    return {
        "name": WORKSPACE_NAME,
        "retentionDays": RETENTION_DAYS,
        "icon": "L",
    }

# --- Auth Routes ---

@api_router.post("/auth/register")
async def register(data: UserRegister):
    existing = await db.users.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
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
        "createdAt": now.isoformat(),
        "lastSeen": now,  # datetime for heartbeat tracking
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
    user_doc["lastSeen"] = now.isoformat()
    return {"user": user_doc, "token": token}

@api_router.post("/auth/login")
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email.lower()})
    if not user or not verify_password(data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    now = datetime.now(timezone.utc)
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"online": True, "lastSeen": now}}
    )
    token = create_token(user["id"])
    user.pop("password")
    user.pop("_id", None)
    user["online"] = True
    user["lastSeen"] = now.isoformat()
    return {"user": user, "token": token}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    current_user.pop("password", None)
    current_user.pop("_id", None)
    # Convert lastSeen if it's a datetime
    if isinstance(current_user.get("lastSeen"), datetime):
        current_user["lastSeen"] = current_user["lastSeen"].isoformat()
    return current_user

@api_router.post("/auth/logout")
async def logout_user(current_user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"online": False, "lastSeen": datetime.now(timezone.utc)}}
    )
    return {"ok": True}

# --- Heartbeat (keep user online) ---

@api_router.post("/heartbeat")
async def heartbeat(current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"online": True, "lastSeen": now}}
    )
    return {"ok": True}

# --- Users ---

@api_router.get("/users")
async def list_users(current_user: dict = Depends(get_current_user)):
    # Mark users as offline if lastSeen > 30 seconds ago
    threshold = datetime.now(timezone.utc) - timedelta(seconds=30)
    await db.users.update_many(
        {"lastSeen": {"$lt": threshold}},
        {"$set": {"online": False}}
    )
    
    users_list = await db.users.find({}, {"password": 0, "_id": 0}).to_list(1000)
    # Serialize lastSeen
    for u in users_list:
        if isinstance(u.get("lastSeen"), datetime):
            u["lastSeen"] = u["lastSeen"].isoformat()
    return users_list

@api_router.get("/users/online")
async def list_online_users(current_user: dict = Depends(get_current_user)):
    """Get all users currently logged into the workspace"""
    threshold = datetime.now(timezone.utc) - timedelta(seconds=30)
    await db.users.update_many(
        {"lastSeen": {"$lt": threshold}},
        {"$set": {"online": False}}
    )
    online_users = await db.users.find(
        {"online": True},
        {"password": 0, "_id": 0}
    ).to_list(1000)
    for u in online_users:
        if isinstance(u.get("lastSeen"), datetime):
            u["lastSeen"] = u["lastSeen"].isoformat()
    return online_users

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
    existing = await db.channels.find_one({"name": data.name.lower().replace(" ", "-")})
    if existing:
        raise HTTPException(status_code=400, detail="Channel name already exists")
    
    channel_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    channel_doc = {
        "id": channel_id,
        "name": data.name.lower().replace(" ", "-"),
        "description": data.description,
        "isPrivate": data.isPrivate,
        "members": [current_user["id"]],
        "memberCount": 1,
        "topic": data.description,
        "createdBy": current_user["id"],
        "createdAt": now.isoformat(),
    }
    await db.channels.insert_one(channel_doc)
    # Mark as read for the creator
    await db.read_status.update_one(
        {"userId": current_user["id"], "targetId": channel_id, "targetType": "channel"},
        {"$set": {"lastReadAt": now}},
        upsert=True,
    )
    channel_doc.pop("_id", None)
    channel_doc["unread"] = 0
    return channel_doc

@api_router.get("/channels")
async def list_channels(current_user: dict = Depends(get_current_user)):
    channels_list = await db.channels.find(
        {"$or": [
            {"isPrivate": False},
            {"members": current_user["id"]}
        ]},
        {"_id": 0}
    ).to_list(1000)
    
    # Compute unread counts per channel
    for ch in channels_list:
        read_doc = await db.read_status.find_one({
            "userId": current_user["id"],
            "targetId": ch["id"],
            "targetType": "channel"
        })
        last_read = read_doc["lastReadAt"] if read_doc else None
        if last_read:
            unread_count = await db.messages.count_documents({
                "channelId": ch["id"],
                "createdAt": {"$gt": last_read},
                "userId": {"$ne": current_user["id"]}
            })
        else:
            # Never read → count all messages from others
            unread_count = await db.messages.count_documents({
                "channelId": ch["id"],
                "userId": {"$ne": current_user["id"]}
            })
        ch["unread"] = unread_count
    
    return channels_list

@api_router.post("/channels/{channel_id}/read")
async def mark_channel_read(channel_id: str, current_user: dict = Depends(get_current_user)):
    """Mark all messages in a channel as read for current user"""
    now = datetime.now(timezone.utc)
    await db.read_status.update_one(
        {"userId": current_user["id"], "targetId": channel_id, "targetType": "channel"},
        {"$set": {"lastReadAt": now}},
        upsert=True,
    )
    return {"ok": True}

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
    for m in members:
        if isinstance(m.get("lastSeen"), datetime):
            m["lastSeen"] = m["lastSeen"].isoformat()
    return members

# --- Messages ---

@api_router.post("/messages")
async def send_message(data: MessageCreate, current_user: dict = Depends(get_current_user)):
    msg_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    msg_doc = {
        "id": msg_id,
        "channelId": data.channelId,
        "userId": current_user["id"],
        "text": data.text,
        "imageUrl": data.imageUrl,
        "timestamp": now.isoformat(),
        "createdAt": now,  # datetime field for TTL
        "reactions": [],
        "threadCount": 0,
        "threadUsers": [],
    }
    await db.messages.insert_one(msg_doc)
    msg_doc.pop("_id", None)
    msg_doc.pop("createdAt", None)
    return msg_doc

@api_router.get("/messages/{channel_id}")
async def get_messages(channel_id: str, current_user: dict = Depends(get_current_user)):
    msgs = await db.messages.find(
        {"channelId": channel_id},
        {"_id": 0, "createdAt": 0}
    ).sort("timestamp", 1).to_list(1000)
    return msgs

@api_router.post("/messages/{message_id}/reactions")
async def toggle_reaction(message_id: str, data: ReactionToggle, current_user: dict = Depends(get_current_user)):
    msg = await db.messages.find_one({"id": message_id})
    if not msg:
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
        {"_id": 0, "createdAt": 0}
    ).sort("timestamp", 1).to_list(1000)
    return replies

@api_router.post("/messages/{message_id}/thread")
async def add_thread_reply(message_id: str, data: ThreadReplyCreate, current_user: dict = Depends(get_current_user)):
    reply_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    reply_doc = {
        "id": reply_id,
        "parentMessageId": message_id,
        "userId": current_user["id"],
        "text": data.text,
        "timestamp": now.isoformat(),
        "createdAt": now,  # datetime field for TTL
    }
    await db.thread_messages.insert_one(reply_doc)
    
    msg = await db.messages.find_one({"id": message_id})
    if msg:
        thread_users = list(set(msg.get("threadUsers", []) + [current_user["id"]]))
        await db.messages.update_one(
            {"id": message_id},
            {"$inc": {"threadCount": 1}, "$set": {"threadUsers": thread_users}}
        )
    
    reply_doc.pop("_id", None)
    reply_doc.pop("createdAt", None)
    return reply_doc

# --- Direct Messages ---

@api_router.post("/dm")
async def create_dm(data: DMCreate, current_user: dict = Depends(get_current_user)):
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
    
    result = []
    for dm in dms:
        other_user_id = dm["user2"] if dm["user1"] == current_user["id"] else dm["user1"]
        other_user = await db.users.find_one({"id": other_user_id}, {"password": 0, "_id": 0})
        if other_user and isinstance(other_user.get("lastSeen"), datetime):
            other_user["lastSeen"] = other_user["lastSeen"].isoformat()
        last_msg = await db.dm_messages.find_one(
            {"dmId": dm["id"]}, sort=[("timestamp", -1)]
        )
        
        # Compute unread count
        read_doc = await db.read_status.find_one({
            "userId": current_user["id"],
            "targetId": dm["id"],
            "targetType": "dm"
        })
        last_read = read_doc["lastReadAt"] if read_doc else None
        if last_read:
            unread_count = await db.dm_messages.count_documents({
                "dmId": dm["id"],
                "createdAt": {"$gt": last_read},
                "userId": {"$ne": current_user["id"]}
            })
        else:
            unread_count = await db.dm_messages.count_documents({
                "dmId": dm["id"],
                "userId": {"$ne": current_user["id"]}
            })
        
        result.append({
            **dm,
            "userId": other_user_id,
            "user": other_user,
            "lastMessage": last_msg.get("text", "") if last_msg else "",
            "unread": unread_count,
        })
    return result

@api_router.post("/dm/{dm_id}/read")
async def mark_dm_read(dm_id: str, current_user: dict = Depends(get_current_user)):
    """Mark all messages in a DM as read for current user"""
    now = datetime.now(timezone.utc)
    await db.read_status.update_one(
        {"userId": current_user["id"], "targetId": dm_id, "targetType": "dm"},
        {"$set": {"lastReadAt": now}},
        upsert=True,
    )
    return {"ok": True}

@api_router.get("/dm/{dm_id}/messages")
async def get_dm_messages(dm_id: str, current_user: dict = Depends(get_current_user)):
    msgs = await db.dm_messages.find(
        {"dmId": dm_id}, {"_id": 0, "createdAt": 0}
    ).sort("timestamp", 1).to_list(1000)
    return msgs

@api_router.post("/dm/{dm_id}/messages")
async def send_dm_message(dm_id: str, data: DMMessageCreate, current_user: dict = Depends(get_current_user)):
    msg_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    msg_doc = {
        "id": msg_id,
        "dmId": dm_id,
        "userId": current_user["id"],
        "text": data.text,
        "imageUrl": data.imageUrl,
        "timestamp": now.isoformat(),
        "createdAt": now,  # datetime for TTL
        "reactions": [],
    }
    await db.dm_messages.insert_one(msg_doc)
    msg_doc.pop("_id", None)
    msg_doc.pop("createdAt", None)
    return msg_doc

# --- Image Upload ---

@api_router.post("/upload")
async def upload_image(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    # Validate file type
    allowed_types = ["image/jpeg", "image/png", "image/gif", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, GIF, and WebP images are allowed")
    
    # Max 10MB
    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Max 10MB.")
    
    # Generate unique filename
    ext = file.filename.split(".")[-1] if "." in file.filename else "png"
    filename = f"{uuid.uuid4()}.{ext}"
    filepath = UPLOAD_DIR / filename
    
    with open(filepath, "wb") as f:
        f.write(contents)
    
    # Store record in DB for TTL tracking
    now = datetime.now(timezone.utc)
    await db.uploaded_files.insert_one({
        "id": str(uuid.uuid4()),
        "filename": filename,
        "originalName": file.filename,
        "contentType": file.content_type,
        "size": len(contents),
        "uploadedBy": current_user["id"],
        "createdAt": now,  # TTL field
        "url": f"/api/uploads/{filename}",
    })
    
    return {"url": f"/api/uploads/{filename}", "filename": filename}

# --- Health ---

@api_router.get("/")
async def root():
    return {"message": f"{WORKSPACE_NAME} API", "retentionDays": RETENTION_DAYS}

# Include router & middleware
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Background task: clean up old uploaded files from disk
async def cleanup_old_files():
    """Remove uploaded files older than retention period from disk"""
    while True:
        try:
            threshold = datetime.now(timezone.utc) - timedelta(days=RETENTION_DAYS)
            old_files = await db.uploaded_files.find(
                {"createdAt": {"$lt": threshold}}
            ).to_list(1000)
            
            for f in old_files:
                filepath = UPLOAD_DIR / f["filename"]
                if filepath.exists():
                    filepath.unlink()
                    logger.info(f"Cleaned up old file: {f['filename']}")
                await db.uploaded_files.delete_one({"id": f["id"]})
            
            if old_files:
                logger.info(f"Cleaned up {len(old_files)} old files")
        except Exception as e:
            logger.error(f"File cleanup error: {e}")
        
        await asyncio.sleep(3600)  # Run every hour

# Create indexes on startup
@app.on_event("startup")
async def create_indexes():
    await db.users.create_index("id", unique=True)
    await db.users.create_index("email", unique=True)
    await db.users.create_index("online")
    await db.channels.create_index("id", unique=True)
    await db.channels.create_index("name", unique=True)
    await db.messages.create_index("id", unique=True)
    await db.messages.create_index("channelId")
    await db.thread_messages.create_index("parentMessageId")
    await db.dm_conversations.create_index("id", unique=True)
    await db.dm_messages.create_index("dmId")
    await db.read_status.create_index([("userId", 1), ("targetId", 1), ("targetType", 1)], unique=True)
    
    # TTL indexes for 7-day retention
    # Messages auto-delete after 7 days
    try:
        await db.messages.create_index("createdAt", expireAfterSeconds=RETENTION_SECONDS)
        logger.info(f"TTL index on messages: {RETENTION_DAYS} days")
    except Exception as e:
        logger.info(f"TTL index on messages may already exist: {e}")
    
    try:
        await db.thread_messages.create_index("createdAt", expireAfterSeconds=RETENTION_SECONDS)
        logger.info(f"TTL index on thread_messages: {RETENTION_DAYS} days")
    except Exception as e:
        logger.info(f"TTL index on thread_messages may already exist: {e}")
    
    try:
        await db.dm_messages.create_index("createdAt", expireAfterSeconds=RETENTION_SECONDS)
        logger.info(f"TTL index on dm_messages: {RETENTION_DAYS} days")
    except Exception as e:
        logger.info(f"TTL index on dm_messages may already exist: {e}")
    
    try:
        await db.uploaded_files.create_index("createdAt", expireAfterSeconds=RETENTION_SECONDS)
        logger.info(f"TTL index on uploaded_files: {RETENTION_DAYS} days")
    except Exception as e:
        logger.info(f"TTL index on uploaded_files may already exist: {e}")
    
    logger.info("Database indexes created")
    
    # Start background cleanup task
    asyncio.create_task(cleanup_old_files())

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
