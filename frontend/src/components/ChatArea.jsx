import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Smile, MessageSquare, MoreHorizontal, Bookmark, Share,
  Hash, Lock, X, ChevronDown, Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { ScrollArea } from './ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import MessageComposer from './MessageComposer';
import TopBar from './TopBar';

const ChatArea = ({ activeChannel, activeDM, channels, dmConversations, users, onSelectChannel }) => {
  const { user: currentUser } = useAuth();
  const [openThread, setOpenThread] = useState(null);
  const [channelMessages, setChannelMessages] = useState([]);
  const [dmMsgs, setDmMsgs] = useState([]);
  const [threadReplies, setThreadReplies] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const messagesEndRef = useRef(null);
  const pollRef = useRef(null);

  const channel = channels.find(c => c.id === activeChannel);
  const dmConvo = dmConversations.find(d => d.id === activeDM);
  const dmUser = dmConvo?.user;

  const currentMessages = activeChannel ? channelMessages : activeDM ? dmMsgs : [];

  const getUserById = useCallback((userId) => {
    return users.find(u => u.id === userId);
  }, [users]);

  // Fetch messages
  const fetchMessages = useCallback(async () => {
    if (activeChannel) {
      try {
        const res = await api.get(`/messages/${activeChannel}`);
        setChannelMessages(res.data);
        // Mark as read while viewing
        api.post(`/channels/${activeChannel}/read`).catch(() => {});
      } catch (err) { console.error(err); }
    } else if (activeDM) {
      try {
        const res = await api.get(`/dm/${activeDM}/messages`);
        setDmMsgs(res.data);
        // Mark as read while viewing
        api.post(`/dm/${activeDM}/read`).catch(() => {});
      } catch (err) { console.error(err); }
    }
  }, [activeChannel, activeDM]);

  useEffect(() => {
    setOpenThread(null);
    setChannelMessages([]);
    setDmMsgs([]);
    setLoadingMsgs(true);
    fetchMessages().finally(() => setLoadingMsgs(false));

    // Poll for new messages every 3 seconds
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(fetchMessages, 3000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [activeChannel, activeDM, fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages.length]);

  // Fetch thread replies
  const fetchThread = useCallback(async (messageId) => {
    try {
      const res = await api.get(`/messages/${messageId}/thread`);
      setThreadReplies(res.data);
    } catch (err) { console.error(err); }
  }, []);

  useEffect(() => {
    if (openThread) {
      fetchThread(openThread);
      const threadPoll = setInterval(() => fetchThread(openThread), 3000);
      return () => clearInterval(threadPoll);
    }
  }, [openThread, fetchThread]);

  const handleSendMessage = useCallback(async (text) => {
    if (activeChannel) {
      try {
        const res = await api.post('/messages', { channelId: activeChannel, text });
        setChannelMessages(prev => [...prev, res.data]);
      } catch (err) { console.error(err); }
    } else if (activeDM) {
      try {
        const res = await api.post(`/dm/${activeDM}/messages`, { text });
        setDmMsgs(prev => [...prev, res.data]);
      } catch (err) { console.error(err); }
    }
  }, [activeChannel, activeDM]);

  const handleSendThreadReply = useCallback(async (text) => {
    if (!openThread) return;
    try {
      const res = await api.post(`/messages/${openThread}/thread`, { text });
      setThreadReplies(prev => [...prev, res.data]);
      // Refresh main messages to get updated thread count
      fetchMessages();
    } catch (err) { console.error(err); }
  }, [openThread, fetchMessages]);

  const handleAddReaction = useCallback(async (messageId, emoji) => {
    try {
      const res = await api.post(`/messages/${messageId}/reactions`, { emoji });
      // Update local state
      if (activeChannel) {
        setChannelMessages(prev => prev.map(m =>
          m.id === messageId ? { ...m, reactions: res.data.reactions } : m
        ));
      } else if (activeDM) {
        setDmMsgs(prev => prev.map(m =>
          m.id === messageId ? { ...m, reactions: res.data.reactions } : m
        ));
      }
    } catch (err) { console.error(err); }
  }, [activeChannel, activeDM]);

  const formatTimestamp = (ts) => {
    const date = new Date(ts);
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const formatDate = (ts) => {
    const date = new Date(ts);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  };

  // Group messages by date
  const groupedMessages = [];
  let lastDate = '';
  currentMessages.forEach(msg => {
    const dateStr = formatDate(msg.timestamp);
    if (dateStr !== lastDate) {
      groupedMessages.push({ type: 'date', date: dateStr });
      lastDate = dateStr;
    }
    groupedMessages.push({ type: 'message', ...msg });
  });

  const quickReactions = ['\ud83d\udc4d', '\u2705', '\ud83d\udc40', '\ud83c\udf89', '\ud83d\udd25', '\u2764\ufe0f'];

  // Empty state
  if (!activeChannel && !activeDM) {
    return (
      <div className="flex flex-1 h-full items-center justify-center bg-white">
        <div className="text-center">
          <Hash size={48} className="text-gray-300 mx-auto mb-4" />
          <h2 className="text-[22px] font-bold text-gray-900 mb-2">Welcome to Slack</h2>
          <p className="text-gray-500 text-[15px]">Select a channel or start a direct message to begin.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 h-full overflow-hidden">
      {/* Main Chat */}
      <div className="flex flex-col flex-1 min-w-0">
        <TopBar activeChannel={activeChannel} activeDM={activeDM} channel={channel} dmUser={dmUser} />

        {/* Messages */}
        <ScrollArea className="flex-1">
          <div className="px-4 pt-4">
            {/* Channel welcome */}
            {channel && (
              <div className="mb-6 pt-8">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center">
                    {channel.isPrivate ? <Lock size={18} className="text-gray-600" /> : <Hash size={20} className="text-gray-600" />}
                  </div>
                  <h2 className="text-[22px] font-[900] text-gray-900">{channel.name}</h2>
                </div>
                <p className="text-[15px] text-gray-600">
                  {channel.description || `This is the very beginning of the #${channel.name} channel.`}
                </p>
              </div>
            )}

            {dmUser && (
              <div className="mb-6 pt-8">
                <div className="flex items-center gap-3 mb-2">
                  <img src={dmUser.avatar} alt={dmUser.name} className="w-12 h-12 rounded-lg object-cover" />
                  <div>
                    <h2 className="text-[22px] font-[900] text-gray-900">{dmUser.name}</h2>
                    {dmUser.title && <p className="text-[14px] text-gray-500">{dmUser.title}</p>}
                  </div>
                </div>
                <p className="text-[15px] text-gray-600">
                  This is the very beginning of your direct message history with <strong>{dmUser.name}</strong>.
                </p>
              </div>
            )}

            {loadingMsgs && currentMessages.length === 0 && (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin w-6 h-6 border-2 border-gray-300 border-t-[#611f69] rounded-full" />
              </div>
            )}

            {groupedMessages.map((item, i) => {
              if (item.type === 'date') {
                return (
                  <div key={`date-${i}`} className="flex items-center my-4">
                    <div className="flex-1 h-px bg-gray-200" />
                    <button className="px-4 py-1 text-[13px] font-bold text-gray-900 bg-white border border-gray-200 rounded-full hover:shadow-sm transition-shadow">
                      {item.date}
                    </button>
                    <div className="flex-1 h-px bg-gray-200" />
                  </div>
                );
              }
              return (
                <MessageItem
                  key={item.id}
                  message={item}
                  formatTimestamp={formatTimestamp}
                  onOpenThread={setOpenThread}
                  onAddReaction={handleAddReaction}
                  quickReactions={quickReactions}
                  getUserById={getUserById}
                  currentUserId={currentUser?.id}
                />
              );
            })}

            {!loadingMsgs && currentMessages.length === 0 && (
              <p className="text-center text-gray-400 py-8 text-[14px]">No messages yet. Be the first to say something!</p>
            )}

            <div ref={messagesEndRef} className="h-4" />
          </div>
        </ScrollArea>

        <MessageComposer
          channelName={channel?.name || ''}
          isPrivate={channel?.isPrivate}
          isDM={!!dmUser}
          dmUserName={dmUser?.name || ''}
          onSendMessage={handleSendMessage}
        />
      </div>

      {/* Thread Panel */}
      {openThread && (
        <ThreadPanel
          messageId={openThread}
          parentMessage={currentMessages.find(m => m.id === openThread)}
          replies={threadReplies}
          onClose={() => setOpenThread(null)}
          onSendReply={handleSendThreadReply}
          formatTimestamp={formatTimestamp}
          channelName={channel?.name || ''}
          getUserById={getUserById}
        />
      )}
    </div>
  );
};

const MessageItem = ({ message, formatTimestamp, onOpenThread, onAddReaction, quickReactions, getUserById, currentUserId }) => {
  const [showActions, setShowActions] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const user = getUserById(message.userId);

  return (
    <div
      className="relative group px-4 -mx-4 py-2 hover:bg-[#F8F8F8] transition-colors rounded"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => { setShowActions(false); setShowReactionPicker(false); }}
    >
      {/* Hover actions */}
      {showActions && (
        <div className="absolute -top-3 right-4 flex items-center bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden z-20">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => setShowReactionPicker(!showReactionPicker)}
                  className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-500"
                >
                  <Smile size={16} />
                </button>
              </TooltipTrigger>
              <TooltipContent><p>Add reaction</p></TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => onOpenThread(message.id)}
                  className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-500"
                >
                  <MessageSquare size={16} />
                </button>
              </TooltipTrigger>
              <TooltipContent><p>Reply in thread</p></TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-500">
                  <Bookmark size={16} />
                </button>
              </TooltipTrigger>
              <TooltipContent><p>Save for later</p></TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-500">
                  <MoreHorizontal size={16} />
                </button>
              </TooltipTrigger>
              <TooltipContent><p>More actions</p></TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}

      {/* Quick reaction picker */}
      {showReactionPicker && (
        <div className="absolute -top-12 right-4 flex items-center gap-1 bg-white border border-gray-200 rounded-lg shadow-lg px-2 py-1.5 z-30">
          {quickReactions.map(emoji => (
            <button
              key={emoji}
              onClick={() => { onAddReaction(message.id, emoji); setShowReactionPicker(false); }}
              className="w-8 h-8 rounded hover:bg-gray-100 transition-colors text-lg flex items-center justify-center"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <img
          src={user?.avatar || `https://ui-avatars.com/api/?name=U&background=ccc&color=fff&size=150`}
          alt={user?.name || 'User'}
          className="w-9 h-9 rounded-lg object-cover mt-0.5 shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="font-bold text-[15px] text-gray-900 cursor-pointer hover:underline">
              {user?.name || 'Unknown User'}
            </span>
            <span className="text-[12px] text-gray-500 cursor-pointer hover:underline">
              {formatTimestamp(message.timestamp)}
            </span>
          </div>
          <div className="text-[15px] text-gray-900 leading-[1.46] whitespace-pre-wrap break-words">
            {renderMessageText(message.text)}
          </div>

          {/* Reactions */}
          {message.reactions && message.reactions.length > 0 && (
            <div className="flex items-center gap-1 mt-1 flex-wrap">
              {message.reactions.map((reaction, idx) => (
                <button
                  key={idx}
                  onClick={() => onAddReaction(message.id, reaction.emoji)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] border transition-colors ${
                    reaction.users.includes(currentUserId)
                      ? 'bg-[#E8F5FA] border-[#1164A3] text-[#1164A3]'
                      : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <span>{reaction.emoji}</span>
                  <span className="font-medium">{reaction.users.length}</span>
                </button>
              ))}
              <button className="w-6 h-6 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-100 transition-colors">
                <Smile size={14} className="text-gray-400" />
              </button>
            </div>
          )}

          {/* Thread indicator */}
          {message.threadCount > 0 && (
            <button
              onClick={() => onOpenThread(message.id)}
              className="flex items-center gap-2 mt-1 group/thread hover:bg-white/80 rounded-md p-1 -ml-1 transition-colors"
            >
              <div className="flex -space-x-1">
                {(message.threadUsers || []).slice(0, 3).map(uid => {
                  const tUser = getUserById(uid);
                  return tUser ? (
                    <img key={uid} src={tUser.avatar} alt="" className="w-5 h-5 rounded-[4px] border border-white object-cover" />
                  ) : null;
                })}
              </div>
              <span className="text-[13px] text-[#1264A3] font-bold group-hover/thread:underline">
                {message.threadCount} {message.threadCount === 1 ? 'reply' : 'replies'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const renderMessageText = (text) => {
  if (!text) return null;
  if (text.includes('```')) {
    const parts = text.split(/(```[\s\S]*?```)/g);
    return parts.map((part, i) => {
      if (part.startsWith('```') && part.endsWith('```')) {
        const code = part.slice(3, -3);
        const firstNewline = code.indexOf('\n');
        const codeContent = firstNewline > 0 ? code.slice(firstNewline + 1) : code;
        return (
          <pre key={i} className="bg-gray-100 border border-gray-200 rounded-md p-3 my-1 text-[13px] font-mono overflow-x-auto">
            <code>{codeContent}</code>
          </pre>
        );
      }
      return <span key={i}>{formatInlineText(part)}</span>;
    });
  }
  return formatInlineText(text);
};

const isImageUrl = (url) => {
  return /\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i.test(url) || url.includes('/api/uploads/');
};

const formatInlineText = (text) => {
  if (!text) return null;
  const parts = text.split(/(\*[^*]+\*|https?:\/\/[^\s]+|@\w+)/g);
  return parts.map((part, i) => {
    if (part.startsWith('*') && part.endsWith('*')) {
      return <strong key={i}>{part.slice(1, -1)}</strong>;
    }
    if (part.match(/^https?:\/\//)) {
      if (isImageUrl(part)) {
        return (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="block my-1">
            <img
              src={part}
              alt="Shared image"
              className="max-w-[360px] max-h-[300px] rounded-lg border border-gray-200 object-contain cursor-pointer hover:shadow-md transition-shadow"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          </a>
        );
      }
      return (
        <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-[#1264A3] hover:underline">
          {part}
        </a>
      );
    }
    if (part.startsWith('@')) {
      return (
        <span key={i} className="bg-[#E8F5FA] text-[#1264A3] rounded px-0.5 cursor-pointer hover:bg-[#CCE5F0]">
          {part}
        </span>
      );
    }
    return part;
  });
};

const ThreadPanel = ({ messageId, parentMessage, replies, onClose, onSendReply, formatTimestamp, channelName, getUserById }) => {
  const parentUser = parentMessage ? getUserById(parentMessage.userId) : null;
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [replies.length]);

  return (
    <div className="w-[400px] border-l border-gray-200 flex flex-col bg-white shrink-0">
      <div className="h-[49px] flex items-center justify-between px-4 border-b border-gray-200 shrink-0">
        <div>
          <h3 className="font-bold text-[15px] text-gray-900">Thread</h3>
          {channelName && <span className="text-[12px] text-gray-500">#{channelName}</span>}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onClose} className="w-7 h-7 rounded flex items-center justify-center hover:bg-gray-100 transition-colors">
            <X size={16} className="text-gray-500" />
          </button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4">
          {parentMessage && parentUser && (
            <div className="pb-3 mb-3 border-b border-gray-200">
              <div className="flex gap-2">
                <img src={parentUser.avatar} alt="" className="w-9 h-9 rounded-lg object-cover" />
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold text-[15px] text-gray-900">{parentUser.name}</span>
                    <span className="text-[12px] text-gray-500">{formatTimestamp(parentMessage.timestamp)}</span>
                  </div>
                  <div className="text-[15px] text-gray-900 leading-[1.46] whitespace-pre-wrap">
                    {renderMessageText(parentMessage.text)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {replies.length > 0 && (
            <div className="flex items-center my-3">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="px-3 text-[13px] text-gray-500 font-medium">
                {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
              </span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>
          )}

          {replies.map(reply => {
            const replyUser = getUserById(reply.userId);
            return (
              <div key={reply.id} className="flex gap-2 py-2 hover:bg-[#F8F8F8] rounded px-2 -mx-2 transition-colors">
                <img src={replyUser?.avatar || `https://ui-avatars.com/api/?name=U&background=ccc&color=fff&size=150`} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0" />
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold text-[15px] text-gray-900">{replyUser?.name || 'User'}</span>
                    <span className="text-[12px] text-gray-500">{formatTimestamp(reply.timestamp)}</span>
                  </div>
                  <div className="text-[15px] text-gray-900 leading-[1.46]">{reply.text}</div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      <div className="border-t border-gray-200">
        <MessageComposer
          channelName="thread"
          isDM={false}
          dmUserName=""
          onSendMessage={onSendReply}
        />
      </div>
    </div>
  );
};

export default ChatArea;
