'use client';

import { useState, useEffect, useRef } from 'react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  audioPath?: string | null;
}

interface Conversation {
  id: string;
  title: string | null;
  messages: Message[];
}

export default function Home() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConv, setCurrentConv] = useState<Conversation | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  const audioRef = useRef<HTMLAudioElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentConv?.messages]);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => setRecordingTime(t => t + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingTime(0);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isRecording]);

  const loadConversations = async () => {
    const res = await fetch('/api/conversations');
    const data = await res.json();
    setConversations(data);
  };

  const startNewConversation = async () => {
    setProcessing(true);
    try {
      const res = await fetch('/api/conversations', { method: 'POST' });
      const conv = await res.json();
      setConversations(prev => [conv, ...prev]);
      setCurrentConv(conv);

      // Auto-play greeting
      if (conv.messages[0]?.audioPath) {
        setTimeout(() => playAudio(conv.messages[0].audioPath), 300);
      }
    } finally {
      setProcessing(false);
    }
  };

  const loadConversation = async (id: string) => {
    const res = await fetch(`/api/conversations/${id}`);
    const conv = await res.json();
    setCurrentConv(conv);
  };

  const playAudio = (url: string | null | undefined) => {
    if (audioRef.current && url) {
      audioRef.current.src = url;
      audioRef.current.play().catch(() => { });
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());
        await processAudio(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch {
      alert('Cannot access microphone');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processAudio = async (audioBlob: Blob) => {
    if (!currentConv) return;
    setProcessing(true);

    try {
      // Transcribe
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      const sttRes = await fetch('/api/stt', { method: 'POST', body: formData });
      const { text } = await sttRes.json();

      if (!text?.trim()) {
        alert('No speech detected');
        return;
      }

      // Add user message locally
      const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text };
      setCurrentConv(prev => prev ? { ...prev, messages: [...prev.messages, userMsg] } : null);

      // Send to AI
      const res = await fetch(`/api/conversations/${currentConv.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();

      // Add AI message
      const aiMsg: Message = { id: data.id, role: 'assistant', content: data.message, audioPath: data.audioUrl };
      setCurrentConv(prev => prev ? { ...prev, messages: [...prev.messages, aiMsg] } : null);

      // Auto-play
      if (data.audioUrl) playAudio(data.audioUrl);
    } catch (err) {
      console.error(err);
      alert('Error processing audio');
    } finally {
      setProcessing(false);
    }
  };

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  const endConversation = async () => {
    if (!currentConv) return;
    if (!confirm('End this conversation? Audio files will be deleted.')) return;

    setProcessing(true);
    try {
      await fetch(`/api/conversations/${currentConv.id}`, { method: 'DELETE' });
      setConversations(prev => prev.filter(c => c.id !== currentConv.id));
      setCurrentConv(null);
    } catch (err) {
      console.error(err);
      alert('Error ending conversation');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="h-screen flex bg-gray-100">
      {/* Sidebar */}
      <div className="w-72 bg-white border-r flex flex-col">
        <div className="p-4 border-b">
          <button
            onClick={startNewConversation}
            disabled={processing}
            className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition disabled:opacity-50"
          >
            + New Conversation
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.map(conv => (
            <button
              key={conv.id}
              onClick={() => loadConversation(conv.id)}
              className={`w-full p-4 text-left hover:bg-gray-50 border-b transition ${currentConv?.id === conv.id ? 'bg-blue-50' : ''
                }`}
            >
              <div className="font-medium text-gray-900 truncate">
                {conv.title || 'New Conversation'}
              </div>
              <div className="text-sm text-gray-500 truncate">
                {conv.messages?.[0]?.content?.slice(0, 40) || '...'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {currentConv ? (
          <>
            {/* Header */}
            <div className="bg-white border-b px-6 py-4 flex justify-between items-center">
              <div>
                <h1 className="font-semibold text-gray-900">{currentConv.title || 'Conversation'}</h1>
                <p className="text-sm text-gray-500">Practice English with AI</p>
              </div>
              <button
                onClick={endConversation}
                disabled={processing}
                className="px-4 py-2 bg-red-500 text-white text-sm font-medium rounded-lg hover:bg-red-600 transition disabled:opacity-50"
              >
                End
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-2xl mx-auto space-y-4">
                {currentConv.messages.map(msg => (
                  <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] ${msg.role === 'assistant' ? 'flex gap-3' : ''}`}>
                      {msg.role === 'assistant' && (
                        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center shrink-0 mt-1">
                          <span className="text-white text-sm">AI</span>
                        </div>
                      )}
                      <div>
                        <div className={`rounded-2xl px-4 py-3 ${msg.role === 'user'
                            ? 'bg-blue-600 text-white rounded-br-md'
                            : 'bg-white shadow-sm border text-gray-800 rounded-bl-md'
                          }`}>
                          <p className="text-sm leading-relaxed">{msg.content}</p>
                        </div>
                        {msg.audioPath && msg.role === 'assistant' && (
                          <button
                            onClick={() => playAudio(msg.audioPath)}
                            className="mt-1 text-xs text-gray-400 hover:text-blue-600 flex items-center gap-1"
                          >
                            🔊 Play
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {processing && (
                  <div className="flex justify-start">
                    <div className="bg-white shadow-sm border rounded-2xl px-4 py-3">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Record Button */}
            <div className="bg-white border-t px-6 py-6">
              <div className="max-w-2xl mx-auto flex flex-col items-center">
                {isRecording && (
                  <div className="mb-3 flex items-center gap-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="text-gray-700 font-medium">{formatTime(recordingTime)}</span>
                  </div>
                )}
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={processing}
                  className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${isRecording
                      ? 'bg-red-500 scale-110 shadow-lg shadow-red-200'
                      : 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200 hover:scale-105'
                    } disabled:opacity-50`}
                >
                  {isRecording ? (
                    <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    </svg>
                  ) : (
                    <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z" />
                    </svg>
                  )}
                </button>
                <p className="mt-3 text-gray-500 text-sm">
                  {isRecording ? 'Tap to stop' : processing ? 'Processing...' : 'Tap to speak'}
                </p>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">AI Conversation</h2>
              <p className="text-gray-500 mb-6">Practice speaking English with AI</p>
              <button
                onClick={startNewConversation}
                disabled={processing}
                className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition disabled:opacity-50"
              >
                Start Conversation
              </button>
            </div>
          </div>
        )}
      </div>

      <audio ref={audioRef} className="hidden" />
    </div>
  );
}
