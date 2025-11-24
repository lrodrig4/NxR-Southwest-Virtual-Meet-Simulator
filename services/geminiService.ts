import { GoogleGenAI } from "@google/genai";
import { VirtualMeetStats } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeRace = async (
  stats: VirtualMeetStats, 
  gender: string,
  userQuery?: string
): Promise<string> => {
  // Construct context based on top teams and runners
  const topTeams = stats.teamResults.map(t => ({
    rank: t.rank,
    name: t.teamName,
    score: t.score,
    avgTime: t.avgTime,
    split: t.spread,
    top5Runners: t.scorers.map(s => s.time).join(', ')
  }));

  // Include more runners for specific queries (e.g., "Who is the top freshman?")
  // We increase the limit to allow for "List all runners..." type queries
  const topRunners = stats.individualResults.slice(0, 100).map(r => ({
    place: r.newPlace,
    name: r.name,
    grade: r.grade,
    team: r.team,
    time: r.time
  }));

  let prompt = "";

  if (userQuery) {
    prompt = `
      You are an expert Cross Country running analyst helping a coach.
      
      DATA CONTEXT:
      Gender: ${gender}
      Team Standings (Rank, Name, Score, Avg, Split, Top 5 Times): 
      ${JSON.stringify(topTeams)}
      
      Top 100 Individual Runners: 
      ${JSON.stringify(topRunners)}
      
      USER QUESTION: "${userQuery}"
      
      INSTRUCTIONS:
      Answer the user's question based strictly on the provided data.
      - If asked for a list (e.g., "runners under 15:00" or "all freshmen"), explicitly list them from the Top 100 data provided.
      - If asked about splits/spread, refer to the 'split' field in the team data.
      - If comparing teams, analyze the Score, Average Time, and how their top runners match up.
      - If asked about a specific team's runners, list them.
      - Keep the answer concise, professional, and insightful. Format with bullet points if listing data.
    `;
  } else {
    prompt = `
      You are an expert Cross Country running analyst.
      Analyze the following "Virtual Meet" results for the ${gender} race.
      
      Top 5 Teams:
      ${JSON.stringify(topTeams.slice(0, 5), null, 2)}

      Top 10 Individuals:
      ${JSON.stringify(topRunners.slice(0, 10), null, 2)}

      Please provide a concise analysis (max 200 words) covering:
      1. Who is the team favorite and why?
      2. Is the team race close? (Reference the 1-5 splits and pack running).
      3. Any notable individual performances.
      
      Keep the tone professional and exciting.
    `;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "No analysis generated.";
  } catch (error) {
    console.error("GenAI Error:", error);
    return "Unable to generate AI analysis at this time. Please check your API key configuration.";
  }
};