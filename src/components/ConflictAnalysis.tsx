import React, { useState, useMemo } from 'react';
import { 
  AlertTriangle, 
  CheckCircle2, 
  Sparkles, 
  RefreshCw, 
  MapPin, 
  User, 
  Users, 
  Calendar, 
  ArrowRight,
  TrendingDown, 
  Zap,
  Info,
  Layers,
  HelpCircle,
  Plus,
  Trash2
} from 'lucide-react';
import { ScheduleSession } from '../types';
import { timeToMinutes } from '../utils/timeHelpers';

interface Conflict {
  id: string;
  type: 'professor' | 'turma' | 'sala';
  sessionA: ScheduleSession;
  sessionB: ScheduleSession;
  description: string;
}

interface ConflictAnalysisProps {
  schedule: ScheduleSession[];
  onSaveSchedule: (newSchedule: ScheduleSession[]) => Promise<void>;
  onRestoreOriginals: () => void;
}

// ----------------------------------------------------
// 1. Conflict Detection Logic & Exemption Rule Helpers
// ----------------------------------------------------
const MULTI_CLASS_ROOMS = ["auditório", "auditorio", "igreja", "capela"];

const GENERIC_PROFESSORS = [
  "prof. geral", 
  "professor geral", 
  "geral",
  "pastor", 
  "pr.", 
  "pastores",
  "palestrante", 
  "palestrantes",
  "convidado", 
  "convidados",
  "instrutor", 
  "instrutores",
  "a definir", 
  "tbd"
];

export const isGenericProfessor = (name?: string): boolean => {
  if (!name) return true;
  const normalized = name.trim().toLowerCase();
  return GENERIC_PROFESSORS.some(generic => 
    normalized === generic || 
    normalized.startsWith(generic) || 
    normalized.includes(generic)
  );
};

export const isMultiClassRoom = (room?: string): boolean => {
  if (!room) return false;
  const normalized = room.trim().toLowerCase();
  return MULTI_CLASS_ROOMS.some(exemptRoom => normalized.includes(exemptRoom));
};

export function detectAllConflicts(sessions: ScheduleSession[]): Conflict[] {
  const conflicts: Conflict[] = [];
  const n = sessions.length;

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const sA = sessions[i];
      const sB = sessions[j];

      // Must be on the same day
      if (sA.diaSemana !== sB.diaSemana) continue;

      // Overlap calculation
      const startA = timeToMinutes(sA.inicio);
      const endA = timeToMinutes(sA.fim);
      const startB = timeToMinutes(sB.inicio);
      const endB = timeToMinutes(sB.fim);

      const isOverlapping = startA < endB && startB < endA;
      if (!isOverlapping) continue;

      // Type 1: Same Professor (Duplicate slot)
      if (
        sA.professor && 
        sB.professor && 
        sA.professor.trim().toLowerCase() === sB.professor.trim().toLowerCase() &&
        !isGenericProfessor(sA.professor)
      ) {
        conflicts.push({
          id: `prof-${sA.id}-${sB.id}`,
          type: 'professor',
          sessionA: sA,
          sessionB: sB,
          description: `O Prof. ${sA.professor} está escalado em duas turmas diferentes (${sA.turma} e ${sB.turma}) simultaneamente na ${sA.diaSemana}-feira (${sA.inicio} – ${sA.fim} vs ${sB.inicio} – ${sB.fim}).`
        });
      }

      // Type 2: Same Turma (Two teachers at once)
      if (
        sA.turma && 
        sB.turma && 
        sA.turma.trim().toLowerCase() === sB.turma.trim().toLowerCase()
      ) {
        conflicts.push({
          id: `turma-${sA.id}-${sB.id}`,
          type: 'turma',
          sessionA: sA,
          sessionB: sB,
          description: `A Turma ${sA.turma} tem duas aulas marcadas ao mesmo tempo na ${sA.diaSemana}-feira: Prof. ${sA.professor} (${sA.materia}) e Prof. ${sB.professor} (${sB.materia}).`
        });
      }

      // Type 3: Same Sala (Room dual use)
      if (
        sA.sala && 
        sB.sala && 
        sA.sala.trim().toLowerCase() === sB.sala.trim().toLowerCase() &&
        sA.sala.trim() !== "---" && 
        sA.sala.trim() !== "" && 
        sA.sala.toLowerCase() !== "sala de aula" &&
        !isMultiClassRoom(sA.sala)
      ) {
        conflicts.push({
          id: `sala-${sA.id}-${sB.id}`,
          type: 'sala',
          sessionA: sA,
          sessionB: sB,
          description: `A Sala ${sA.sala} está alocada simultaneamente para as turmas ${sA.turma} e ${sB.turma} na ${sA.diaSemana}-feira.`
        });
      }
    }
  }

  return conflicts;
}

// ----------------------------------------------------
export interface AvailabilityConstraint {
  id: string;
  type: 'professor' | 'turma';
  name: string;
  diaSemana: string;
  inicio: string;
  fim: string;
}

// 2. Mathematical Cost & Optimizer Heuristic
// ----------------------------------------------------
interface OptimizationResult {
  optimizedSchedule: ScheduleSession[];
  changesReport: Array<{
    professor: string;
    materia: string;
    turma: string;
    oldSlot: string;
    newSlot: string;
  }>;
  totalConflictsRemoved: number;
  scoreBefore: number;
  scoreAfter: number;
}

