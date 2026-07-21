import React from 'react';
import { Stats, AppSettings } from '../types';
import { 
  Trophy, Flame, BarChart2, Calendar, Clock, RefreshCw, 
  ChevronLeft, Award, Percent, BookOpen, Star
} from 'lucide-react';
import { playSound } from '../lib/audio';

interface StatsScreenProps {
  stats: Stats;
  settings: AppSettings;
  onBackToHome: () => void;
  onResetStats: () => void;
}

export default function StatsScreen({
  stats,
  settings,
  onBackToHome,
  onResetStats
}: StatsScreenProps) {
  
  // Calculations
  const averageAccuracy = stats.recentGames.length > 0 
    ? Math.round((stats.recentGames.reduce((acc, g) => acc + (g.correctCount / g.totalCount), 0) / stats.recentGames.length) * 100)
    : 0;

  // Calculate favorite/most played topic
  const topicCounts: Record<string, number> = {};
  stats.recentGames.forEach(g => {
    const topic = g.topic || 'General';
    topicCounts[topic] = (topicCounts[topic] || 0) + 1;
  });

  let favoriteTopic = 'N/A';
  let maxCount = 0;
  Object.entries(topicCounts).forEach(([topic, count]) => {
    if (count > maxCount) {
      maxCount = count;
      favoriteTopic = topic;
    }
  });

  const formattedFastestTime = stats.fastestTime === Infinity || stats.fastestTime === 0
    ? 'N/A'
    : `${Math.floor(stats.fastestTime / 60)}m ${stats.fastestTime % 60}s`;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 space-y-8 animate-fade-in text-black dark:text-white">
      {/* Header Navigation */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <button
          onClick={() => {
            playSound('click', settings.soundsEnabled);
            onBackToHome();
          }}
          className="group flex items-center gap-2 px-4 py-2.5 border-4 border-black font-black uppercase text-xs tracking-wider bg-white text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
        >
          <ChevronLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          Back to Home
        </button>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (confirm('Are you sure you want to clear all gameplay history and statistics? This cannot be undone.')) {
                playSound('incorrect', settings.soundsEnabled);
                onResetStats();
              }
            }}
            className="flex items-center gap-2 px-4 py-2.5 border-4 border-black font-black uppercase text-xs tracking-wider bg-[#FF6B6B] text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Clear Statistics
          </button>
        </div>
      </div>

      {/* Hero Title */}
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 border-4 border-black bg-[#FFD93D] text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] mb-1 rotate-3">
          <BarChart2 className="w-8 h-8" />
        </div>
        <h1 className="text-4xl font-black uppercase tracking-tight">Classroom Analytics</h1>
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Track and review student performance metrics offline</p>
      </div>

      {/* Grid: Main metrics card */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="p-5 border-4 border-black bg-white text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-center space-y-1">
          <div className="inline-flex p-2 border-2 border-black bg-[#4D96FF] text-white mb-1">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="text-3xl font-black font-mono">{stats.gamesPlayed}</div>
          <div className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Games Played</div>
        </div>

        {/* Metric 2 */}
        <div className="p-5 border-4 border-black bg-white text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-center space-y-1">
          <div className="inline-flex p-2 border-2 border-black bg-[#FFD93D] text-black mb-1">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="text-3xl font-black font-mono">{stats.highestScore}</div>
          <div className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Highest Score</div>
        </div>

        {/* Metric 3 */}
        <div className="p-5 border-4 border-black bg-white text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-center space-y-1">
          <div className="inline-flex p-2 border-2 border-black bg-[#6BCB77] text-black mb-1">
            <Percent className="w-5 h-5" />
          </div>
          <div className="text-3xl font-black font-mono">{averageAccuracy}%</div>
          <div className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Avg Accuracy</div>
        </div>

        {/* Metric 4 */}
        <div className="p-5 border-4 border-black bg-white text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-center space-y-1">
          <div className="inline-flex p-2 border-2 border-black bg-[#FF6B6B] text-white mb-1">
            <Clock className="w-5 h-5" />
          </div>
          <div className="text-3xl font-black font-mono">{formattedFastestTime}</div>
          <div className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Fastest Time</div>
        </div>
      </div>

      {/* Topics Summary Panel */}
      <div className="p-6 border-8 border-black bg-white text-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3.5 border-2 border-black bg-[#FFD93D] text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
              <Star className="w-6 h-6 fill-current text-black" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Favorite / Most Played Lesson</div>
              <div className="text-lg font-black uppercase text-slate-900 mt-0.5">{favoriteTopic}</div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#4D96FF]">{maxCount > 0 ? `${maxCount} play sessions recorded` : 'No play sessions recorded yet'}</div>
            </div>
          </div>

          <div className="flex items-center gap-4 border-t-2 md:border-t-0 md:border-l-4 border-black pt-4 md:pt-0 md:pl-6">
            <div className="p-3.5 border-2 border-black bg-[#6BCB77] text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
              <Award className="w-6 h-6 text-black" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Average Performance Level</div>
              <div className="text-lg font-black uppercase text-slate-900 mt-0.5">
                {averageAccuracy >= 90 ? '🎓 Genius Level' : averageAccuracy >= 75 ? '⭐ Scholar Level' : averageAccuracy >= 50 ? '📚 Explorer Level' : '🌱 Novice Level'}
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#FF6B6B]">Based on recent classroom play answers</div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent History Table */}
      <div className="space-y-4">
        <h3 className="text-2xl font-black uppercase tracking-tight flex items-center gap-2">
          <Calendar className="w-5 h-5 text-black" /> Recent Classroom Play History
        </h3>

        {stats.recentGames.length === 0 ? (
          <div className="p-10 text-center border-4 border-dashed border-black bg-white text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
            <p className="text-xs font-black uppercase">No play history recorded yet.</p>
            <p className="text-[10px] font-bold text-slate-500 uppercase mt-1">Complete a scramble game to record classroom performance analytics!</p>
          </div>
        ) : (
          <div className="border-4 border-black bg-white text-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b-4 border-black bg-[#4D96FF] text-black text-xs font-black uppercase tracking-wider">
                    <th className="p-4 font-black border-r-2 border-black last:border-r-0">Game Title & Topic</th>
                    <th className="p-4 font-black border-r-2 border-black last:border-r-0">Accuracy</th>
                    <th className="p-4 font-black border-r-2 border-black last:border-r-0">Final Score</th>
                    <th className="p-4 font-black border-r-2 border-black last:border-r-0">Time Spent</th>
                    <th className="p-4 font-black text-right">Played On</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-black">
                  {stats.recentGames.map((game, idx) => {
                    const pct = game.totalCount > 0 ? Math.round((game.correctCount / game.totalCount) * 100) : 0;
                    return (
                      <tr 
                        key={game.id + '-' + idx} 
                        className="hover:bg-slate-50"
                      >
                        <td className="p-4 border-r-2 border-black last:border-r-0 font-bold">
                          <div className="font-black uppercase text-xs text-slate-900">{game.title}</div>
                          <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">{game.topic}</div>
                        </td>
                        <td className="p-4 border-r-2 border-black last:border-r-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black">{pct}%</span>
                            <span className="text-[10px] font-black uppercase text-slate-400">({game.correctCount}/{game.totalCount})</span>
                          </div>
                          <div className="w-24 bg-white border-2 border-black h-3 overflow-hidden mt-1">
                            <div 
                              className={`h-full ${
                                pct >= 80 ? 'bg-[#6BCB77]' : pct >= 50 ? 'bg-[#FFD93D]' : 'bg-[#FF6B6B]'
                              }`} 
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="p-4 border-r-2 border-black last:border-r-0">
                          <span className="font-mono font-black text-slate-800">
                            +{game.score} pts
                          </span>
                        </td>
                        <td className="p-4 border-r-2 border-black last:border-r-0 text-slate-600 font-bold uppercase text-xs">
                          {Math.floor(game.timeSpent / 60)}m {game.timeSpent % 60}s
                        </td>
                        <td className="p-4 text-right text-[10px] text-slate-500 font-black uppercase">
                          {new Date(game.date).toLocaleDateString(undefined, { 
                            month: 'short', 
                            day: 'numeric', 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
