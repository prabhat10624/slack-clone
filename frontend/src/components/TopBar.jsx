import React, { useState } from 'react';
import {
  Hash, Lock, ChevronDown, Search, Star, Users,
  Phone, Pin, MoreVertical, ListFilter, Headphones,
  HelpCircle, Clock
} from 'lucide-react';
import { getChannelById, getDMUser, channels } from '../data/mock';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

const TopBar = ({ activeChannel, activeDM, onOpenThread }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const channel = activeChannel ? getChannelById(activeChannel) : null;
  const dmUser = activeDM ? getDMUser(activeDM) : null;

  return (
    <div className="flex flex-col border-b border-gray-200 bg-white">
      {/* Top toolbar */}
      <div className="h-[38px] flex items-center justify-center px-4 border-b border-gray-100">
        <div className={`relative flex items-center w-full max-w-[720px] h-[26px] rounded-md transition-all ${
          searchFocused ? 'ring-2 ring-[#1164A3] bg-white shadow-sm' : 'bg-gray-100 hover:bg-gray-200/70'
        }`}>
          <Search size={14} className="absolute left-2 text-gray-500" />
          <input
            type="text"
            placeholder="Search Acme Corp"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            className="w-full h-full pl-7 pr-3 text-[13px] bg-transparent outline-none placeholder-gray-500"
          />
          <div className="absolute right-2 flex items-center gap-1">
            <ListFilter size={13} className="text-gray-400" />
          </div>
        </div>
        <div className="absolute right-4 flex items-center gap-0.5">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="w-7 h-7 rounded flex items-center justify-center hover:bg-gray-100 transition-colors">
                  <Clock size={16} className="text-gray-500" />
                </button>
              </TooltipTrigger>
              <TooltipContent><p>History</p></TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="w-7 h-7 rounded flex items-center justify-center hover:bg-gray-100 transition-colors">
                  <HelpCircle size={16} className="text-gray-500" />
                </button>
              </TooltipTrigger>
              <TooltipContent><p>Help</p></TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* Channel Header */}
      <div className="h-[49px] flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          {channel && (
            <>
              <button className="flex items-center gap-1 hover:bg-gray-100 rounded-md px-1.5 py-1 transition-colors">
                {channel.isPrivate ? <Lock size={16} className="text-gray-600" /> : <Hash size={18} className="text-gray-600 font-bold" />}
                <span className="font-[900] text-[18px] text-gray-900">{channel.name}</span>
                <ChevronDown size={16} className="text-gray-500" />
              </button>
            </>
          )}
          {dmUser && (
            <button className="flex items-center gap-2 hover:bg-gray-100 rounded-md px-1.5 py-1 transition-colors">
              <span className="font-[900] text-[18px] text-gray-900">{dmUser.name}</span>
              <div className={`w-2.5 h-2.5 rounded-full ${dmUser.online ? 'bg-[#2BAC76]' : 'border-2 border-gray-400'}`} />
            </button>
          )}
          {channel && (
            <span className="text-gray-500 text-[13px] hidden lg:block truncate max-w-[300px] ml-1">
              {channel.topic}
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {channel && (
            <>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className="h-7 rounded flex items-center gap-1 px-2 hover:bg-gray-100 transition-colors text-gray-600">
                      <Users size={16} />
                      <span className="text-[13px]">{channel.members}</span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent><p>View all members</p></TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </>
          )}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="w-7 h-7 rounded flex items-center justify-center hover:bg-gray-100 transition-colors">
                  <Pin size={16} className="text-gray-500" />
                </button>
              </TooltipTrigger>
              <TooltipContent><p>Pinned messages</p></TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="w-7 h-7 rounded flex items-center justify-center hover:bg-gray-100 transition-colors">
                  <Headphones size={16} className="text-gray-500" />
                </button>
              </TooltipTrigger>
              <TooltipContent><p>Start huddle</p></TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="w-7 h-7 rounded flex items-center justify-center hover:bg-gray-100 transition-colors">
                  <MoreVertical size={16} className="text-gray-500" />
                </button>
              </TooltipTrigger>
              <TooltipContent><p>More</p></TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    </div>
  );
};

export default TopBar;
