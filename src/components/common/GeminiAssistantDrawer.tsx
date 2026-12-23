import React, { useState } from 'react';
import { MessageSquare, Send, X, Loader2 } from 'lucide-react';
import { useHostel } from '../../context/HostelContext';

export function GeminiAssistantDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useHostel();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant' | 'error'; text: string }>>([
    {
      role: 'assistant',
      text: 'Hello! I can answer general questions about the 10 connected hostels, available facilities, fees, and how the permanent Student ID transfer workflow operates. Please do not share passwords or private contact information.',
    },
  ]);

  if (!open) return null;

  const askAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setInput('');
    setLoading(true);

    try {
      const resp = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          hostels: state.hostels.map((h) => ({
            name: h.name,
            location: h.location,
            facilities: h.facilities,
            capacity: h.capacity,
            occupied: h.occupied,
            monthlyFee: h.monthlyFee,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setMessages((prev) => [
          ...prev,
          { role: 'error', text: data.error || 'The assistant is currently unavailable.' },
        ]);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', text: data.answer }]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'error', text: 'Could not reach the server. Please verify the application server is running.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 no-print">
      <div className="w-full max-w-md bg-white dark:bg-[#111B2E] h-full flex flex-col border-l border-slate-200 dark:border-slate-800 shadow-lg">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-[#14B8A6]" />
            <div>
              <h2 className="text-sm font-semibold text-[#142B4A] dark:text-white">Hostel Assistant</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Information only · Human staff approve all requests</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close assistant"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-[#142B4A] text-white ml-8'
                  : m.role === 'error'
                  ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800 mr-4'
                  : 'bg-[#F4F6FA] dark:bg-slate-800/70 text-[#263238] dark:text-slate-200 mr-8'
              }`}
            >
              {m.text}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-[#14B8A6]" />
              <span>Checking hostel network details...</span>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              'Which hostels have single rooms?',
              'How does hostel transfer keep my ID?',
              'What is the lowest monthly fee?',
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setInput(prompt)}
                className="text-xs px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#14B8A6] transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
          <form onSubmit={askAssistant} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about hostels, facilities, or transfers..."
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-[#263238] dark:text-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-4 py-2 rounded-lg bg-[#142B4A] hover:bg-[#1C3A63] dark:bg-[#14B8A6] dark:text-[#0B192C] text-white text-sm font-medium disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
