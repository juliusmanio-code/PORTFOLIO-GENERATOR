import React, { useState, useEffect, useRef } from 'react';
import { GameConfig, AppSettings, RecentGame } from '../types';
import { 
  X, RotateCcw, Volume2, HelpCircle, Shuffle, Check, Play, Pause,
  ChevronRight, Award, Flame, AlertCircle, Clock, Lightbulb, Keyboard, Info, CheckCircle2, Eye, ShieldAlert, BookOpen
} from 'lucide-react';
import { playSound } from '../lib/audio';
import { scrambleWord } from '../lib/scrambler';
import { MOTIVATIONAL_MESSAGES } from '../data/defaultGames';
import { getWordDescription } from '../data/dictionary';

interface GamePlayProps {
  game: GameConfig;
  settings: AppSettings;
  onGameFinished: (record: RecentGame) => void;
  onExit: () => void;
}

export default function GamePlay({
  game,
  settings,
  onGameFinished,
  onExit,
}: GamePlayProps) {
  // Gameplay states
  const [currentIdx, setCurrentIdx] = useState(0);
  const [scrambledWord, setScrambledWord] = useState('');
  const [userInput, setUserInput] = useState('');
  const [score, setScore] = useState(0);
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const [status, setStatus] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [hintText, setHintText] = useState('');
  const [hintLoading, setHintLoading] = useState(false);
  const [hintUsedForCurrentWord, setHintUsedForCurrentWord] = useState(false);
  const [hintsTotalCount, setHintsTotalCount] = useState(0);

  // Description phase states
  const [showDescriptionFirst, setShowDescriptionFirst] = useState(true);
  const [activeDescription, setActiveDescription] = useState('');
  const [descriptionLoading, setDescriptionLoading] = useState(false);

  // Statistics counters
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [totalGuessesCount, setTotalGuessesCount] = useState(0);
  const [motivationalMsg, setMotivationalMsg] = useState('');

  // Game flow controllers
  const [isPaused, setIsPaused] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [revealMode, setRevealMode] = useState(false); // classroom discussion mode

  // Timer states
  const [timeLeft, setTimeLeft] = useState(game.timerDuration);
  const [gameTimeElapsed, setGameTimeElapsed] = useState(0);
  const [wordLoadTime, setWordLoadTime] = useState(0);

  // Keyboard shortcut visibility
  const [showShortcuts, setShowShortcuts] = useState(false);

  // Fullscreen support state
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Focus ref for input
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeWord = game.words[currentIdx] || '';

  // Calculate difficulty-based font classes
  const fontSizes = {
    sm: 'text-2xl md:text-3xl',
    md: 'text-3xl md:text-5xl',
    lg: 'text-4xl md:text-6xl',
    xl: 'text-5xl md:text-7xl',
  };

  // Pre-scramble the word on word index change
  useEffect(() => {
    if (activeWord) {
      setScrambledWord(scrambleWord(activeWord, game.difficulty));
      setUserInput('');
      setAttemptsUsed(0);
      setStatus('idle');
      setHintText('');
      setHintUsedForCurrentWord(false);
      setRevealMode(false);
      setWordLoadTime(0);
      
      // Load vocabulary description before scramble
      setShowDescriptionFirst(true);
      setDescriptionLoading(true);
      getWordDescription(activeWord, game.topic).then((desc) => {
        setActiveDescription(desc);
        setDescriptionLoading(false);
      }).catch(() => {
        setActiveDescription(`An important lesson term and concept related to "${game.topic}".`);
        setDescriptionLoading(false);
      });

      if (game.timerEnabled) {
        setTimeLeft(game.timerDuration);
      }
    }
  }, [currentIdx, activeWord, game.difficulty, game.timerDuration, game.timerEnabled]);

  // Master Game Timer Interval
  useEffect(() => {
    if (isPaused || isGameOver || showDescriptionFirst) return;

    const interval = setInterval(() => {
      // Aggregate game timers
      setGameTimeElapsed(prev => prev + 1);
      setWordLoadTime(prev => prev + 1);

      if (game.timerEnabled && !revealMode && status === 'idle') {
        setTimeLeft(prev => {
          if (prev <= 1) {
            handleTimeOut();
            return 0;
          }
          if (prev <= 6) {
            playSound('tick', settings.soundsEnabled);
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isPaused, isGameOver, game.timerEnabled, revealMode, status, showDescriptionFirst]);

  // Keyboard Shortcuts Handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isGameOver) return;

      // Escape key triggers Pause
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsPaused(prev => !prev);
        playSound('click', settings.soundsEnabled);
        return;
      }

      // Spacebar triggers Shuffling (when input is empty or just clicked)
      if (e.key === ' ' && userInput.trim() === '' && !isPaused && !revealMode && status === 'idle') {
        e.preventDefault();
        handleReshuffleWord();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [userInput, isPaused, revealMode, status, scrambledWord]);

  // Watch for full-screen state updates
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement !== null);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Time Out Logic
  const handleTimeOut = () => {
    playSound('alarm', settings.soundsEnabled);
    setStatus('incorrect');
    setIncorrectCount(prev => prev + 1);
    
    if (game.autoNext) {
      setRevealMode(true);
    } else {
      setRevealMode(true);
    }
  };

  // Trigger custom letter reshuffling during active play
  const handleReshuffleWord = () => {
    if (status !== 'idle' || revealMode) return;
    playSound('shuffle', settings.soundsEnabled);
    setScrambledWord(scrambleWord(activeWord, game.difficulty));
  };

  // Submit Answer
  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (status !== 'idle' || isPaused || revealMode) return;

    const cleanInput = userInput.trim().replace(/\s+/g, '');
    const cleanTarget = activeWord.trim().replace(/\s+/g, '');

    const isMatch = game.caseSensitive
      ? cleanInput === cleanTarget
      : cleanInput.toLowerCase() === cleanTarget.toLowerCase();

    setTotalGuessesCount(prev => prev + 1);

    if (isMatch) {
      // CORRECT GUESS!
      playSound('correct', settings.soundsEnabled);
      setStatus('correct');
      setCorrectCount(prev => prev + 1);

      // Score logic: base 10 pts
      let gainedScore = 10;
      
      // Fast answer speed bonus (within 10 seconds of loading)
      if (wordLoadTime <= 10) {
        gainedScore += 5;
      }

      // No hints bonus
      if (!hintUsedForCurrentWord) {
        gainedScore += 10;
      }

      setScore(prev => prev + gainedScore);

      // Display motivational alerts
      const phrase = MOTIVATIONAL_MESSAGES[Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length)];
      setMotivationalMsg(phrase);

      // Delay Auto Next
      if (game.autoNext) {
        setTimeout(() => {
          handleNextWord();
        }, 1500);
      }
    } else {
      // INCORRECT GUESS!
      playSound('incorrect', settings.soundsEnabled);
      setAttemptsUsed(prev => {
        const next = prev + 1;
        
        // Check if max attempts reached
        if (game.maxAttempts !== 'unlimited' && next >= game.maxAttempts) {
          setStatus('incorrect');
          setIncorrectCount(prev => prev + 1);
          setRevealMode(true); // force review/reveal answer
        } else {
          // Highlight flash incorrect
          setStatus('incorrect');
          setTimeout(() => setStatus('idle'), 600);
        }
        return next;
      });
    }
  };

  // Retrieve hints
  const handleGetHint = async () => {
    if (!game.hintsEnabled || hintUsedForCurrentWord || revealMode || status !== 'idle') return;
    playSound('click', settings.soundsEnabled);
    
    setHintUsedForCurrentWord(true);
    setHintsTotalCount(prev => prev + 1);

    if (game.hintType === 'first_letter') {
      setHintText(`The word starts with the letter: "${activeWord[0]}"`);
    } else if (game.hintType === 'num_letters') {
      setHintText(`The word contains exactly ${activeWord.length} letters.`);
    } else if (game.hintType === 'definition') {
      setHintLoading(true);
      try {
        const response = await fetch('/api/get-clue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ word: activeWord, topic: game.topic }),
        });
        const data = await response.json();
        setHintText(data.clue || `A lesson concept related to: ${game.topic}`);
      } catch (err) {
        setHintText(`A lesson term related to: ${game.topic}`);
      } finally {
        setHintLoading(false);
      }
    }
  };

  // Advance Word Index
  const handleNextWord = () => {
    if (currentIdx + 1 < game.words.length) {
      setCurrentIdx(prev => prev + 1);
    } else {
      // Complete game session
      handleGameOver();
    }
  };

  // Game completion
  const handleGameOver = () => {
    setIsGameOver(true);
    playSound('complete', settings.soundsEnabled);

    // Calculate final record
    const record: RecentGame = {
      id: game.id,
      title: game.title,
      topic: game.topic,
      score: score,
      correctCount: correctCount,
      totalCount: game.words.length,
      timeSpent: gameTimeElapsed,
      date: new Date().toISOString()
    };

    onGameFinished(record);
  };

  // Full Screen Toggle Action
  const toggleFullScreen = () => {
    playSound('click', settings.soundsEnabled);
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch((err) => {
        console.warn(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  // Return formatted timer
  const formattedTimer = () => {
    const mins = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div 
      ref={containerRef}
      className={`w-full min-h-[85vh] flex flex-col justify-between p-4 sm:p-6 transition-colors duration-300 ${
        settings.darkMode ? 'bg-slate-950 text-white' : 'bg-[#FFFBEB] text-black'
      }`}
    >
      {/* Top action header */}
      <div className="flex items-center justify-between gap-4 border-b-8 pb-4 border-black">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              playSound('click', settings.soundsEnabled);
              if (confirm('Are you sure you want to exit the current lesson scramble? Progress will be lost.')) {
                onExit();
              }
            }}
            className="p-2.5 border-4 border-black bg-white text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
          >
            <X className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-black uppercase tracking-tight">{game.title}</h1>
            <p className="text-xs text-slate-500 font-black uppercase tracking-wider">{game.topic}</p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Pause Button */}
          <button
            onClick={() => {
              playSound('click', settings.soundsEnabled);
              setIsPaused(prev => !prev);
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 border-4 border-black font-black uppercase text-xs transition-all shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none ${
              isPaused 
                ? 'bg-[#FFD93D] text-black' 
                : 'bg-white text-black'
            }`}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
          </button>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullScreen}
            className="hidden md:flex items-center gap-1.5 px-3.5 py-2 border-4 border-black font-black uppercase text-xs transition-all shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none bg-[#4D96FF] text-white"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>{isFullscreen ? 'Exit Full' : 'Full Screen'}</span>
          </button>
        </div>
      </div>

      {/* Main gaming stage container */}
      <div className="flex-1 flex flex-col justify-center max-w-4xl w-full mx-auto py-8 space-y-8">
        {/* State dashboard panels */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {/* Word Counter */}
          <div className="p-4 border-4 border-black text-center space-y-1 bg-white text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <div className="text-xs font-black uppercase tracking-wider text-slate-400">Word Index</div>
            <div className="text-xl font-black tracking-tight text-[#4D96FF]">
              {currentIdx + 1} <span className="text-xs font-bold text-slate-400">of {game.words.length}</span>
            </div>
            {/* Word level progress bar */}
            <div className="w-full bg-slate-200 border-2 border-black h-3.5 overflow-hidden mt-2">
              <div 
                className="bg-[#4D96FF] h-full transition-all duration-300" 
                style={{ width: `${((currentIdx + 1) / game.words.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Timer Progress Indicator */}
          <div className="p-4 border-4 border-black text-center space-y-1 bg-white text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <div className="text-xs font-black uppercase tracking-wider text-slate-400">Time Remaining</div>
            <div className={`text-xl font-black tracking-mono font-mono ${
              showDescriptionFirst ? 'text-[#4D96FF]' : (!game.timerEnabled ? 'text-slate-400' : timeLeft <= 10 ? 'text-[#FF6B6B] animate-pulse' : 'text-[#FFD93D]')
            }`}>
              {showDescriptionFirst ? 'PREP STUDY' : (game.timerEnabled ? formattedTimer() : 'No Limit')}
            </div>
            {/* Timer visual bar */}
            {game.timerEnabled && (
              <div className="w-full bg-slate-200 border-2 border-black h-3.5 overflow-hidden mt-2">
                <div 
                  className={`h-full transition-all duration-1000 ${
                    showDescriptionFirst ? 'bg-[#4D96FF]' : (timeLeft <= 10 ? 'bg-[#FF6B6B]' : 'bg-[#FFD93D]')
                  }`} 
                  style={{ width: `${showDescriptionFirst ? 100 : (timeLeft / game.timerDuration) * 100}%` }}
                />
              </div>
            )}
          </div>

          {/* Classroom Scoreboard */}
          <div className="p-4 border-4 border-black text-center space-y-1 bg-white text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <div className="text-xs font-black uppercase tracking-wider text-slate-400">Total Score</div>
            <div className="text-xl font-black text-[#6BCB77]">+{score} <span className="text-xs font-bold uppercase">pts</span></div>
            <div className="text-[10px] text-slate-500 font-bold uppercase">{correctCount} Correct | {incorrectCount} Failed</div>
          </div>

          {/* Attempts counter */}
          <div className="p-4 border-4 border-black text-center space-y-1 bg-white text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <div className="text-xs font-black uppercase tracking-wider text-slate-400">Attempts Used</div>
            <div className="text-xl font-black text-[#FF6B6B]">
              {attemptsUsed} <span className="text-xs font-bold text-slate-400">
                of {game.maxAttempts === 'unlimited' ? '∞' : game.maxAttempts}
              </span>
            </div>
            <div className="text-[10px] text-slate-500 font-bold uppercase">Guesses allowed</div>
          </div>
        </div>

        {/* Large presentation scrambled word stage */}
        <div className={`p-8 border-8 border-black flex flex-col items-center justify-center space-y-6 relative overflow-hidden shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] ${
          isPaused 
            ? 'bg-slate-100' 
            : status === 'correct'
              ? 'bg-[#6BCB77]/20 border-black'
              : status === 'incorrect' && attemptsUsed < (game.maxAttempts === 'unlimited' ? 999 : game.maxAttempts)
                ? 'bg-[#FF6B6B]/20 border-black animate-neo-shake'
                : settings.darkMode
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-black'
        }`}>
          {isPaused ? (
            /* Paused Stage overlay */
            <div className="py-8 text-center space-y-4">
              <div className="inline-flex p-4 border-4 border-black bg-[#FFD93D] text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] rotate-3">
                <Pause className="w-10 h-10" />
              </div>
              <h2 className="text-3xl font-black uppercase tracking-tight">Scramble Paused</h2>
              <p className="text-sm text-slate-500 font-bold uppercase tracking-wider max-w-sm">Tap "Resume" to continue your educational word scramble challenge!</p>
              <button
                onClick={() => {
                  playSound('click', settings.soundsEnabled);
                  setIsPaused(false);
                }}
                className="px-6 py-3 border-4 border-black font-black uppercase text-xs text-black bg-[#6BCB77] shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
              >
                Continue Play
              </button>
            </div>
          ) : revealMode ? (
            /* Reveal/Review Answer mode overlay */
            <div className="py-6 text-center space-y-5 w-full max-w-md animate-fade-in">
              <div className="inline-flex p-4 border-4 border-black bg-[#FF6B6B] text-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] -rotate-3">
                <ShieldAlert className="w-8 h-8 animate-bounce" />
              </div>
              <h3 className="text-2xl font-black uppercase tracking-tight">Discussion & Review</h3>
              
              <div className="space-y-1">
                <div className="text-xs uppercase font-black tracking-wider text-slate-400">Target Word Answer</div>
                <div className="text-4xl font-black tracking-widest text-[#6BCB77] uppercase bg-black text-[#6BCB77] py-2 px-4 inline-block border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rotate-2">
                  {activeWord}
                </div>
              </div>

              <p className="text-xs text-slate-500 font-bold uppercase tracking-wide leading-relaxed">
                Take a moment to discuss the definition and lesson context of this vocabulary term with the class!
              </p>

              <button
                onClick={() => {
                  playSound('click', settings.soundsEnabled);
                  handleNextWord();
                }}
                className="w-full flex items-center justify-center gap-2 py-3.5 border-4 border-black font-black uppercase text-xs text-black bg-[#4D96FF] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
              >
                Next Word Scramble
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : showDescriptionFirst ? (
            /* Pre-scramble Vocabulary Study Card Phase */
            <div className="py-6 text-center space-y-6 w-full max-w-xl animate-fade-in flex flex-col items-center">
              <div className="inline-flex p-4 border-4 border-black bg-[#FFD93D] text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] -rotate-2">
                <BookOpen className="w-8 h-8 animate-pulse text-black" />
              </div>
              <div className="space-y-1">
                <h3 className="text-2xl font-black uppercase tracking-tight">Vocabulary Study Phase</h3>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Read the definition clue before scrambling!</p>
              </div>

              {descriptionLoading ? (
                <div className="py-8 flex flex-col items-center gap-3">
                  <div className="w-8 h-8 border-4 border-black border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-black uppercase text-slate-500">Retrieving Clue Definition...</span>
                </div>
              ) : (
                <div className="w-full space-y-6 flex flex-col items-center">
                  {/* Definition Box */}
                  <div className="p-6 border-4 border-black bg-[#FFFBEB] text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-center relative w-full">
                    <div className="absolute -top-3 left-4 border-2 border-black bg-black text-white px-2 py-0.5 text-[9px] font-black uppercase tracking-wider">
                      Definition Clue
                    </div>
                    <p className="text-base font-extrabold leading-relaxed text-slate-800">
                      "{activeDescription}"
                    </p>
                  </div>

                  {/* Length hint */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Word Structure</div>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {activeWord.split('').map((char, index) => (
                        <div key={index} className="w-6 h-8 md:w-8 md:h-10 border-2 border-black bg-white flex items-center justify-center text-xs md:text-sm font-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
                          _
                        </div>
                      ))}
                    </div>
                    <div className="text-xs font-black text-[#4D96FF] uppercase tracking-wide">
                      {activeWord.length} Letters
                    </div>
                  </div>

                  {/* Ready Action Button */}
                  <button
                    onClick={() => {
                      playSound('click', settings.soundsEnabled);
                      setShowDescriptionFirst(false);
                      if (game.timerEnabled) {
                        setTimeLeft(game.timerDuration);
                      }
                      setWordLoadTime(0);
                      setTimeout(() => inputRef.current?.focus(), 150);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-4 border-4 border-black font-black uppercase text-xs text-black bg-[#6BCB77] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all cursor-pointer"
                  >
                    ⚡ Ready to Scramble!
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Standard gameplay stage */
            <>
              {/* Word scramble visual display */}
              <div className="text-center space-y-2 w-full">
                <div className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Scrambled Letters
                </div>
                
                {/* Large responsive block layout for letters */}
                <div className="flex flex-wrap justify-center gap-3 pt-2 max-w-xl mx-auto">
                  {scrambledWord.split('').map((char, index) => {
                    const rotation = index % 3 === 0 ? '-rotate-3' : index % 3 === 1 ? 'rotate-2' : 'rotate-1';
                    return (
                      <div
                        key={index}
                        className={`w-12 h-14 md:w-16 md:h-20 border-4 border-black flex items-center justify-center text-2xl md:text-4xl font-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:scale-105 hover:-translate-y-1 transition-all ${rotation} ${
                          status === 'correct'
                            ? 'bg-[#6BCB77] text-black shadow-none border-black'
                            : 'bg-white text-black'
                        }`}
                      >
                        {char}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Status Alert Overlay */}
              {status === 'correct' && (
                <div className="flex flex-col items-center gap-1.5 animate-bounce">
                  <div className="flex items-center gap-2 text-[#6BCB77] font-black text-2xl tracking-tight uppercase">
                    <CheckCircle2 className="w-6 h-6 fill-emerald-500/10" />
                    {motivationalMsg}
                  </div>
                  <div className="text-xs text-slate-500 font-bold uppercase tracking-wider">Preparing next scramble word...</div>
                </div>
              )}

              {/* Active Definition Hint box if requested */}
              {hintText && (
                <div className="p-4 border-4 border-black text-xs font-black uppercase tracking-wider leading-relaxed max-w-lg text-center bg-[#FFD93D] text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-start gap-2.5">
                  <Lightbulb className="w-4 h-4 shrink-0 text-black animate-pulse mt-0.5" />
                  <div>
                    <span className="font-extrabold mr-1 bg-black text-white px-1 py-0.5">Clue hint:</span>
                    {hintText}
                  </div>
                </div>
              )}

              {/* Guess input form */}
              <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4">
                <div className="relative flex items-center">
                  <input
                    ref={inputRef}
                    type="text"
                    disabled={status === 'correct'}
                    placeholder="Type your answer here..."
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value.replace(/\s+/g, ''))} // remove spaces inside input
                    className="w-full px-5 py-4 border-4 border-black font-black text-center tracking-widest focus:outline-none bg-white text-black text-xl uppercase shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-none"
                  />
                </div>

                <div className="flex flex-wrap sm:flex-nowrap gap-3">
                  <div className="flex gap-2.5 w-full sm:w-auto">
                    {/* Reshuffle current scrambled word */}
                    <button
                      type="button"
                      onClick={handleReshuffleWord}
                      title="Shuffle letters again (Space)"
                      className="p-3.5 border-4 border-black bg-white text-black hover:bg-[#FFD93D] transition-all active:translate-x-[1px] active:translate-y-[1px] shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>

                    {/* Clue Hint Button */}
                    {game.hintsEnabled && (
                      <button
                        type="button"
                        onClick={handleGetHint}
                        disabled={hintUsedForCurrentWord || hintLoading}
                        className={`flex items-center gap-1.5 px-4 border-4 border-black font-black uppercase text-xs transition-all shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none ${
                          hintUsedForCurrentWord
                            ? 'bg-slate-200 text-slate-400 cursor-not-allowed border-black'
                            : 'bg-[#FFD93D] text-black hover:bg-[#FFD93D]/80'
                        }`}
                      >
                        <Lightbulb className="w-4 h-4" />
                        {hintLoading ? 'Loading...' : hintUsedForCurrentWord ? 'Used' : 'Hint Clue'}
                      </button>
                    )}
                  </div>

                  <div className="flex gap-2.5 flex-1">
                    {/* Skip Word */}
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click', settings.soundsEnabled);
                        setStatus('incorrect');
                        setIncorrectCount(prev => prev + 1);
                        setRevealMode(true); // show review session before moving on
                      }}
                      className="flex-1 px-4 py-3 border-4 border-black font-black uppercase text-xs bg-white text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
                    >
                      Skip
                    </button>

                    {/* Submit Guess */}
                    <button
                      type="submit"
                      disabled={status === 'correct'}
                      className="px-6 py-3 border-4 border-black font-black uppercase text-xs text-black bg-[#6BCB77] shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
                    >
                      Submit
                    </button>
                  </div>
                </div>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Classroom Keyboard shortcuts panel at bottom */}
      <div className="p-4 border-4 border-black flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-black bg-white text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <div className="flex items-center gap-2">
          <Keyboard className="w-4 h-4" />
          <span>Interactive classroom shortcuts enabled:</span>
        </div>
        <div className="flex flex-wrap gap-3 text-[10px] uppercase font-black tracking-wider">
          <span className="bg-[#FFD93D] border-2 border-black px-2 py-1 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">Enter = Submit</span>
          <span className="bg-[#6BCB77] border-2 border-black px-2 py-1 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">Space = Shuffle Letters</span>
          <span className="bg-[#FF6B6B] border-2 border-black px-2 py-1 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] text-white">Esc = Pause Game</span>
        </div>
      </div>
    </div>
  );
}
