import React, { useState, useCallback, useEffect, useRef } from "react";
import "@/App.css";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AuthPage from "./components/AuthPage";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import api from "./services/api";
import { Hash } from "lucide-react";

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
      if (!activeChannel && !activeDM && res.data.length > 0) {
        setActiveChannel(res.data[0].id);
      }
    } catch (err) { console.error('Failed to fetch channels', err); }
  }, [activeChannel, activeDM]);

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

  useEffect(() => {
    if (user) {
      fetchChannels();
      fetchDMs();
      fetchUsers();
      const interval = setInterval(() => {
        fetchChannels();
        fetchDMs();
        fetchUsers();
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [user, fetchChannels, fetchDMs, fetchUsers]);

  const handleSelectChannel = useCallback((channelId) => {
    setActiveChannel(channelId);
    setActiveDM(null);
    api.post(`/channels/${channelId}/join`).catch(() => {});
  }, []);

  const handleSelectDM = useCallback((dmId) => {
    setActiveDM(dmId);
    setActiveChannel(null);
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
