import { ScheduleSession } from "../types";

// Helper to generate a stable ID
let idCounter = 1;
const genId = () => `session-${idCounter++}`;

export const DEFAULT_SCHEDULE: ScheduleSession[] = [
  // ==================== SEGUNDA (MATUTINO) ====================
  // Horário: 07:00 – 07:45
  { id: genId(), diaSemana: "Segunda", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "1ºA", materia: "Redação", professor: "Isabela", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "1ºB", materia: "História", professor: "Vagner", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "2ºA", materia: "Biologia", professor: "Leandro", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "2ºB", materia: "Física", professor: "Valéria", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "3ºA", materia: "Português", professor: "Rosália", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "3ºB", materia: "Matemática", professor: "Miquéias", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 07:45 – 08:30
  { id: genId(), diaSemana: "Segunda", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "1ºA", materia: "Redação", professor: "Isabela", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "1ºB", materia: "História", professor: "Vagner", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "2ºA", materia: "Biologia", professor: "Leandro", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "2ºB", materia: "Física", professor: "Valéria", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "3ºA", materia: "Projeto de Vida", professor: "Simone", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "3ºB", materia: "Matemática", professor: "Miquéias", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 08:30 – 09:15
  { id: genId(), diaSemana: "Segunda", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "1ºA", materia: "História", professor: "Vagner", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "1ºB", materia: "Biologia", professor: "Leandro", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "2ºA", materia: "Inglês", professor: "Flamarion", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "2ºB", materia: "Matemática", professor: "Miquéias", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "3ºA", materia: "Física", professor: "Valéria", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "3ºB", materia: "Projeto de Vida", professor: "Simone", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 09:15 – 10:00
  { id: genId(), diaSemana: "Segunda", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "1ºA", materia: "História", professor: "Vagner", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "1ºB", materia: "Biologia", professor: "Leandro", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "2ºA", materia: "Eletiva 2", professor: "Mariane", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "2ºB", materia: "Matemática", professor: "Miquéias", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "3ºA", materia: "Física", professor: "Valéria", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "3ºB", materia: "Inglês", professor: "Flamarion", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 10:20 – 11:05
  { id: genId(), diaSemana: "Segunda", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "1ºA", materia: "Biologia", professor: "Leandro", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "1ºB", materia: "Física", professor: "Valéria", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "2ºA", materia: "Português", professor: "Rosália", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "2ºB", materia: "Inglês", professor: "Flamarion", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "3ºA", materia: "Matemática", professor: "Miquéias", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "3ºB", materia: "História", professor: "Vagner", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 11:05 – 11:50
  { id: genId(), diaSemana: "Segunda", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "1ºA", materia: "Aprofundamento História", professor: "Vagner", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "1ºB", materia: "Aprofundamento Biologia", professor: "Mariane", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "2ºA", materia: "Física", professor: "Valéria", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "2ºB", materia: "Português", professor: "Rosália", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "3ºA", materia: "Matemática", professor: "Miquéias", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "3ºB", materia: "Biologia", professor: "Leandro", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 11:50 – 12:35
  { id: genId(), diaSemana: "Segunda", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "1ºA", materia: "Matemática", professor: "Miquéias", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "1ºB", materia: "Arte", professor: "Simone", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "2ºA", materia: "Aprofundamento Geografia", professor: "Aidil", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "2ºB", materia: "Aprofundamento Biologia", professor: "Mariane", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "3ºA", materia: "Inglês", professor: "Flamarion", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Segunda", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "3ºB", materia: "Educação Física", professor: "Kally Diego", sala: "Sala 3ºB", turno: "Matutino" },

  // ==================== TERÇA (MATUTINO) ====================
  // Horário: 07:00 – 07:45
  { id: genId(), diaSemana: "Terça", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "1ºA", materia: "Física", professor: "Valéria", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "1ºB", materia: "Matemática", professor: "Miquéias", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "2ºA", materia: "Português", professor: "Rosália", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "3ºA", materia: "História", professor: "Vagner", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "3ºB", materia: "Redação", professor: "Isabela", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 07:45 – 08:30
  { id: genId(), diaSemana: "Terça", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "1ºA", materia: "Religião", professor: "Felipe Eduardo", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "1ºB", materia: "Física", professor: "Valéria", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "2ºA", materia: "Filosofia", professor: "Miquéias", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "2ºB", materia: "Português", professor: "Rosália", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "3ºA", materia: "História", professor: "Vagner", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "3ºB", materia: "Redação", professor: "Isabela", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 08:30 – 09:15
  { id: genId(), diaSemana: "Terça", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "1ºA", materia: "Religião", professor: "Felipe Eduardo", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "1ºB", materia: "Investigação Matemática", professor: "Miquéias", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "2ºA", materia: "Projeto de Vida", professor: "Simone", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "2ºB", materia: "História", professor: "Vagner", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "3ºA", materia: "Física", professor: "Valéria", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "3ºB", materia: "Eletiva 1", professor: "Rosália", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 09:15 – 10:00
  { id: genId(), diaSemana: "Terça", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "1ºA", materia: "Investigação Matemática", professor: "Miquéias", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "1ºB", materia: "Português", professor: "Rosália", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "2ºA", materia: "História", professor: "Vagner", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "2ºB", materia: "Religião", professor: "Felipe Eduardo", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "3ºA", materia: "Educação Física", professor: "Kally Diego", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "3ºB", materia: "Física", professor: "Valéria", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 10:20 – 11:05
  { id: genId(), diaSemana: "Terça", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "1ºA", materia: "Inglês", professor: "Flamarion", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "1ºB", materia: "Português", professor: "Rosália", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "2ºA", materia: "História", professor: "Vagner", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "2ºB", materia: "Investigação Matemática", professor: "Miquéias", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "3ºA", materia: "Geografia", professor: "Aidil", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "3ºB", materia: "Física", professor: "Valéria", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 11:05 – 11:50
  { id: genId(), diaSemana: "Terça", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "1ºA", materia: "Debates Contemporâneos", professor: "Aidil", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "1ºB", materia: "Aprofundamento Química", professor: "Mariane", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "2ºA", materia: "Eletiva 1", professor: "Rosália", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "2ºB", materia: "Física", professor: "Valéria", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "3ºA", materia: "Investigação Matemática", professor: "Miquéias", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "3ºB", materia: "História", professor: "Vagner", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 11:50 – 12:35
  { id: genId(), diaSemana: "Terça", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "1ºA", materia: "Arte", professor: "Simone", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "1ºB", materia: "Inglês", professor: "Flamarion", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "2ºA", materia: "Investigação Matemática", professor: "Miquéias", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Terça", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "2ºB", materia: "Eletiva 1", professor: "Rosália", sala: "Sala 2ºB", turno: "Matutino" },

  // ==================== QUARTA (MATUTINO) ====================
  // Horário: 07:00 – 07:45
  { id: genId(), diaSemana: "Quarta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "1ºA", materia: "Capela", professor: "Geral", sala: "Auditório", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "1ºB", materia: "Capela", professor: "Geral", sala: "Auditório", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "2ºA", materia: "Capela", professor: "Geral", sala: "Auditório", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "2ºB", materia: "Capela", professor: "Geral", sala: "Auditório", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "3ºA", materia: "Capela", professor: "Geral", sala: "Auditório", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "3ºB", materia: "Capela", professor: "Geral", sala: "Auditório", turno: "Matutino" },

  // Horário: 07:45 – 08:30
  { id: genId(), diaSemana: "Quarta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "1ºA", materia: "Educação Física", professor: "Kally Diego", sala: "Quadra", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "1ºB", materia: "Matemática", professor: "Miquéias", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "2ºA", materia: "Religião", professor: "Felipe Eduardo", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "2ºB", materia: "Projeto de Vida", professor: "Simone", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "3ºA", materia: "Português", professor: "Rosália", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "3ºB", materia: "Inglês", professor: "Flamarion", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 08:30 – 09:15
  { id: genId(), diaSemana: "Quarta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "1ºA", materia: "Português", professor: "Rosália", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "1ºB", materia: "Educação Física", professor: "Kally Diego", sala: "Quadra", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "2ºA", materia: "Religião", professor: "Felipe Eduardo", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "2ºB", materia: "Inglês", professor: "Flamarion", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "3ºA", materia: "Matemática", professor: "Miquéias", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "3ºB", materia: "Projeto de Vida", professor: "Simone", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 09:15 – 10:00
  { id: genId(), diaSemana: "Quarta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "1ºA", materia: "Português", professor: "Rosália", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "1ºB", materia: "Educação Física", professor: "Kally Diego", sala: "Quadra", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "2ºA", materia: "Inglês", professor: "Flamarion", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "2ºB", materia: "Matemática", professor: "Miquéias", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "3ºA", materia: "Projeto de Vida", professor: "Simone", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "3ºB", materia: "Sociologia", professor: "Felipe Eduardo", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 10:20-11:05
  { id: genId(), diaSemana: "Quarta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "1ºA", materia: "Inglês", professor: "Flamarion", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "1ºB", materia: "Português", professor: "Rosália", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "2ºA", materia: "Educação Física", professor: "Kally Diego", sala: "Quadra", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "2ºB", materia: "Eletiva 2", professor: "Mariane", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "3ºA", materia: "Religião", professor: "Felipe Eduardo", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "3ºB", materia: "Matemática", professor: "Miquéias", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 11:05 – 11:50
  { id: genId(), diaSemana: "Quarta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "1ºA", materia: "Aprofundamento Geografia", professor: "Felipe Lira", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "1ºB", materia: "Aprofundamento Física", professor: "Mariane", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "2ºA", materia: "Português", professor: "Rosália", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "2ºB", materia: "Educação Física", professor: "Kally Diego", sala: "Quadra", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "3ºA", materia: "Religião", professor: "Felipe Eduardo", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "3ºB", materia: "Matemática", professor: "Miquéias", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 11:50 – 12:35
  { id: genId(), diaSemana: "Quarta", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "1ºA", materia: "Projeto de Vida", professor: "Simone", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "1ºB", materia: "Geografia", professor: "Aidil", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "3ºA", materia: "Eletiva 2", professor: "Mariane", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quarta", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "3ºB", materia: "Religião", professor: "Felipe Eduardo", sala: "Sala 3ºB", turno: "Matutino" },

  // ==================== QUINTA (MATUTINO) ====================
  // Horário: 07:00 – 07:45
  { id: genId(), diaSemana: "Quinta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "1ºA", materia: "Educação Física", professor: "Kally Diego", sala: "Quadra", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "1ºB", materia: "Química", professor: "Alimiro", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "2ºA", materia: "Geografia", professor: "Aidil", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "2ºB", materia: "Religião", professor: "Felipe Eduardo", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "3ºA", materia: "Biologia", professor: "Leandro", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "3ºB", materia: "Física", professor: "Valéria", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 07:45 – 08:30
  { id: genId(), diaSemana: "Quinta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "1ºA", materia: "Física", professor: "Valéria", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "1ºB", materia: "Química", professor: "Alimiro", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "2ºA", materia: "Geografia", professor: "Aidil", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "2ºB", materia: "Biologia", professor: "Leandro", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "3ºA", materia: "Eletiva 1", professor: "Felipe Eduardo", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "3ºB", materia: "Educação Física", professor: "Kally Diego", sala: "Quadra", turno: "Matutino" },

  // Horário: 08:30 – 09:15
  { id: genId(), diaSemana: "Quinta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "1ºA", materia: "Física", professor: "Valéria", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "1ºB", materia: "Geografia", professor: "Aidil", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "2ºA", materia: "Português", professor: "Rosália", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "2ºB", materia: "Biologia", professor: "Leandro", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "3ºA", materia: "Química", professor: "Alimiro", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "3ºB", materia: "Religião", professor: "Felipe Eduardo", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 09:15 – 10:00
  { id: genId(), diaSemana: "Quinta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "1ºA", materia: "Português", professor: "Rosália", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "1ºB", materia: "Biologia", professor: "Leandro", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "2ºA", materia: "Física", professor: "Valéria", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "2ºB", materia: "Geografia", professor: "Aidil", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "3ºA", materia: "Química", professor: "Alimiro", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "3ºB", materia: "Investigação Matemática", professor: "Miquéias", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 10:20-11:05
  { id: genId(), diaSemana: "Quinta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "1ºA", materia: "Biologia", professor: "Leandro", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "1ºB", materia: "Inglês", professor: "Flamarion", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "2ºA", materia: "Física", professor: "Valéria", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "2ºB", materia: "Filosofia", professor: "Miquéias", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "3ºA", materia: "Redação", professor: "Isabela", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "3ºB", materia: "Química", professor: "Alimiro", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 11:05 – 11:50
  { id: genId(), diaSemana: "Quinta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "1ºA", materia: "Biologia", professor: "Leandro", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "1ºB", materia: "Física", professor: "Valéria", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "2ºA", materia: "Matemática", professor: "Miquéias", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "2ºB", materia: "História", professor: "Vagner", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "3ºA", materia: "Redação", professor: "Isabela", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "3ºB", materia: "Química", professor: "Alimiro", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 11:50 – 12:35
  { id: genId(), diaSemana: "Quinta", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "1ºA", materia: "Química", professor: "Alimiro", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "1ºB", materia: "Projeto de Vida", professor: "Simone", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "3ºA", materia: "Sociologia", professor: "Felipe Eduardo", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Quinta", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "3ºB", materia: "Geografia", professor: "Aidil", sala: "Sala 3ºB", turno: "Matutino" },

  // ==================== SEXTA (MATUTINO) ====================
  // Horário: 07:00 – 07:45
  { id: genId(), diaSemana: "Sexta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "1ºA", materia: "Geografia", professor: "Aidil", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "1ºB", materia: "Religião", professor: "Felipe Eduardo", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "2ºA", materia: "Matemática", professor: "Miquéias", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "2ºB", materia: "Educação Física", professor: "Kally Diego", sala: "Quadra", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "3ºA", materia: "Química", professor: "Alimiro", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "07:00 – 07:45", inicio: "07:00", fim: "07:45", turma: "3ºB", materia: "Português", professor: "Rosália", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 07:45 – 08:30
  { id: genId(), diaSemana: "Sexta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "1ºA", materia: "Geografia", professor: "Aidil", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "1ºB", materia: "Religião", professor: "Felipe Eduardo", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "2ºA", materia: "Matemática", professor: "Miquéias", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "2ºB", materia: "Química", professor: "Alimiro", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "3ºA", materia: "Educação Física", professor: "Kally Diego", sala: "Quadra", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "07:45 – 08:30", inicio: "07:45", fim: "08:30", turma: "3ºB", materia: "Português", professor: "Rosália", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 08:30 – 09:15
  { id: genId(), diaSemana: "Sexta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "1ºA", materia: "Matemática", professor: "Miquéias", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "1ºB", materia: "Redação", professor: "Isabela", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "2ºA", materia: "Educação Física", professor: "Kally Diego", sala: "Quadra", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "2ºB", materia: "Português", professor: "Rosália", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "3ºA", materia: "Geografia", professor: "Aidil", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "08:30 – 09:15", inicio: "08:30", fim: "09:15", turma: "3ºB", materia: "Química", professor: "Alimiro", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 09:15 – 10:00
  { id: genId(), diaSemana: "Sexta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "1ºA", materia: "Matemática", professor: "Miquéias", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "1ºB", materia: "Redação", professor: "Isabela", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "2ºA", materia: "Química", professor: "Alimiro", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "2ºB", materia: "Português", professor: "Rosália", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "3ºA", materia: "Inglês", professor: "Flamarion", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "09:15 – 10:00", inicio: "09:15", fim: "10:00", turma: "3ºB", materia: "Geografia", professor: "Aidil", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 10:20-11:05
  { id: genId(), diaSemana: "Sexta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "1ºA", materia: "Química", professor: "Alimiro", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "1ºB", materia: "Português", professor: "Rosália", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "2ºA", materia: "Biologia", professor: "Leandro", sala: "Sala 2ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "2ºB", materia: "Geografia", professor: "Aidil", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "3ºA", materia: "Matemática", professor: "Miquéias", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "10:20 – 11:05", inicio: "10:20", fim: "11:05", turma: "3ºB", materia: "Eletiva 2", professor: "Mariane", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 11:05 – 11:50
  { id: genId(), diaSemana: "Sexta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "1ºA", materia: "Química", professor: "Alimiro", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "1ºB", materia: "Matemática", professor: "Miquéias", sala: "Sala 1ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "2ºB", materia: "Biologia", professor: "Leandro", sala: "Sala 2ºB", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "3ºA", materia: "Aprofundamento Geografia", professor: "Aidil", sala: "Sala 3ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "11:05 – 11:50", inicio: "11:05", fim: "11:50", turma: "3ºB", materia: "Aprofundamento Física", professor: "Mariane", sala: "Sala 3ºB", turno: "Matutino" },

  // Horário: 11:50 – 12:35
  { id: genId(), diaSemana: "Sexta", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "1ºA", materia: "Português", professor: "Rosália", sala: "Sala 1ºA", turno: "Matutino" },
  { id: genId(), diaSemana: "Sexta", horario: "11:50 – 12:35", inicio: "11:50", fim: "12:35", turma: "1ºB", materia: "Química", professor: "Alimiro", sala: "Sala 1ºB", turno: "Matutino" },


  // ==================== TERÇA (VESPERTINO) ====================
  // Horário: 13:30 – 14:15
  { id: genId(), diaSemana: "Terça", horario: "13:30 – 14:15", inicio: "13:30", fim: "14:15", turma: "3ºA", materia: "Aprofundamento História", professor: "Vagner", sala: "Sala 01", turno: "Vespertino" },
  { id: genId(), diaSemana: "Terça", horario: "13:30 – 14:15", inicio: "13:30", fim: "14:15", turma: "3ºB", materia: "Aprofundamento Biologia", professor: "Mariane", sala: "Sala 02", turno: "Vespertino" },

  // Horário: 14:15 – 15:00
  { id: genId(), diaSemana: "Terça", horario: "14:15 – 15:00", inicio: "14:15", fim: "15:00", turma: "3ºA", materia: "Aprofundamento Sociologia", professor: "Vagner", sala: "Sala 01", turno: "Vespertino" },
  { id: genId(), diaSemana: "Terça", horario: "14:15 – 15:00", inicio: "14:15", fim: "15:00", turma: "3ºB", materia: "Aprofundamento Química", professor: "Mariane", sala: "Sala 02", turno: "Vespertino" },

  // Horário: 15:00 – 15:45
  { id: genId(), diaSemana: "Terça", horario: "15:00 – 15:45", inicio: "15:00", fim: "15:45", turma: "3ºA", materia: "Biologia", professor: "Leandro", sala: "Sala 01", turno: "Vespertino" },
  { id: genId(), diaSemana: "Terça", horario: "15:00 – 15:45", inicio: "15:00", fim: "15:45", turma: "3ºB", materia: "Português", professor: "Rosália", sala: "Sala 02", turno: "Vespertino" },

  // Horário: 15:45 – 16:30
  { id: genId(), diaSemana: "Terça", horario: "15:45 – 16:30", inicio: "15:45", fim: "16:30", turma: "3ºA", materia: "Português", professor: "Rosália", sala: "Sala 01", turno: "Vespertino" },
  { id: genId(), diaSemana: "Terça", horario: "15:45 – 16:30", inicio: "15:45", fim: "16:30", turma: "3ºB", materia: "Biologia", professor: "Leandro", sala: "Sala 02", turno: "Vespertino" },

  // Horário: 17:15 – 18:00
  { id: genId(), diaSemana: "Terça", horario: "17:15 – 18:00", inicio: "17:15", fim: "18:00", turma: "3ºA", materia: "Português", professor: "Rosália", sala: "Sala 01", turno: "Vespertino" },
  { id: genId(), diaSemana: "Terça", horario: "17:15 – 18:00", inicio: "17:15", fim: "18:00", turma: "3ºB", materia: "Biologia", professor: "Leandro", sala: "Sala 02", turno: "Vespertino" },


  // ==================== QUINTA (VESPERTINO) ====================
  // Horário: 13:30 – 14:15
  { id: genId(), diaSemana: "Quinta", horario: "13:30 – 14:15", inicio: "13:30", fim: "14:15", turma: "2ºMA", materia: "Química", professor: "Alimiro", sala: "Sala 1", turno: "Vespertino" },
  { id: genId(), diaSemana: "Quinta", horario: "13:30 – 14:15", inicio: "13:30", fim: "14:15", turma: "2ºMB", materia: "Redação", professor: "Isabela", sala: "Sala 2", turno: "Vespertino" },

  // Horário: 14:15 – 15:00
  { id: genId(), diaSemana: "Quinta", horario: "14:15 – 15:00", inicio: "14:15", fim: "15:00", turma: "2ºMA", materia: "Química", professor: "Alimiro", sala: "Sala 1", turno: "Vespertino" },
  { id: genId(), diaSemana: "Quinta", horario: "14:15 – 15:00", inicio: "14:15", fim: "15:00", turma: "2ºMB", materia: "Redação", professor: "Isabela", sala: "Sala 2", turno: "Vespertino" },

  // Horário: 15:00 – 15:45
  { id: genId(), diaSemana: "Quinta", horario: "15:00 – 15:45", inicio: "15:00", fim: "15:45", turma: "2ºMA", materia: "Redação", professor: "Isabela", sala: "Sala 1", turno: "Vespertino" },
  { id: genId(), diaSemana: "Quinta", horario: "15:00 – 15:45", inicio: "15:00", fim: "15:45", turma: "2ºMB", materia: "Química", professor: "Alimiro", sala: "Sala 2", turno: "Vespertino" },

  // Horário: 15:45 – 16:30
  { id: genId(), diaSemana: "Quinta", horario: "15:45 – 16:30", inicio: "15:45", fim: "16:30", turma: "2ºMA", materia: "Redação", professor: "Isabela", sala: "Sala 1", turno: "Vespertino" },
  { id: genId(), diaSemana: "Quinta", horario: "15:45 – 16:30", inicio: "15:45", fim: "16:30", turma: "2ºMB", materia: "Química", professor: "Alimiro", sala: "Sala 2", turno: "Vespertino" },

  // Horário: 16:30 – 17:15
  { id: genId(), diaSemana: "Quinta", horario: "16:30 – 17:15", inicio: "16:30", fim: "17:15", turma: "2ºMA", materia: "Aprofundamento Filosofia", professor: "Vagner", sala: "Sala 1", turno: "Vespertino" },
  { id: genId(), diaSemana: "Quinta", horario: "16:30 – 17:15", inicio: "16:30", fim: "17:15", turma: "2ºMB", materia: "Aprofundamento Química", professor: "Mariane", sala: "Sala 2", turno: "Vespertino" },

  // Horário: 17:15 – 18:00
  { id: genId(), diaSemana: "Quinta", horario: "17:15 – 18:00", inicio: "17:15", fim: "18:00", turma: "2ºMA", materia: "Aprofundamento História", professor: "Vagner", sala: "Sala 1", turno: "Vespertino" },
  { id: genId(), diaSemana: "Quinta", horario: "17:15 – 18:00", inicio: "17:15", fim: "18:00", turma: "2ºMB", materia: "Aprofundamento Física", professor: "Mariane", sala: "Sala 2", turno: "Vespertino" },
];
