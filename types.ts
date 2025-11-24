export interface Runner {
  id: string;
  originalPlace: number;
  name: string;
  grade: string;
  team: string;
  time: string;
  timeSeconds: number;
  newPoints?: number; // Calculated during virtual meet
  newPlace?: number;  // Calculated during virtual meet
}

export interface TeamResult {
  rank: number;
  teamName: string;
  score: number;
  totalTime: string;
  avgTime: string;
  spread: string; // 1-5 Split
  scorers: Runner[];
  displacers: Runner[];
}

export interface RaceData {
  gender: 'Boys' | 'Girls';
  title: string;
  runners: Runner[];
  teams: string[]; // List of all unique team names
}

export interface VirtualMeetStats {
  teamResults: TeamResult[];
  individualResults: Runner[];
}
