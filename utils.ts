
import { Runner, TeamResult, VirtualMeetStats, RaceData } from './types';

// Helper to convert "MM:SS.ms" or "MM:SS" to total seconds
export const timeToSeconds = (timeStr: string): number => {
  if (!timeStr) return 999999; // DNF/Invalid
  const parts = timeStr.split(':');
  if (parts.length !== 2) return 999999;
  const minutes = parseInt(parts[0], 10);
  const seconds = parseFloat(parts[1]);
  return (minutes * 60) + seconds;
};

// Helper to convert seconds back to "MM:SS"
export const secondsToTime = (totalSeconds: number): string => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = (totalSeconds % 60);
  const secondsStr = seconds < 10 ? `0${seconds.toFixed(1)}` : seconds.toFixed(1);
  return `${minutes}:${secondsStr}`;
};

// Core Logic: Calculate XC Scores based on active teams
export const calculateVirtualMeet = (
  allRunners: Runner[],
  activeTeams: Set<string>
): VirtualMeetStats => {
  // 1. Filter runners belonging to active teams
  const participatingRunners = allRunners.filter(r => activeTeams.has(r.team));

  // 2. Sort by time (Ascending)
  participatingRunners.sort((a, b) => a.timeSeconds - b.timeSeconds);

  // 3. Assign new places and organize by team
  const teamBuckets: Record<string, Runner[]> = {};
  const rankedRunners: Runner[] = participatingRunners.map((runner, index) => {
    if (!teamBuckets[runner.team]) teamBuckets[runner.team] = [];
    
    const newRunner = { ...runner, newPlace: index + 1 };
    teamBuckets[runner.team].push(newRunner);
    return newRunner;
  });

  // 4. Score Teams
  const teamResults: TeamResult[] = [];

  Object.keys(teamBuckets).forEach(teamName => {
    const roster = teamBuckets[teamName];
    
    if (roster.length < 5) {
      // Incomplete team logic could go here
      return; 
    }

    const scorers = roster.slice(0, 5);
    const displacers = roster.slice(5, 7);

    // Calculate points
    let score = 0;
    scorers.forEach(r => {
        score += (r.newPlace || 0);
        r.newPoints = r.newPlace; // Assign points for display
    });

    // Stats
    const totalTimeSec = scorers.reduce((sum, r) => sum + r.timeSeconds, 0);
    const avgTimeSec = totalTimeSec / 5;
    const spreadSec = scorers[4].timeSeconds - scorers[0].timeSeconds;

    teamResults.push({
      rank: 0, // assigned later
      teamName,
      score,
      totalTime: secondsToTime(totalTimeSec),
      avgTime: secondsToTime(avgTimeSec),
      spread: secondsToTime(spreadSec),
      scorers,
      displacers
    });
  });

  // 5. Rank Teams
  teamResults.sort((a, b) => {
    if (a.score !== b.score) return a.score - b.score;
    // Tie-breaker: 6th runner (first displacer)
    const a6 = a.displacers[0]?.newPlace || 99999;
    const b6 = b.displacers[0]?.newPlace || 99999;
    return a6 - b6;
  });

  // Assign final ranks
  teamResults.forEach((t, i) => t.rank = i + 1);

  return {
    teamResults,
    individualResults: rankedRunners
  };
};

// Helper to process a single entry string into a Runner object
const processEntry = (entry: string, runners: Runner[], teamSet: Set<string>, gender: string) => {
    // Regex to extract parts. 
    // Expect: Place Name Grade Team Time (Points)
    // Example: 1 Jackson Spencer 12 Herriman 14:31.01 1
    
    // Regex Breakdown:
    // ^(\d+)          -> Place (Start of line)
    // \s+
    // ([A-Za-z\.\-\'\(\)\s]+?) -> Name (Non-greedy, allows chars in names)
    // \s+
    // (\d{1,2})       -> Grade (1-2 digits)
    // \s+
    // (.+?)           -> Team (Non-greedy)
    // \s+
    // (\d{1,2}:\d{2}\.\d{2}) -> Time (e.g. 14:31.01)
    
    const match = entry.match(/^(\d+)\s+([A-Za-z\.\-\'\(\)\s]+?)\s+(\d{1,2})\s+(.+?)\s+(\d{1,2}:\d{2}\.\d{2})/);
    
    if (match) {
        const place = parseInt(match[1]);
        const name = match[2].trim();
        const grade = match[3];
        const team = match[4].trim();
        const time = match[5];
        
        teamSet.add(team);
        runners.push({
            id: `${gender}-${place}-${name.replace(/\s/g, '')}`,
            originalPlace: place,
            name,
            grade,
            team,
            time,
            timeSeconds: timeToSeconds(time)
        });
    }
};

export const parseRawData = (rawText: string, gender: 'Boys' | 'Girls'): RaceData => {
  const lines = rawText.split('\n').map(l => l.trim()).filter(l => l);
  const runners: Runner[] = [];
  const teamSet = new Set<string>();
  
  let currentEntry = "";
  
  // Regex to identify the START of a row: Number + Space + NameChar
  const rowStartRegex = /^\d+\s+[A-Za-z]/;

  lines.forEach(line => {
    // Ignore header/metadata lines typical in OCR
    // Also ignore lines that look like "Team Results" or header rows
    if (
        line.startsWith("Place Name") || 
        line.startsWith("Race 10") || 
        line.startsWith("Individual Results") || 
        line.startsWith("Page") || 
        line.startsWith("==") ||
        line.startsWith("Team Results") ||
        line.includes("Finish Order") ||
        line.includes("Scoring Order")
    ) return;
    
    // Check if this is a Team Score line (starts with number but follows different format)
    // Team lines usually look like "1 REAL Training Colorado 79 ..."
    // We can try to distinguish by checking if the second item is a long name string without a grade immediately
    // But the rowStartRegex is strict about Name char. 
    // Let's refine: individual result rows usually have a Grade (9-12) in specific position. 
    // But simpler: Individual results start after the "Individual Results" header in the files, 
    // but since we are parsing a big blob, we rely on the regex structure.
    
    // Important: Some Team Result lines start with a rank too.
    // e.g. "1 Lone Peak 68 1:29:04 17:49"
    // The Individual regex expects a grade (digits) after the name.
    // "1 Lone Peak 68" -> Name="Lone Peak", Grade="68". 68 is not a valid HS grade (9-12 usually, maybe up to 13).
    // So we can filter by grade range.
    
    if (rowStartRegex.test(line)) {
      // If we have a previous entry accumulating, parse it
      if (currentEntry) {
        processEntry(currentEntry, runners, teamSet, gender);
      }
      currentEntry = line;
    } else {
      // Continuation of previous line (e.g. wrapped team name)
      if (currentEntry) {
        currentEntry += " " + line;
      }
    }
  });
  
  // Process last entry
  if (currentEntry) {
    processEntry(currentEntry, runners, teamSet, gender);
  }

  // Additional filter to remove any lines that might have been parsed as runners but were actually team scores
  // Valid grades are usually 6-13
  const validRunners = runners.filter(r => {
      const g = parseInt(r.grade);
      return !isNaN(g) && g >= 6 && g <= 13;
  });

  return {
    gender,
    title: `NXR Southwest - ${gender} Merge`,
    runners: validRunners,
    teams: Array.from(teamSet).sort()
  };
};
