
import React, { useState, useEffect } from 'react';
import { Runner } from '../types';
import { Search, Pencil } from 'lucide-react';

interface Props {
  runners: Runner[];
  limit?: number; // Optional initial limit prop if passed, though we default to 50 internally
  onTimeUpdate: (id: string, newTime: string) => void;
}

const RunnerTable: React.FC<Props> = ({ runners, onTimeUpdate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tempTime, setTempTime] = useState('');
  const [visibleCount, setVisibleCount] = useState(50);

  // Reset visible count when the base list changes significantly (e.g. new analysis)
  // However, we want to keep pagination if just sorting changes? 
  // For now, let's just reset on search query change to ensure results are seen
  useEffect(() => {
    setVisibleCount(50);
  }, [searchQuery]);

  const filteredRunners = runners.filter(r => 
    r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.team.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const displayRunners = filteredRunners.slice(0, visibleCount);

  const startEditing = (runner: Runner) => {
    setEditingId(runner.id);
    setTempTime(runner.time);
  };

  const saveTime = (id: string) => {
    onTimeUpdate(id, tempTime);
    setEditingId(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent, id: string) => {
    if (e.key === 'Enter') {
      saveTime(id);
    }
  };

  const handleLoadMore = () => {
    setVisibleCount(prev => prev + 50);
  };

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden flex flex-col">
      <div className="p-4 border-b bg-slate-50 flex flex-col sm:flex-row justify-between items-center gap-4">
        <h3 className="font-bold text-slate-700">Individual Standings</h3>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input 
            type="text" 
            placeholder="Search runner..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm text-left">
          <thead className="bg-slate-100 text-slate-600 uppercase font-medium text-xs">
            <tr>
              <th className="px-4 py-3">Pl</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Gr</th>
              <th className="px-4 py-3">Team</th>
              <th className="px-4 py-3 text-right">Time</th>
              <th className="px-4 py-3 text-right">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {displayRunners.map((runner, idx) => (
              <tr key={runner.id} className="hover:bg-slate-50 group">
                <td className="px-4 py-2 font-medium text-slate-900">{runner.newPlace || idx + 1}</td>
                <td className="px-4 py-2 text-slate-800 font-semibold flex items-center gap-2">
                    {runner.name}
                    {runner.id.startsWith('manual-') && (
                        <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 rounded">MANUAL</span>
                    )}
                </td>
                <td className="px-4 py-2 text-slate-500">{runner.grade}</td>
                <td className="px-4 py-2 text-slate-600 truncate max-w-[150px]">{runner.team}</td>
                <td className="px-4 py-2 text-right font-mono text-slate-700 cursor-pointer">
                  {editingId === runner.id ? (
                    <input 
                      autoFocus
                      type="text" 
                      value={tempTime}
                      onChange={(e) => setTempTime(e.target.value)}
                      onBlur={() => saveTime(runner.id)}
                      onKeyDown={(e) => handleKeyDown(e, runner.id)}
                      className="w-20 px-1 py-0 text-right border border-blue-500 rounded focus:outline-none"
                    />
                  ) : (
                    <div onClick={() => startEditing(runner)} className="flex items-center justify-end gap-2 hover:text-blue-600">
                      {runner.time}
                      <Pencil size={12} className="opacity-0 group-hover:opacity-100" />
                    </div>
                  )}
                </td>
                <td className="px-4 py-2 text-right text-slate-500">{runner.newPoints || '-'}</td>
              </tr>
            ))}
            {displayRunners.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No runners found. Try adjusting filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      
      {filteredRunners.length > visibleCount && (
        <div className="p-4 bg-slate-50 border-t flex justify-center">
          <button 
            onClick={handleLoadMore}
            className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-4 py-2 rounded-md transition-colors"
          >
            Load More Runners ({filteredRunners.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
};

export default RunnerTable;
