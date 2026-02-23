import React, { useState } from 'react';
import {
  Hash, Lock, ChevronDown, ChevronRight, Plus, MessageSquare,
  Bell, PenSquare, Bookmark,
  MoreHorizontal, Headphones, Loader2, Users, LogOut, Circle, Image
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ScrollArea } from './ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from './ui/dialog';

const Sidebar = ({ activeChannel, activeDM, onSelectChannel, onSelectDM, channels, dmConversations, users, onlineUsers, workspaceName, onChannelCreated, onStartDM, onLogout }) => {
  const { user: currentUser } = useAuth();
  const [channelsOpen, setChannelsOpen] = useState(true);
  const [dmsOpen, setDmsOpen] = useState(true);
  const [onlineOpen, setOnlineOpen] = useState(true);
  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const [showNewDM, setShowNewDM] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelDesc, setNewChannelDesc] = useState('');
  const [newChannelPrivate, setNewChannelPrivate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const handleCreateChannel = async () => {
    if (!newChannelName.trim()) return;
    setCreating(true);
    setCreateError('');
    try {
      await onChannelCreated(newChannelName.trim(), newChannelDesc, newChannelPrivate);
      setShowCreateChannel(false);
      setNewChannelName('');
      setNewChannelDesc('');
      setNewChannelPrivate(false);
    } catch (err) {
      setCreateError(err.response?.data?.detail || 'Failed to create channel');
    } finally {
      setCreating(false);
    }
  };

  const otherUsers = users.filter(u => u.id !== currentUser?.id);

  return (
    <div className="sidebar-container flex flex-col h-full bg-[#3F0E40] text-white select-none">
      {/* Workspace Header */}
      <div className="flex items-center justify-between px-4 h-[49px] border-b border-[#522653] shrink-0 hover:bg-[#350D36] cursor-pointer">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-[900] text-[18px] text-white truncate">{workspaceName}</span>
          <ChevronDown size={16} className="text-white/70 shrink-0" />
        </div>
        <div className="flex items-center gap-1">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => setShowNewDM(true)}
                  className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[#522653] transition-colors"
                >
                  <PenSquare size={16} className="text-white/90" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom"><p>New message</p></TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* Navigation Items */}
      <ScrollArea className="flex-1">
        <div className="py-2">
          <NavItem icon={<MessageSquare size={16} />} label="Threads" />
          <NavItem icon={<Bell size={16} />} label="Activity" />
          <NavItem icon={<Bookmark size={16} />} label="Saved items" />
          <NavItem icon={<Users size={16} />} label="People & user groups" />
          <NavItem icon={<MoreHorizontal size={16} />} label="More" />

          {/* Online Users Section */}
          <SectionHeader
            label={`Online — ${onlineUsers?.length || 0}`}
            isOpen={onlineOpen}
            onToggle={() => setOnlineOpen(!onlineOpen)}
          />
          {onlineOpen && (onlineUsers || []).map(u => (
            <OnlineUserItem
              key={u.id}
              user={u}
              isSelf={u.id === currentUser?.id}
              onClick={() => {
                if (u.id !== currentUser?.id) onStartDM(u.id);
              }}
            />
          ))}

          {/* Channels Section */}
          <SectionHeader
            label="Channels"
            isOpen={channelsOpen}
            onToggle={() => setChannelsOpen(!channelsOpen)}
            onAdd={() => setShowCreateChannel(true)}
          />
          {channelsOpen && channels.map(ch => (
            <ChannelItem
              key={ch.id}
              channel={ch}
              isActive={activeChannel === ch.id}
              onClick={() => onSelectChannel(ch.id)}
            />
          ))}
          {channelsOpen && (
            <button
              onClick={() => setShowCreateChannel(true)}
              className="flex items-center gap-2 w-full px-4 py-[5px] text-[15px] text-white/70 hover:bg-[#350D36] transition-colors"
            >
              <Plus size={16} className="opacity-70" />
              <span>Add channels</span>
            </button>
          )}

          {/* Direct Messages Section */}
          <SectionHeader
            label="Direct messages"
            isOpen={dmsOpen}
            onToggle={() => setDmsOpen(!dmsOpen)}
            onAdd={() => setShowNewDM(true)}
          />
          {dmsOpen && dmConversations.map(dm => {
            if (!dm.user) return null;
            return (
              <DMItem
                key={dm.id}
                dm={dm}
                user={dm.user}
                isActive={activeDM === dm.id}
                onClick={() => onSelectDM(dm.id)}
              />
            );
          })}

          {/* Retention Notice */}
          <div className="px-4 py-3 mt-4">
            <div className="flex items-center gap-2 text-white/40 text-[12px]">
              <Image size={12} className="shrink-0" />
              <span>Messages & images retained for 7 days</span>
            </div>
          </div>
        </div>
      </ScrollArea>

      {/* User Footer */}
      {currentUser && (
        <div className="shrink-0 border-t border-[#522653] px-3 py-2">
          <div className="flex items-center gap-2 px-1 py-1.5 rounded hover:bg-[#350D36] cursor-pointer transition-colors">
            <div className="relative">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-[26px] h-[26px] rounded-md object-cover"
              />
              <div className="absolute -bottom-0.5 -right-0.5 w-[10px] h-[10px] bg-[#2BAC76] border-2 border-[#3F0E40] rounded-full" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[13px] font-bold text-white truncate block">{currentUser.name}</span>
            </div>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={onLogout}
                    className="w-7 h-7 rounded flex items-center justify-center hover:bg-[#522653] transition-colors"
                  >
                    <LogOut size={14} className="text-white/60" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top"><p>Sign out</p></TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      )}

      {/* Create Channel Dialog */}
      <Dialog open={showCreateChannel} onOpenChange={setShowCreateChannel}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-[22px] font-bold">Create a channel</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-[14px] text-gray-500">
              Channels are where your team communicates. They're best when organized around a topic — #marketing, for example.
            </p>
            {createError && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2 text-[13px]">
                {createError}
              </div>
            )}
            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-1.5">Name</label>
              <div className="relative">
                <Hash size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''))}
                  placeholder="e.g. plan-budget"
                  className="w-full h-[40px] pl-9 pr-3 border border-gray-300 rounded-md text-[15px] outline-none focus:border-[#611f69] focus:ring-1 focus:ring-[#611f69]"
                  maxLength={80}
                />
              </div>
            </div>
            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-1.5">Description <span className="font-normal text-gray-400">(optional)</span></label>
              <input
                type="text"
                value={newChannelDesc}
                onChange={(e) => setNewChannelDesc(e.target.value)}
                placeholder="What's this channel about?"
                className="w-full h-[40px] px-3 border border-gray-300 rounded-md text-[15px] outline-none focus:border-[#611f69] focus:ring-1 focus:ring-[#611f69]"
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[15px] font-bold text-gray-900">Make private</p>
                <p className="text-[13px] text-gray-500">Only specific people can view this channel</p>
              </div>
              <button
                onClick={() => setNewChannelPrivate(!newChannelPrivate)}
                className={`w-10 h-6 rounded-full transition-colors ${newChannelPrivate ? 'bg-[#007A5A]' : 'bg-gray-300'}`}
              >
                <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${newChannelPrivate ? 'translate-x-[18px]' : 'translate-x-[2px]'}`} />
              </button>
            </div>
          </div>
          <DialogFooter>
            <button
              onClick={() => setShowCreateChannel(false)}
              className="px-4 h-9 text-[14px] font-bold text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateChannel}
              disabled={!newChannelName.trim() || creating}
              className="px-4 h-9 text-[14px] font-bold text-white bg-[#007A5A] hover:bg-[#006B4F] rounded-md transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {creating && <Loader2 size={14} className="animate-spin" />}
              Create
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New DM Dialog */}
      <Dialog open={showNewDM} onOpenChange={setShowNewDM}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-[22px] font-bold">Direct message</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <p className="text-[14px] text-gray-500 mb-4">Select a person to start a conversation.</p>
            {otherUsers.length === 0 ? (
              <p className="text-center text-gray-400 py-8 text-[14px]">No other users registered yet. Invite someone to join!</p>
            ) : (
              <div className="space-y-1 max-h-[300px] overflow-y-auto">
                {otherUsers.map(u => (
                  <button
                    key={u.id}
                    onClick={() => {
                      onStartDM(u.id);
                      setShowNewDM(false);
                    }}
                    className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="relative">
                      <img src={u.avatar} alt={u.name} className="w-9 h-9 rounded-lg object-cover" />
                      <div className={`absolute -bottom-0.5 -right-0.5 w-[10px] h-[10px] rounded-full border-2 border-white ${u.online ? 'bg-[#2BAC76]' : 'bg-gray-300'}`} />
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-[15px] text-gray-900">{u.name}</p>
                      {u.title && <p className="text-[13px] text-gray-500">{u.title}</p>}
                    </div>
                    {u.online && (
                      <span className="ml-auto text-[11px] text-[#2BAC76] font-bold bg-[#2BAC76]/10 px-2 py-0.5 rounded-full">Online</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const OnlineUserItem = ({ user, isSelf, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 w-full px-4 py-[4px] text-[14px] text-white/80 hover:bg-[#350D36] transition-colors ${isSelf ? 'cursor-default' : 'cursor-pointer'}`}
  >
    <div className="relative shrink-0">
      <img
        src={user.avatar}
        alt={user.name}
        className="w-5 h-5 rounded-[4px] object-cover"
      />
      <div className="absolute -bottom-0.5 -right-0.5 w-[8px] h-[8px] bg-[#2BAC76] rounded-full border-[1.5px] border-[#3F0E40]" />
    </div>
    <span className="truncate flex-1 text-left">
      {user.name}{isSelf ? ' (you)' : ''}
    </span>
  </button>
);

