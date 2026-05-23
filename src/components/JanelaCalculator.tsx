import React, { useState, useMemo } from 'react';
import { 
  Clock, 
  User, 
  HelpCircle, 
  Info, 
  Calculator, 
  TrendingUp, 
  CalendarDays,
  Layers,
  ArrowRight
} from 'lucide-react';
import { ScheduleSession } from '../types';
import { timeToMinutes } from '../utils/timeHelpers';

interface JanelaCalculatorProps {
  schedule: ScheduleSession[];
  activeTeacher?: string;
}

interface GapDetail {
  day: string;
  turn: 'Manhã' | 'Tarde';
  class1: { materia: string; turma: string; inicio: string; fim: string };
  class2: { materia: string; turma: string; inicio: string; fim: string };
  start: string;
  end: string;
  durationMinutes: number;
  slotsCount: number;
}

export default function JanelaCalculator({ schedule, activeTeacher = '' }: JanelaCalculatorProps) {
  // 1. Unique sorted teacher list
  const teachersList = useMemo(() => {
    const list = Array.from(new Set(schedule.map(s => s.professor))) as string[];
    const valid = list.filter(p => p && p.trim() !== "");
    return valid.sort((a, b) => a.localeCompare(b));
  }, [schedule]);

  // Use persistent default or first teacher
  const [selectedProf, setSelectedProf] = useState(() => {
    if (activeTeacher && teachersList.includes(activeTeacher)) {
      return activeTeacher;
    }
    return teachersList[0] || '';
  });

  // Keep selectedProf synchronized with outer activeTeacher if changed
  React.useEffect(() => {
    if (activeTeacher && teachersList.includes(activeTeacher)) {
      setSelectedProf(activeTeacher);
    }
  }, [activeTeacher, teachersList]);

  // Hourly rate state default to 50
  const [hourlyRate, setHourlyRate] = useState<number>(() => {
    const saved = localStorage.getItem("grade_optimizer_hourly_rate");
    return saved ? parseFloat(saved) : 50;
  });

  const handleRateChange = (rate: number) => {
    const val = isNaN(rate) ? 0 : rate;
    setHourlyRate(val);
    localStorage.setItem("grade_optimizer_hourly_rate", val.toString());
  };

  // Determine gap details and schedules
  const analysis = useMemo(() => {
    if (!selectedProf) {
      return {
        professor: '',
        weeklyClassesCount: 0,
        weeklyWindowsCount: 0,
        gaps: [] as GapDetail[],
        daysCount: 0
      };
    }

    // Filter teacher classes
    const mine = schedule.filter(s => s.professor === selectedProf);
    
    // Group classes by day
    const days = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
    
    let weeklyWindowsCount = 0;
    const gaps: GapDetail[] = [];
    const activeDays = new Set<string>();

    days.forEach(day => {
      const dayClasses = mine.filter(s => s.diaSemana === day);
      if (dayClasses.length === 0) return;

      activeDays.add(day);

      // Separate into morning and afternoon slots
      // Morning is defined as starting 07:00 to 12:30 (420 to 750 min)
      // Afternoon is defined as starting 12:30 to 18:00 (750 to 1080 min)
      const morningClasses = dayClasses.filter(c => {
        const start = timeToMinutes(c.inicio);
        return start < 750;
      }).sort((a, b) => timeToMinutes(a.inicio) - timeToMinutes(b.inicio));

      const afternoonClasses = dayClasses.filter(c => {
        const start = timeToMinutes(c.inicio);
        return start >= 750;
      }).sort((a, b) => timeToMinutes(a.inicio) - timeToMinutes(b.inicio));

      // Compute gaps for morning shift
      if (morningClasses.length >= 2) {
        for (let i = 0; i < morningClasses.length - 1; i++) {
          const curr = morningClasses[i];
          const next = morningClasses[i + 1];
          const currEnd = timeToMinutes(curr.fim);
          const nextStart = timeToMinutes(next.inicio);
          const diff = nextStart - currEnd;

          if (diff >= 45) {
            const slots = Math.floor(diff / 45);
            weeklyWindowsCount += slots;
            gaps.push({
              day,
              turn: 'Manhã',
              class1: { materia: curr.materia, turma: curr.turma, inicio: curr.inicio, fim: curr.fim },
              class2: { materia: next.materia, turma: next.turma, inicio: next.inicio, fim: next.fim },
              start: curr.fim,
              end: next.inicio,
              durationMinutes: diff,
              slotsCount: slots
            });
          }
        }
      }

      // Compute gaps for afternoon shift
      if (afternoonClasses.length >= 2) {
        for (let i = 0; i < afternoonClasses.length - 1; i++) {
          const curr = afternoonClasses[i];
          const next = afternoonClasses[i + 1];
          const currEnd = timeToMinutes(curr.fim);
          const nextStart = timeToMinutes(next.inicio);
          const diff = nextStart - currEnd;

          if (diff >= 45) {
            const slots = Math.floor(diff / 45);
            weeklyWindowsCount += slots;
            gaps.push({
              day,
              turn: 'Tarde',
              class1: { materia: curr.materia, turma: curr.turma, inicio: curr.inicio, fim: curr.fim },
              class2: { materia: next.materia, turma: next.turma, inicio: next.inicio, fim: next.fim },
              start: curr.fim,
              end: next.inicio,
              durationMinutes: diff,
              slotsCount: slots
            });
          }
        }
      }
    });

    return {
      professor: selectedProf,
      weeklyClassesCount: mine.length,
      weeklyWindowsCount,
      gaps,
      daysCount: activeDays.size
    };
  }, [schedule, selectedProf]);

  // Derived calculations based on a 4-week Month
  const monthlyClasses = analysis.weeklyClassesCount * 4;
  const monthlyWindows = analysis.weeklyWindowsCount * 4;
  const monthlyTotalSlots = (analysis.weeklyClassesCount + analysis.weeklyWindowsCount) * 4;

  const costClasses = monthlyClasses * hourlyRate;
  const costWindows = monthlyWindows * hourlyRate;
  const costTotal = monthlyTotalSlots * hourlyRate;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Intro Header Section */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-6 sm:p-8 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="bg-blue-500/20 text-blue-300 text-[10px] sm:text-xs uppercase font-extrabold tracking-wider px-2.5 py-1 rounded-full border border-blue-400/30">
              Gestão Financeira Escolar
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2">
              <Calculator className="h-6 w-6 text-blue-400" />
              <span>Cálculo de Janelas & Faturamento</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Monitore de forma clara as janelas (horários livres entre as aulas no mesmo turno) dos professores. Estipule o valor da hora-aula para prever o impacto financeiro mensal considerando as regras da CLT para horas à disposição.
            </p>
          </div>

          <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center gap-3 self-start md:self-auto shrink-0 w-full md:w-auto">
            <User className="h-5 w-5 text-blue-400 shrink-0" />
            <div className="flex-1">
              <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Escolha o Professor</label>
              <select
                value={selectedProf}
                onChange={(e) => setSelectedProf(e.target.value)}
                className="bg-slate-850 text-white font-bold text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-400 focus:bg-slate-900 w-full min-w-[150px] cursor-pointer"
              >
                {teachersList.map((t, i) => (
                  <option key={i} value={t}>{t}</option>
                ))}
                {teachersList.length === 0 && (
                  <option value="">Sem professores</option>
                )}
              </select>
            </div>
          </div>
        </div>
      </div>

      {teachersList.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <Info className="h-10 w-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-800">Nenhum professor cadastrado</h3>
          <p className="text-xs max-w-md mx-auto">
            Adicione aulas e informe o nome do professor no painel de horários manuais ou faça uma importação para carregar os dados.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          
          {/* LEFT: Core Calculation Cards Board (2 Cols Span on Large screens) */}
          <div className="xl:col-span-2 space-y-8">
            
            {/* KPI Summary Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              
              {/* Card 1: Janelas */}
              <div className="bg-amber-50/50 border border-amber-200/60 rounded-2xl p-5 space-y-3 shadow-2xs relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5">
                  <Clock className="h-20 w-20 text-amber-700" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
                    <Clock className="h-4 w-4" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-800">Janelas Remuneradas</span>
                </div>
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-slate-900">{analysis.weeklyWindowsCount}</span>
                    <span className="text-xs font-bold text-slate-500">por semana</span>
                  </div>
                  <div className="text-[11px] text-amber-800 font-semibold mt-1">
                    {monthlyWindows} janelas no mês (4 sem.)
                  </div>
                </div>
              </div>

              {/* Card 2: Aulas */}
              <div className="bg-blue-50/50 border border-blue-200/60 rounded-2xl p-5 space-y-3 shadow-2xs relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5">
                  <CalendarDays className="h-20 w-20 text-blue-700" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-blue-100 flex items-center justify-center text-blue-700 shrink-0">
                    <CalendarDays className="h-4 w-4" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-blue-800">Aulas Ministradas</span>
                </div>
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-slate-900">{analysis.weeklyClassesCount}</span>
                    <span className="text-xs font-bold text-slate-500">por semana</span>
                  </div>
                  <div className="text-[11px] text-blue-800 font-semibold mt-1">
                    {monthlyClasses} aulas no mês (4 sem.)
                  </div>
                </div>
              </div>

              {/* Card 3: Soma Total */}
              <div className="bg-purple-50/50 border border-purple-200/60 rounded-2xl p-5 space-y-3 shadow-2xs relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5">
                  <Layers className="h-20 w-20 text-purple-700" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-purple-100 flex items-center justify-center text-purple-700 shrink-0">
                    <Layers className="h-4 w-4" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-800 font-bold">Total (Aulas + Janelas)</span>
                </div>
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-slate-900">
                      {analysis.weeklyClassesCount + analysis.weeklyWindowsCount}
                    </span>
                    <span className="text-xs font-bold text-slate-500">por semana</span>
                  </div>
                  <div className="text-[11px] text-purple-800 font-semibold mt-1">
                    {monthlyTotalSlots} horários no mês total
                  </div>
                </div>
              </div>

            </div>

            {/* Calculations Breakdown Log List */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <div className="p-5 border-b border-secondary/15 bg-slate-50/60 flex items-center justify-between">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-bold text-slate-900">Detalhamento das Janelas</h3>
                  <p className="text-[10.5px] text-slate-500">Relação diária de janelas detectadas no mesmo turno para o professor {selectedProf}.</p>
                </div>
                <span className="bg-slate-250 text-slate-700 border border-slate-200 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded">
                  {analysis.gaps.length} Gaps Encontrados
                </span>
              </div>

              {analysis.gaps.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {analysis.gaps.map((gap, idx) => (
                    <div key={idx} className="p-5 hover:bg-slate-55/10 transition space-y-3.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="bg-blue-100 text-blue-800 text-[10px] font-black px-2 py-0.5 rounded-md">
                            {gap.day}
                          </span>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                            gap.turn === 'Manhã' ? 'bg-amber-100 text-amber-800' : 'bg-purple-100 text-purple-800'
                          }`}>
                            Turno {gap.turn}
                          </span>
                        </div>
                        <span className="text-slate-800 font-bold text-xs flex items-center gap-1 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                          <Clock className="h-3 w-3 text-amber-500" />
                          <span>Espera: {gap.start} até {gap.end}</span>
                          <span className="text-slate-400 font-normal">({gap.durationMinutes} min = {gap.slotsCount} {gap.slotsCount === 1 ? 'janela' : 'janelas'})</span>
                        </span>
                      </div>

                      {/* Timeline transition helper visuals */}
                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-center">
                        <div className="bg-slate-50/60 border border-slate-200/60 p-2.5 rounded-lg text-left sm:col-span-2 space-y-1">
                          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Aula Anterior</p>
                          <div className="font-extrabold text-xs text-slate-800 truncate">{gap.class1.materia}</div>
                          <div className="text-[10px] text-slate-500 font-semibold">{gap.class1.turma} • Horário: {gap.class1.inicio} - {gap.class1.fim}</div>
                        </div>

                        <div className="flex justify-center flex-col items-center select-none text-slate-350">
                          <div className="h-0.5 w-12 bg-dashed border-t-2 border-slate-200 hidden sm:block"></div>
                          <ArrowRight className="h-4 w-4 text-slate-400" />
                          <span className="text-[9px] font-bold text-slate-500 tracking-wider font-mono mt-0.5 p-0.5">{gap.durationMinutes} min</span>
                        </div>

                        <div className="bg-slate-50/60 border border-slate-200/60 p-2.5 rounded-lg text-left sm:col-span-2 space-y-1">
                          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Próxima Aula</p>
                          <div className="font-extrabold text-xs text-slate-800 truncate">{gap.class2.materia}</div>
                          <div className="text-[10px] text-slate-500 font-semibold">{gap.class2.turma} • Horário: {gap.class2.inicio} - {gap.class2.fim}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-450 space-y-2">
                  <Info className="h-8 w-8 text-slate-300 mx-auto" />
                  <p className="font-bold text-slate-800">Nenhuma janela identificada para este professor.</p>
                  <p className="text-[10px] text-slate-500 max-w-sm mx-auto">
                    Excelente! O professor ministra suas aulas em blocos contínuos no mesmo turno, de forma sequencial, sem intervalos de ociosidade forçada.
                  </p>
                </div>
              )}
            </div>

            {/* Shift Rules Card info */}
            <div className="bg-slate-100 border border-slate-200 rounded-2xl p-5 flex gap-4 items-start">
              <Info className="h-5 w-5 text-slate-500 mt-0.5 shrink-0" />
              <div className="text-xs text-slate-650 space-y-1.5">
                <span className="font-bold block text-slate-800">Regras de Turno Estipuladas:</span>
                <ul className="list-disc pl-4 space-y-1 font-medium">
                  <li><strong>Turno da Manhã:</strong> Considera aulas que se iniciam das 07:00 às 12:30.</li>
                  <li><strong>Turno da Tarde:</strong> Considera aulas que se iniciam das 12:30 às 18:00.</li>
                  <li><strong>Tamanho de Aula:</strong> Uma janela (gap remunerado) equivale a períodos ociosos de pelo menos <strong>45 min</strong> decorridos entre duas aulas ministradas dentro do mesmo turno.</li>
                </ul>
              </div>
            </div>

          </div>

          {/* RIGHT SIDEBAR: Hourly Rate Interactive Calculator */}
          <div className="space-y-8">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-xs relative">
              <span className="absolute -top-3.5 right-4 bg-blue-600 text-white font-extrabold text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1">
                <Calculator className="h-3 w-3" />
                <span>Simulador de Custos</span>
              </span>

              <div className="space-y-1">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <TrendingUp className="h-4.5 w-4.5 text-blue-600" />
                  <span>Calculadora Financeira</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Controle as horas trabalhadas e períodos de ócio. A CLT prevê que o tempo que o professor permanece na escola à disposição é considerado tempo de serviço efetivo.
                </p>
              </div>

              {/* Rate input field */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-1.5">
                <label className="text-[11px] font-extrabold text-blue-800 uppercase tracking-widest block">
                  Valor Hora-Aula (R$)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-black text-slate-500">R$</span>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={hourlyRate}
                    onChange={(e) => handleRateChange(parseFloat(e.target.value))}
                    placeholder="Valor em reais por hora-aula"
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                  />
                </div>
                <span className="text-[10px] text-slate-400 hover:text-slate-500 transition block">
                  * Informe o valor em moeda BRL (Reais). O sistema fará a extrapolação para as 4 semanas do mês automaticamente.
                </span>
              </div>

              {/* Formula & Financial Summary Rows */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Demonstrativo Mensal Estipulado</h4>
                
                <div className="rounded-xl border border-slate-100 divide-y divide-slate-100 bg-slate-50/30 overflow-hidden font-medium">
                  {/* Row: Classes */}
                  <div className="p-3.5 flex items-center justify-between text-xs transition hover:bg-slate-50/10">
                    <div className="space-y-0.5">
                      <div className="text-slate-800 font-extrabold flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-blue-500"></span>
                        <span>Faturamento de Aulas</span>
                      </div>
                      <div className="text-[10px] text-slate-400">{monthlyClasses} aulas × R${hourlyRate ? hourlyRate.toFixed(2) : '0,00'}</div>
                    </div>
                    <span className="font-extrabold text-slate-900">
                      R$ {costClasses.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  {/* Row: Windows */}
                  <div className="p-3.5 flex items-center justify-between text-xs transition hover:bg-slate-50/10">
                    <div className="space-y-0.5">
                      <div className="text-slate-800 font-extrabold flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                        <span>Custo Residual de Janelas</span>
                      </div>
                      <div className="text-[10px] text-slate-400">{monthlyWindows} janelas × R${hourlyRate ? hourlyRate.toFixed(2) : '0,00'}</div>
                    </div>
                    <span className="font-extrabold text-slate-900">
                      R$ {costWindows.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  {/* Row: Grand Total Payment */}
                  <div className="p-4 bg-blue-50/30 flex items-center justify-between text-xs border-t-2 border-dashed border-blue-200/40">
                    <div className="space-y-0.5">
                      <div className="text-blue-900 font-black flex items-center gap-1.5 uppercase tracking-wide text-[10.5px]">
                        <span>Previsão Total a Pagar</span>
                      </div>
                      <div className="text-[10.5px] text-blue-800 font-bold">{monthlyTotalSlots} horários totais × R${hourlyRate ? hourlyRate.toFixed(2) : '0,00'}</div>
                    </div>
                    <span className="text-sm font-black text-blue-900 bg-blue-100/60 border border-blue-200 px-3 py-1 rounded-xl">
                      R$ {costTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Informative advice */}
              <div className="text-[11px] text-slate-400 leading-relaxed pt-2 flex items-start gap-1.5">
                <HelpCircle className="h-4 w-4 text-slate-300 shrink-0 mt-0.5" />
                <p>
                  As janelas são períodos ociosos remunerados como horas trabalhadas integradas ao salário ("horas de espera"), de forma que otimizar o horário reduzindo as janelas diminui drasticamente o gasto com ociosidade e melhora a satisfação docente.
                </p>
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
