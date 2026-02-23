import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Smile, MessageSquare, MoreHorizontal, Bookmark, Share, Pin,
  Hash, Lock, ArrowRight, X, ChevronDown
} from 'lucide-react';
import { messages, dmMessages, threadMessages, getUserById, getChannelById, getDMUser, currentUser } from '../data/mock';
import { ScrollArea } from './ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import MessageComposer from './MessageComposer';
import TopBar from './TopBar';

const ChatArea = ({ activeChannel, activeDM, onSelectChannel }) => {
  const [openThread, setOpenThread] = useState(null);
  const [allMessages, setAllMessages] = useState(messages);
  const [allDmMessages, setAllDmMessages] = useState(dmMessages);
  const [allThreadMessages, setAllThreadMessages] = useState(threadMessages);
  const [threadReply, setThreadReply] = useState('');
  const messagesEndRef = useRef(null);

  const currentMessages = activeChannel
    ? (allMessages[activeChannel] || [])
    : activeDM
      ? (allDmMessages[activeDM] || [])
      : [];

  const channel = activeChannel ? getChannelById(activeChannel) : null;
  const dmUser = activeDM ? getDMUser(activeDM) : null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages.length, activeChannel, activeDM]);

  const handleSendMessage = useCallback((text) => {
    const newMsg = {
      id: `msg_${Date.now()}`,
      channelId: activeChannel || '',
      userId: currentUser.id,
      text,
      timestamp: new Date().toISOString(),
      reactions: [],
      threadCount: 0,
      threadUsers: [],
    };
    if (activeChannel) {
      setAllMessages(prev => ({
        ...prev,
        [activeChannel]: [...(prev[activeChannel] || []), newMsg],
      }));
    } else if (activeDM) {
      setAllDmMessages(prev => ({
        ...prev,
        [activeDM]: [...(prev[activeDM] || []), newMsg],
      }));
    }
  }, [activeChannel, activeDM]);

  const handleSendThreadReply = useCallback((text) => {
    if (!openThread) return;
    const newReply = {
      id: `tr_${Date.now()}`,
      userId: currentUser.id,
      text,
      timestamp: new Date().toISOString(),
    };
    setAllThreadMessages(prev => ({
      ...prev,
      [openThread]: [...(prev[openThread] || []), newReply],
    }));
    // Increment thread count on parent
    if (activeChannel) {
      setAllMessages(prev => ({
        ...prev,
        [activeChannel]: (prev[activeChannel] || []).map(m =>
          m.id === openThread
            ? { ...m, threadCount: (m.threadCount || 0) + 1, threadUsers: [...new Set([...(m.threadUsers || []), currentUser.id])] }
            : m
        ),
      }));
    }
  }, [openThread, activeChannel]);

  const handleAddReaction = useCallback((messageId, emoji) => {
    if (activeChannel) {
      setAllMessages(prev => ({
        ...prev,
        [activeChannel]: (prev[activeChannel] || []).map(m => {
          if (m.id !== messageId) return m;
          const existingReaction = m.reactions.find(r => r.emoji === emoji);
          if (existingReaction) {
            if (existingReaction.users.includes(currentUser.id)) {
              return {
                ...m,
                reactions: m.reactions.map(r =>
                  r.emoji === emoji
                    ? { ...r, users: r.users.filter(u => u !== currentUser.id) }
                    : r
                ).filter(r => r.users.length > 0)
              };
            }
            return {
              ...m,
              reactions: m.reactions.map(r =>
                r.emoji === emoji
                  ? { ...r, users: [...r.users, currentUser.id] }
                  : r
              )
            };
          }
          return {
            ...m,
            reactions: [...m.reactions, { emoji, users: [currentUser.id] }]
          };
        })
      }));
    }
  }, [activeChannel]);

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

  const quickReactions = ['👍', '✅', '👀', '🎉', '🔥', '❤️'];

  return (
    <div className="flex flex-1 h-full overflow-hidden">
      {/* Main Chat */}
      <div className="flex flex-col flex-1 min-w-0">
        <TopBar activeChannel={activeChannel} activeDM={activeDM} />

        {/* Messages */}
        <ScrollArea className="flex-1">
          <div className="px-4 pt-4">
            {/* Channel welcome */}
            {channel && currentMessages.length > 0 && (
              <div className="mb-6 pt-8">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center">
                    {channel.isPrivate ? <Lock size={18} className="text-gray-600" /> : <Hash size={20} className="text-gray-600" />}
                  </div>
                  <h2 className="text-[22px] font-[900] text-gray-900">{channel.name}</h2>
                </div>
                <p className="text-[15px] text-gray-600">{channel.description}</p>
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
                />
              );
            })}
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
          replies={allThreadMessages[openThread] || []}
          onClose={() => setOpenThread(null)}
          onSendReply={handleSendThreadReply}
          formatTimestamp={formatTimestamp}
          channelName={channel?.name || ''}
        />
      )}
    </div>
  );
};

