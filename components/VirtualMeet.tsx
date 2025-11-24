
import React, { useState, useEffect, useMemo } from 'react';
import { RaceData, Runner } from '../types';
import { calculateVirtualMeet, timeToSeconds, secondsToTime } from '../utils';
import TeamCard from './TeamCard';
import RunnerTable from './RunnerTable';
import { Settings, RefreshCw, BrainCircuit, BarChart3, Sparkles, Scale, Filter, Plus, X, UserPlus } from 'lucide-react';
import { analyzeRace } from '../services/geminiService';

interface Props {
  raceData: RaceData;
}

const GRADES = ['9', '10', '11', '12'];

const VirtualMeet: React.FC<Props> = ({ raceData }) => {
  // Local state for runners (allows editing & adding)
  const [localRunners, setLocalRunners] = useState<Runner[]>(raceData.runners);
  
  // Derived list of all unique teams from the CURRENT data (handles newly added teams)
  const allTeams = useMemo(() => {
    return Array.from(new Set(localRunners.map(r => r.team))).sort();
  }, [localRunners]);

  // Filters
  const [activeTeams, setActiveTeams] = useState<Set<string>>(new Set(raceData.teams));
  const [activeGrades, setActiveGrades] = useState<Set<string>>(new Set(GRADES));
  
  // Comparison Mode
  const [compareMode, setCompareMode] = useState(false);
  const [comparisonTeams, setComparisonTeams] = useState<Set<string>>(new Set());

  // UI State
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Pagination for Teams
  const [teamVisibleCount, setTeamVisibleCount] = useState(20);

  // Add Runner Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newRunnerName, setNewRunnerName] = useState('');
  const [newRunnerGrade, setNewRunnerGrade] = useState('11'); // Default
  const [newRunnerTeam, setNewRunnerTeam] = useState('');
  const [newRunnerTime, setNewRunnerTime] = useState('');

  // Reset state when gender changes
  useEffect(() => {
    setLocalRunners(raceData.runners);
    setActiveTeams(new Set(raceData.teams));
    setActiveGrades(new Set(GRADES));
    setComparisonTeams(new Set());
    setAiAnalysis(null);
    setIsAnalyzing(false);
    setSearchQuery('');
    setTeamVisibleCount(20);
  }, [raceData]);

  // Handle Time Editing (Existing Runner)
  const handleTimeUpdate = (id: string, newTime: string) => {
    const newSeconds = timeToSeconds(newTime);
    if (newSeconds > 90000) return; // Invalid time format check

    setLocalRunners(prev => prev.map(r => 
      r.id === id ? { ...r, time: newTime, timeSeconds: newSeconds } : r
    ));
  };

  // Handle Adding New Runner
  const handleAddRunner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRunnerName || !newRunnerTeam || !newRunnerTime) return;

    const timeSec = timeToSeconds(newRunnerTime);
    if (timeSec > 90000) {
        alert("Invalid time format. Please use MM:SS.ms");
        return;
    }

    const newRunner: Runner = {
        id: `manual-${Date.now()}`,
        originalPlace: 9999, // Marker for manual
        name: newRunnerName,
        grade: newRunnerGrade,
        team: newRunnerTeam,
        time: newRunnerTime,
        timeSeconds: timeSec
    };

    setLocalRunners(prev => [...prev, newRunner]);
    
    // Automatically select the team if not selected
    if (!activeTeams.has(newRunnerTeam)) {
        setActiveTeams(prev => new Set(prev).add(newRunnerTeam));
    }

    // Reset and Close
    setNewRunnerName('');
    setNewRunnerTeam('');
    setNewRunnerTime('');
    setIsAddModalOpen(false);
  };

  // Re-calculate based on ALL filters (Teams + Grades)
  const stats = useMemo(() => {
    // If in comparison mode, we ignore the activeTeams set and only use comparisonTeams
    const teamsToUse = compareMode ? comparisonTeams : activeTeams;
    
    // 1. Filter by Grade first
    const gradeFilteredRunners = localRunners.filter(r => activeGrades.has(r.grade));
    
    // 2. Run Calculation
    return calculateVirtualMeet(gradeFilteredRunners, teamsToUse);
  }, [localRunners, activeTeams, activeGrades, compareMode, comparisonTeams]);

  // --- Handlers ---

  const handleToggleTeam = (team: string) => {
    if (compareMode) {
      const next = new Set(comparisonTeams);
      if (next.has(team)) next.delete(team);
      else {
        if (next.size >= 2) return; // Max 2 teams for comparison
        next.add(team);
      }
      setComparisonTeams(next);
    } else {
      const next = new Set(activeTeams);
      if (next.has(team)) next.delete(team);
      else next.add(team);
      setActiveTeams(next);
    }
  };

  const handleToggleGrade = (grade: string) => {
    const next = new Set(activeGrades);
    if (next.has(grade)) next.delete(grade);
    else next.add(grade);
    setActiveGrades(next);
  };

  const handleToggleAllTeams = () => {
    if (activeTeams.size === allTeams.length) {
      setActiveTeams(new Set());
    } else {
      setActiveTeams(new Set(allTeams));
    }
  };

  const handleRunAnalysis = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isAnalyzing) return;
    
    setIsAnalyzing(true);
    setAiAnalysis(null);
    
    const analysis = await analyzeRace(stats, raceData.gender, searchQuery);
    setAiAnalysis(analysis);
    setIsAnalyzing(false);
  };

  // Pagination Data
  const visibleTeams = stats.teamResults.slice(0, teamVisibleCount);

  return (
    <div className="flex flex-col md:flex-row gap-6 relative">
      
      {/* Add Runner Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in duration-200">
                <div className="flex justify-between items-center mb-4 border-b pb-2">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <UserPlus size={20} className="text-blue-600"/> Add Manual Runner
                    </h3>
                    <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X size={20} />
                    </button>
                </div>
                
                <form onSubmit={handleAddRunner} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                        <input 
                            type="text" 
                            required
                            className="w-full border border-slate-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                            placeholder="e.g. Usain Bolt"
                            value={newRunnerName}
                            onChange={e => setNewRunnerName(e.target.value)}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Grade</label>
                            <select 
                                className="w-full border border-slate-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                                value={newRunnerGrade}
                                onChange={e => setNewRunnerGrade(e.target.value)}
                            >
                                {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Time (MM:SS.ms)</label>
                            <input 
                                type="text" 
                                required
                                className="w-full border border-slate-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                                placeholder="15:30.00"
                                value={newRunnerTime}
                                onChange={e => setNewRunnerTime(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Team</label>
                        <input 
                            type="text" 
                            required
                            list="teams-datalist"
                            className="w-full border border-slate-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                            placeholder="Select or type new team..."
                            value={newRunnerTeam}
                            onChange={e => setNewRunnerTeam(e.target.value)}
                        />
                        <datalist id="teams-datalist">
                            {allTeams.map(t => <option key={t} value={t} />)}
                        </datalist>
                    </div>

                    <div className="pt-2 flex justify-end gap-2">
                        <button 
                            type="button"
                            onClick={() => setIsAddModalOpen(false)}
                            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-md text-sm font-medium"
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit"
                            className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-bold hover:bg-blue-700"
                        >
                            Add Runner
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* Sidebar Filters */}
      <aside className={`md:w-64 flex-shrink-0 bg-white p-4 rounded-lg shadow-md h-fit max-h-[calc(100vh-100px)] overflow-hidden flex flex-col transition-all ${isSidebarOpen ? 'block' : 'hidden md:flex'}`}>
        
        {/* Add Runner Button (Sidebar) */}
        <button 
            onClick={() => setIsAddModalOpen(true)}
            className="mb-6 w-full bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-md font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
        >
            <UserPlus size={16} /> Add Individual
        </button>

        {/* Grade Filter */}
        <div className="mb-6 pb-4 border-b">
          <h3 className="font-bold text-slate-700 flex items-center gap-2 mb-3 text-sm uppercase tracking-wide">
            <Filter size={16} /> Grades
          </h3>
          <div className="flex flex-wrap gap-2">
            {GRADES.map(grade => (
              <button
                key={grade}
                onClick={() => handleToggleGrade(grade)}
                className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
                  activeGrades.has(grade)
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {grade}
              </button>
            ))}
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="mb-2 flex-shrink-0">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-bold text-slate-700 flex items-center gap-2">
              <Settings size={18} /> Teams
            </h2>
            <div className="flex items-center gap-2">
               <button 
                 onClick={() => { setCompareMode(!compareMode); setComparisonTeams(new Set()); }}
                 className={`p-1.5 rounded transition-colors ${compareMode ? 'bg-purple-100 text-purple-700' : 'text-slate-400 hover:bg-slate-100'}`}
                 title="Comparison Mode"
               >
                 <Scale size={16} />
               </button>
            </div>
          </div>
          
          {!compareMode && (
            <button 
              onClick={handleToggleAllTeams}
              className="text-xs text-blue-600 hover:text-blue-800 font-medium mb-2 block"
            >
              {activeTeams.size === allTeams.length ? 'Select None' : 'Select All'}
            </button>
          )}
          
          {compareMode && (
            <p className="text-xs text-purple-600 mb-2 font-medium">Select 2 teams to compare</p>
          )}
        </div>

        {/* Team List */}
        <div className="space-y-1 overflow-y-auto flex-1 pr-2">
          {allTeams.map(team => {
            const isChecked = compareMode ? comparisonTeams.has(team) : activeTeams.has(team);
            const isDisabled = compareMode && comparisonTeams.size >= 2 && !isChecked;
            
            return (
              <div key={team} className={`flex items-center gap-2 ${isDisabled ? 'opacity-50' : ''}`}>
                <input 
                  type="checkbox"
                  id={`team-${team}`}
                  checked={isChecked}
                  disabled={isDisabled}
                  onChange={() => handleToggleTeam(team)}
                  className={`rounded border-slate-300 focus:ring-blue-500 ${compareMode ? 'text-purple-600' : 'text-blue-600'}`}
                />
                <label htmlFor={`team-${team}`} className="text-sm text-slate-600 cursor-pointer truncate select-none w-full" title={team}>
                  {team}
                </label>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 space-y-6">
        
        {/* Ask AI Bar */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-1 rounded-xl shadow-lg">
          <form onSubmit={handleRunAnalysis} className="bg-white rounded-lg flex items-center p-1">
            <div className="pl-4 text-slate-400">
              <Sparkles size={20} />
            </div>
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ask AI: 'Compare split times for top 3 teams' or 'List runners under 15:00'..."
              className="flex-1 bg-transparent border-none focus:ring-0 px-4 py-3 text-slate-800 placeholder-slate-400 outline-none"
            />
            <button
              type="submit"
              disabled={isAnalyzing}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {isAnalyzing ? <RefreshCw className="animate-spin" size={18} /> : <BrainCircuit size={18} />}
              <span>Ask</span>
            </button>
          </form>
        </div>

        {/* AI Analysis Box */}
        {aiAnalysis && (
          <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-5 shadow-sm animate-in fade-in slide-in-from-top-4">
             <div className="flex gap-3">
               <div className="bg-indigo-100 p-2 h-fit rounded-lg text-indigo-600 flex-shrink-0">
                 <BrainCircuit size={24} />
               </div>
               <div>
                 <h3 className="font-bold text-indigo-900 mb-1">
                   {searchQuery ? 'Answer' : 'Race Analysis'}
                 </h3>
                 <div className="text-indigo-800 text-sm leading-relaxed whitespace-pre-wrap font-medium">
                   {aiAnalysis}
                 </div>
               </div>
             </div>
          </div>
        )}

        {/* Comparison Header if Mode Active */}
        {compareMode && comparisonTeams.size === 2 && stats.teamResults.length === 2 && (
           <div className="bg-purple-50 border border-purple-200 rounded-lg p-6 shadow-sm">
             <h2 className="text-xl font-bold text-purple-900 flex items-center gap-2 mb-4">
               <Scale className="text-purple-600" /> Head-to-Head Analysis
             </h2>
             <div className="grid grid-cols-3 text-center divide-x divide-purple-200">
                <div className="px-4">
                  <h3 className="font-bold text-lg text-slate-800">{stats.teamResults[0].teamName}</h3>
                  <p className="text-3xl font-black text-purple-600 mt-2">{stats.teamResults[0].score}</p>
                  <p className="text-xs text-slate-500 mt-1">Avg: {stats.teamResults[0].avgTime}</p>
                </div>
                <div className="px-4 flex flex-col justify-center items-center">
                  <span className="text-sm font-bold text-purple-400 uppercase tracking-widest">VS</span>
                  <div className="mt-2 text-xs text-slate-600">
                    Diff: <span className="font-bold">{Math.abs(stats.teamResults[0].score - stats.teamResults[1].score)} pts</span>
                  </div>
                </div>
                <div className="px-4">
                  <h3 className="font-bold text-lg text-slate-800">{stats.teamResults[1].teamName}</h3>
                  <p className="text-3xl font-black text-purple-600 mt-2">{stats.teamResults[1].score}</p>
                  <p className="text-xs text-slate-500 mt-1">Avg: {stats.teamResults[1].avgTime}</p>
                </div>
             </div>
           </div>
        )}

        {/* Virtual Meet Stats Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-lg shadow-sm border-l-4 border-yellow-500">
          <div className="flex items-center gap-3">
             <button 
                className="md:hidden p-2 bg-slate-100 rounded text-slate-600"
                onClick={() => setSidebarOpen(!isSidebarOpen)}
             >
               <Settings size={20} />
             </button>
             <div>
               <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                 <BarChart3 className="text-slate-600" /> 
                 {compareMode ? 'Comparison View' : 'Virtual Meet Standings'}
               </h2>
               <p className="text-xs text-slate-500">
                 {compareMode ? comparisonTeams.size : activeTeams.size} teams • {stats.individualResults.length} runners scored ({activeGrades.size < 4 ? 'Filtered Grades' : 'All Grades'})
               </p>
             </div>
          </div>
          
          <div className="flex gap-4 text-sm">
             <div className="text-center">
               <span className="block font-bold text-slate-800 text-lg">{stats.teamResults.length}</span>
               <span className="text-slate-500 text-xs uppercase">Teams</span>
             </div>
             <div className="text-center border-l pl-4">
               <span className="block font-bold text-green-600 text-lg">
                 {stats.teamResults[0]?.score || '-'}
               </span>
               <span className="text-slate-500 text-xs uppercase">Winning Score</span>
             </div>
          </div>
        </div>

        {/* Team Results Grid */}
        {stats.teamResults.length > 0 ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleTeams.map(team => (
                <TeamCard key={team.teamName} result={team} />
                ))}
            </div>
            
            {/* Team Pagination */}
            {stats.teamResults.length > teamVisibleCount && (
                <div className="text-center">
                    <button 
                        onClick={() => setTeamVisibleCount(prev => prev + 20)}
                        className="bg-white border border-slate-300 text-slate-600 hover:bg-slate-50 hover:text-slate-800 px-6 py-2 rounded-full text-sm font-semibold shadow-sm transition-all"
                    >
                        Load More Teams ({stats.teamResults.length - teamVisibleCount} remaining)
                    </button>
                </div>
            )}
          </div>
        ) : (
          <div className="text-center p-12 bg-white rounded-lg border border-dashed border-slate-300 text-slate-500">
            <p className="mb-2">No complete teams found with current selection.</p>
            <p className="text-xs">Teams need 5 runners to score.</p>
          </div>
        )}

        {/* Individual Results */}
        <RunnerTable 
          runners={stats.individualResults} 
          onTimeUpdate={handleTimeUpdate} 
        />
      </div>
    </div>
  );
};

export default VirtualMeet;
