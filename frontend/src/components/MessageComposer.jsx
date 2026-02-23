import React, { useState, useRef } from 'react';
import {
  Bold, Italic, Strikethrough, Code, Link2, ListOrdered, List,
  AtSign, Smile, Send, Plus, Video,
  Mic, ChevronDown, Type, ImagePlus, X, Loader2
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import api from '../services/api';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const MessageComposer = ({ channelName, isPrivate, isDM, dmUserName, onSendMessage }) => {
  const [message, setMessage] = useState('');
  const [showFormatting, setShowFormatting] = useState(true);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  const placeholder = isDM
    ? `Message ${dmUserName}`
    : `Message ${isPrivate ? '\ud83d\udd12' : '#'}${channelName}`;

  const handleSubmit = async () => {
    if (!message.trim() && !imageFile) return;

    let imageUrl = null;
    if (imageFile) {
      setUploading(true);
      try {
        const formData = new FormData();
        formData.append('file', imageFile);
        const res = await api.post('/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        imageUrl = res.data.url;
      } catch (err) {
        console.error('Upload failed:', err);
      } finally {
        setUploading(false);
      }
    }

    const text = imageUrl
      ? (message.trim() ? `${message.trim()}\n${BACKEND_URL}${imageUrl}` : `${BACKEND_URL}${imageUrl}`)
      : message.trim();

    if (text) {
      onSendMessage(text);
    }

    setMessage('');
    setImagePreview(null);
    setImageFile(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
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
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Only image files are allowed');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('File too large. Max 10MB.');
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImagePreview(null);
    setImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const FormatButton = ({ icon: Icon, tooltip, size = 16, onClick }) => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={onClick}
            className="w-7 h-7 rounded flex items-center justify-center hover:bg-gray-200 transition-colors text-gray-500 hover:text-gray-700"
          >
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

        {/* Image Preview */}
        {imagePreview && (
          <div className="px-3 pt-2">
            <div className="relative inline-block">
              <img
                src={imagePreview}
                alt="Preview"
                className="h-20 rounded-lg border border-gray-200 object-cover"
              />
              <button
                onClick={removeImage}
                className="absolute -top-2 -right-2 w-5 h-5 bg-gray-800 text-white rounded-full flex items-center justify-center hover:bg-gray-700 transition-colors"
              >
                <X size={12} />
              </button>
            </div>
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
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors text-gray-500"
                  >
                    <Plus size={20} />
                  </button>
                </TooltipTrigger>
                <TooltipContent><p>Attach file</p></TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <FormatButton icon={ImagePlus} tooltip="Upload image" size={18} onClick={() => fileInputRef.current?.click()} />
            <FormatButton icon={Type} tooltip="Formatting" size={18} />
            <FormatButton icon={Smile} tooltip="Emoji" size={18} />
            <FormatButton icon={AtSign} tooltip="Mention someone" size={18} />
            <FormatButton icon={Video} tooltip="Record video clip" size={18} />
            <FormatButton icon={Mic} tooltip="Record audio clip" size={18} />
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handleSubmit}
              disabled={(!message.trim() && !imageFile) || uploading}
              className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
                (message.trim() || imageFile) && !uploading
                  ? 'bg-[#007A5A] hover:bg-[#006B4F] text-white'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              {uploading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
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
