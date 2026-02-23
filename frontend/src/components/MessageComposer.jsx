import React, { useState, useRef } from 'react';
import {
  Bold, Italic, Strikethrough, Code, Link2, ListOrdered, List,
  AtSign, Smile, Paperclip, Send, Plus, Video,
  Mic, ChevronDown, Type, Hash, Lock
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

const MessageComposer = ({ channelName, isPrivate, isDM, dmUserName, onSendMessage }) => {
  const [message, setMessage] = useState('');
  const [showFormatting, setShowFormatting] = useState(true);
  const textareaRef = useRef(null);

  const placeholder = isDM
    ? `Message ${dmUserName}`
    : `Message ${isPrivate ? '🔒' : '#'}${channelName}`;

  const handleSubmit = () => {
    if (message.trim()) {
      onSendMessage(message.trim());
      setMessage('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = (e) => {
    setMessage(e.target.value);
    // Auto resize
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
    }
  };

  const FormatButton = ({ icon: Icon, tooltip, size = 16 }) => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button className="w-7 h-7 rounded flex items-center justify-center hover:bg-gray-200 transition-colors text-gray-500 hover:text-gray-700">
            <Icon size={size} />
          </button>
        </TooltipTrigger>
        <TooltipContent><p>{tooltip}</p></TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  return (
    <div className="px-4 pb-4 pt-1">
      <div className="border border-gray-300 rounded-lg overflow-hidden focus-within:border-gray-400 focus-within:shadow-sm transition-all">
        {/* Formatting toolbar */}
        {showFormatting && (
          <div className="flex items-center gap-0.5 px-2 py-1 border-b border-gray-200 bg-gray-50/50">
            <FormatButton icon={Bold} tooltip="Bold" />
            <FormatButton icon={Italic} tooltip="Italic" />
            <FormatButton icon={Strikethrough} tooltip="Strikethrough" />
            <div className="w-px h-4 bg-gray-300 mx-1" />
            <FormatButton icon={Link2} tooltip="Link" />
            <FormatButton icon={ListOrdered} tooltip="Ordered list" />
            <FormatButton icon={List} tooltip="Bulleted list" />
            <div className="w-px h-4 bg-gray-300 mx-1" />
            <FormatButton icon={Code} tooltip="Code" />
          </div>
        )}

        {/* Text input */}
        <textarea
          ref={textareaRef}
          value={message}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={1}
          className="w-full px-3 py-2.5 text-[15px] text-gray-900 placeholder-gray-500 outline-none resize-none bg-transparent leading-[1.46]"
          style={{ minHeight: '38px', maxHeight: '200px' }}
        />

        {/* Bottom toolbar */}
        <div className="flex items-center justify-between px-2 py-1">
          <div className="flex items-center gap-0.5">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors text-gray-500">
                    <Plus size={20} />
                  </button>
                </TooltipTrigger>
                <TooltipContent><p>Attach</p></TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <FormatButton icon={Type} tooltip="Formatting" size={18} />
            <FormatButton icon={Smile} tooltip="Emoji" size={18} />
            <FormatButton icon={AtSign} tooltip="Mention someone" size={18} />
            <FormatButton icon={Video} tooltip="Record video clip" size={18} />
            <FormatButton icon={Mic} tooltip="Record audio clip" size={18} />
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handleSubmit}
              disabled={!message.trim()}
              className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
                message.trim()
                  ? 'bg-[#007A5A] hover:bg-[#006B4F] text-white'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              <Send size={16} />
            </button>
            <button className="w-8 h-8 rounded flex items-center justify-center hover:bg-gray-200 transition-colors text-gray-500">
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageComposer;