const NavItem = ({ icon, label, badge }) => (
  <button className="flex items-center gap-2 w-full px-4 py-[5px] text-[15px] text-white/70 hover:bg-[#350D36] transition-colors group">
    <span className="opacity-70 group-hover:opacity-100">{icon}</span>
    <span className="flex-1 text-left">{label}</span>
    {badge > 0 && (
      <span className="bg-[#CD2553] text-white text-[12px] font-bold px-[6px] py-[1px] rounded-full min-w-[18px] text-center">
        {badge}
      </span>
    )}
  </button>
);

const SectionHeader = ({ label, isOpen, onToggle, onAdd }) => (
  <div className="flex items-center justify-between pl-3.5 pr-3 py-[6px] mt-2 group cursor-pointer hover:bg-[#350D36] transition-colors"
    onClick={onToggle}
  >
    <div className="flex items-center gap-0.5">
      {isOpen ? <ChevronDown size={12} className="text-white/70" /> : <ChevronRight size={12} className="text-white/70" />}
      <span className="text-[15px] text-white/70 ml-1">{label}</span>
    </div>
    {onAdd && (
      <button
        onClick={(e) => { e.stopPropagation(); onAdd(); }}
        className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded flex items-center justify-center hover:bg-[#522653] transition-all"
      >
        <Plus size={14} className="text-white/70" />
      </button>
    )}
  </div>
);

const ChannelItem = ({ channel, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 w-full px-4 py-[5px] text-[15px] transition-colors ${
      isActive
        ? 'bg-[#1164A3] text-white'
        : 'text-white/70 hover:bg-[#350D36]'
    }`}
  >
    {channel.isPrivate ? <Lock size={14} className="shrink-0 opacity-70" /> : <Hash size={14} className="shrink-0 opacity-70" />}
    <span className={`truncate flex-1 text-left ${channel.unread > 0 && !isActive ? 'font-bold text-white' : ''}`}>
      {channel.name}
    </span>
    {channel.unread > 0 && !isActive && (
      <span className="bg-[#CD2553] text-white text-[12px] font-bold px-[6px] py-[1px] rounded-full min-w-[18px] text-center shrink-0">
        {channel.unread}
      </span>
    )}
  </button>
);

const DMItem = ({ dm, user, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 w-full px-4 py-[5px] text-[15px] transition-colors ${
      isActive
        ? 'bg-[#1164A3] text-white'
        : 'text-white/70 hover:bg-[#350D36]'
    }`}
  >
    <div className="relative shrink-0">
      <img
        src={user.avatar}
        alt={user.name}
        className="w-5 h-5 rounded-[4px] object-cover"
      />
      <div className={`absolute -bottom-0.5 -right-0.5 w-[9px] h-[9px] rounded-full border-[1.5px] ${
        isActive ? 'border-[#1164A3]' : 'border-[#3F0E40]'
      } ${user.online ? 'bg-[#2BAC76]' : 'bg-transparent border-white/40'}`}
      />
    </div>
    <span className={`truncate flex-1 text-left ${dm.unread > 0 && !isActive ? 'font-bold text-white' : ''}`}>
      {user.name}
    </span>
    {dm.unread > 0 && !isActive && (
      <span className="bg-[#CD2553] text-white text-[12px] font-bold px-[6px] py-[1px] rounded-full min-w-[18px] text-center shrink-0">
        {dm.unread}
      </span>
    )}
  </button>
);

export default Sidebar;
