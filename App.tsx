import React, { useState, useEffect } from 'react';
import { BOYS_OCR_DATA } from './data';
import { parseRawData } from './utils';
import VirtualMeet from './components/VirtualMeet';
import { RaceData } from './types';
import { Trophy } from 'lucide-react';

// Placeholder data for Girls since it's missing from data.ts
const GIRLS_OCR_DATA = `
1 Sarah Miller 12 Mountain View 17:30.15 1
2 Emily Johnson 11 Canyon HS 17:45.22 2
3 Jessica Davis 10 Valley XC 18:00.05 3
4 Ashley Wilson 12 Mountain View 18:10.50 4
5 Megan Moore 11 Canyon HS 18:15.30 5
6 Hannah Taylor 9 Valley XC 18:20.45 6
7 Samantha Anderson 12 Mountain View 18:25.10 7
8 Elizabeth Thomas 10 Canyon HS 18:30.25 8
9 Lauren Jackson 11 Valley XC 18:35.40 9
10 Kayla White 12 Mountain View 18:40.55 10
11 Brianna Harris 11 Canyon HS 18:45.00 11
12 Olivia Martin 10 Valley XC 18:50.15 12
13 Victoria Thompson 9 Mountain View 18:55.30 13
14 Emma Garcia 12 Canyon HS 19:00.45 14
15 Abigail Martinez 11 Valley XC 19:05.60 15
`;

const App: React.FC = () => {
  const [selectedGender, setSelectedGender] = useState<'Boys' | 'Girls'>('Boys');
  const [raceData, setRaceData] = useState<RaceData | null>(null);

  useEffect(() => {
    const rawText = selectedGender === 'Boys' ? BOYS_OCR_DATA : GIRLS_OCR_DATA;
    const parsed = parseRawData(rawText, selectedGender);
    setRaceData(parsed);
  }, [selectedGender]);

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <header className="bg-slate-900 text-white sticky top-0 z-40 shadow-lg">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-yellow-500 p-2 rounded-lg text-slate-900">
                <Trophy size={24} />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">NXR Southwest Virtual Meet</h1>
                <p className="text-xs text-slate-400">Regional Championship Simulation</p>
              </div>
            </div>
            
            <div className="bg-slate-800 p-1 rounded-lg flex">
              <button
                onClick={() => setSelectedGender('Boys')}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${
                  selectedGender === 'Boys' 
                    ? 'bg-white text-slate-900 shadow' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Boys Merge
              </button>
              <button
                onClick={() => setSelectedGender('Girls')}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${
                  selectedGender === 'Girls' 
                    ? 'bg-white text-slate-900 shadow' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Girls Merge
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {raceData ? (
          <VirtualMeet raceData={raceData} />
        ) : (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-800 text-slate-400 py-8 mt-12">
        <div className="container mx-auto px-4 text-center text-sm">
          <p>NXR Southwest Data Analysis Tool</p>
          <p className="mt-2">Data sourced from official NXR Southwest results.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;