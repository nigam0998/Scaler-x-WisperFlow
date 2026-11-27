'use client';

import { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon, Globe, Mic, Volume2,
  Database, Info, ExternalLink,
} from 'lucide-react';
import { LANGUAGES } from '@/lib/utils';

export default function SettingsPage() {
  const [language, setLanguage] = useState('hi-IN');
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      setSpeechSupported(!!SpeechRecognition);
    }
  }, []);

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="page-header flex items-center gap-2">
          <SettingsIcon className="w-7 h-7 text-primary-600" />
          Settings
        </h1>
        <p className="page-subheader">Configure your HisabBol experience</p>
      </div>

      {/* Language */}
      <div className="card-padded space-y-4">
        <div className="flex items-center gap-2 text-navy-900 font-semibold">
          <Globe className="w-5 h-5 text-primary-600" />
          Language / भाषा
        </div>
        <p className="text-sm text-gray-500">
          Choose the primary language for voice recognition and interface.
        </p>
        <div className="space-y-2">
          {LANGUAGES.map(lang => (
            <label
              key={lang.code}
              className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                language === lang.code
                  ? 'border-primary-300 bg-primary-50'
                  : 'border-gray-100 hover:border-gray-200'
              }`}
            >
              <input
                type="radio"
                name="language"
                value={lang.code}
                checked={language === lang.code}
                onChange={() => setLanguage(lang.code)}
                className="accent-primary-600"
              />
              <div>
                <span className="text-sm font-medium text-navy-800">{lang.label}</span>
                <span className="text-sm text-gray-400 ml-2">{lang.labelNative}</span>
              </div>
              <span className="ml-auto text-xs text-gray-400">{lang.code}</span>
            </label>
          ))}
        </div>
        {language === 'pa-IN' && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-700">
            <Info className="w-4 h-4 inline mr-1" />
            Punjabi speech recognition may not be supported in all browsers. Text input will always work as a fallback.
          </div>
        )}
      </div>

      {/* Voice Settings */}
      <div className="card-padded space-y-4">
        <div className="flex items-center gap-2 text-navy-900 font-semibold">
          <Mic className="w-5 h-5 text-primary-600" />
          Voice Settings
        </div>

        <div className="flex items-center justify-between p-3 rounded-xl border border-gray-100">
          <div>
            <p className="text-sm font-medium text-navy-800">Speech Recognition</p>
            <p className="text-xs text-gray-400">Browser-based voice input</p>
          </div>
          <span className={`badge ${speechSupported ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
            {speechSupported ? 'Supported' : 'Not Available'}
          </span>
        </div>

        <div className="flex items-center justify-between p-3 rounded-xl border border-gray-100">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-gray-400" />
            <div>
              <p className="text-sm font-medium text-navy-800">Spoken Responses</p>
              <p className="text-xs text-gray-400">AI reads confirmations aloud</p>
            </div>
          </div>
          <button
            onClick={() => setSpeechEnabled(!speechEnabled)}
            className={`w-11 h-6 rounded-full transition-colors duration-200 ${
              speechEnabled ? 'bg-primary-600' : 'bg-gray-300'
            }`}
          >
            <div className={`w-5 h-5 bg-white rounded-full shadow-sm transform transition-transform duration-200 ${
              speechEnabled ? 'translate-x-5' : 'translate-x-0.5'
            }`} />
          </button>
        </div>
      </div>

      {/* Data & Storage */}
      <div className="card-padded space-y-4">
        <div className="flex items-center gap-2 text-navy-900 font-semibold">
          <Database className="w-5 h-5 text-primary-600" />
          Data & Storage
        </div>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between p-3 rounded-xl bg-gray-50">
            <span className="text-gray-500">Database</span>
            <span className="font-medium text-navy-800">SQLite (Local)</span>
          </div>
          <div className="flex justify-between p-3 rounded-xl bg-gray-50">
            <span className="text-gray-500">Storage</span>
            <span className="font-medium text-navy-800">Persistent Volume</span>
          </div>
          <div className="flex justify-between p-3 rounded-xl bg-gray-50">
            <span className="text-gray-500">API Keys Required</span>
            <span className="font-medium text-emerald-600">None</span>
          </div>
        </div>
      </div>

      {/* About */}
      <div className="card-padded space-y-3">
        <div className="flex items-center gap-2 text-navy-900 font-semibold">
          <Info className="w-5 h-5 text-primary-600" />
          About HisabBol
        </div>
        <p className="text-sm text-gray-500">
          HisabBol is a voice-first digital accounting assistant designed for small shopkeepers,
          kirana stores, street vendors and local retailers in India. Built for the Scaler Hackathon.
        </p>
        <div className="text-xs text-gray-400 space-y-1">
          <p>Version: 1.0.0</p>
          <p>Stack: Next.js · React · TypeScript · SQLite · Tailwind CSS</p>
          <p>No external API keys required</p>
        </div>
      </div>
    </div>
  );
}
