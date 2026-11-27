'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import {
  Mic, MicOff, Square, Send, Volume2, VolumeX,
  Check, X, AlertCircle, Loader2, UserPlus,
} from 'lucide-react';
import { parseVoiceCommand, detectConfirmation, generateResponse, type ParsedCommand } from '@/lib/voice-parser';
import { formatINR, LANGUAGES, type LanguageCode } from '@/lib/utils';

interface VoiceMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: Date;
}

interface PendingAction {
  type: 'CREDIT' | 'PAYMENT' | 'ADD_CUSTOMER';
  customerId?: number;
  customerName: string;
  amount?: number;
  description?: string;
}

export default function VoiceAssistant() {
  const [messages, setMessages] = useState<VoiceMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Namaste! Main HisabBol hoon, aapka voice accounting assistant. Aap mujhe Hindi ya English mein bol sakte hain. Try karein: "Ramesh ko 500 ka udhaar diya"',
      timestamp: new Date(),
    },
  ]);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [textInput, setTextInput] = useState('');
  const [language, setLanguage] = useState<LanguageCode>('hi-IN');
  const [speakEnabled, setSpeakEnabled] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      synthRef.current = window.speechSynthesis;
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        setSpeechSupported(false);
      }
    }
  }, []);

  const speak = useCallback((text: string) => {
    if (!speakEnabled || !synthRef.current) return;
    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const langMap: Record<string, string> = { 'hi-IN': 'hi-IN', 'pa-IN': 'pa-IN', 'en-IN': 'en-IN' };
    utterance.lang = langMap[language] || 'hi-IN';
    utterance.rate = 0.9;
    utterance.pitch = 1;
    synthRef.current.speak(utterance);
  }, [speakEnabled, language]);

  const addMessage = useCallback((role: 'user' | 'assistant' | 'system', text: string) => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role,
      text,
      timestamp: new Date(),
    }]);
  }, []);

  const processCommand = useCallback(async (input: string) => {
    if (!input.trim()) return;
    setIsProcessing(true);
    setError(null);
    addMessage('user', input);

    const langShort = LANGUAGES.find(l => l.code === language)?.shortCode || 'hi';

    // If we have a pending action, check for confirmation
    if (pendingAction) {
      const confirmation = detectConfirmation(input);
      if (confirmation === 'confirm') {
        try {
          if (pendingAction.type === 'ADD_CUSTOMER') {
            const res = await fetch('/api/customers', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name: pendingAction.customerName }),
            });
            const data = await res.json();
            if (res.ok) {
              const msg = generateResponse('ADD_CUSTOMER_SUCCESS', { name: pendingAction.customerName }, langShort);
              addMessage('assistant', msg);
              speak(msg);
            } else if (data.duplicate) {
              addMessage('assistant', `Customer "${pendingAction.customerName}" already exists!`);
            } else {
              addMessage('system', `Error: ${data.error}`);
            }
          } else {
            // CREDIT or PAYMENT
            const res = await fetch('/api/transactions', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                customerId: pendingAction.customerId,
                type: pendingAction.type,
                amount: pendingAction.amount,
                description: pendingAction.description || `Voice: ${pendingAction.type} of ₹${pendingAction.amount}`,
              }),
            });
            const data = await res.json();
            if (res.ok) {
              const responseType = pendingAction.type === 'CREDIT' ? 'CREDIT_SUCCESS' : 'PAYMENT_SUCCESS';
              const msg = generateResponse(responseType, {
                name: pendingAction.customerName,
                amount: pendingAction.amount,
                balance: data.customer.balance,
              }, langShort);
              addMessage('assistant', msg);
              speak(msg);
            } else {
              addMessage('system', `Error: ${data.error}`);
            }
          }
        } catch (err) {
          addMessage('system', 'Database error. Transaction not saved.');
        }
        setPendingAction(null);
      } else if (confirmation === 'cancel') {
        const msg = generateResponse('CANCELLED', {}, langShort);
        addMessage('assistant', msg);
        speak(msg);
        setPendingAction(null);
      } else {
        addMessage('assistant', langShort === 'en'
          ? 'Please say "Yes" to confirm or "No" to cancel.'
          : 'Kripya "Haan" bolein confirm karne ke liye ya "Nahi" cancel karne ke liye.');
      }
      setIsProcessing(false);
      return;
    }

    // Parse the command
    const parsed: ParsedCommand = parseVoiceCommand(input);

    switch (parsed.type) {
      case 'DAILY_SUMMARY': {
        try {
          const res = await fetch('/api/dashboard');
          const data = await res.json();
          const msg = generateResponse('DAILY_SUMMARY', {
            count: data.todayTransactions,
            credit: data.todayCredit,
            payments: data.todayPayments,
          }, langShort);
          addMessage('assistant', msg);
          speak(msg);
        } catch {
          addMessage('system', 'Could not fetch today\'s summary.');
        }
        break;
      }

      case 'ADD_CUSTOMER': {
        if (!parsed.customerName) {
          const msg = generateResponse('NO_CUSTOMER', {}, langShort);
          addMessage('assistant', msg);
          speak(msg);
          break;
        }
        // Check if customer already exists
        try {
          const res = await fetch(`/api/customers?name=${encodeURIComponent(parsed.customerName)}`);
          const data = await res.json();
          if (data.customers && data.customers.length > 0) {
            addMessage('assistant', `Customer "${parsed.customerName}" already exists with balance ${formatINR(data.customers[0].balance)}`);
          } else {
            const msg = generateResponse('ADD_CUSTOMER_CONFIRM', { name: parsed.customerName }, langShort);
            addMessage('assistant', msg);
            speak(msg);
            setPendingAction({ type: 'ADD_CUSTOMER', customerName: parsed.customerName });
          }
        } catch {
          addMessage('system', 'Error checking customer.');
        }
        break;
      }

      case 'BALANCE': {
        if (!parsed.customerName) {
          const msg = generateResponse('NO_CUSTOMER', {}, langShort);
          addMessage('assistant', msg);
          speak(msg);
          break;
        }
        try {
          const res = await fetch(`/api/customers?name=${encodeURIComponent(parsed.customerName)}`);
          const data = await res.json();
          if (data.customers && data.customers.length === 1) {
            const msg = generateResponse('BALANCE_RESPONSE', {
              name: data.customers[0].name,
              balance: data.customers[0].balance,
            }, langShort);
            addMessage('assistant', msg);
            speak(msg);
          } else if (data.customers && data.customers.length > 1) {
            const msg = generateResponse('MULTIPLE_CUSTOMERS', { name: parsed.customerName }, langShort);
            addMessage('assistant', msg + '\n' + data.customers.map((c: any) => `• ${c.name} (${formatINR(c.balance)})`).join('\n'));
            speak(msg);
          } else {
            const msg = generateResponse('CUSTOMER_NOT_FOUND', { name: parsed.customerName }, langShort);
            addMessage('assistant', msg);
            speak(msg);
          }
        } catch {
          addMessage('system', 'Error fetching balance.');
        }
        break;
      }

      case 'CREDIT':
      case 'PAYMENT': {
        if (!parsed.customerName) {
          const msg = generateResponse('NO_CUSTOMER', {}, langShort);
          addMessage('assistant', msg);
          speak(msg);
          break;
        }
        if (!parsed.amount) {
          const msg = generateResponse('NO_AMOUNT', {}, langShort);
          addMessage('assistant', msg);
          speak(msg);
          break;
        }

        // Find customer
        try {
          const res = await fetch(`/api/customers?name=${encodeURIComponent(parsed.customerName)}`);
          const data = await res.json();

          if (data.customers && data.customers.length === 1) {
            const customer = data.customers[0];
            const responseType = parsed.type === 'CREDIT' ? 'CREDIT_CONFIRM' : 'PAYMENT_CONFIRM';
            const msg = generateResponse(responseType, {
              name: customer.name,
              amount: parsed.amount,
            }, langShort);
            addMessage('assistant', msg);
            speak(msg);
            setPendingAction({
              type: parsed.type,
              customerId: customer.id,
              customerName: customer.name,
              amount: parsed.amount,
            });
          } else if (data.customers && data.customers.length > 1) {
            const msg = generateResponse('MULTIPLE_CUSTOMERS', { name: parsed.customerName }, langShort);
            addMessage('assistant', msg + '\n' + data.customers.map((c: any) => `• ${c.name}`).join('\n'));
            speak(msg);
          } else {
            const msg = generateResponse('CUSTOMER_NOT_FOUND', { name: parsed.customerName }, langShort);
            addMessage('assistant', msg);
            speak(msg);
            setPendingAction({
              type: 'ADD_CUSTOMER',
              customerName: parsed.customerName,
            });
          }
        } catch {
          addMessage('system', 'Error looking up customer.');
        }
        break;
      }

      default: {
        const msg = generateResponse('NOT_UNDERSTOOD', {}, langShort);
        addMessage('assistant', msg);
        speak(msg);
      }
    }

    setIsProcessing(false);
  }, [addMessage, language, pendingAction, speak]);

  const startListening = useCallback(() => {
    setError(null);
    if (!speechSupported) {
      setError('Speech recognition is not supported in this browser. Please use text input.');
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setTranscript('');
    };

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += t;
        } else {
          interimTranscript += t;
        }
      }
      setTranscript(finalTranscript || interimTranscript);
      if (finalTranscript) {
        processCommand(finalTranscript);
      }
    };

    recognition.onerror = (event: any) => {
      setIsListening(false);
      if (event.error === 'not-allowed') {
        setError('Microphone access denied. Please allow microphone permission and try again, or use text input below.');
      } else if (event.error === 'no-speech') {
        setError("Couldn't hear anything. Please try again or use text input.");
      } else {
        setError("Couldn't hear clearly. Please try again.");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [language, speechSupported, processCommand]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  }, []);

  const handleTextSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (textInput.trim()) {
      processCommand(textInput.trim());
      setTextInput('');
    }
  }, [textInput, processCommand]);

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] lg:h-[calc(100vh-2rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="page-header flex items-center gap-2">
            <Mic className="w-7 h-7 text-primary-600" />
            Voice Assistant
          </h1>
          <p className="page-subheader">Speak to manage your accounts</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="input-field py-2 text-sm w-32"
          >
            {LANGUAGES.map(lang => (
              <option key={lang.code} value={lang.code}>
                {lang.labelNative}
              </option>
            ))}
          </select>
          <button
            onClick={() => setSpeakEnabled(!speakEnabled)}
            className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
            title={speakEnabled ? 'Mute responses' : 'Enable voice responses'}
          >
            {speakEnabled ? <Volume2 className="w-5 h-5 text-primary-600" /> : <VolumeX className="w-5 h-5 text-gray-400" />}
          </button>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 card overflow-y-auto p-4 space-y-3 mb-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-primary-600 text-white rounded-br-md'
                  : msg.role === 'system'
                  ? 'bg-red-50 text-red-700 border border-red-200 rounded-bl-md'
                  : 'bg-gray-100 text-navy-800 rounded-bl-md'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {isProcessing && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-primary-600" />
              <span className="text-sm text-gray-500">Processing...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-3 flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Live Transcript */}
      {isListening && transcript && (
        <div className="mb-3 bg-primary-50 border border-primary-200 rounded-xl px-4 py-3 text-sm text-primary-700">
          <span className="font-medium">Hearing: </span>{transcript}
        </div>
      )}

      {/* Pending Action Banner */}
      {pendingAction && (
        <div className="mb-3 bg-accent-50 border border-accent-200 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-accent-700 font-medium mb-2">
            <AlertCircle className="w-4 h-4" />
            Waiting for confirmation
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => processCommand('haan')}
              className="btn-success text-xs py-1.5 px-3 flex items-center gap-1"
            >
              <Check className="w-3 h-3" /> Confirm
            </button>
            <button
              onClick={() => processCommand('nahi')}
              className="btn-danger text-xs py-1.5 px-3 flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Cancel
            </button>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="space-y-3">
        {/* Mic Button */}
        <div className="flex justify-center">
          <button
            onClick={isListening ? stopListening : startListening}
            disabled={isProcessing}
            className={`relative w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${
              isListening
                ? 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-200'
                : 'bg-primary-600 hover:bg-primary-700 shadow-lg shadow-primary-200'
            } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isListening && (
              <div className="absolute inset-0 rounded-full bg-red-400 voice-pulse" />
            )}
            {isListening ? (
              <Square className="w-6 h-6 text-white relative z-10" />
            ) : (
              <Mic className="w-6 h-6 text-white relative z-10" />
            )}
          </button>
        </div>

        {/* Recording indicator */}
        {isListening && (
          <div className="flex justify-center items-center gap-1">
            {[1,2,3,4,5].map(i => (
              <div key={i} className="w-1 bg-red-500 rounded-full recording-bar" style={{ animationDelay: `${i * 0.1}s` }} />
            ))}
            <span className="text-xs text-red-500 ml-2 font-medium">Listening...</span>
          </div>
        )}

        {/* Text Input Fallback */}
        <form onSubmit={handleTextSubmit} className="flex gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={language === 'hi-IN' ? 'Type karein ya bolein...' : 'Type your command...'}
            className="input-field flex-1"
            disabled={isProcessing}
          />
          <button
            type="submit"
            disabled={!textInput.trim() || isProcessing}
            className="btn-primary px-4 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>

        {/* Quick Commands */}
        <div className="flex flex-wrap gap-2 justify-center">
          {[
            'Ramesh ko 500 ka udhaar diya',
            'Ramesh ne 300 wapas diye',
            'Ramesh ka balance batao',
            'Aaj ka hisaab batao',
          ].map((cmd) => (
            <button
              key={cmd}
              onClick={() => processCommand(cmd)}
              disabled={isProcessing}
              className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-1.5 rounded-full transition-colors disabled:opacity-50"
            >
              &quot;{cmd}&quot;
            </button>
          ))}
        </div>

        {!speechSupported && (
          <div className="text-center text-xs text-amber-600 bg-amber-50 rounded-lg p-2">
            <MicOff className="w-3 h-3 inline mr-1" />
            Voice recognition not available in this browser. Use text input above.
          </div>
        )}
      </div>
    </div>
  );
}
