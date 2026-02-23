import React, { useState } from 'react';
import {
  Hash, Lock, ChevronDown, ChevronRight, Plus, MessageSquare,
  Search, Bell, MoreVertical, PenSquare, Bookmark,
  MoreHorizontal, ArrowDownUp, Headphones, Circle, Users, FileText
} from 'lucide-react';
import { workspace, channels, directMessages, users, currentUser } from '../data/mock';
import { ScrollArea } from './ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

const Sidebar = ({ activeChannel, activeDM, onSelectChannel, onSelectDM }) => {
  const [channelsOpen, setChannelsOpen] = useState(true);
  const [dmsOpen, setDmsOpen] = useState(true);
  const [starredOpen, setStarredOpen] = useState(true);

  const starredChannels = channels.filter(c => c.starred);
  const unstarredChannels = channels.filter(c => !c.starred);

  const getUserById = (userId) => users.find(u => u.id === userId);

  return (
    <div className="sidebar-container flex flex-col h-full bg-[#3F0E40] text-white select-none">
      {/* Workspace Header */}
      <div className="flex items-center justify-between px-4 h-[49px] border-b border-[#522653] shrink-0 hover:bg-[#350D36] cursor-pointer">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-[900] text-[18px] text-white truncate">{workspace.name}</span>
          <ChevronDown size={16} className="text-white/70 shrink-0" />
        </div>
        <div className="flex items-center gap-1">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[#522653] transition-colors">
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
          {/* Quick Nav */}
          <NavItem icon={<MessageSquare size={16} />} label="Threads" />
          <NavItem icon={<Bell size={16} />} label="Activity" badge={3} />
          <NavItem icon={<Bookmark size={16} />} label="Saved items" />
          <NavItem icon={<Users size={16} />} label="People & user groups" />
          <NavItem icon={<MoreHorizontal size={16} />} label="More" />

          {/* Starred Section */}
          <SectionHeader
            label="Starred"
            isOpen={starredOpen}
            onToggle={() => setStarredOpen(!starredOpen)}
          />
          {starredOpen && starredChannels.map(ch => (
            <ChannelItem
              key={ch.id}
              channel={ch}
              isActive={activeChannel === ch.id}
              onClick={() => onSelectChannel(ch.id)}
            />
          ))}

          {/* Channels Section */}
          <SectionHeader
            label="Channels"
            isOpen={channelsOpen}
            onToggle={() => setChannelsOpen(!channelsOpen)}
            onAdd={() => {}}
          />
          {channelsOpen && unstarredChannels.map(ch => (
            <ChannelItem
              key={ch.id}
              channel={ch}
              isActive={activeChannel === ch.id}
              onClick={() => onSelectChannel(ch.id)}
            />
          ))}
          {channelsOpen && (
            <button className="flex items-center gap-2 w-full px-4 py-[5px] text-[15px] text-white/70 hover:bg-[#350D36] transition-colors">
              <Plus size={16} className="opacity-70" />
              <span>Add channels</span>
            </button>
          )}

          {/* Direct Messages Section */}
          <SectionHeader
            label="Direct messages"
            isOpen={dmsOpen}
            onToggle={() => setDmsOpen(!dmsOpen)}
            onAdd={() => {}}
          />
          {dmsOpen && directMessages.map(dm => {
            const user = getUserById(dm.userId);
            if (!user) return null;
            return (
              <DMItem
                key={dm.id}
                dm={dm}
                user={user}
                isActive={activeDM === dm.id}
                onClick={() => onSelectDM(dm.id)}
              />
            );
          })}
        </div>
      </ScrollArea>

      {/* User Footer */}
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
          <Headphones size={16} className="text-white/60 shrink-0" />
        </div>
      </div>
    </div>
  );
};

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
    <span className={`truncate flex-1 text-left ${channel.unread > 0 ? 'font-bold text-white' : ''}`}>
      {channel.name}
    </span>
    {channel.unread > 0 && (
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
        style={!user.online ? { borderWidth: '1.5px' } : {}}
      />
    </div>
    <span className={`truncate flex-1 text-left ${dm.unread > 0 ? 'font-bold text-white' : ''}`}>
      {user.name}
      {user.isBot && <span className="ml-1 text-[10px] bg-white/20 px-1 rounded">APP</span>}
    </span>
    {dm.unread > 0 && (
      <span className="bg-[#CD2553] text-white text-[12px] font-bold px-[6px] py-[1px] rounded-full min-w-[18px] text-center shrink-0">
        {dm.unread}
      </span>
    )}
  </button>
);

export default Sidebar;
