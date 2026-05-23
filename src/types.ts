export interface ScheduleSession {
  id: string; // Unique ID
  diaSemana: string; // "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"
  horario: string; // "07:00 – 07:45"
  inicio: string; // "07:00"
  fim: string; // "07:45"
  turma: string; // "1ºA", "1º B", "2º A", "2º B", "3º A", "3º B", "2ºMA", "2ºMB"
  nivel?: 'Anos Iniciais' | 'Anos Finais' | 'Ensino Médio';
  serie?: string;
  letra?: string;
  materia: string; // "Matemática", "Português", etc.
  professor: string; // "Miqueias", "Valeria", etc.
  sala: string; // e.g. "Sala 01", "1ºA", etc.
  turno: 'Matutino' | 'Vespertino';
  instituicao?: string;
  isGoogleEvent?: boolean;
  googleLink?: string;
}

export interface TeacherTimeState {
  teacherName: string;
  simulatedTime: string; // HH:MM
  simulatedDay: string; // e.g. "Segunda"
  isSimulated: boolean;
}

export interface UserProfile {
  userId: string;
  name: string;
  sector?: string;
  info?: string;
  updatedAt: any;
}