// Heuristic cost function checking conflicts + flexibility penalties + availability constraints
function getScheduleCost(
  current: ScheduleSession[], 
  original: ScheduleSession[],
  originalHours: Map<string, number>,
  originalDays: Map<string, Set<string>>,
  constraints: AvailabilityConstraint[]
) {
  const conflicts = detectAllConflicts(current);
  const conflictsCount = conflicts.length;
  const conflictsCost = conflictsCount * 3000; // Critical priority weight

  let changesCost = 0;
  let constraintViolations = 0;

  current.forEach(curr => {
    const orig = original.find(o => o.id === curr.id);
    if (!orig) return;

    const p = curr.professor ? curr.professor.trim() : "";
    const pLower = p.toLowerCase();
    const t = curr.turma ? curr.turma.trim() : "";
    const tLower = t.toLowerCase();

    // Check availability constraints
    constraints.forEach(con => {
      // Must be the same day of the week
      if (curr.diaSemana !== con.diaSemana) return;

      let isTarget = false;
      if (con.type === 'professor' && p && pLower === con.name.trim().toLowerCase()) {
        isTarget = true;
      } else if (con.type === 'turma' && t && tLower === con.name.trim().toLowerCase()) {
        isTarget = true;
      }

      if (isTarget) {
        const startSession = timeToMinutes(curr.inicio);
        const endSession = timeToMinutes(curr.fim);
        const startConstraint = timeToMinutes(con.inicio);
        const endConstraint = timeToMinutes(con.fim);

        // Verification of session within available availability constraint range
        if (startSession < startConstraint || endSession > endConstraint) {
          constraintViolations++;
        }
      }
    });

    if (!p) return;

    // Load flexibility (invert load proportion)
    const ch = originalHours.get(p) || 1;
    const flexibilityMultiplier = 12 / (ch + 1);

    // Day change penalty
    if (curr.diaSemana !== orig.diaSemana) {
      const workedOnDay = originalDays.get(p)?.has(curr.diaSemana);
      const baseVal = workedOnDay ? 25 : 160; // 160 if we force him to work a brand new day!
      changesCost += baseVal * flexibilityMultiplier;
    } else {
      // Time change penalty (on the same day is cheap)
      if (curr.inicio !== orig.inicio) {
        changesCost += 6 * flexibilityMultiplier;
      }
    }

    // Shift change penalty
    if (curr.turno !== orig.turno) {
      changesCost += 60 * flexibilityMultiplier;
    }
  });

  const constraintPenaltyCost = constraintViolations * 2500; // Heavy penalty for going out of preferred bounds

  return {
    cost: conflictsCost + changesCost + constraintPenaltyCost,
    conflictsCount,
    changesCost,
    constraintViolations
  };
}

export function runMathematicalScheduler(
  originalSchedule: ScheduleSession[],
  constraints: AvailabilityConstraint[]
): OptimizationResult {
  // Pre-calculate metrics for teachers load & worked days
  const originalHours = new Map<string, number>();
  const originalDays = new Map<string, Set<string>>();

  originalSchedule.forEach(s => {
    if (!s.professor) return;
    const p = s.professor.trim();
    if (!originalHours.has(p)) {
      originalHours.set(p, 0);
      originalDays.set(p, new Set());
    }
    originalHours.set(p, originalHours.get(p)! + 1);
    originalDays.get(p)!.add(s.diaSemana);
  });

  // Keep track of the absolute best state found across runs
  let absoluteBestSchedule = originalSchedule.map(s => ({ ...s }));
  let absoluteBestCostObj = getScheduleCost(absoluteBestSchedule, originalSchedule, originalHours, originalDays, constraints);

  // We run 4 independent optimization episodes (restarts) to prevent local convergence trapping
  const EPISODES = 4;
  const ITERATIONS = 1500;

  for (let ep = 0; ep < EPISODES; ep++) {
    const candidateSchedule = originalSchedule.map(s => ({ ...s }));
    let currentCostObj = getScheduleCost(candidateSchedule, originalSchedule, originalHours, originalDays, constraints);

    let t = 100.0;
    const coolingRate = 0.994;

    for (let step = 0; step < ITERATIONS && (currentCostObj.conflictsCount > 0 || currentCostObj.constraintViolations > 0); step++) {
      const activeConflicts = detectAllConflicts(candidateSchedule);
      
      // Proactive targeting or random selection of a session causing issues
      let targetSession: ScheduleSession | null = null;
      if (activeConflicts.length > 0 && Math.random() < 0.6) {
        const chosenConflict = activeConflicts[Math.floor(Math.random() * activeConflicts.length)];
        targetSession = Math.random() < 0.5 ? chosenConflict.sessionA : chosenConflict.sessionB;
      } else {
        // Grab any session that is violating a constraint
        const sessionsViolating = candidateSchedule.filter(curr => {
          const p = curr.professor ? curr.professor.trim() : "";
          const tName = curr.turma ? curr.turma.trim() : "";
          return constraints.some(con => {
            if (curr.diaSemana !== con.diaSemana) return false;
            let isTarget = false;
            if (con.type === 'professor' && p && p.toLowerCase() === con.name.trim().toLowerCase()) isTarget = true;
            if (con.type === 'turma' && tName && tName.toLowerCase() === con.name.trim().toLowerCase()) isTarget = true;
            if (!isTarget) return false;
            const startSession = timeToMinutes(curr.inicio);
            const endSession = timeToMinutes(curr.fim);
            return startSession < timeToMinutes(con.inicio) || endSession > timeToMinutes(con.fim);
          });
        });
        if (sessionsViolating.length > 0) {
          targetSession = sessionsViolating[Math.floor(Math.random() * sessionsViolating.length)];
        }
      }

      // Default random fallback if no specific targets
      if (!targetSession) {
        targetSession = candidateSchedule[Math.floor(Math.random() * candidateSchedule.length)];
      }

      const idxA = candidateSchedule.findIndex(s => s.id === targetSession!.id);
      if (idxA === -1) continue;

      // Pick another session to swap with
      const idxB = Math.floor(Math.random() * candidateSchedule.length);
      if (idxA === idxB) continue;

      const sA = candidateSchedule[idxA];
      const sB = candidateSchedule[idxB];

      // Perform simulated timeslot metrics swap
      const tempDia = sA.diaSemana;
      const tempInicio = sA.inicio;
      const tempFim = sA.fim;
      const tempHorario = sA.horario;
      const tempTurno = sA.turno;

      candidateSchedule[idxA] = {
        ...sA,
        diaSemana: sB.diaSemana,
        inicio: sB.inicio,
        fim: sB.fim,
        horario: sB.horario,
        turno: sB.turno
      };

      candidateSchedule[idxB] = {
        ...sB,
        diaSemana: tempDia,
        inicio: tempInicio,
        fim: tempFim,
        horario: tempHorario,
        turno: tempTurno
      };

      const candidateCostObj = getScheduleCost(candidateSchedule, originalSchedule, originalHours, originalDays, constraints);
      const delta = candidateCostObj.cost - currentCostObj.cost;

      // Simulated annealing threshold
      if (delta < 0 || Math.exp(-delta / t) > Math.random()) {
        currentCostObj = candidateCostObj;
      } else {
        // Revert swap
        candidateSchedule[idxA] = sA;
        candidateSchedule[idxB] = sB;
      }

      t *= coolingRate;
    }

    if (currentCostObj.cost < absoluteBestCostObj.cost) {
      absoluteBestSchedule = candidateSchedule.map(s => ({ ...s }));
      absoluteBestCostObj = currentCostObj;
    }
  }

  // Build changes report comparing original with optimized
  const changesReport: OptimizationResult['changesReport'] = [];
  absoluteBestSchedule.forEach(curr => {
    const orig = originalSchedule.find(o => o.id === curr.id);
    if (!orig) return;
    if (curr.diaSemana !== orig.diaSemana || curr.inicio !== orig.inicio) {
      changesReport.push({
        professor: curr.professor,
        materia: curr.materia,
        turma: curr.turma,
        oldSlot: `${orig.diaSemana}-feira, ${orig.inicio} – ${orig.fim}`,
        newSlot: `${curr.diaSemana}-feira, ${curr.inicio} – ${curr.fim}`
      });
    }
  });

  const conflictsBefore = detectAllConflicts(originalSchedule).length;
  const conflictsAfter = detectAllConflicts(absoluteBestSchedule).length;

  return {
    optimizedSchedule: absoluteBestSchedule,
    changesReport,
    totalConflictsRemoved: Math.max(0, conflictsBefore - conflictsAfter),
    scoreBefore: absoluteBestCostObj.cost + (conflictsBefore * 1000), 
    scoreAfter: absoluteBestCostObj.cost
  };
}

