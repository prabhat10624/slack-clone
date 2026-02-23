# Slack Clone - API Contracts

## Auth
- `POST /api/auth/register` → { name, email, password } → { user, token }
- `POST /api/auth/login` → { email, password } → { user, token }
- `GET /api/auth/me` → (header: Authorization: Bearer token) → { user }

## Users
- `GET /api/users` → list all users
- `PUT /api/users/me/status` → { status, statusEmoji } → updated user

## Channels
- `POST /api/channels` → { name, description, isPrivate } → channel
- `GET /api/channels` → list channels user can see
- `POST /api/channels/:id/join` → join channel
- `GET /api/channels/:id/members` → list members

## Messages
- `POST /api/messages` → { channelId, text } → message
- `GET /api/messages/:channelId` → list messages
- `POST /api/messages/:id/reactions` → { emoji } → toggle reaction
- `GET /api/messages/:id/thread` → get thread replies
- `POST /api/messages/:id/thread` → { text } → add thread reply

## Direct Messages
- `POST /api/dm` → { userId } → dm conversation
- `GET /api/dm` → list DM conversations
- `GET /api/dm/:dmId/messages` → list DM messages
- `POST /api/dm/:dmId/messages` → { text } → send DM

## Mock data to replace
- All data in `src/data/mock.js` replaced with API calls
- Frontend stores auth token in localStorage
- Current user from /api/auth/me