const MessageItem = ({ message, formatTimestamp, onOpenThread, onAddReaction, quickReactions }) => {
  const [showActions, setShowActions] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const user = getUserById(message.userId);
  if (!user) return null;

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
          {message.threadCount !== undefined && (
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
          )}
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
          src={user.avatar}
          alt={user.name}
          className="w-9 h-9 rounded-lg object-cover mt-0.5 shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="font-bold text-[15px] text-gray-900 cursor-pointer hover:underline">
              {user.name}
            </span>
            {user.isBot && (
              <span className="text-[11px] bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded font-medium">APP</span>
            )}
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
                    reaction.users.includes('u1')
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
                {message.threadUsers.slice(0, 3).map(uid => {
                  const tUser = getUserById(uid);
                  return tUser ? (
                    <img key={uid} src={tUser.avatar} alt="" className="w-5 h-5 rounded-[4px] border border-white object-cover" />
                  ) : null;
                })}
              </div>
              <span className="text-[13px] text-[#1264A3] font-bold group-hover/thread:underline">
                {message.threadCount} {message.threadCount === 1 ? 'reply' : 'replies'}
              </span>
              <span className="text-[12px] text-gray-500">Last reply {formatTimestamp(message.timestamp)}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const renderMessageText = (text) => {
  // Handle code blocks
  if (text.includes('```')) {
    const parts = text.split(/(```[\s\S]*?```)/g);
    return parts.map((part, i) => {
      if (part.startsWith('```') && part.endsWith('```')) {
        const code = part.slice(3, -3);
        const firstNewline = code.indexOf('\n');
        const lang = firstNewline > 0 ? code.slice(0, firstNewline) : '';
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

const formatInlineText = (text) => {
  // Bold: *text*
  // Links: https://...
  // @mentions: @word
  const parts = text.split(/(\*[^*]+\*|https?:\/\/[^\s]+|@\w+)/g);
  return parts.map((part, i) => {
    if (part.startsWith('*') && part.endsWith('*')) {
      return <strong key={i}>{part.slice(1, -1)}</strong>;
    }
    if (part.match(/^https?:\/\//)) {
      return (
        <a key={i} href={part} target="_blank" rel="noopener noreferrer"
           className="text-[#1264A3] hover:underline">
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

const ThreadPanel = ({ messageId, parentMessage, replies, onClose, onSendReply, formatTimestamp, channelName }) => {
  const parentUser = parentMessage ? getUserById(parentMessage.userId) : null;
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [replies.length]);

  return (
    <div className="w-[400px] border-l border-gray-200 flex flex-col bg-white shrink-0">
      {/* Thread header */}
      <div className="h-[49px] flex items-center justify-between px-4 border-b border-gray-200 shrink-0">
        <div>
          <h3 className="font-bold text-[15px] text-gray-900">Thread</h3>
          <span className="text-[12px] text-gray-500">#{channelName}</span>
        </div>
        <div className="flex items-center gap-1">
          <button className="w-7 h-7 rounded flex items-center justify-center hover:bg-gray-100 transition-colors">
            <ChevronDown size={16} className="text-gray-500" />
          </button>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded flex items-center justify-center hover:bg-gray-100 transition-colors"
          >
            <X size={16} className="text-gray-500" />
          </button>
        </div>
      </div>

      {/* Thread messages */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          {/* Parent message */}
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

          {/* Reply count */}
          {replies.length > 0 && (
            <div className="flex items-center my-3">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="px-3 text-[13px] text-gray-500 font-medium">
                {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
              </span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>
          )}

          {/* Replies */}
          {replies.map(reply => {
            const replyUser = getUserById(reply.userId);
            if (!replyUser) return null;
            return (
              <div key={reply.id} className="flex gap-2 py-2 hover:bg-[#F8F8F8] rounded px-2 -mx-2 transition-colors">
                <img src={replyUser.avatar} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0" />
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold text-[15px] text-gray-900">{replyUser.name}</span>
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

      {/* Thread composer */}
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
