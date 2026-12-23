import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCheck,
  EyeOff,
  Heart,
  Music2,
  Phone,
  Search,
  Send,
  Smile,
  Video,
  Wallpaper,
  X,
} from 'lucide-react';
import { ChatMessageItem, ChatThread, LIMITS, SongInfo } from '../types';
import { BACKGROUND_PRESETS, formatTimeAgo } from '../data/presets';
import { SongPickerModal } from './SongPickerModal';

interface ChatViewProps {
  threads: ChatThread[];
  messages: ChatMessageItem[];
  chatBgUrl: string | null;
  chatBgPresetId: string;
  hideSeenReceipts: boolean;
  hideTypingIndicator: boolean;
  accentButtonClass: string;
  currentUsername?: string;
  onSendMessage: (threadId: string, text: string) => void;
  onChangeChatBgPreset: (presetId: string) => void;
  onUploadCustomChatBg: (file: File) => void;
}

const REACTION_EMOJIS = ['❤️', '😂', '🔥', '👍', '🎵'];

export function ChatView({
  threads,
  messages,
  chatBgUrl,
  chatBgPresetId,
  hideSeenReceipts,
  hideTypingIndicator,
  accentButtonClass,
  currentUsername = 'mitra_member',
  onSendMessage,
  onChangeChatBgPreset,
  onUploadCustomChatBg,
}: ChatViewProps) {
  const [selectedThreadId, setSelectedThreadId] = useState<string>(threads[0]?.id || '');
  // On mobile, open the clean Instagram-style DM inbox first
  const [showListOnMobile, setShowListOnMobile] = useState(true);
  const [threadSearch, setThreadSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [showSongPicker, setShowSongPicker] = useState(false);
  const [reactionTargetId, setReactionTargetId] = useState<string | null>(null);
  const [reactions, setReactions] = useState<Record<string, string>>({});
  const [callNotice, setCallNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeThread = threads.find((t) => t.id === selectedThreadId) || threads[0];
  const threadMessages = messages.filter((m) => m.threadId === activeThread?.id);

  const filteredThreads = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.displayName.toLowerCase().includes(q) ||
        t.username.toLowerCase().includes(q)
    );
  }, [threads, threadSearch]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [threadMessages.length, selectedThreadId]);

  const flashCallNotice = (msg: string) => {
    setCallNotice(msg);
    window.setTimeout(() => setCallNotice((curr) => (curr === msg ? null : curr)), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !activeThread) return;
    onSendMessage(activeThread.id, trimmed.slice(0, LIMITS.CHAT_MESSAGE_MAX));
    setDraft('');
  };

  const handleSendQuickSong = (song: SongInfo | null) => {
    if (!song || !activeThread) return;
    onSendMessage(activeThread.id, `🎵 Song shared: "${song.title}" · ${song.artist}`);
  };

  const toggleReaction = (msgId: string, emoji: string) => {
    setReactions((prev) => {
      const next = { ...prev };
      if (next[msgId] === emoji) delete next[msgId];
      else next[msgId] = emoji;
      return next;
    });
    setReactionTargetId(null);
  };

  return (
    <div className="bg-white dark:bg-slate-950 sm:gb-glass sm:rounded-3xl sm:border sm:border-slate-900/10 dark:sm:border-white/10 overflow-hidden grid grid-cols-1 md:grid-cols-[270px_1fr] min-h-[calc(100dvh-64px)] sm:min-h-[580px] sm:mb-10">
      {/* DM INBOX / THREAD LIST */}
      <aside
        className={`flex flex-col border-r border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 ${
          showListOnMobile ? 'flex' : 'hidden md:flex'
        }`}
      >
        {/* Clean Instagram DM Header */}
        <div className="px-4 pt-3.5 pb-2.5 space-y-3 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-[18px] font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {currentUsername}
              </h2>
              <p className="text-[11px] text-slate-500">
                {hideSeenReceipts ? 'Hide seen active' : 'Messages · Read receipts on'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowBgPicker((v) => !v)}
              aria-label="Change chat wallpaper"
              className="min-w-[38px] min-h-[38px] rounded-full bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-white flex items-center justify-center shrink-0"
            >
              <Wallpaper className="w-4 h-4" />
            </button>
          </div>

          {/* Rounded pill search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={threadSearch}
              onChange={(e) => setThreadSearch(e.target.value)}
              placeholder="Search messages or @ID"
              className="w-full h-9 pl-9 pr-8 rounded-full bg-slate-100 dark:bg-white/10 text-[13px] text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none"
            />
            {threadSearch && (
              <button
                type="button"
                onClick={() => setThreadSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Online friends / Notes strip */}
          <div className="flex items-start gap-3 overflow-x-auto no-scrollbar pt-1 pb-0.5">
            {threads.map((thread) => (
              <button
                key={`note-${thread.id}`}
                type="button"
                onClick={() => {
                  setSelectedThreadId(thread.id);
                  setShowListOnMobile(false);
                }}
                className="flex flex-col items-center gap-1 shrink-0 w-[60px]"
              >
                <div className="relative">
                  <img
                    src={thread.avatarUrl}
                    alt={thread.displayName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-white/15"
                  />
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-950" />
                </div>
                <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate w-full text-center">
                  {thread.displayName.split(' ')[0]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Message thread rows */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100/80 dark:divide-white/5 pb-16 md:pb-2">
          <div className="px-4 py-2 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white">Messages</span>
            <span className="text-[11px] font-medium text-slate-500">
              {filteredThreads.length} chats
            </span>
          </div>
          {filteredThreads.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500">
              No matching chats found.
            </p>
          ) : (
            filteredThreads.map((thread) => {
              const lastMsg = [...messages].reverse().find((m) => m.threadId === thread.id);
              const isActive = thread.id === activeThread?.id;
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => {
                    setSelectedThreadId(thread.id);
                    setShowListOnMobile(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                    isActive
                      ? 'md:bg-slate-100 dark:md:bg-white/10'
                      : 'hover:bg-slate-50 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={thread.avatarUrl}
                      alt={thread.displayName}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-white/15"
                    />
                    <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-950" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[14px] font-semibold text-slate-900 dark:text-white truncate">
                        {thread.displayName}
                      </p>
                      {lastMsg && (
                        <span className="text-[10.5px] text-slate-400 shrink-0">
                          {formatTimeAgo(lastMsg.createdAtMs)}
                        </span>
                      )}
                    </div>
                    <p className="text-[12.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {lastMsg ? lastMsg.text : thread.lastActive}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* ACTIVE CHAT ROOM */}
      <div
        className={`relative flex flex-col min-h-[calc(100dvh-64px)] sm:min-h-[580px] pb-16 sm:pb-0 ${
          showListOnMobile ? 'hidden md:flex' : 'flex'
        }`}
      >
        {chatBgUrl && (
          <img
            src={chatBgUrl}
            alt="Chat wallpaper"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div
          className={`absolute inset-0 ${
            chatBgUrl
              ? 'bg-slate-950/55 backdrop-blur-[2px]'
              : 'bg-slate-50 dark:bg-slate-950'
          }`}
        />

        {/* Active Chat Header */}
        <div
          className={`relative z-10 flex items-center justify-between gap-2 px-3 py-2.5 border-b ${
            chatBgUrl
              ? 'border-white/15 bg-black/35 backdrop-blur-md text-white'
              : 'border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 text-slate-900 dark:text-white'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setShowListOnMobile(true)}
              aria-label="Back to messages"
              className="md:hidden min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            {activeThread && (
              <>
                <div className="relative shrink-0">
                  <img
                    src={activeThread.avatarUrl}
                    alt={activeThread.displayName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover border border-white/30"
                  />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white dark:border-slate-950" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate leading-tight">
                    {activeThread.displayName}
                  </p>
                  <p className={`text-[11px] truncate ${chatBgUrl ? 'text-white/75' : 'text-slate-500'}`}>
                    @{activeThread.username}
                    {hideTypingIndicator ? ' · Typing hidden' : ''}
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                flashCallNotice(`Audio call preview for @${activeThread?.username || 'friend'}`)
              }
              aria-label="Audio call"
              className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10"
            >
              <Phone className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={() =>
                flashCallNotice(`Video call preview for @${activeThread?.username || 'friend'}`)
              }
              aria-label="Video call"
              className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10"
            >
              <Video className="w-[19px] h-[19px]" />
            </button>
            <button
              type="button"
              onClick={() => setShowBgPicker((v) => !v)}
              aria-label="Chat wallpaper"
              className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10"
            >
              <Wallpaper className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        {/* Inline quick call preview notice */}
        {callNotice && (
          <div className="relative z-20 mx-auto mt-2 px-3.5 py-1.5 rounded-full bg-slate-950/90 text-white text-xs font-medium shadow-lg">
            {callNotice}
          </div>
        )}

        {/* Quick Chat Wallpaper Picker */}
        {showBgPicker && (
          <div className="relative z-10 px-4 py-3 bg-black/70 backdrop-blur-md border-b border-white/15 flex items-center gap-2 overflow-x-auto no-scrollbar">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  onUploadCustomChatBg(f);
                  setShowBgPicker(false);
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="h-12 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-medium whitespace-nowrap shrink-0"
            >
              + Photo
            </button>
            {BACKGROUND_PRESETS.filter((p) => p.imageUrl).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onChangeChatBgPreset(preset.id);
                  setShowBgPicker(false);
                }}
                className={`w-10 h-12 rounded-xl overflow-hidden border-2 shrink-0 ${
                  chatBgPresetId === preset.id ? 'border-amber-400' : 'border-transparent opacity-80'
                }`}
              >
                <img
                  src={preset.imageUrl}
                  alt={preset.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        {/* Messages Feed */}
        <div className="relative z-10 flex-1 p-4 space-y-3 overflow-y-auto max-h-[calc(100dvh-200px)] sm:max-h-[430px]">
          {threadMessages.length === 0 ? (
            <div className="py-12 text-center space-y-1.5">
              <p className={`text-sm font-semibold ${chatBgUrl ? 'text-white' : 'text-slate-800 dark:text-slate-200'}`}>
                Say hi to {activeThread?.displayName}
              </p>
              <p className={`text-xs ${chatBgUrl ? 'text-white/70' : 'text-slate-500'}`}>
                Send a message or tap the music button to share a song.
              </p>
            </div>
          ) : (
            threadMessages.map((msg) => {
              const isMe = msg.sender === 'me';
              const isSongCard = msg.text.startsWith('🎵');
              const reaction = reactions[msg.id];
              const pickerOpen = reactionTargetId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div className="relative group max-w-[80%]">
                    <div
                      onClick={() =>
                        setReactionTargetId((curr) => (curr === msg.id ? null : msg.id))
                      }
                      className={`cursor-pointer rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                        isSongCard
                          ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-medium rounded-br-md border border-amber-200/50'
                          : isMe
                            ? 'bg-amber-500 text-slate-950 rounded-br-md'
                            : chatBgUrl
                              ? 'bg-black/60 text-white backdrop-blur-md border border-white/15 rounded-bl-md'
                              : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-white/10 rounded-bl-md'
                      }`}
                    >
                      {isSongCard ? (
                        <div className="flex items-start gap-2">
                          <Music2 className="w-4 h-4 mt-0.5 shrink-0" />
                          <span>{msg.text.replace(/^🎵\s*/, '')}</span>
                        </div>
                      ) : (
                        <p>{msg.text}</p>
                      )}
                      <div
                        className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                          isMe || isSongCard
                            ? 'text-slate-900/70'
                            : chatBgUrl
                              ? 'text-white/60'
                              : 'text-slate-400'
                        }`}
                      >
                        <span>{formatTimeAgo(msg.createdAtMs)}</span>
                        {isMe &&
                          (hideSeenReceipts ? (
                            <EyeOff className="w-3 h-3" aria-label="Seen hidden" />
                          ) : (
                            <CheckCheck className="w-3.5 h-3.5" aria-label="Seen" />
                          ))}
                      </div>
                    </div>

                    {/* Reaction pill */}
                    {reaction && (
                      <button
                        type="button"
                        onClick={() => toggleReaction(msg.id, reaction)}
                        className={`absolute -bottom-2.5 ${
                          isMe ? 'right-2' : 'left-2'
                        } px-1.5 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/15 text-xs shadow`}
                      >
                        {reaction}
                      </button>
                    )}

                    {/* Quick emoji reaction picker */}
                    {pickerOpen && (
                      <div
                        className={`absolute -top-10 ${
                          isMe ? 'right-0' : 'left-0'
                        } z-20 flex items-center gap-1 px-2 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 shadow-xl`}
                      >
                        {REACTION_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => toggleReaction(msg.id, emoji)}
                            className="w-7 h-7 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-sm flex items-center justify-center transition-transform active:scale-125"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Modern Rounded Chat Composer */}
        <form
          onSubmit={handleSubmit}
          className={`relative z-10 p-2.5 border-t flex items-center gap-1.5 ${
            chatBgUrl
              ? 'border-white/15 bg-black/45 backdrop-blur-md'
              : 'border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950'
          }`}
        >
          <button
            type="button"
            onClick={() => setShowSongPicker(true)}
            aria-label="Send a song"
            title="Share a song"
            className="min-w-[38px] min-h-[38px] rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 active:scale-90 transition-transform"
          >
            <Music2 className="w-[18px] h-[18px]" />
          </button>

          <div className="relative flex-1 min-w-0">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={LIMITS.CHAT_MESSAGE_MAX}
              placeholder="Message..."
              className={`w-full h-10 pl-4 pr-9 rounded-full text-sm focus:outline-none ${
                chatBgUrl
                  ? 'bg-white/15 border border-white/20 text-white placeholder:text-white/60'
                  : 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white placeholder:text-slate-500'
              }`}
            />
            <button
              type="button"
              onClick={() => setDraft((d) => `${d}😊`)}
              aria-label="Insert smile emoji"
              className={`absolute right-2 top-1/2 -translate-y-1/2 ${
                chatBgUrl ? 'text-white/70' : 'text-slate-500'
              }`}
            >
              <Smile className="w-4 h-4" />
            </button>
          </div>

          {draft.trim() ? (
            <button
              type="submit"
              aria-label="Send message"
              className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-90 ${accentButtonClass}`}
            >
              <Send className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => activeThread && onSendMessage(activeThread.id, '❤️')}
              aria-label="Send heart"
              className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-rose-500 shrink-0 active:scale-125 transition-transform"
            >
              <Heart className="w-5 h-5 fill-rose-500" />
            </button>
          )}
        </form>
      </div>

      {showSongPicker && (
        <SongPickerModal
          title={`Send song to @${activeThread?.username || 'friend'}`}
          accentButtonClass={accentButtonClass}
          onSelect={handleSendQuickSong}
          onClose={() => setShowSongPicker(false)}
        />
      )}
    </div>
  );
}
