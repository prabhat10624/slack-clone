import React, { useState, useCallback } from "react";
import "@/App.css";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";

const WorkspaceRail = () => {
  const workspaces = [
    { id: 'w1', name: 'Acme Corp', icon: 'A', color: '#611f69' },
    { id: 'w2', name: 'Side Project', icon: 'S', color: '#1264A3' },
  ];

  return (
    <div className="workspace-rail">
      {workspaces.map((ws, i) => (
        <div
          key={ws.id}
          className={`workspace-icon ${i === 0 ? 'active' : ''}`}
          style={{ backgroundColor: ws.color }}
          title={ws.name}
        >
          {ws.icon}
        </div>
      ))}
      <button
        className="w-9 h-9 rounded-lg border-2 border-dashed border-white/30 flex items-center justify-center text-white/50 hover:border-white/50 hover:text-white/70 transition-colors mt-2"
        title="Add a workspace"
      >
        <span className="text-xl leading-none">+</span>
      </button>
    </div>
  );
};

function App() {
  const [activeChannel, setActiveChannel] = useState('c1');
  const [activeDM, setActiveDM] = useState(null);

  const handleSelectChannel = useCallback((channelId) => {
    setActiveChannel(channelId);
    setActiveDM(null);
  }, []);

  const handleSelectDM = useCallback((dmId) => {
    setActiveDM(dmId);
    setActiveChannel(null);
  }, []);

  return (
    <div className="slack-app">
      <WorkspaceRail />
      <Sidebar
        activeChannel={activeChannel}
        activeDM={activeDM}
        onSelectChannel={handleSelectChannel}
        onSelectDM={handleSelectDM}
      />
      <ChatArea
        activeChannel={activeChannel}
        activeDM={activeDM}
        onSelectChannel={handleSelectChannel}
      />
    </div>
  );
}

export default App;
