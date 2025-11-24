import React from 'react';
import { TeamResult } from '../types';
import { Trophy, Timer, Users, BarChart2 } from 'lucide-react';
import { timeToSeconds } from '../utils';

interface Props {
  result: TeamResult;
}

const TeamCard: React.FC<Props> = ({ result }) => {
  // Calculate spread percentage for visualization (max baseline ~120s for visual scaling)
  const spreadSeconds = timeToSeconds(result.spread);
  // Cap at 100% for rendering
  const spreadWidth = Math.min((spreadSeconds / 120) * 100, 100);
  
  // Determine bar color based on tightness of pack
  let barColor = "bg-green-500";
  if (spreadSeconds > 45) barColor = "bg-yellow-500";
  if (spreadSeconds > 90) barColor = "bg-red-500";

  return (
    <div className="bg-white rounded-lg shadow-md p-4 border-l-4 border-blue-600 hover:shadow-lg transition-shadow flex flex-col h-full">
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-3">
          <div className="bg-blue-100 text-blue-800 font-bold text-xl w-10 h-10 flex items-center justify-center rounded-full flex-shrink-0">
            {result.rank}
          </div>
          <div>
            <h3 className="font-bold text-lg text-slate-800 leading-tight">{result.teamName}</h3>
            <p className="text-sm text-slate-500">Score: <span className="font-bold text-slate-900">{result.score}</span></p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm mb-3">
        <div className="flex items-center gap-2 text-slate-600">
          <Timer size={16} />
          <span>Avg: {result.avgTime}</span>
        </div>
        <div className="flex items-center gap-2 text-slate-600">
          <Users size={16} />
          <span>Split: {result.spread}</span>
        </div>
      </div>

      {/* Visual Spread Bar */}
      <div className="mb-4">
        <div className="flex justify-between text-xs text-slate-400 mb-1">
          <span>Pack Spread</span>
          <span>{Math.round(spreadSeconds)}s</span>
        </div>
        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
          <div 
            className={`h-full ${barColor} rounded-full`} 
            style={{ width: `${spreadWidth}%` }}
          ></div>
        </div>
      </div>

      <div className="space-y-1 mt-auto">
        <p className="text-xs font-semibold text-slate-400 uppercase">Scoring Runners</p>
        {result.scorers.map((runner, idx) => (
          <div key={runner.id} className="flex justify-between text-sm">
            <span className="text-slate-700 truncate w-3/4">
              <span className="text-slate-400 w-4 inline-block">{idx + 1}.</span> {runner.name}
            </span>
            <span className="font-mono text-slate-500 text-xs">{runner.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TeamCard;