import React, { useRef } from 'react';
import { AppSettings, GameConfig } from '../types';
import { 
  X, Moon, Sun, Volume2, VolumeX, Music, Check, 
  Download, Upload, Type, Eye, Palette, Sparkles, Sliders
} from 'lucide-react';
import { playSound } from '../lib/audio';

interface SettingsScreenProps {
  settings: AppSettings;
  onUpdateSettings: (settings: Partial<AppSettings>) => void;
  onClose: () => void;
  customGames: GameConfig[];
  onImportGames: (games: GameConfig[]) => void;
}

const THEME_COLORS = [
  { name: 'Sky Blue', value: 'sky', class: 'bg-sky-500 ring-sky-300' },
  { name: 'Indigo Dream', value: 'indigo', class: 'bg-indigo-500 ring-indigo-300' },
  { name: 'Emerald Forest', value: 'emerald', class: 'bg-emerald-500 ring-emerald-300' },
  { name: 'Rose Petal', value: 'rose', class: 'bg-rose-500 ring-rose-300' },
  { name: 'Amber Glow', value: 'amber', class: 'bg-amber-500 ring-amber-300' },
  { name: 'Royal Violet', value: 'violet', class: 'bg-violet-500 ring-violet-300' },
] as const;

export default function SettingsScreen({ 
  settings, 
  onUpdateSettings, 
  onClose,
  customGames,
  onImportGames
}: SettingsScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    playSound('click', settings.soundsEnabled);
    const dataStr = JSON.stringify(customGames, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `word-scramble-classroom-games-${new Date().toISOString().slice(0,10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportClick = () => {
    playSound('click', settings.soundsEnabled);
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          // Validate structure minimally
          const validGames = parsed.filter(g => g.id && g.title && Array.isArray(g.words));
          if (validGames.length > 0) {
            onImportGames(validGames);
            playSound('complete', settings.soundsEnabled);
            alert(`Successfully imported ${validGames.length} classroom games!`);
          } else {
            alert('No valid classroom games found in the JSON file.');
          }
        } else {
          alert('Invalid file format. JSON should be an array of games.');
        }
      } catch (err) {
        alert('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
    // Reset file input
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl border-[8px] border-black bg-white text-black shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] flex flex-col max-h-[90vh] overflow-hidden rounded-none">
        {/* Header */}
        <div className="p-6 flex items-center justify-between border-b-4 border-black bg-[#FFD93D] text-black">
          <div className="flex items-center gap-3">
            <Sliders className="w-6 h-6 text-black" />
            <h2 className="text-xl font-black uppercase tracking-tight">Classroom Settings</h2>
          </div>
          <button 
            onClick={() => {
              playSound('click', settings.soundsEnabled);
              onClose();
            }}
            className="p-2 border-2 border-black bg-white text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-8 custom-scrollbar">
          {/* Section: Visual Theme */}
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-black flex items-center gap-2">
              <Palette className="w-4 h-4" /> Visual Identity
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 border-4 border-black bg-slate-50 text-black">
              {/* Dark/Light mode toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-black text-xs uppercase tracking-wider">Theme Mode</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Toggle dark or light theme</div>
                </div>
                <button
                  onClick={() => {
                    playSound('click', settings.soundsEnabled);
                    onUpdateSettings({ darkMode: !settings.darkMode });
                  }}
                  className="px-3 py-2 border-2 border-black bg-white text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] font-black uppercase text-xs hover:translate-x-[1px] hover:translate-y-[1px] transition-all"
                >
                  {settings.darkMode ? (
                    <span className="flex items-center gap-1.5">
                      <Sun className="w-4 h-4 text-amber-500 animate-spin-slow" />
                      Light Mode
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <Moon className="w-4 h-4 text-indigo-500" />
                      Dark Mode
                    </span>
                  )}
                </button>
              </div>

              {/* Font Size Selection */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-black text-xs uppercase tracking-wider">Classroom Font</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Scale readable elements</div>
                </div>
                <div className="flex bg-slate-100 border-2 border-black p-0.5">
                  {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
                    <button
                      key={sz}
                      onClick={() => {
                        playSound('click', settings.soundsEnabled);
                        onUpdateSettings({ fontSize: sz });
                      }}
                      className={`px-3 py-1 text-xs font-black uppercase transition-all ${
                        settings.fontSize === sz 
                          ? 'bg-[#4D96FF] text-white' 
                          : 'text-slate-400 hover:text-black'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme Color Picker */}
              <div className="md:col-span-2 space-y-2 pt-2 border-t-2 border-black">
                <div className="font-black text-xs uppercase tracking-wider">Accent Theme</div>
                <div className="flex flex-wrap gap-2">
                  {THEME_COLORS.map((color) => {
                    const isSelected = settings.themeColor === color.value;
                    return (
                      <button
                        key={color.value}
                        onClick={() => {
                          playSound('click', settings.soundsEnabled);
                          onUpdateSettings({ themeColor: color.value });
                        }}
                        className={`flex items-center gap-2 px-3 py-1.5 border-2 border-black text-[11px] font-black uppercase transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] ${
                          isSelected 
                            ? 'bg-black text-white'
                            : 'bg-white hover:bg-slate-100 text-black'
                        }`}
                      >
                        <span className={`w-3 h-3 border border-black ${color.class}`} />
                        {color.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Section: Sound & Music */}
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-black flex items-center gap-2">
              <Volume2 className="w-4 h-4" /> Audio & Music Synthesizer
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 border-4 border-black bg-slate-50 text-black">
              {/* Sound toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-black text-xs uppercase tracking-wider">Sound Effects</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Classroom buzzes, ticks, correct fanfares</div>
                </div>
                <button
                  onClick={() => {
                    const updated = !settings.soundsEnabled;
                    onUpdateSettings({ soundsEnabled: updated });
                    if (updated) {
                      setTimeout(() => playSound('complete', true), 100);
                    }
                  }}
                  className="px-3 py-1.5 border-2 border-black bg-white text-black font-black uppercase text-[10px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-[1px] active:translate-y-[1px]"
                >
                  {settings.soundsEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              {/* Music toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-black text-xs uppercase tracking-wider">Background Music</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Gentle relaxing classroom tunes</div>
                </div>
                <button
                  onClick={() => {
                    onUpdateSettings({ musicEnabled: !settings.musicEnabled });
                  }}
                  className="px-3 py-1.5 border-2 border-black bg-white text-black font-black uppercase text-[10px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-[1px] active:translate-y-[1px]"
                >
                  {settings.musicEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              {/* Music Volume Slider */}
              <div className="md:col-span-2 space-y-2 pt-2 border-t-2 border-black flex items-center justify-between gap-4">
                <div className="min-w-[120px]">
                  <div className="font-black text-xs uppercase tracking-wider">Music Volume</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Adjust the volume level</div>
                </div>
                <div className="flex-1 flex items-center gap-3">
                  <VolumeX className="w-4 h-4 text-black" />
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={Math.round(settings.musicVolume * 100)}
                    onChange={(e) => {
                      onUpdateSettings({ musicVolume: parseFloat(e.target.value) / 100 });
                    }}
                    className="h-3 w-full border-2 border-black appearance-none bg-white accent-black"
                  />
                  <Volume2 className="w-4 h-4 text-black" />
                  <span className="text-xs font-mono font-black w-8 text-right">
                    {Math.round(settings.musicVolume * 100)}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section: App Presets */}
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-black flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> Game Presets & Rules
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 border-4 border-black bg-slate-50 text-black">
              {/* Language Picker */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-black text-xs uppercase tracking-wider">Display Language</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Classroom UI language</div>
                </div>
                <select
                  value={settings.language}
                  onChange={(e) => {
                    playSound('click', settings.soundsEnabled);
                    onUpdateSettings({ language: e.target.value as any });
                  }}
                  className="px-3 py-1.5 border-2 border-black font-black text-xs bg-white text-black outline-none"
                >
                  <option value="English">English</option>
                  <option value="Spanish">Español</option>
                  <option value="Tagalog">Tagalog</option>
                </select>
              </div>

              {/* Default word count */}
              <div className="flex items-center justify-between pt-2 border-t-2 border-black">
                <div>
                  <div className="font-black text-xs uppercase tracking-wider">Default Word Count</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Default words per game</div>
                </div>
                <select
                  value={settings.defaultWordCount}
                  onChange={(e) => {
                    playSound('click', settings.soundsEnabled);
                    onUpdateSettings({ defaultWordCount: parseInt(e.target.value) });
                  }}
                  className="px-3 py-1.5 border-2 border-black font-black text-xs bg-white text-black outline-none"
                >
                  <option value="5">5 Words</option>
                  <option value="10">10 Words</option>
                  <option value="15">15 Words</option>
                  <option value="20">20 Words</option>
                  <option value="25">25 Words</option>
                </select>
              </div>

              {/* Default Timer Duration */}
              <div className="flex items-center justify-between pt-2 border-t-2 border-black">
                <div>
                  <div className="font-black text-xs uppercase tracking-wider">Default Timer Limit</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Countdown seconds per word</div>
                </div>
                <select
                  value={settings.defaultTimer}
                  onChange={(e) => {
                    playSound('click', settings.soundsEnabled);
                    onUpdateSettings({ defaultTimer: parseInt(e.target.value) });
                  }}
                  className="px-3 py-1.5 border-2 border-black font-black text-xs bg-white text-black outline-none"
                >
                  <option value="30">30 seconds</option>
                  <option value="45">45 seconds</option>
                  <option value="60">60 seconds</option>
                  <option value="90">90 seconds</option>
                  <option value="120">120 seconds</option>
                  <option value="180">180 seconds</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section: Sharing and Backups */}
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-black flex items-center gap-2">
              <Download className="w-4 h-4" /> Share & Backup Classroom Games
            </h3>

            <div className="p-5 border-4 border-black bg-slate-50 text-black space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 leading-relaxed">
                Export your custom lesson scrambles into a neat JSON file, which you can backup, or share with other teachers! They can import your custom lessons immediately.
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleExport}
                  disabled={customGames.length === 0}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 border-4 border-black font-black uppercase text-xs tracking-wider text-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all ${
                    customGames.length === 0 ? 'opacity-40 cursor-not-allowed' : ''
                  }`}
                >
                  <Download className="w-4 h-4" />
                  Export {customGames.length} Saved Games
                </button>

                <button
                  onClick={handleImportClick}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 border-4 border-black font-black uppercase text-xs tracking-wider text-black bg-[#6BCB77] shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
                >
                  <Upload className="w-4 h-4" />
                  Import Custom Games
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".json"
                  className="hidden"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 flex justify-end gap-3 border-t-4 border-black bg-[#FFD93D] text-black">
          <button
            onClick={() => {
              playSound('click', settings.soundsEnabled);
              onClose();
            }}
            className="px-6 py-3 border-4 border-black font-black uppercase text-xs tracking-wider text-black bg-[#6BCB77] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