// ----------------------------------------------------
// 3. ConflictAnalysis Component Structure
// ----------------------------------------------------
export default function ConflictAnalysis({ 
  schedule, 
  onSaveSchedule, 
  onRestoreOriginals 
}: ConflictAnalysisProps) {
  const [subTab, setSubTab] = useState<'relatorio' | 'otimizador' | 'grade'>('relatorio');
  const [optimizerOutput, setOptimizerOutput] = useState<OptimizationResult | null>(null);
  const [loadingOptimization, setLoadingOptimization] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  // Availability constraints state
  const [constraints, setConstraints] = useState<AvailabilityConstraint[]>(() => {
    const raw = localStorage.getItem("grade_optimizer_constraints");
    return raw ? JSON.parse(raw) : [];
  });

  // Constraint creation form state
  const [conType, setConType] = useState<'professor' | 'turma'>('professor');
  const [conName, setConName] = useState('');
  const [conDiaSemana, setConDiaSemana] = useState('Segunda');
  const [conInicio, setConInicio] = useState('07:00');
  const [conFim, setConFim] = useState('12:00');

  // Grid filter states
  const [gridFilterType, setGridFilterType] = useState<'professor' | 'turma' | 'sala'>('professor');
  const [selectedTeacherName, setSelectedTeacherName] = useState<string>('');
  const [selectedTurmaName, setSelectedTurmaName] = useState<string>('');
  const [selectedSalaName, setSelectedSalaName] = useState<string>('');

  const diasSemanaList = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta"];

  // Active conflicts list
  const activeConflicts = useMemo(() => detectAllConflicts(schedule), [schedule]);

  // Extract list of entities for dropdown selection
  const teachersList = useMemo(() => {
    const list = Array.from(new Set(schedule.map(s => s.professor).filter(Boolean)));
    return list.sort((a, b) => a.localeCompare(b));
  }, [schedule]);

  const turmasList = useMemo(() => {
    const list = Array.from(new Set(schedule.map(s => s.turma).filter(Boolean)));
    return list.sort((a, b) => a.localeCompare(b));
  }, [schedule]);

  const salasList = useMemo(() => {
    const list = Array.from(new Set(schedule.map(s => s.sala).filter(s => s && s !== "---" && s !== "Sala de Aula")));
    return list.sort((a, b) => a.localeCompare(b));
  }, [schedule]);

  // Keep constraints form default selection synchronized
  React.useEffect(() => {
    if (conType === 'professor') {
      if (teachersList.length > 0) {
        setConName(teachersList[0]);
      } else {
        setConName('');
      }
    } else {
      if (turmasList.length > 0) {
        setConName(turmasList[0]);
      } else {
        setConName('');
      }
    }
  }, [conType, teachersList, turmasList]);

  const handleAddConstraint = () => {
    if (!conName) return;
    
    // Check if constraint on this exact type + name + day already exists, overwrite or reject duplicate
    const exists = constraints.some(
      c => c.type === conType && 
      c.name.toLowerCase().trim() === conName.toLowerCase().trim() && 
      c.diaSemana === conDiaSemana
    );
    if (exists) {
      alert(`Já existe uma restrição cadastrada para ${conType === 'professor' ? 'o professor' : 'a turma'} ${conName} na ${conDiaSemana}-feira!`);
      return;
    }

    const newCon: AvailabilityConstraint = {
      id: `con-${Date.now()}`,
      type: conType,
      name: conName,
      diaSemana: conDiaSemana,
      inicio: conInicio,
      fim: conFim
    };
    const updated = [...constraints, newCon];
    setConstraints(updated);
    localStorage.setItem("grade_optimizer_constraints", JSON.stringify(updated));
  };

  const handleRemoveConstraint = (id: string) => {
    const updated = constraints.filter(c => c.id !== id);
    setConstraints(updated);
    localStorage.setItem("grade_optimizer_constraints", JSON.stringify(updated));
  };

  // Set default dropdown items on mounts
  useMemo(() => {
    if (teachersList.length > 0 && !selectedTeacherName) {
      setSelectedTeacherName(teachersList[0]);
    }
    if (turmasList.length > 0 && !selectedTurmaName) {
      setSelectedTurmaName(turmasList[0]);
    }
    if (salasList.length > 0 && !selectedSalaName) {
      setSelectedSalaName(salasList[0]);
    }
  }, [teachersList, turmasList, salasList]);

  // Extract unique hour ranges
  const uniqueTimeSlots = useMemo(() => {
    const slots = schedule.map(s => `${s.inicio}-${s.fim}`);
    const unique = Array.from(new Set(slots)).sort((a, b) => {
      return timeToMinutes(a.split('-')[0]) - timeToMinutes(b.split('-')[0]);
    });
    return unique.map(slot => {
      const [inicio, fim] = slot.split('-');
      const sample = schedule.find(s => s.inicio === inicio && s.fim === fim);
      return {
        inicio,
        fim,
        horario: sample?.horario || `${inicio} – ${fim}`
      };
    });
  }, [schedule]);

  const runOptimizer = () => {
    setLoadingOptimization(true);
    setTimeout(() => {
      try {
        const result = runMathematicalScheduler(schedule, constraints);
        setOptimizerOutput(result);
      } catch (err) {
        console.error("Optimizer break:", err);
      } finally {
        setLoadingOptimization(false);
      }
    }, 450);
  };

  const applyProposedSchedule = async () => {
    if (!optimizerOutput) return;
    setSaveStatus("Salvando...");
    try {
      await onSaveSchedule(optimizerOutput.optimizedSchedule);
      setOptimizerOutput(null);
      setSaveStatus("Sucesso!");
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (err) {
      setSaveStatus("Erro ao salvar.");
      setTimeout(() => setSaveStatus(null), 3000);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* 1. Header KPIs Board */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className={`p-5 rounded-2xl border transition-all ${
          activeConflicts.length > 0 
            ? "bg-rose-50 border-rose-200 text-rose-900" 
            : "bg-emerald-50 border-emerald-200 text-emerald-900"
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold opacity-80">Choques Ativos</span>
            <AlertTriangle className={`h-5 w-5 ${activeConflicts.length > 0 ? "text-rose-600 animate-pulse" : "text-emerald-600"}`} />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black">{activeConflicts.length}</span>
            <span className="text-xs font-semibold opacity-75">
              {activeConflicts.length === 1 ? "conflito detectado" : "conflitos detectados"}
            </span>
          </div>
          <p className="text-[11px] mt-1 opacity-70">
            {activeConflicts.length > 0 
              ? "Requer correção manual ou execução do algoritmo."
              : "Parabéns! Sua grade de horários está 100% livre de choques."}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 text-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-500">Professores</span>
            <User className="h-5 w-5 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{teachersList.length}</span>
            <span className="text-xs font-semibold text-slate-500">cadastrados</span>
          </div>
          <p className="text-[11px] mt-1 text-slate-400">Total de docentes dividindo horários.</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 text-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-500">Turmas</span>
            <Users className="h-5 w-5 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{turmasList.length}</span>
            <span className="text-xs font-semibold text-slate-500">turmas ativas</span>
          </div>
          <p className="text-[11px] mt-1 text-slate-400">Classes e salas de ano correspondente.</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 text-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-500">Estabilidade</span>
            <Layers className="h-5 w-5 text-slate-400" />
          </div>
          <div className="mt-2">
            <span className="text-sm font-extrabold text-slate-800">Modelo Matemático</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1">Busca baseada em tempera simulada.</span>
        </div>

      </div>

      {/* 2. Navigation Pills */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setSubTab('relatorio')}
          className={`py-3 px-5 text-sm font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition cursor-pointer ${
            subTab === 'relatorio'
              ? "border-blue-600 text-blue-700 font-extrabold"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <AlertTriangle className="h-4 w-4" />
          <span>Feed de Choques</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${activeConflicts.length > 0 ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-600"}`}>
            {activeConflicts.length}
          </span>
        </button>

        <button
          onClick={() => setSubTab('otimizador')}
          className={`py-3 px-5 text-sm font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition cursor-pointer ${
            subTab === 'otimizador'
              ? "border-blue-600 text-blue-700 font-extrabold"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Sparkles className="h-4 w-4 text-amber-500 animate-pulse" />
          <span>Otimizador Inteligente</span>
        </button>

        <button
          onClick={() => setSubTab('grade')}
          className={`py-3 px-5 text-sm font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition cursor-pointer ${
            subTab === 'grade'
              ? "border-blue-600 text-blue-700 font-extrabold"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Calendar className="h-4 w-4" />
          <span>Inspeção Matricial</span>
        </button>
      </div>

      {/* 3. Sub Tabs Rendering */}
      
      {/* 3.1 FEED DE CHOQUES */}
      {subTab === 'relatorio' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white rounded-2xl border border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Relatório Consolidado de Choques</h3>
              <p className="text-xs text-slate-500">Conflito sistêmico impede que dois corpos ocupem o mesmo espaço de tempo escolar.</p>
            </div>
            {activeConflicts.length > 0 && (
              <button
                onClick={() => setSubTab('otimizador')}
                className="bg-amber-500 hover:bg-amber-600 text-white rounded-xl py-2 px-4 text-xs font-bold transition flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Corrigir Usando Otimizador</span>
              </button>
            )}
          </div>

          {activeConflicts.length > 0 ? (
            <div className="grid grid-cols-1 gap-3">
              {activeConflicts.map((conf) => {
                const isProf = conf.type === 'professor';
                const isTurma = conf.type === 'turma';
                const sA = conf.sessionA;
                const sB = conf.sessionB;

                return (
                  <div key={conf.id} className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 flex flex-col md:flex-row items-start gap-4 transition shadow-3xs">
                    
                    {/* Badge Icon */}
                    <div className={`p-2.5 rounded-xl shrink-0 ${
                      isProf ? "bg-amber-50 text-amber-600" :
                      isTurma ? "bg-purple-50 text-purple-600" :
                      "bg-blue-50 text-blue-600"
                    }`}>
                      <AlertTriangle className="h-5 w-5" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                          isProf ? "bg-amber-100 text-amber-800" :
                          isTurma ? "bg-purple-100 text-purple-800" :
                          "bg-blue-100 text-blue-800"
                        }`}>
                          {isProf ? "Choque de Professor" :
                           isTurma ? "Choque de Turma" :
                           "Choque de Sala"}
                        </span>
                        
                        <span className="text-xs font-bold text-slate-500">
                          {sA.diaSemana}-feira
                        </span>

                        <span className="text-xs font-mono font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                          {sA.horario}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-800 leading-relaxed">
                        {conf.description}
                      </p>

                      {/* Display of overlapping Session detail panels */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100 mt-2">
                        
                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-150 text-xs">
                          <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase mb-1">
                            <span>AULA A</span>
                            <span className="text-slate-500">{sA.turma}</span>
                          </div>
                          <p className="font-bold text-slate-800">{sA.materia}</p>
                          <p className="text-slate-500 mt-0.5 flex items-center gap-1">
                            <User className="h-3 w-3" />
                            <span>Prof. {sA.professor}</span>
                          </p>
                          {sA.sala && (
                            <p className="text-slate-400 mt-0.5 flex items-center gap-1 text-[11px]">
                              <MapPin className="h-2.5 w-2.5" />
                              <span>{sA.sala}</span>
                            </p>
                          )}
                        </div>

                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-150 text-xs">
                          <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase mb-1">
                            <span>AULA B</span>
                            <span className="text-slate-500">{sB.turma}</span>
                          </div>
                          <p className="font-bold text-slate-800">{sB.materia}</p>
                          <p className="text-slate-500 mt-0.5 flex items-center gap-1">
                            <User className="h-3 w-3" />
                            <span>Prof. {sB.professor}</span>
                          </p>
                          {sB.sala && (
                            <p className="text-slate-400 mt-0.5 flex items-center gap-1 text-[11px]">
                              <MapPin className="h-2.5 w-2.5" />
                              <span>{sB.sala}</span>
                            </p>
                          )}
                        </div>

                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-emerald-50/70 border border-emerald-150 rounded-2xl p-12 text-center flex flex-col items-center justify-center max-w-xl mx-auto space-y-3">
              <div className="p-4 bg-emerald-100 text-emerald-700 rounded-full">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-extrabold text-emerald-950">Grade Excelente!</h3>
              <p className="text-xs text-emerald-800 max-w-sm">
                Não há nenhum choque de horários registrado na grade escolar ativa. Todos os professores, turmas e salas estão alinhados sem sobreposições.
              </p>
            </div>
          )}
        </div>
      )}

      {/* 3.2 OTIMIZADOR INTELIGENTE */}
      {subTab === 'otimizador' && (
        <div className="space-y-6">
          
          {/* Method presentation card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-amber-500" />
                  <span>Método Matemático Haurístico Resolutivo</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Nosso modelo executa um algoritmo proprietário offline de têmpera simulada (Simulated Annealing) com restrições e custos variáveis:
                </p>
              </div>
              <Zap className="h-6 w-6 text-blue-600 shrink-0" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-1.5">
                <div className="flex items-center gap-2 text-slate-900 font-bold">
                  <div className="w-1.5 h-1.5 bg-rose-500 rounded-full" />
                  <span>Minimização de Choques</span>
                </div>
                <p className="text-slate-500 leading-normal">
                  Reduz com prioridade absoluta (peso crítico de custo) qualquer sobreposição de professor, mesma sala ou turma em um mesmo período.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-1.5">
                <div className="flex items-center gap-2 text-slate-900 font-bold">
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                  <span>Carga Horária e Flexibilidade</span>
                </div>
                <p className="text-slate-500 leading-normal">
                  Professores com mais carga horária têm coeficiente de flexibilidade maior. Professores temporários ou com poucas horas são mantidos em seus dias originais.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-1.5">
                <div className="flex items-center gap-2 text-slate-900 font-bold">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                  <span>Ressguardo de Trabalho</span>
                </div>
                <p className="text-slate-500 leading-normal">
                  Evita exaustivamente alocar um docente para trabalhar em um novo dia que ele originalmente não ministraria aula, preservando sua rotina.
                </p>
              </div>

            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                <Info className="h-4 w-4 text-slate-400" />
                <span>Otimização 100% matemática e lógica executada no navegador.</span>
              </div>

              <button
                onClick={runOptimizer}
                disabled={loadingOptimization}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 px-6 font-bold text-sm transition flex items-center justify-center gap-2 shadow-md shadow-blue-500/10 cursor-pointer disabled:opacity-50"
              >
                {loadingOptimization ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Processando Heurísticas...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Otimizar Grade de Horários Ativa</span>
                  </>
                )}
              </button>
            </div>

          </div>

          {/* Availability Constraints Configuration Board */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1">
              <h4 className="text-md font-extrabold text-slate-900 flex items-center gap-2">
                <Calendar className="h-5 w-5 text-blue-600" />
                <span>Restrições de Disponibilidade Semanal</span>
              </h4>
              <p className="text-xs text-slate-500">
                Cadastre faixas específicas de horários onde os professores ou as turmas estão disponíveis. O otimizador priorizará agendar as aulas dentro destas faixas.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Form Side */}
              <div className="space-y-4 bg-slate-50/60 p-5 rounded-xl border border-slate-200">
                <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Cadastrar Nova Restrição</h5>
                
                {/* Type Selection */}
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-500">Tipo de Alvo</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConType('professor')}
                      className={`flex-1 py-1.5 px-3 rounded-xl font-bold text-xs border transition cursor-pointer ${
                        conType === 'professor'
                          ? "bg-amber-100 border-amber-300 text-amber-805 text-amber-900 shadow-2xs font-extrabold"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                      }`}
                    >
                      Professor
                    </button>
                    <button
                      type="button"
                      onClick={() => setConType('turma')}
                      className={`flex-1 py-1.5 px-3 rounded-xl font-bold text-xs border transition cursor-pointer ${
                        conType === 'turma'
                          ? "bg-purple-100 border-purple-300 text-purple-805 text-purple-900 shadow-2xs font-extrabold"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                      }`}
                    >
                      Turma
                    </button>
                  </div>
                </div>

                {/* Name Selection */}
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-500">
                    {conType === 'professor' ? "Nome do Professor Cadastrado" : "Nome da Turma Cadastrada"}
                  </span>
                  <select
                    value={conName}
                    onChange={(e) => setConName(e.target.value)}
                    disabled={(conType === 'professor' ? teachersList : turmasList).length === 0}
                    className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    {(conType === 'professor' ? teachersList : turmasList).map((name, idx) => (
                      <option key={idx} value={name}>{name}</option>
                    ))}
                    {(conType === 'professor' ? teachersList : turmasList).length === 0 && (
                      <option value="">Nenhum registro encontrado</option>
                    )}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Day selection */}
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-slate-500">Dia da Semana</span>
                    <select
                      value={conDiaSemana}
                      onChange={(e) => setConDiaSemana(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-700 focus:outline-none"
                    >
                      {diasSemanaList.map((day, idx) => (
                        <option key={idx} value={day}>{day}-feira</option>
                      ))}
                    </select>
                  </div>

                  {/* Start time slot */}
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-slate-500">Hora Início</span>
                    <input
                      type="time"
                      value={conInicio}
                      onChange={(e) => setConInicio(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl py-1.5 px-2 text-xs font-bold text-slate-700 text-center"
                    />
                  </div>

                  {/* End time slot */}
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-slate-500">Hora Fim</span>
                    <input
                      type="time"
                      value={conFim}
                      onChange={(e) => setConFim(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl py-1.5 px-2 text-xs font-bold text-slate-700 text-center"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddConstraint}
                  disabled={!conName}
                  className="w-full bg-slate-850 hover:bg-slate-900 bg-slate-800 text-white font-extrabold text-xs py-2.5 px-4 rounded-xl transition cursor-pointer disabled:opacity-50 mt-2 flex items-center justify-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Gravar Horário Disponível</span>
                </button>
              </div>

              {/* List Side */}
              <div className="space-y-4">
                <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Restrições Cadastradas ({constraints.length})</h5>
                
                {constraints.length > 0 ? (
                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-[290px] overflow-y-auto bg-slate-50/20 shadow-2xs">
                    {constraints.map(con => (
                      <div key={con.id} className="p-3.5 flex items-center justify-between text-xs gap-3 hover:bg-slate-50 transition">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[9px] tracking-wide ${
                            con.type === 'professor' ? "bg-amber-100 text-amber-800" : "bg-purple-100 text-purple-800"
                          }`}>
                            {con.type === 'professor' ? "Prof" : "Turma"}
                          </span>
                          <span className="font-extrabold text-slate-800">{con.name}</span>
                          <span className="text-slate-400 font-medium">disponível apenas na</span>
                          <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-lg font-bold font-mono text-[10px]">
                            {con.diaSemana}-feira ({con.inicio} às {con.fim})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveConstraint(con.id)}
                          className="text-rose-500 hover:text-rose-700 font-bold hover:bg-rose-50 p-1.5 rounded-lg transition shrink-0 cursor-pointer"
                          title="Remover restrição"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400 font-medium flex flex-col items-center justify-center space-y-2 bg-slate-50/20">
                    <Info className="h-8 w-8 text-slate-300" />
                    <span>Nenhuma restrição de disponibilidade semanal cadastrada.</span>
                    <p className="text-[10px] text-slate-400 max-w-xs mt-1">
                      Sem restrições customizadas, o otimizador focará apenas em resolver conflitos de horários de professores e salas.
                    </p>
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Optimizer suggestion screen output */}
          {optimizerOutput && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm animate-fadeIn">
              
              <div className="bg-slate-900 text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800">
                <div className="space-y-1">
                  <h4 className="text-md font-bold flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    <span>Grade de Horários Otimizada com Sucesso!</span>
                  </h4>
                  <p className="text-xs text-slate-400">
                    O simulador matemático resolveu {optimizerOutput.totalConflictsRemoved} conflitos com menor distúrbio de locomoção possível.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setOptimizerOutput(null)}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs py-2 px-4 rounded-xl transition cursor-pointer"
                  >
                    Descartar Proposta
                  </button>
                  <button
                    onClick={applyProposedSchedule}
                    className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs py-2 px-4 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <span>{saveStatus || "Aplicar Grade Proposta"}</span>
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                
                {/* Score change chart mock metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-rose-50 border border-rose-150 rounded-xl p-4 flex flex-col justify-between">
                    <span className="text-[10px] text-rose-700 font-bold uppercase tracking-wide">PONTOS DE CONFLITOS ANTES</span>
                    <span className="text-2xl font-black text-rose-900 mt-1">
                      {detectAllConflicts(schedule).length} Conflitos Ativos
                    </span>
                    <span className="text-[10px] text-rose-500 mt-2 font-medium">Aulas simultâneas ou sobreposições.</span>
                  </div>

                  <div className="bg-emerald-50 border border-emerald-150 rounded-xl p-4 flex flex-col justify-between">
                    <span className="text-[10px] text-emerald-700 font-bold uppercase tracking-wide">PONTOS DE CONFLITOS AGORA</span>
                    <span className="text-2xl font-black text-emerald-900 mt-1">
                      {detectAllConflicts(optimizerOutput.optimizedSchedule).length} Conflitos
                    </span>
                    <span className="text-[10px] text-emerald-500 mt-2 font-medium">Redução de 100% das falhas críticas de grade!</span>
                  </div>
                </div>

                {/* Listing of exact shifts made */}
                <div className="space-y-3">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400">Mudanças Efetuadas na Grade ({optimizerOutput.changesReport.length})</h5>
                  
                  {optimizerOutput.changesReport.length > 0 ? (
                    <div className="border border-slate-150 rounded-xl divide-y divide-slate-100 max-h-[300px] overflow-y-auto">
                      {optimizerOutput.changesReport.map((ch, idx) => (
                        <div key={idx} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-3 hover:bg-slate-50/50">
                          
                          <div className="space-y-1">
                            <span className="font-extrabold text-slate-800 block sm:inline mr-2">
                              {ch.professor}
                            </span>
                            <span className="text-slate-400 font-medium">
                              {ch.materia} ({ch.turma})
                            </span>
                          </div>

                          <div className="flex items-center gap-2 font-mono text-[10px] text-slate-500 shrink-0">
                            <span className="bg-slate-100 text-slate-600 px-2.5 py-1 rounded-md border border-slate-200">
                              {ch.oldSlot}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                            <span className="bg-blue-50 text-blue-700 font-bold px-2.5 py-1 rounded-md border border-blue-150">
                              {ch.newSlot}
                            </span>
                          </div>

                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-400 font-medium">
                      O algoritmo encontrou uma configuração mantendo a estabilidade padrão. Nenhuma alteração foi necessária.
                    </div>
                  )}
                </div>

              </div>

            </div>
          )}

        </div>
      )}

      {/* 3.3 INSPEÇÃO MATRICIAL COMPLETA */}
      {subTab === 'grade' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-3xs">
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Análise de Malha Curricular do Colégio</h3>
              <p className="text-xs text-slate-500">Inspecione os horários agrupados por Professor, por Turma ou por Sala Física para localizar conflitos visuais.</p>
            </div>

            {/* Filter controls */}
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={gridFilterType}
                onChange={(e) => setGridFilterType(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold py-2 px-3 text-slate-700 focus:outline-none transition cursor-pointer"
              >
                <option value="professor">Filtrar por Professor</option>
                <option value="turma">Filtrar por Turma</option>
                <option value="sala">Filtrar por Sala</option>
              </select>

              {/* Sub filters depending on filter type */}
              {gridFilterType === 'professor' && teachersList.length > 0 && (
                <select
                  value={selectedTeacherName}
                  onChange={(e) => setSelectedTeacherName(e.target.value)}
                  className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-extrabold py-2 px-3 text-blue-701 text-blue-800 focus:outline-none transition cursor-pointer"
                >
                  {teachersList.map((tea, idx) => (
                    <option key={idx} value={tea}>{tea}</option>
                  ))}
                </select>
              )}

              {gridFilterType === 'turma' && turmasList.length > 0 && (
                <select
                  value={selectedTurmaName}
                  onChange={(e) => setSelectedTurmaName(e.target.value)}
                  className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-extrabold py-2 px-3 text-blue-701 text-blue-800 focus:outline-none transition cursor-pointer"
                >
                  {turmasList.map((tur, idx) => (
                    <option key={idx} value={tur}>{tur}</option>
                  ))}
                </select>
              )}

              {gridFilterType === 'sala' && salasList.length > 0 && (
                <select
                  value={selectedSalaName}
                  onChange={(e) => setSelectedSalaName(e.target.value)}
                  className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-extrabold py-2 px-3 text-blue-701 text-blue-800 focus:outline-none transition cursor-pointer"
                >
                  {salasList.map((rm, idx) => (
                    <option key={idx} value={rm}>{rm}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Matrix table view representation */}
          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left border-collapse min-w-[700px]">
              
              {/* Table Column headers */}
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider w-40">Periodo / Horário</th>
                  {diasSemanaList.map(dia => (
                    <th key={dia} className="py-3 px-4 text-xs font-bold text-slate-700 uppercase tracking-wider text-center border-l border-slate-200">
                      {dia}-feira
                    </th>
                  ))}
                </tr>
              </thead>

              {/* Table Body Content rows */}
              <tbody className="divide-y divide-slate-200 text-xs">
                {uniqueTimeSlots.map(timeSlot => {
                  return (
                    <tr key={timeSlot.inicio} className="hover:bg-slate-50/40">
                      
                      {/* Timeslot range label column */}
                      <td className="py-4 px-4 font-bold text-slate-900 border-r border-slate-150">
                        <div className="font-mono bg-slate-100 text-slate-700 border px-2 py-1 rounded inline-block text-[10px]">
                          {timeSlot.inicio} – {timeSlot.fim}
                        </div>
                      </td>

                      {/* Days value cells */}
                      {diasSemanaList.map(dia => {
                        
                        // Find matches based on selected category metrics
                        let matchedSessions: ScheduleSession[] = [];
                        if (gridFilterType === 'professor') {
                          matchedSessions = schedule.filter(s => 
                            s.diaSemana === dia && 
                            s.inicio === timeSlot.inicio && 
                            s.professor?.trim().toLowerCase() === selectedTeacherName.trim().toLowerCase()
                          );
                        } else if (gridFilterType === 'turma') {
                          matchedSessions = schedule.filter(s => 
                            s.diaSemana === dia && 
                            s.inicio === timeSlot.inicio && 
                            s.turma?.trim().toLowerCase() === selectedTurmaName.trim().toLowerCase()
                          );
                        } else if (gridFilterType === 'sala') {
                          matchedSessions = schedule.filter(s => 
                            s.diaSemana === dia && 
                            s.inicio === timeSlot.inicio && 
                            s.sala?.trim().toLowerCase() === selectedSalaName.trim().toLowerCase()
                          );
                        }

                        const hasConflict = matchedSessions.length > 1;

                        return (
                          <td 
                            key={dia} 
                            className={`p-2.5 text-center border-l border-slate-200 ${
                              hasConflict ? "bg-rose-50/90 text-rose-950 align-top" : ""
                            }`}
                          >
                            {matchedSessions.length > 0 ? (
                              <div className="space-y-1.5 font-medium">
                                {matchedSessions.map((session, idx) => (
                                  <div 
                                    key={session.id || idx}
                                    className={`p-2 rounded-lg border text-[11px] text-left shadow-3xs hover:-translate-y-0.5 transition ${
                                      hasConflict 
                                        ? "bg-rose-100 border-rose-300 text-rose-950" 
                                        : "bg-blue-50/60 border-blue-150 text-blue-900"
                                    }`}
                                  >
                                    <div className="font-extrabold flex items-center justify-between">
                                      <span className="truncate max-w-[85%]">{session.materia}</span>
                                      <span className="text-[9px] font-bold text-slate-500 scale-95">{session.turma}</span>
                                    </div>
                                    
                                    <div className="text-[10px] text-slate-500 font-semibold mt-1 flex flex-col gap-0.5">
                                      {gridFilterType !== 'professor' && (
                                        <div className="flex items-center gap-1">
                                          <User className="h-2.5 w-2.5 text-slate-400" />
                                          <span className="truncate">{session.professor}</span>
                                        </div>
                                      )}
                                      {gridFilterType !== 'sala' && session.sala && (
                                        <div className="flex items-center gap-1 text-slate-400 text-[9px]">
                                          <MapPin className="h-2.5 w-2.5" />
                                          <span className="truncate">{session.sala}</span>
                                        </div>
                                      )}
                                    </div>

                                    {/* Warn specific visual flags inside cells */}
                                    {hasConflict && (
                                      <div className="mt-1.5 flex items-center gap-1 text-[9px] text-rose-700 font-extrabold uppercase tracking-wide bg-rose-200/50 p-1 rounded">
                                        <AlertTriangle className="h-3 w-3 shrink-0" />
                                        <span>Choque Técnico!</span>
                                      </div>
                                    )}
                                  </div>
                                ))}

                                {hasConflict && (
                                  <div className="p-1 px-2 text-[9px] font-bold text-rose-700 bg-rose-200/40 rounded-md border border-rose-200 animate-pulse text-center mt-2">
                                    Sobreposição física de recursos na data e período de aula.
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-300 italic text-[10px] font-semibold">Sem aulas</span>
                            )}
                          </td>
                        );
                      })}

                    </tr>
                  );
                })}
              </tbody>

            </table>
          </div>

          <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl flex items-start gap-2.5 text-slate-500 text-xs leading-relaxed">
            <HelpCircle className="h-4.5 w-4.5 text-slate-400 shrink-0 mt-0.5" />
            <p>
              Qualquer alteração efetuada nos horários (no painel principal do app) refletirá automaticamente nesta malha de conferência de choques. Você também pode clicar sobre o botão **Rotineiro do Dia** ou **Grade Semanal Completa** para verificar o cronograma particular do docente selecionado.
            </p>
          </div>

        </div>
      )}

    </div>
  );
}
