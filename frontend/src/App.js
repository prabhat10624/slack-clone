import React, { useState, useCallback, useEffect, useRef } from "react";
import "@/App.css";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AuthPage from "./components/AuthPage";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import NotificationToast, { useNotifications } from "./components/NotificationToast";
import api from "./services/api";
import { Hash } from "lucide-react";
import { playNotificationSound, requestNotificationPermission, showBrowserNotification } from "./utils/notifications";

const WORKSPACE_NAME = "lead-chatapp";

const WorkspaceRail = () => (
  <div className="workspace-rail">
    <div
      className="workspace-icon active"
      style={{ backgroundColor: '#611f69' }}
      title={WORKSPACE_NAME}
    >
      L
    </div>
    <button
      className="w-9 h-9 rounded-lg border-2 border-dashed border-white/30 flex items-center justify-center text-white/50 hover:border-white/50 hover:text-white/70 transition-colors mt-2"
      title="Add a workspace"
    >
      <span className="text-xl leading-none">+</span>
    </button>
  </div>
);

const SlackApp = () => {
  const { user, logout } = useAuth();
  const [activeChannel, setActiveChannel] = useState(null);
  const [activeDM, setActiveDM] = useState(null);
  const [channels, setChannels] = useState([]);
  const [dmConversations, setDmConversations] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const heartbeatRef = useRef(null);

  // Notification system
  const { notifications, addNotification, dismissNotification } = useNotifications();
  const msgCountsRef = useRef({});      // track message counts per channel/dm
  const initialLoadRef = useRef(true);  // skip notifications on first load
  const activeChannelRef = useRef(null);
  const activeDMRef = useRef(null);

  // Keep refs in sync
  useEffect(() => { activeChannelRef.current = activeChannel; }, [activeChannel]);
  useEffect(() => { activeDMRef.current = activeDM; }, [activeDM]);

  // Request notification permission on mount
  useEffect(() => {
    requestNotificationPermission();
    // Enable audio context on first user interaction
    const enableAudio = () => {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        ctx.resume().then(() => ctx.close());
      } catch {}
      document.removeEventListener('click', enableAudio);
      document.removeEventListener('keydown', enableAudio);
    };
    document.addEventListener('click', enableAudio);
    document.addEventListener('keydown', enableAudio);
    return () => {
      document.removeEventListener('click', enableAudio);
      document.removeEventListener('keydown', enableAudio);
    };
  }, []);

  // Heartbeat to keep user online
  useEffect(() => {
    if (user) {
      const sendHeartbeat = () => api.post('/heartbeat').catch(() => {});
      sendHeartbeat();
      heartbeatRef.current = setInterval(sendHeartbeat, 15000);
      return () => clearInterval(heartbeatRef.current);
    }
  }, [user]);

  // Handle logout with API call
  const handleLogout = useCallback(async () => {
    try { await api.post('/auth/logout'); } catch {}
    logout();
  }, [logout]);

  const fetchChannels = useCallback(async () => {
    try {
      const res = await api.get('/channels');
      setChannels(res.data);
      if (!activeChannelRef.current && !activeDMRef.current && res.data.length > 0) {
        setActiveChannel(res.data[0].id);
      }
    } catch (err) { console.error('Failed to fetch channels', err); }
  }, []);

  const fetchDMs = useCallback(async () => {
    try {
      const res = await api.get('/dm');
      setDmConversations(res.data);
    } catch (err) { console.error('Failed to fetch DMs', err); }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await api.get('/users');
      setAllUsers(res.data);
      setOnlineUsers(res.data.filter(u => u.online));
    } catch (err) { console.error('Failed to fetch users', err); }
  }, []);

  // Poll for new messages across all channels to trigger notifications
  const pollForNotifications = useCallback(async () => {
    if (!user) return;
    try {
      // Check all channels the user is a member of
      const channelsRes = await api.get('/channels');
      const allChannels = channelsRes.data;

      for (const ch of allChannels) {
        try {
          const msgsRes = await api.get(`/messages/${ch.id}`);
          const msgs = msgsRes.data;
          const key = `ch_${ch.id}`;
          const prevCount = msgCountsRef.current[key] || 0;

          if (initialLoadRef.current) {
            msgCountsRef.current[key] = msgs.length;
            continue;
          }

          if (msgs.length > prevCount) {
            // New messages detected
            const newMsgs = msgs.slice(prevCount);
            for (const msg of newMsgs) {
              if (msg.userId !== user.id) {
                const sender = allUsers.find(u => u.id === msg.userId);
                const senderName = sender?.name || 'Someone';
                const senderAvatar = sender?.avatar || `https://ui-avatars.com/api/?name=U&background=ccc&color=fff&size=150`;
                const textPreview = msg.text?.length > 100 ? msg.text.slice(0, 100) + '...' : (msg.text || 'Sent an image');

                // Play sound and show notification
                playNotificationSound();
                addNotification({
                  senderName,
                  avatar: senderAvatar,
                  text: textPreview,
                  channelName: ch.name,
                  channelId: ch.id,
                  isDM: false,
                });

                // Browser notification if tab not focused
                if (document.visibilityState !== 'visible') {
                  showBrowserNotification(
                    `${senderName} in #${ch.name}`,
                    textPreview,
                    senderAvatar
                  );
                }
              }
            }
          }
          msgCountsRef.current[key] = msgs.length;
        } catch {}
      }

      // Check DM conversations
      const dmsRes = await api.get('/dm');
      for (const dm of dmsRes.data) {
        try {
          const msgsRes = await api.get(`/dm/${dm.id}/messages`);
          const msgs = msgsRes.data;
          const key = `dm_${dm.id}`;
          const prevCount = msgCountsRef.current[key] || 0;

          if (initialLoadRef.current) {
            msgCountsRef.current[key] = msgs.length;
            continue;
          }

          if (msgs.length > prevCount) {
            const newMsgs = msgs.slice(prevCount);
            for (const msg of newMsgs) {
              if (msg.userId !== user.id) {
                const sender = allUsers.find(u => u.id === msg.userId);
                const senderName = sender?.name || 'Someone';
                const senderAvatar = sender?.avatar || `https://ui-avatars.com/api/?name=U&background=ccc&color=fff&size=150`;
                const textPreview = msg.text?.length > 100 ? msg.text.slice(0, 100) + '...' : (msg.text || 'Sent a message');

                playNotificationSound();
                addNotification({
                  senderName,
                  avatar: senderAvatar,
                  text: textPreview,
                  channelName: null,
                  dmId: dm.id,
                  isDM: true,
                });

                if (document.visibilityState !== 'visible') {
                  showBrowserNotification(
                    `${senderName}`,
                    textPreview,
                    senderAvatar
                  );
                }
              }
            }
          }
          msgCountsRef.current[key] = msgs.length;
        } catch {}
      }

      initialLoadRef.current = false;
    } catch (err) {
      console.error('Notification polling error:', err);
    }
  }, [user, allUsers, addNotification]);

  useEffect(() => {
    if (user) {
      fetchChannels();
      fetchDMs();
      fetchUsers();

      // Initial notification baseline
      const initTimer = setTimeout(() => {
        pollForNotifications();
      }, 2000);

      // Regular data polling
      const dataInterval = setInterval(() => {
        fetchChannels();
        fetchDMs();
        fetchUsers();
      }, 5000);

      // Notification polling (slightly offset)
      const notifInterval = setInterval(pollForNotifications, 4000);

      return () => {
        clearTimeout(initTimer);
        clearInterval(dataInterval);
        clearInterval(notifInterval);
      };
    }
  }, [user, fetchChannels, fetchDMs, fetchUsers, pollForNotifications]);

  const handleSelectChannel = useCallback((channelId) => {
    setActiveChannel(channelId);
    setActiveDM(null);
    api.post(`/channels/${channelId}/join`).catch(() => {});
    // Mark channel as read
    api.post(`/channels/${channelId}/read`).then(() => {
      // Update local unread count immediately
      setChannels(prev => prev.map(ch => ch.id === channelId ? { ...ch, unread: 0 } : ch));
    }).catch(() => {});
  }, []);

  const handleSelectDM = useCallback((dmId) => {
    setActiveDM(dmId);
    setActiveChannel(null);
    // Mark DM as read
    api.post(`/dm/${dmId}/read`).then(() => {
      setDmConversations(prev => prev.map(dm => dm.id === dmId ? { ...dm, unread: 0 } : dm));
    }).catch(() => {});
  }, []);

  const handleChannelCreated = useCallback(async (name, description, isPrivate) => {
    const res = await api.post('/channels', { name, description, isPrivate });
    setChannels(prev => [...prev, res.data]);
    setActiveChannel(res.data.id);
    setActiveDM(null);
  }, []);

  const handleStartDM = useCallback(async (userId) => {
    try {
      const res = await api.post('/dm', { userId });
      await fetchDMs();
      setActiveDM(res.data.id);
      setActiveChannel(null);
    } catch (err) { console.error('Failed to start DM', err); }
  }, [fetchDMs]);

  const handleNotificationClick = useCallback((notif) => {
    if (notif.channelId) {
      setActiveChannel(notif.channelId);
      setActiveDM(null);
    } else if (notif.dmId) {
      setActiveDM(notif.dmId);
      setActiveChannel(null);
    }
  }, []);

  return (
    <div className="slack-app">
      <WorkspaceRail />
      <Sidebar
        activeChannel={activeChannel}
        activeDM={activeDM}
        onSelectChannel={handleSelectChannel}
        onSelectDM={handleSelectDM}
        channels={channels}
        dmConversations={dmConversations}
        users={allUsers}
        onlineUsers={onlineUsers}
        workspaceName={WORKSPACE_NAME}
        onChannelCreated={handleChannelCreated}
        onStartDM={handleStartDM}
        onLogout={handleLogout}
      />
      <ChatArea
        activeChannel={activeChannel}
        activeDM={activeDM}
        channels={channels}
        dmConversations={dmConversations}
        users={allUsers}
        onSelectChannel={handleSelectChannel}
      />
      <NotificationToast
        notifications={notifications}
        onDismiss={dismissNotification}
        onClickNotification={handleNotificationClick}
      />
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

const AppContent = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="w-12 h-12 bg-[#611f69] rounded-xl flex items-center justify-center mx-auto mb-4">
            <Hash size={26} className="text-white" strokeWidth={3} />
          </div>
          <div className="animate-spin w-6 h-6 border-2 border-gray-300 border-t-[#611f69] rounded-full mx-auto" />
        </div>
      </div>
    );
  }

  if (!user) return <AuthPage workspaceName={WORKSPACE_NAME} />;
  return <SlackApp />;
};

export default App;
