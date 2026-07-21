import React, { useState, useEffect, useMemo } from 'react';
import { GameConfig, AppSettings } from '../types';
import { 
  ArrowLeft, Brain, Sparkles, AlertCircle, Save, Plus, Trash, Shuffle, Check, Eye, HelpCircle, ListTodo
} from 'lucide-react';
import { playSound } from '../lib/audio';
import { scrambleWord } from '../lib/scrambler';

interface GameCreatorProps {
  settings: AppSettings;
  onSaveGame: (game: GameConfig) => void;
  onCancel: () => void;
  existingGame?: GameConfig; // for editing if requested
}

export default function GameCreator({
  settings,
  onSaveGame,
  onCancel,
  existingGame
}: GameCreatorProps) {
  // Game Config States
  const [title, setTitle] = useState(existingGame?.title || '');
  const [topic, setTopic] = useState(existingGame?.topic || '');
  const [difficulty, setDifficulty] = useState<GameConfig['difficulty']>(existingGame?.difficulty || 'medium');
  const [timerEnabled, setTimerEnabled] = useState(existingGame !== undefined ? existingGame.timerEnabled : true);
  const [timerDuration, setTimerDuration] = useState(existingGame?.timerDuration || 45);
  const [customTimer, setCustomTimer] = useState('');
  const [timerSelectMode, setTimerSelectMode] = useState<'preset' | 'custom'>('preset');

  const [hintsEnabled, setHintsEnabled] = useState(existingGame !== undefined ? existingGame.hintsEnabled : true);
  const [hintType, setHintType] = useState<GameConfig['hintType']>(existingGame?.hintType || 'first_letter');
  const [maxAttemptsOption, setMaxAttemptsOption] = useState<'unlimited' | '1' | '2' | '3' | '5' | 'custom'>(
    existingGame?.maxAttempts === 'unlimited' ? 'unlimited' : 
    ['1', '2', '3', '5'].includes(String(existingGame?.maxAttempts)) ? String(existingGame?.maxAttempts) as any : 'custom'
  );
  const [customAttempts, setCustomAttempts] = useState(
    existingGame?.maxAttempts !== 'unlimited' && !['1', '2', '3', '5'].includes(String(existingGame?.maxAttempts)) 
      ? String(existingGame?.maxAttempts) : '4'
  );

  const [caseSensitive, setCaseSensitive] = useState(existingGame?.caseSensitive || false);
  const [autoNext, setAutoNext] = useState(existingGame !== undefined ? existingGame.autoNext : true);
  const [randomOrder, setRandomOrder] = useState(existingGame?.randomOrder || true);

  // Word Entry States
  const [rawWordsText, setRawWordsText] = useState(existingGame?.words.join('\n') || '');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const [generationCount, setGenerationCount] = useState(10);

  // Parse words on change and handle validation (duplicates, spaces removal)
  const wordList = useMemo(() => {
    return rawWordsText
      .split('\n')
      .map(w => w.trim().replace(/\s+/g, '')) // remove spaces
      .filter(w => w.length > 0);
  }, [rawWordsText]);

  // Duplicate Check
  const duplicates = useMemo(() => {
    const seen = new Set<string>();
    const dupes = new Set<string>();
    wordList.forEach(w => {
      const lower = w.toLowerCase();
      if (seen.has(lower)) {
        dupes.add(lower);
      }
      seen.add(lower);
    });
    return dupes;
  }, [wordList]);

  // Reshuffle seed for live preview
  const [previewShuffleSeed, setPreviewShuffleSeed] = useState(0);

  // Generate scrambled preview for valid unique words
  const scrambledPreview = useMemo(() => {
    // Keep a list of unique words (case-insensitive deduplication for preview)
    const uniqueList: string[] = [];
    const seen = new Set<string>();
    wordList.forEach(w => {
      const lower = w.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        uniqueList.push(w.toUpperCase());
      }
    });

    return uniqueList.map(w => ({
      original: w,
      scrambled: scrambleWord(w, difficulty)
    }));
    // Depend on previewShuffleSeed to allow reshuffling
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordList, difficulty, previewShuffleSeed]);

  const handleGenerateWords = async () => {
    if (!topic) {
      setGenerationError('Please enter a lesson topic first.');
      return;
    }
    setGenerationError('');
    setIsGenerating(true);
    playSound('shuffle', settings.soundsEnabled);

    try {
      const response = await fetch('/api/generate-words', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, count: generationCount }),
      });

      const data = await response.json();
      if (response.ok && data.words && Array.isArray(data.words)) {
        // Append generated words to the editor, upper-cased
        const genWords = data.words.map((w: string) => w.toUpperCase()).join('\n');
        setRawWordsText(prev => prev ? `${prev}\n${genWords}` : genWords);
        playSound('complete', settings.soundsEnabled);
      } else {
        throw new Error(data.error || 'Failed to generate words from AI model.');
      }
    } catch (err: any) {
      console.error(err);
      setGenerationError(err.message || 'Error communicating with AI service.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = () => {
    playSound('click', settings.soundsEnabled);
    if (!title.trim()) {
      alert('Please enter a Game Title (e.g. "States of Matter").');
      return;
    }
    if (wordList.length < 3) {
      alert('Please enter at least 3 vocabulary words to create a meaningful scramble game.');
      return;
    }
    if (duplicates.size > 0) {
      alert('Please resolve duplicate words in your list before saving.');
      return;
    }

    // Determine timer
    let finalTimer = timerDuration;
    if (timerEnabled) {
      if (timerSelectMode === 'custom') {
        const parsed = parseInt(customTimer);
        if (isNaN(parsed) || parsed < 5) {
          alert('Custom timer must be at least 5 seconds.');
          return;
        }
        finalTimer = parsed;
      }
    }

    // Determine max attempts
    let finalAttempts: GameConfig['maxAttempts'] = 'unlimited';
    if (maxAttemptsOption !== 'unlimited') {
      if (maxAttemptsOption === 'custom') {
        const parsed = parseInt(customAttempts);
        if (isNaN(parsed) || parsed < 1) {
          alert('Custom attempts limit must be at least 1.');
          return;
        }
        finalAttempts = parsed;
      } else {
        finalAttempts = parseInt(maxAttemptsOption);
      }
    }

    // Filter duplicate words before final save (just in case)
    const uniqueWords = Array.from(new Set<string>(wordList.map(w => w.toUpperCase())));

    const game: GameConfig = {
      id: existingGame?.id || `custom-${Date.now()}`,
      title: title.trim(),
      topic: topic.trim() || 'General Vocabulary',
      words: uniqueWords,
      difficulty,
      timerEnabled,
      timerDuration: finalTimer,
      hintsEnabled,
      hintType,
      maxAttempts: finalAttempts,
      caseSensitive,
      autoNext,
      randomOrder,
      isCustom: true,
      createdAt: existingGame?.createdAt || new Date().toISOString()
    };

    onSaveGame(game);
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-8 space-y-8 animate-fade-in text-black dark:text-white">
      {/* Header Bar */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => {
            playSound('click', settings.soundsEnabled);
            onCancel();
          }}
          className="flex items-center gap-2 px-4 py-2.5 border-4 border-black font-black uppercase text-xs tracking-wider bg-white text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
        >
          <ArrowLeft className="w-4 h-4 animate-pulse" />
          Cancel
        </button>
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight">
            {existingGame ? 'Edit Scramble Lesson' : 'Create Custom Scramble'}
          </h1>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Configure topics, word lists, and student difficulty mechanics</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form Settings (8 columns) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Section: Core Info */}
          <div className="p-6 border-8 border-black bg-white text-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] space-y-4">
            <h2 className="text-lg font-black uppercase tracking-tight flex items-center gap-2 text-[#4D96FF]">
              <Brain className="w-5 h-5 text-[#4D96FF]" /> Lesson Information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-slate-500">Game Title</label>
                <input
                  type="text"
                  placeholder='e.g., Force and Motion'
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 border-4 border-black font-bold bg-white text-black focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-slate-500">Lesson Topic</label>
                <input
                  type="text"
                  placeholder="e.g., Newton's Laws"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-4 py-3 border-4 border-black font-bold bg-white text-black focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section: Word Entry & AI Generator */}
          <div className="p-6 border-8 border-black bg-white text-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <h2 className="text-lg font-black uppercase tracking-tight flex items-center gap-2 text-[#FF6B6B]">
                <ListTodo className="w-5 h-5 text-[#FF6B6B]" /> Word List & AI Generation
              </h2>

              {/* Gemini Generation parameters */}
              <div className="flex items-center gap-2 self-stretch sm:self-auto bg-slate-100 p-1 border-4 border-black">
                <select
                  value={generationCount}
                  onChange={(e) => setGenerationCount(parseInt(e.target.value))}
                  className="bg-transparent text-xs font-black px-2 py-1 outline-none text-black"
                >
                  <option value="5">5 Words</option>
                  <option value="10">10 Words</option>
                  <option value="15">15 Words</option>
                  <option value="20">20 Words</option>
                  <option value="25">25 Words</option>
                </select>
                <button
                  type="button"
                  onClick={handleGenerateWords}
                  disabled={isGenerating}
                  className={`flex items-center gap-1.5 px-3 py-1.5 border-2 border-black text-xs font-black uppercase text-black transition-all ${
                    isGenerating 
                      ? 'bg-slate-300 cursor-not-allowed' 
                      : 'bg-[#6BCB77] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-black" />
                  {isGenerating ? 'Generating...' : 'AI Generate'}
                </button>
              </div>
            </div>

            {generationError && (
              <div className="flex items-center gap-2 p-3 text-xs border-4 border-black bg-[#FF6B6B]/20 text-black font-black uppercase tracking-wider">
                <AlertCircle className="w-4 h-4 shrink-0 text-black" />
                <span>{generationError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-black uppercase tracking-wider text-slate-500">
                <span>Type words (one per line)</span>
                <span className={`font-mono ${duplicates.size > 0 ? 'text-[#FF6B6B]' : 'text-[#6BCB77]'}`}>
                  {wordList.length} words entered {duplicates.size > 0 && `(${duplicates.size} duplicates)`}
                </span>
              </div>
              <textarea
                rows={7}
                placeholder="FORCE&#10;MOTION&#10;ACCELERATION&#10;GRAVITY&#10;MASS"
                value={rawWordsText}
                onChange={(e) => setRawWordsText(e.target.value)}
                className="w-full px-4 py-3 border-4 border-black font-mono font-black uppercase tracking-widest text-sm bg-white text-black focus:outline-none"
              />
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 leading-relaxed">
                Spaces before or inside words will be automatically removed on save. Capitalization is ignored during play.
              </p>
            </div>
          </div>

          {/* Section: Custom Game Rules */}
          <div className="p-6 border-8 border-black bg-white text-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] space-y-6">
            <h2 className="text-lg font-black uppercase tracking-tight text-[#FFD93D] bg-black text-white px-2 py-1 inline-block -rotate-1 border-2 border-black">Game Play Rules & Mechanics</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Difficulty Selection */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  Difficulty Level
                </label>
                <div className="grid grid-cols-4 bg-slate-100 p-1 border-4 border-black">
                  {(['easy', 'medium', 'hard', 'extreme'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      className={`py-2 text-[11px] font-black uppercase border-r-2 border-black last:border-r-0 transition-all ${
                        difficulty === lvl
                          ? lvl === 'easy'
                            ? 'bg-[#6BCB77] text-black font-black'
                            : lvl === 'medium'
                              ? 'bg-[#4D96FF] text-white font-black'
                              : lvl === 'hard'
                                ? 'bg-[#FFD93D] text-black font-black'
                                : 'bg-[#FF6B6B] text-white font-black'
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Countdown Timer */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-500">
                    Countdown Timer
                  </label>
                  <button
                    type="button"
                    onClick={() => setTimerEnabled(!timerEnabled)}
                    className="p-1 border-2 border-black bg-white text-black active:translate-x-[1px] active:translate-y-[1px] font-black uppercase text-[10px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] px-3 py-1"
                  >
                    {timerEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                {timerEnabled && (
                  <div className="flex gap-2">
                    <select
                      value={timerSelectMode}
                      onChange={(e) => setTimerSelectMode(e.target.value as any)}
                      className="px-3 py-2 border-4 border-black font-black text-xs bg-white text-black outline-none"
                    >
                      <option value="preset">Presets</option>
                      <option value="custom">Custom</option>
                    </select>

                    {timerSelectMode === 'preset' ? (
                      <select
                        value={timerDuration}
                        onChange={(e) => setTimerDuration(parseInt(e.target.value))}
                        className="flex-1 px-3 py-2 border-4 border-black font-black text-xs bg-white text-black outline-none"
                      >
                        <option value="30">30 seconds</option>
                        <option value="45">45 seconds</option>
                        <option value="60">60 seconds</option>
                        <option value="90">90 seconds</option>
                        <option value="120">120 seconds</option>
                        <option value="180">180 seconds</option>
                      </select>
                    ) : (
                      <input
                        type="number"
                        min="5"
                        placeholder="Seconds"
                        value={customTimer}
                        onChange={(e) => setCustomTimer(e.target.value)}
                        className="flex-1 px-3 py-2 border-4 border-black font-black text-xs bg-white text-black focus:outline-none"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Hints Availability */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-500">
                    Hint Availability
                  </label>
                  <button
                    type="button"
                    onClick={() => setHintsEnabled(!hintsEnabled)}
                    className="p-1 border-2 border-black bg-white text-black active:translate-x-[1px] active:translate-y-[1px] font-black uppercase text-[10px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] px-3 py-1"
                  >
                    {hintsEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                {hintsEnabled && (
                  <select
                    value={hintType}
                    onChange={(e) => setHintType(e.target.value as any)}
                    className="w-full px-3 py-2 border-4 border-black font-black text-xs bg-white text-black outline-none"
                  >
                    <option value="first_letter">Reveal First Letter</option>
                    <option value="num_letters">Reveal Letter Count</option>
                    <option value="definition">AI Smart Dictionary Clue</option>
                  </select>
                )}
              </div>

              {/* Max Attempts */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center justify-between">
                  <span>Max Attempts per Word</span>
                </label>
                <div className="flex gap-2">
                  <select
                    value={maxAttemptsOption}
                    onChange={(e) => setMaxAttemptsOption(e.target.value as any)}
                    className="flex-1 px-3 py-2 border-4 border-black font-black text-xs bg-white text-black outline-none"
                  >
                    <option value="unlimited">Unlimited</option>
                    <option value="1">1 Attempt</option>
                    <option value="2">2 Attempts</option>
                    <option value="3">3 Attempts</option>
                    <option value="5">5 Attempts</option>
                    <option value="custom">Custom</option>
                  </select>

                  {maxAttemptsOption === 'custom' && (
                    <input
                      type="number"
                      min="1"
                      placeholder="Limit"
                      value={customAttempts}
                      onChange={(e) => setCustomAttempts(e.target.value)}
                      className="w-24 px-3 py-2 border-4 border-black font-black text-xs bg-white text-black focus:outline-none"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Quick switches (case, autonext, random) */}
            <div className="pt-4 border-t-4 border-black grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex items-center justify-between p-3 border-4 border-black bg-slate-50 text-black">
                <div className="text-xs font-black uppercase">Case Sensitive</div>
                <button
                  type="button"
                  onClick={() => setCaseSensitive(!caseSensitive)}
                  className="p-1 border-2 border-black bg-white text-black active:translate-x-[1px] active:translate-y-[1px] font-black uppercase text-[9px] shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] px-2 py-0.5"
                >
                  {caseSensitive ? 'Yes' : 'No'}
                </button>
              </div>

              <div className="flex items-center justify-between p-3 border-4 border-black bg-slate-50 text-black">
                <div className="text-xs font-black uppercase">Auto Next Word</div>
                <button
                  type="button"
                  onClick={() => setAutoNext(!autoNext)}
                  className="p-1 border-2 border-black bg-white text-black active:translate-x-[1px] active:translate-y-[1px] font-black uppercase text-[9px] shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] px-2 py-0.5"
                >
                  {autoNext ? 'Yes' : 'No'}
                </button>
              </div>

              <div className="flex items-center justify-between p-3 border-4 border-black bg-slate-50 text-black">
                <div className="text-xs font-black uppercase">Randomize Order</div>
                <button
                  type="button"
                  onClick={() => setRandomOrder(!randomOrder)}
                  className="p-1 border-2 border-black bg-white text-black active:translate-x-[1px] active:translate-y-[1px] font-black uppercase text-[9px] shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] px-2 py-0.5"
                >
                  {randomOrder ? 'Yes' : 'No'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview Panel (4 columns) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-6 border-8 border-black bg-[#FFD93D] text-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] space-y-4 sticky top-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black uppercase tracking-wider text-black flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-black" /> Scramble Preview
              </h2>
              <button
                type="button"
                onClick={() => {
                  playSound('shuffle', settings.soundsEnabled);
                  setPreviewShuffleSeed(prev => prev + 1);
                }}
                title="Reshuffle Scrambles"
                className="p-1.5 border-2 border-black bg-white text-black hover:bg-slate-100 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
              >
                <Shuffle className="w-3.5 h-3.5" />
              </button>
            </div>

            {scrambledPreview.length === 0 ? (
              <div className="p-8 text-center border-4 border-dashed border-black bg-white text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                <p className="text-xs font-black uppercase">No words entered yet.</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase mt-1">Scrambled word previews will appear here!</p>
              </div>
            ) : (
              <div className="max-h-[350px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                {scrambledPreview.map((item, idx) => (
                  <div 
                    key={idx}
                    className="flex items-center justify-between p-3 border-4 border-black bg-white text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
                  >
                    <div>
                      <div className="font-black text-[10px] uppercase text-slate-400">Word {idx + 1}</div>
                      <div className="font-black text-slate-900 mt-0.5">{item.original}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[9px] font-black uppercase tracking-wider text-slate-400">Student sees</div>
                      <div className="font-mono font-black text-[#FF6B6B] text-sm mt-0.5">
                        {item.scrambled}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={handleSave}
              className="w-full flex items-center justify-center gap-2 py-4 border-4 border-black font-black uppercase text-xs tracking-wider text-black bg-[#6BCB77] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all"
            >
              <Save className="w-4 h-4" />
              Save Classroom Lesson
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
