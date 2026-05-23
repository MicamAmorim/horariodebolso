import { ScheduleSession } from "../types";

// Convert HH:MM to minutes
export function timeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const cleaned = timeStr.trim().replace("h", ":").replace(".", ":");
  const parts = cleaned.split(':');
  const h = parseInt(parts[0] || '0', 10);
  const m = parseInt(parts[1] || '0', 10);
  return h * 60 + m;
}

// Convert minutes to HH:MM format
export function minutesToTime(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export const COMM_DAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

// Simple word analysis: check if search text matches teacher name
// Accents removal, lowercasing, partial matching
export function matchTeacherName(text: string, teacherName: string): boolean {
  if (!text || !teacherName) return false;
  
  const normalize = (str: string) => {
    return str
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // removes accents
      .trim();
  };

  const normSearch = normalize(text);
  const normTeacher = normalize(teacherName);

  // Checks partial match
  return normTeacher.includes(normSearch) || normSearch.includes(normTeacher);
}

// Get Active and Next Session for a specific teacher, given current day and current time
export function getActiveAndNextSession(
  sessions: ScheduleSession[],
  teacherName: string,
  currentDay: string, // "Segunda" ... "Sábado"
  currentTime: string // "HH:MM"
): {
  currentSession: ScheduleSession | null;
  nextSession: ScheduleSession | null;
  intervaloInfo: { isIntervalo: boolean; label: string; fim: string } | null;
} {
  // 1. Filter sessions for this teacher
  const teacherSessions = sessions.filter(s => matchTeacherName(teacherName, s.professor));

  if (teacherSessions.length === 0) {
    return { currentSession: null, nextSession: null, intervaloInfo: null };
  }

  const currentMin = timeToMinutes(currentTime);

  // 2. Filter teacher sessions on CURRENT day
  const rawTodaySessions = teacherSessions.filter(s => s.diaSemana === currentDay);
  
  // Sort today's sessions by start time
  const todaySessions = [...rawTodaySessions].sort((a, b) => {
    return timeToMinutes(a.inicio) - timeToMinutes(b.inicio);
  });

  let currentSession: ScheduleSession | null = null;
  let nextSession: ScheduleSession | null = null;
  let intervaloInfo: { isIntervalo: boolean; label: string; fim: string } | null = null;

  // 3. Find current active session
  for (const session of todaySessions) {
    const sMin = timeToMinutes(session.inicio);
    const eMin = timeToMinutes(session.fim);
    if (currentMin >= sMin && currentMin < eMin) {
      currentSession = session;
      break;
    }
  }

  // 4. Find next session today
  for (const session of todaySessions) {
    const sMin = timeToMinutes(session.inicio);
    if (sMin > currentMin) {
      nextSession = session;
      break;
    }
  }

  // If there's an active session, the session after it is its logical next today
  if (currentSession && !nextSession) {
    const activeIdx = todaySessions.findIndex(s => s.id === currentSession?.id);
    if (activeIdx !== -1 && activeIdx < todaySessions.length - 1) {
      nextSession = todaySessions[activeIdx + 1];
    }
  }

  // Check if we are in an "Intervalo" (Official school breaks)
  // Morning Interval: 10:00 - 10:20
  // If the simulated/actual time falls there, let's report it nicely
  if (currentMin >= 600 && currentMin < 620) { // 10:00 - 10:20
    intervaloInfo = { isIntervalo: true, label: "Intervalo Escolar (Manhã)", fim: "10:20" };
  }

  // 5. If no next session today, scan future days chronologically!
  if (!nextSession && !currentSession) {
    // Determine the next weekday index to look ahead
    const currentDayIdx = COMM_DAYS.indexOf(currentDay);
    
    // We look up to 7 days ahead to find the next class session
    for (let offset = 1; offset <= 7; offset++) {
      const checkDayIdx = (currentDayIdx + offset) % 7;
      const checkDayName = COMM_DAYS[checkDayIdx];
      
      const daySessions = teacherSessions
        .filter(s => s.diaSemana === checkDayName)
        .sort((a, b) => timeToMinutes(a.inicio) - timeToMinutes(b.inicio));
        
      if (daySessions.length > 0) {
        nextSession = daySessions[0];
        break;
      }
    }
  } else if (currentSession && !nextSession) {
    // If currently in class and there's no more classes today, find the first class of the next teaching day
    const currentDayIdx = COMM_DAYS.indexOf(currentDay);
    for (let offset = 1; offset <= 7; offset++) {
      const checkDayIdx = (currentDayIdx + offset) % 7;
      const checkDayName = COMM_DAYS[checkDayIdx];
      
      const daySessions = teacherSessions
        .filter(s => s.diaSemana === checkDayName)
        .sort((a, b) => timeToMinutes(a.inicio) - timeToMinutes(b.inicio));
        
      if (daySessions.length > 0) {
        nextSession = daySessions[0];
        break;
      }
    }
  }

  return { currentSession, nextSession, intervaloInfo };
}
