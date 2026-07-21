import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GameConfig, AppSettings, Stats, RecentGame } from './types';
import { DEFAULT_GAMES } from './data/defaultGames';
import HomeScreen from './components/HomeScreen';
import GamePlay from './components/GamePlay';
import GameCreator from './components/GameCreator';
import StatsScreen from './components/StatsScreen';
import SettingsScreen from './components/SettingsScreen';
import { startBackgroundMusic, stopBackgroundMusic, updateMusicVolume, playSound } from './lib/audio';

// Default App Settings
const DEFAULT_SETTINGS: AppSettings = {
  darkMode: false,
  themeColor: 'sky',
  animationSpeed: 'normal',
  soundsEnabled: true,
  musicEnabled: false, // Default off to avoid startling classroom setup, easy to toggle on
  musicVolume: 0.3,
  defaultWordCount: 10,
  defaultTimer: 45,
  fontSize: 'md',
  language: 'English',
};

// Default Statistics Structure
const DEFAULT_STATS: Stats = {
  gamesPlayed: 0,
  highestScore: 0,
  averageScore: 0,
  fastestTime: Infinity,
  recentGames: [],
};

export default function App() {
  // Navigation Router: 'home' | 'play' | 'create' | 'stats'
  const [currentScreen, setCurrentScreen] = useState<'home' | 'play' | 'create' | 'stats'>('home');
  const [activeGame, setActiveGame] = useState<GameConfig | null>(null);

  // Application Settings State
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('classroom_scramble_settings');
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch (e) {
      return DEFAULT_SETTINGS;
    }
  });

  // Custom Created Lesson Scrambles List
  const [customGames, setCustomGames] = useState<GameConfig[]>(() => {
    try {
      const saved = localStorage.getItem('classroom_scramble_custom_games');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Classroom Statistics State
  const [stats, setStats] = useState<Stats>(() => {
    try {
      const saved = localStorage.getItem('classroom_scramble_stats');
      return saved ? JSON.parse(saved) : DEFAULT_STATS;
    } catch (e) {
      return DEFAULT_STATS;
    }
  });

  // UI States
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [isAudioInitialized, setIsAudioInitialized] = useState(false);

  // References
  // Combined games catalog (Preloaded built-ins + custom ones)
  const allGames = useMemo(() => {
    return [...customGames, ...DEFAULT_GAMES];
  }, [customGames]);

  // Synchronize Settings to LocalStorage
  useEffect(() => {
    localStorage.setItem('classroom_scramble_settings', JSON.stringify(settings));
  }, [settings]);

  // Synchronize Custom Games to LocalStorage
  useEffect(() => {
    localStorage.setItem('classroom_scramble_custom_games', JSON.stringify(customGames));
  }, [customGames]);

  // Synchronize Stats to LocalStorage
  useEffect(() => {
    localStorage.setItem('classroom_scramble_stats', JSON.stringify(stats));
  }, [stats]);

  // Manage Background Music Loop
  useEffect(() => {
    if (isAudioInitialized) {
      if (settings.musicEnabled) {
        startBackgroundMusic(true, settings.musicVolume);
      } else {
        stopBackgroundMusic();
      }
    } else {
      stopBackgroundMusic();
    }
    return () => stopBackgroundMusic();
  }, [settings.musicEnabled, isAudioInitialized]);

  // Manage Music Volume Level Updates
  useEffect(() => {
    updateMusicVolume(settings.musicVolume);
  }, [settings.musicVolume]);

  // Autoplay Security Guard: Initialize audio on first user click
  useEffect(() => {
    const handleFirstInteraction = () => {
      if (!isAudioInitialized) {
        setIsAudioInitialized(true);
        // Start background music loop if requested
        if (settings.musicEnabled) {
          startBackgroundMusic(true, settings.musicVolume);
        }
      }
    };
    window.addEventListener('click', handleFirstInteraction, { once: true });
    return () => window.removeEventListener('click', handleFirstInteraction);
  }, [isAudioInitialized, settings.musicEnabled, settings.musicVolume]);

  // Handler: Update application configurations
  const handleUpdateSettings = (updates: Partial<AppSettings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  };

  // Handler: Save or edit custom lesson scramble game
  const handleSaveGame = (newGame: GameConfig) => {
    setCustomGames(prev => {
      const index = prev.findIndex(g => g.id === newGame.id);
      if (index >= 0) {
        const updated = [...prev];
        updated[index] = newGame;
        return updated;
      } else {
        return [newGame, ...prev];
      }
    });
    playSound('complete', settings.soundsEnabled);
    setCurrentScreen('home');
  };

  // Handler: Delete custom lesson scramble
  const handleDeleteGame = (id: string) => {
    setCustomGames(prev => prev.filter(g => g.id !== id));
    playSound('click', settings.soundsEnabled);
  };

  // Handler: Import multiple custom shared games
  const handleImportGames = (imported: GameConfig[]) => {
    setCustomGames(prev => {
      // Avoid duplicate IDs
      const existingIds = new Set(prev.map(g => g.id));
      const filteredImported = imported.map(g => {
        if (existingIds.has(g.id)) {
          return { ...g, id: `${g.id}-imported-${Date.now()}` };
        }
        return g;
      });
      return [...filteredImported, ...prev];
    });
  };

  // Handler: Complete game and log stats record
  const handleGameFinished = (record: RecentGame) => {
    setStats(prev => {
      const updatedRecent = [record, ...prev.recentGames].slice(0, 50); // Keep last 50 recent play records
      const updatedGamesPlayed = prev.gamesPlayed + 1;
      const updatedHighest = Math.max(prev.highestScore, record.score);
      const updatedAvg = Math.round(
        ((prev.averageScore * prev.gamesPlayed) + record.score) / updatedGamesPlayed
      );
      
      let updatedFastest = prev.fastestTime;
      if (record.score > 0 && record.timeSpent > 0) {
        updatedFastest = Math.min(prev.fastestTime, record.timeSpent);
      }

      return {
        gamesPlayed: updatedGamesPlayed,
        highestScore: updatedHighest,
        averageScore: updatedAvg,
        fastestTime: updatedFastest,
        recentGames: updatedRecent
      };
    });

    // Go back to stats dashboard directly to review metrics!
    setCurrentScreen('stats');
  };

  // Handler: Reset all history/statistics metrics
  const handleResetStats = () => {
    setStats(DEFAULT_STATS);
  };

  return (
    <div className={`min-h-screen font-sans antialiased transition-colors duration-300 ${
      settings.darkMode ? 'bg-slate-950 text-white dark' : 'bg-[#FFFBEB] text-[#1F2937]'
    }`}>
      {/* Root Layout Header */}
      <header className={`border-b-8 border-black sticky top-0 z-40 transition-colors duration-300 ${
        settings.darkMode ? 'bg-slate-900 text-white' : 'bg-[#FFD93D] text-black'
      }`}>
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <button 
            onClick={() => {
              playSound('click', settings.soundsEnabled);
              setCurrentScreen('home');
            }}
            className="flex items-center gap-3 hover:scale-102 transition-transform duration-200"
          >
            <div className={`w-10 h-10 border-4 border-black flex items-center justify-center font-black -rotate-6 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] bg-white text-black`}>
              W
            </div>
            <span className="font-black text-xl uppercase tracking-tight text-black dark:text-white">
              Word Scramble <span className="text-[#FF6B6B]">Classroom</span>
            </span>
          </button>

          <div className="flex items-center gap-2">
            {/* Quick stats counter */}
            {stats.gamesPlayed > 0 && (
              <button 
                onClick={() => {
                  playSound('click', settings.soundsEnabled);
                  setCurrentScreen('stats');
                }}
                className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 font-bold border-4 border-black text-xs uppercase tracking-wider bg-white text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all`}
              >
                <span>🏆 High: {stats.highestScore} pts</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Workspace Router */}
      <main className="min-h-[85vh]">
        {currentScreen === 'home' && (
          <HomeScreen
            settings={settings}
            stats={stats}
            games={allGames}
            onSelectGame={(g) => {
              setActiveGame(g);
              setCurrentScreen('play');
            }}
            onCreateNewGame={() => {
              setActiveGame(null);
              setCurrentScreen('create');
            }}
            onOpenSettings={() => setShowSettingsModal(true)}
            onOpenStats={() => setCurrentScreen('stats')}
            onDeleteGame={handleDeleteGame}
          />
        )}

        {currentScreen === 'play' && activeGame && (
          <GamePlay
            game={activeGame}
            settings={settings}
            onGameFinished={handleGameFinished}
            onExit={() => {
              setActiveGame(null);
              setCurrentScreen('home');
            }}
          />
        )}

        {currentScreen === 'create' && (
          <GameCreator
            settings={settings}
            onSaveGame={handleSaveGame}
            onCancel={() => setCurrentScreen('home')}
          />
        )}

        {currentScreen === 'stats' && (
          <StatsScreen
            stats={stats}
            settings={settings}
            onBackToHome={() => setCurrentScreen('home')}
            onResetStats={handleResetStats}
          />
        )}
      </main>

      {/* Global Root Overlay Components */}
      {/* Settings Modal Overlay */}
      {showSettingsModal && (
        <SettingsScreen
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onClose={() => setShowSettingsModal(false)}
          customGames={customGames}
          onImportGames={handleImportGames}
        />
      )}
    </div>
  );
}
