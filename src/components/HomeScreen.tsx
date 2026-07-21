import React, { useState } from 'react';
import { GameConfig, AppSettings, Stats } from '../types';
import { 
  Play, Plus, Sliders, BarChart2, BookOpen, Star, Info, Trash2, 
  Search, Shuffle, GraduationCap, ArrowRight, UploadCloud, FileJson, CheckCircle, X
} from 'lucide-react';
import { playSound } from '../lib/audio';

interface HomeScreenProps {
  settings: AppSettings;
  stats: Stats;
  games: GameConfig[];
  onSelectGame: (game: GameConfig) => void;
  onCreateNewGame: () => void;
  onOpenSettings: () => void;
  onOpenStats: () => void;
  onDeleteGame: (id: string) => void;
}

export default function HomeScreen({
  settings,
  stats,
  games,
  onSelectGame,
  onCreateNewGame,
  onOpenSettings,
  onOpenStats,
  onDeleteGame
}: HomeScreenProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard' | 'extreme'>('all');
  const [showAboutModal, setShowAboutModal] = useState(false);

  // Filter games based on search and difficulty filters
  const filteredGames = games.filter(g => {
    const matchesSearch = g.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          g.topic.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDifficulty = filterDifficulty === 'all' || g.difficulty === filterDifficulty;
    return matchesSearch && matchesDifficulty;
  });

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-8 space-y-8 animate-fade-in text-black dark:text-white">
      {/* Visual Header / Banner */}
      <div className={`p-8 rounded-none border-8 border-black flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden transition-all ${
        settings.darkMode 
          ? 'bg-slate-900 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]' 
          : 'bg-[#4D96FF] border-black shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] text-white'
      }`}>
        <div className="space-y-4 max-w-xl text-center md:text-left z-10">
          <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 border-4 border-black font-black uppercase text-xs tracking-wider rotate-1 ${
            settings.darkMode ? 'bg-slate-800 text-sky-400' : 'bg-[#FF6B6B] text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
          }`}>
            <GraduationCap className="w-4 h-4" />
            Classroom Edition
          </div>

          <h1 className={`text-4xl md:text-6xl font-black uppercase tracking-tight leading-none ${settings.darkMode ? 'text-white' : 'text-black'}`}>
            Word Scramble
          </h1>
          <p className={`text-sm leading-relaxed ${settings.darkMode ? 'text-slate-300' : 'text-black font-bold'}`}>
            Generate customized vocabulary scramble games instantly from topics. Perfect for interactive whiteboards, remote classrooms, and offline study.
          </p>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-2">
            <button
              onClick={() => {
                playSound('click', settings.soundsEnabled);
                onCreateNewGame();
              }}
              className="flex items-center gap-2 px-6 py-3.5 border-4 border-black font-black uppercase text-xs tracking-wider transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none bg-[#6BCB77] text-black"
            >
              <Plus className="w-4 h-4" />
              Create Custom Lesson
            </button>

            <button
              onClick={() => {
                playSound('click', settings.soundsEnabled);
                onOpenStats();
              }}
              className="flex items-center gap-2 px-6 py-3.5 border-4 border-black font-black uppercase text-xs tracking-wider transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none bg-[#FFD93D] text-black"
            >
              <BarChart2 className="w-4 h-4" />
              Classroom Analytics
            </button>
          </div>
        </div>

        {/* Big Illustration Panel */}
        <div className="hidden md:flex flex-col items-center justify-center bg-white border-8 border-black p-6 w-52 h-52 shrink-0 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] rotate-3 text-black z-10">
          <div className="text-4xl font-black text-[#FF6B6B] mb-2">W-O-R-D</div>
          <div className="text-3xl font-black text-[#FFD93D] tracking-widest uppercase bg-black text-white px-2 py-1 -rotate-2">S-C-R-A</div>
          <div className="text-xs font-black text-black mt-4 uppercase tracking-wider italic">Play Offline</div>
        </div>
      </div>

      {/* Grid quick controls (Settings, About) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Search & Filtering bar */}
        <div className="flex-1 min-w-[280px] flex items-center gap-2 bg-white dark:bg-slate-900 px-4 py-2.5 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <Search className="w-4 h-4 text-black dark:text-white" />
          <input
            type="text"
            placeholder="Search lessons or topics..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-transparent border-none text-xs font-bold uppercase tracking-wider focus:outline-none w-full text-black dark:text-white placeholder-slate-500"
          />
        </div>

        <div className="flex gap-3">
          {/* Settings button */}
          <button
            onClick={() => {
              playSound('click', settings.soundsEnabled);
              onOpenSettings();
            }}
            className="flex items-center gap-1.5 px-5 py-3 border-4 border-black font-black uppercase text-xs tracking-wider transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none bg-white text-black"
          >
            <Sliders className="w-4 h-4" />
            Settings
          </button>

          {/* About Button */}
          <button
            onClick={() => {
              playSound('click', settings.soundsEnabled);
              setShowAboutModal(true);
            }}
            className="flex items-center gap-1.5 px-5 py-3 border-4 border-black font-black uppercase text-xs tracking-wider transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none bg-white text-black"
          >
            <Info className="w-4 h-4" />
            About
          </button>
        </div>
      </div>

      {/* Classroom Scramble Games Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="text-2xl font-black uppercase tracking-tight flex items-center gap-2 text-black dark:text-white">
            <BookOpen className="w-6 h-6 text-black dark:text-white" /> Lesson Scrambles
          </h2>

          <div className="flex gap-1.5">
            {(['all', 'easy', 'medium', 'hard'] as const).map(d => (
              <button
                key={d}
                onClick={() => setFilterDifficulty(d)}
                className={`px-3.5 py-1.5 border-2 border-black font-black uppercase text-xs tracking-wider transition-all ${
                  filterDifficulty === d
                    ? 'bg-[#FF6B6B] text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                    : 'bg-white text-black hover:bg-slate-100'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {filteredGames.length === 0 ? (
          <div className="p-16 text-center border-8 border-dashed border-black bg-white text-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
            <p className="text-lg font-black uppercase">No lesson scrambles found.</p>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mt-1">Try tweaking your search filters or generate a custom scramble game above!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGames.map((game) => (
              <div
                key={game.id}
                className={`group border-8 border-black p-6 flex flex-col justify-between space-y-6 transition-all shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-1 ${
                  settings.darkMode 
                    ? 'bg-slate-900 text-white' 
                    : 'bg-white text-black'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-1 border-2 border-black text-[9px] font-black uppercase tracking-wider shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] ${
                      game.difficulty === 'easy'
                        ? 'bg-[#6BCB77] text-black'
                        : game.difficulty === 'medium'
                          ? 'bg-[#4D96FF] text-white'
                          : game.difficulty === 'hard'
                            ? 'bg-[#FFD93D] text-black'
                            : 'bg-[#FF6B6B] text-white'
                    }`}>
                      {game.difficulty}
                    </span>

                    {game.isCustom ? (
                      <span className="text-[10px] text-white font-black bg-black border border-black px-2 py-0.5 uppercase tracking-wider">
                        Custom
                      </span>
                    ) : (
                      <span className="text-[10px] text-black font-black bg-slate-100 border-2 border-black px-2 py-0.5 uppercase tracking-wider">
                        Standard
                      </span>
                    )}
                  </div>

                  <h3 className="text-xl font-black tracking-tight group-hover:text-[#FF6B6B] transition-colors uppercase leading-tight">
                    {game.title}
                  </h3>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide line-clamp-1">{game.topic}</p>
                </div>

                {/* Foot stats / info */}
                <div className="flex items-center justify-between pt-4 border-t-4 border-black">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-500">
                    {game.words.length} WORDS
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Delete Custom button */}
                    {game.isCustom && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          playSound('click', settings.soundsEnabled);
                          if (confirm(`Delete custom classroom game "${game.title}"?`)) {
                            onDeleteGame(game.id);
                          }
                        }}
                        title="Delete Game"
                        className="p-2 border-2 border-black bg-white text-black hover:bg-[#FF6B6B] hover:text-white transition-all active:translate-x-[1px] active:translate-y-[1px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}

                    {/* Launch Play Button */}
                    <button
                      onClick={() => {
                        playSound('click', settings.soundsEnabled);
                        onSelectGame(game);
                      }}
                      className="flex items-center gap-1.5 px-4 py-2 border-4 border-black font-black uppercase text-xs text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all bg-[#6BCB77]"
                    >
                      Play
                      <Play className="w-3 h-3 fill-current" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* About Modal */}
      {showAboutModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-none border-8 border-black shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] overflow-hidden flex flex-col transition-colors duration-300 ${
            settings.darkMode ? 'bg-slate-900 text-white' : 'bg-[#FFFBEB] text-black'
          }`}>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b-4 border-black pb-4">
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="w-6 h-6 text-black dark:text-white" />
                  <h3 className="text-2xl font-black uppercase tracking-tight">About Scramble</h3>
                </div>
                <button 
                  onClick={() => {
                    playSound('click', settings.soundsEnabled);
                    setShowAboutModal(false);
                  }}
                  className="p-1.5 border-2 border-black bg-white text-black hover:bg-[#FF6B6B] hover:text-white transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300 font-medium">
                <p>
                  Welcome to the <strong>Word Scramble: Classroom Edition</strong>! Designed specifically for teachers and elementary / secondary school classrooms.
                </p>
                <div className="p-3 border-2 border-black bg-[#4D96FF]/10 text-black dark:text-slate-200">
                  <span className="font-black uppercase text-[#4D96FF]">Developer:</span> <strong className="font-extrabold uppercase">JULIUS C. MANIO</strong>, Master Teacher I of Quirino High School.
                </div>
                <p>
                  Easily configure, generate, and host interactive word puzzle challenges directly from interactive whiteboards, smart panels, tablets, or televisions.
                </p>

                <h4 className="font-extrabold uppercase tracking-wider text-black dark:text-white pt-2 flex items-center gap-1 text-sm">
                  <CheckCircle className="w-4 h-4 text-[#6BCB77]" /> Educator Key Features:
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-400 font-semibold">
                  <li><strong>AI Topic Generator:</strong> Enter any topic (e.g., Solar System) and automatically brainstorm full student word lists powered by Gemini.</li>
                  <li><strong>Classroom Clues:</strong> Smart definitions can be fetched in real-time as dictionary hints during gaming loops.</li>
                  <li><strong>Interactive Whiteboard Friendly:</strong> Features big block display buttons, fully responsive fullscreen modes, and keyboard controls.</li>
                  <li><strong>Local Share & Backup:</strong> Teachers can export individual classroom lessons as JSON files to exchange and collaborate with colleagues instantly.</li>
                  <li><strong>Entirely Offline Capable:</strong> Synthesizes real-time sound effects and peaceful background music locally with Web Audio API.</li>
                </ul>
              </div>
            </div>

            <div className={`p-4 flex justify-end border-t-4 border-black ${
              settings.darkMode ? 'bg-slate-950/40' : 'bg-slate-50/50'
            }`}>
              <button
                onClick={() => {
                  playSound('click', settings.soundsEnabled);
                  setShowAboutModal(false);
                }}
                className="px-6 py-2.5 border-4 border-black font-black uppercase text-xs text-black bg-[#FFD93D] shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
