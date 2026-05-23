import { useState, useEffect, useRef, FormEvent, ChangeEvent, useMemo } from "react";
import { 
  Calendar, 
  Clock, 
  Search, 
  FileText, 
  CheckCircle, 
  ChevronRight, 
  AlertCircle, 
  RotateCcw, 
  Sliders, 
  UploadCloud, 
  BookOpen, 
  MapPin, 
  User, 
  CalendarDays, 
  Sparkles,
  Home,
  Trash2,
  Check,
  Plus,
  Edit,
  LogOut,
  ExternalLink,
  Calculator
} from "lucide-react";
import { ScheduleSession, UserProfile } from "./types";
import { DEFAULT_SCHEDULE } from "./data/defaultSchedule";
import { 
  getActiveAndNextSession, 
  timeToMinutes, 
  minutesToTime,
  matchTeacherName,
  COMM_DAYS 
} from "./utils/timeHelpers";
import { auth, db } from "./firebase";
import { onAuthStateChanged, signOut, User as FirebaseUser, GoogleAuthProvider, signInWithPopup, linkWithPopup } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import LoginScreen from "./components/LoginScreen";
import UserProfileModal from "./components/UserProfileModal";
import ConflictAnalysis, { detectAllConflicts } from "./components/ConflictAnalysis";
import JanelaCalculator from "./components/JanelaCalculator";

export default function App() {
  // State for Firebase Auth user
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [loadingUserSchedule, setLoadingUserSchedule] = useState(false);

  // User Profile configuration states
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isFirstLogin, setIsFirstLogin] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

  // State for the loaded schedule (reads from localStorage or falls back to standard)
  const [schedule, setSchedule] = useState<ScheduleSession[]>(() => {
    const saved = localStorage.getItem("professor_schedule");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved schedule", e);
      }
    }
    return DEFAULT_SCHEDULE;
  });

  // Track the user auth state the Firebase way
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser && currentUser.emailVerified) {
        setUser(currentUser);
        setIsGuest(false);
        
        // Sync schedule from Firestore DB
        setLoadingUserSchedule(true);
        try {
          const docRef = doc(db, "schedules", currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (Array.isArray(data.sessions)) {
              setSchedule(data.sessions);
              localStorage.setItem("professor_schedule", JSON.stringify(data.sessions));
            }
          } else {
            // Document does not exist on Firebase. Upload the current local schedule so we back it up dynamically!
            const savedLocal = localStorage.getItem("professor_schedule");
            let localSessions = DEFAULT_SCHEDULE;
            if (savedLocal) {
              try {
                localSessions = JSON.parse(savedLocal);
              } catch (e) {
                console.error("Failed to parse local schedule on fallback upload:", e);
              }
            }
            await setDoc(docRef, {
              userId: currentUser.uid,
              sessions: localSessions,
              updatedAt: serverTimestamp()
            });
            console.log("Uploaded local schedule to Firestore as fallback backup recovery.");
          }
        } catch (err: any) {
          console.error("Error drawing schedule from Firestore:", err);
          const isOfflineErr = !navigator.onLine || err.message?.toLowerCase().includes("offline") || err.code === "unavailable";
          if (isOfflineErr) {
            triggerNotification("success", "Modo offline ativo: Exibindo informações salvas localmente neste dispositivo.");
          } else {
            triggerNotification("error", "Não foi possível carregar seus horários mais recentes da nuvem.");
          }
        } finally {
          setLoadingUserSchedule(false);
        }
      } else {
        setUser(null);
      }
    });

    return unsubscribe;
  }, []);

  // Fetch or setup profile when user is authenticated
  useEffect(() => {
    if (!user) {
      setUserProfile(null);
      setIsFirstLogin(false);
      setShowProfileModal(false);
      return;
    }

    const fetchUserProfileData = async () => {
      // Load from local storage cache first for instant UI response and offline support
      const cached = localStorage.getItem("user_profile_cache_" + user.uid);
      if (cached) {
        try {
          const profileData = JSON.parse(cached) as UserProfile;
          setUserProfile(profileData);
          if (profileData.name) {
            setSelectedTeacher(profileData.name);
            setTeacherInput(profileData.name);
          }
        } catch (e) {
          console.error("Failed to parse cached profile", e);
        }
      }

      try {
        const docRef = doc(db, "profiles", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const profileData = docSnap.data() as UserProfile;
          setUserProfile(profileData);
          localStorage.setItem("user_profile_cache_" + user.uid, JSON.stringify(profileData));
          setIsFirstLogin(false);
          
          // Apply user name as default filter dynamically!
          if (profileData.name) {
            setSelectedTeacher(profileData.name);
            setTeacherInput(profileData.name);
          }
        } else {
          // If no profile document is found, user is logging in for the first time
          setIsFirstLogin(true);
          setShowProfileModal(true);
        }
      } catch (err: any) {
        console.error("Error fetching profile document:", err);
        const isOfflineErr = !navigator.onLine || err.message?.toLowerCase().includes("offline") || err.code === "unavailable";
        if (isOfflineErr) {
          // If we are offline, user details can fallback to locally cached authentication display
          console.log("Offline mode: User profile retrieving from local cache.");
        }
      }
    };

    fetchUserProfileData();
  }, [user]);

  // Selected teacher state - defaults to "Miquéias"
  const [teacherInput, setTeacherInput] = useState("Miquéias");
  const [selectedTeacher, setSelectedTeacher] = useState("Miquéias");

  // View presentation mode
  // 'iterative' (Default actual/next), 'daily' (Roteiro do dia), 'weekly' (Grade completa), 'manual' (Configuração manual), 'conflicts' (Análise de Choques), 'janelas' (Cálculo de Janelas)
  const [viewMode, setViewMode] = useState<'iterative' | 'daily' | 'weekly' | 'manual' | 'conflicts' | 'janelas'>('iterative');

  // Manual schedule editor form state
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [manualDia, setManualDia] = useState("Segunda");
  const [manualInicio, setManualInicio] = useState("07:00");
  const [manualFim, setManualFim] = useState("07:45");
  const [manualTurno, setManualTurno] = useState<'Matutino' | 'Vespertino'>("Matutino");

  // Rigid class selection
  const [manualNivel, setManualNivel] = useState<'Anos Iniciais' | 'Anos Finais' | 'Ensino Médio'>("Ensino Médio");
  const [manualSerie, setManualSerie] = useState("1º");
  const [manualLetra, setManualLetra] = useState("A");

  // Selection dropdown options with NEW option support
  const [selectedManualProfessor, setSelectedManualProfessor] = useState("");
  const [isNewProfessor, setIsNewProfessor] = useState(false);
  const [newProfessorName, setNewProfessorName] = useState("");

  const [selectedManualMateria, setSelectedManualMateria] = useState("");
  const [isNewMateria, setIsNewMateria] = useState(false);
  const [newMateriaName, setNewMateriaName] = useState("");

  const [selectedManualSala, setSelectedManualSala] = useState("");
  const [isNewSala, setIsNewSala] = useState(false);
  const [newSalaName, setNewSalaName] = useState("");

  const [selectedManualInstituicao, setSelectedManualInstituicao] = useState("Adventista");
  const [isNewInstituicao, setIsNewInstituicao] = useState(false);
  const [newInstituicaoName, setNewInstituicaoName] = useState("");

  // Query search for the list of registered classes in manual configuration
  const [manualSearchQuery, setManualSearchQuery] = useState("");

  const parseTurmaString = (turmaStr: string): { nivel: 'Anos Iniciais' | 'Anos Finais' | 'Ensino Médio'; serie: string; letra: string } => {
    const clean = (turmaStr || "").replace(/\s+/g, "").toUpperCase();
    const match = clean.match(/^([1-9])([º°oOA-Z]?)?([A-Z])$/i);
    if (match) {
      const num = parseInt(match[1]);
      const letra = match[3] || "A";
      const serie = `${num}º`;
      if (num >= 1 && num <= 5) {
        return { nivel: "Anos Iniciais", serie, letra };
      } else if (num >= 6 && num <= 9) {
        return { nivel: "Anos Finais", serie, letra };
      } else {
        return { nivel: "Ensino Médio", serie, letra };
      }
    }
    return { nivel: "Ensino Médio", serie: "1º", letra: "A" };
  };

  const existingProfessors = useMemo(() => {
    const list = Array.from(new Set(schedule.map(s => s.professor))) as string[];
    const valid = list.filter(p => p && p.trim() !== "");
    return valid.sort((a, b) => a.localeCompare(b));
  }, [schedule]);

  const existingMaterias = useMemo(() => {
    const list = Array.from(new Set(schedule.map(s => s.materia))) as string[];
    const valid = list.filter(m => m && m.trim() !== "");
    return valid.sort((a, b) => a.localeCompare(b));
  }, [schedule]);

  const existingSalas = useMemo(() => {
    const list = Array.from(new Set(schedule.map(s => s.sala))) as string[];
    const valid = list.filter(s => s && s.trim() !== "");
    return valid.sort((a, b) => a.localeCompare(b));
  }, [schedule]);

  const existingInstituicoes = useMemo(() => {
    const list = Array.from(new Set(schedule.map(s => s.instituicao || "Adventista"))) as string[];
    const valid = list.filter(i => i && i.trim() !== "");
    return valid.sort((a, b) => a.localeCompare(b));
  }, [schedule]);

  // Sync series selection options
  useEffect(() => {
    if (manualNivel === 'Anos Iniciais') {
      const series = ["1º", "2º", "3º", "4º", "5º"];
      if (!series.includes(manualSerie)) {
        setManualSerie("1º");
      }
    } else if (manualNivel === 'Anos Finais') {
      const series = ["6º", "7º", "8º", "9º"];
      if (!series.includes(manualSerie)) {
        setManualSerie("6º");
      }
    } else if (manualNivel === 'Ensino Médio') {
      const series = ["1º", "2º", "3º"];
      if (!series.includes(manualSerie)) {
        setManualSerie("1º");
      }
    }
  }, [manualNivel]);

  // Sync manual defaults on initialization
  useEffect(() => {
    if (!editingSessionId) {
      if (existingProfessors.length > 0 && !selectedManualProfessor) {
        setSelectedManualProfessor(existingProfessors[0]);
      }
      if (existingMaterias.length > 0 && !selectedManualMateria) {
        setSelectedManualMateria(existingMaterias[0]);
      }
      if (existingSalas.length > 0 && !selectedManualSala) {
        setSelectedManualSala(existingSalas[0]);
      }
      if (existingInstituicoes.length > 0 && !selectedManualInstituicao) {
        setSelectedManualInstituicao(existingInstituicoes[0]);
      }
    }
  }, [existingProfessors, existingMaterias, existingSalas, existingInstituicoes, editingSessionId]);

  // Sync manual professor form prefill on selected teacher switches
  useEffect(() => {
    if (!editingSessionId) {
      if (existingProfessors.includes(selectedTeacher)) {
        setSelectedManualProfessor(selectedTeacher);
        setIsNewProfessor(false);
      } else {
        setSelectedManualProfessor("NEW");
        setIsNewProfessor(true);
        setNewProfessorName(selectedTeacher);
      }
    }
  }, [selectedTeacher, existingProfessors, editingSessionId]);

  const startEditing = (session: ScheduleSession) => {
    setEditingSessionId(session.id);

    // Parse class props
    const classProps = parseTurmaString(session.turma);
    setManualNivel(session.nivel || classProps.nivel);
    setManualSerie(session.serie || classProps.serie);
    setManualLetra(session.letra || classProps.letra);

    // Professor dropdown or new
    const prof = session.professor || "";
    if (existingProfessors.includes(prof)) {
      setSelectedManualProfessor(prof);
      setIsNewProfessor(false);
    } else {
      setSelectedManualProfessor("NEW");
      setIsNewProfessor(true);
      setNewProfessorName(prof);
    }

    // Materia dropdown or new
    const mat = session.materia || "";
    if (existingMaterias.includes(mat)) {
      setSelectedManualMateria(mat);
      setIsNewMateria(false);
    } else {
      setSelectedManualMateria("NEW");
      setIsNewMateria(true);
      setNewMateriaName(mat);
    }

    // Sala dropdown or new
    const salaVal = session.sala || "";
    if (existingSalas.includes(salaVal)) {
      setSelectedManualSala(salaVal);
      setIsNewSala(false);
    } else {
      setSelectedManualSala("NEW");
      setIsNewSala(true);
      setNewSalaName(salaVal);
    }

    // Instituicao dropdown or new
    const inst = session.instituicao || "Adventista";
    if (existingInstituicoes.includes(inst)) {
      setSelectedManualInstituicao(inst);
      setIsNewInstituicao(false);
    } else {
      setSelectedManualInstituicao("NEW");
      setIsNewInstituicao(true);
      setNewInstituicaoName(inst);
    }

    setManualDia(session.diaSemana);
    setManualInicio(session.inicio);
    setManualFim(session.fim);
    setManualTurno(session.turno);
  };

  const resetManualForm = () => {
    setEditingSessionId(null);
    setManualNivel("Ensino Médio");
    setManualSerie("1º");
    setManualLetra("A");

    if (existingProfessors.includes(selectedTeacher)) {
      setSelectedManualProfessor(selectedTeacher);
      setIsNewProfessor(false);
      setNewProfessorName("");
    } else if (existingProfessors.length > 0) {
      setSelectedManualProfessor(existingProfessors[0]);
      setIsNewProfessor(false);
      setNewProfessorName("");
    } else {
      setSelectedManualProfessor("NEW");
      setIsNewProfessor(true);
      setNewProfessorName("");
    }

    if (existingMaterias.length > 0) {
      setSelectedManualMateria(existingMaterias[0]);
      setIsNewMateria(false);
      setNewMateriaName("");
    } else {
      setSelectedManualMateria("NEW");
      setIsNewMateria(true);
      setNewMateriaName("");
    }

    if (existingSalas.length > 0) {
      setSelectedManualSala(existingSalas[0]);
      setIsNewSala(false);
      setNewSalaName("");
    } else {
      setSelectedManualSala("NEW");
      setIsNewSala(true);
      setNewSalaName("");
    }

    if (existingInstituicoes.includes("Adventista")) {
      setSelectedManualInstituicao("Adventista");
      setIsNewInstituicao(false);
      setNewInstituicaoName("");
    } else if (existingInstituicoes.length > 0) {
      setSelectedManualInstituicao(existingInstituicoes[0]);
      setIsNewInstituicao(false);
      setNewInstituicaoName("");
    } else {
      setSelectedManualInstituicao("NEW");
      setIsNewInstituicao(true);
      setNewInstituicaoName("");
    }

    setManualDia("Segunda");
    setManualInicio("07:00");
    setManualFim("07:45");
    setManualTurno("Matutino");
  };

  const handleSaveManualSession = (e: FormEvent) => {
    e.preventDefault();

    // Determine values either selected or custom typed
    const profName = isNewProfessor ? newProfessorName.trim() : selectedManualProfessor.trim();
    const materiaName = isNewMateria ? newMateriaName.trim() : selectedManualMateria.trim();
    const salaName = isNewSala ? newSalaName.trim() : selectedManualSala.trim();
    const instName = isNewInstituicao ? newInstituicaoName.trim() : selectedManualInstituicao.trim();

    if (!profName || !materiaName || !salaName) {
      triggerNotification("error", "Preencha todos os campos obrigatórios.");
      return;
    }

    if (timeToMinutes(manualInicio) >= timeToMinutes(manualFim)) {
      triggerNotification("error", "O horário de início deve vir antes do término.");
      return;
    }

    const currentTurmaLabel = `${manualSerie}${manualLetra}`;
    const normalizedInst = instName || "Adventista";

    // Uniqueness validation across sessions: tuple(serie, nivel, letra, instituicao) must be unique
    const tupleConflict = schedule.find(s => {
      if (s.id === editingSessionId) return false;
      const sTurma = s.turma || "";
      const sInst = s.instituicao || "Adventista";
      
      const sNivel = s.nivel || parseTurmaString(sTurma).nivel;
      const sSerie = s.serie || parseTurmaString(sTurma).serie;
      const sLetra = s.letra || parseTurmaString(sTurma).letra;
      
      if (sTurma.toUpperCase().replace(/\s+/g, "") === currentTurmaLabel.toUpperCase() && 
          sInst.toLowerCase().trim() === normalizedInst.toLowerCase().trim()) {
        return sNivel !== manualNivel || sSerie !== manualSerie || sLetra !== manualLetra;
      }
      return false;
    });

    if (tupleConflict) {
      const conflictNivel = tupleConflict.nivel || parseTurmaString(tupleConflict.turma).nivel;
      triggerNotification(
        "error", 
        `Erro de Consistência: A turma ${currentTurmaLabel} na instituição ${normalizedInst} já está cadastrada como pertencente a "${conflictNivel}". A definição da tupla série-nível-turma-instituição deve ser única.`
      );
      return;
    }

    const sessionData: ScheduleSession = {
      id: editingSessionId || `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      professor: profName,
      materia: materiaName,
      turma: currentTurmaLabel,
      nivel: manualNivel,
      serie: manualSerie,
      letra: manualLetra,
      sala: salaName,
      diaSemana: manualDia,
      inicio: manualInicio,
      fim: manualFim,
      horario: `${manualInicio} – ${manualFim}`,
      turno: manualTurno,
      instituicao: normalizedInst
    };

    let newSchedule: ScheduleSession[];
    if (editingSessionId) {
      newSchedule = schedule.map(s => s.id === editingSessionId ? sessionData : s);
      triggerNotification("success", "Aula atualizada com sucesso!");
    } else {
      newSchedule = [...schedule, sessionData];
      triggerNotification("success", "Nova aula cadastrada com sucesso!");
    }

    saveSchedule(newSchedule);
    resetManualForm();
  };

  const handleDeleteSession = (id: string) => {
    if (window.confirm("Deseja realmente excluir esta aula?")) {
      const newSchedule = schedule.filter(s => s.id !== id);
      saveSchedule(newSchedule);
      triggerNotification("success", "Aula removida com sucesso!");
      if (editingSessionId === id) {
        resetManualForm();
      }
    }
  };

  const clearWholeSchedule = () => {
    if (window.confirm("ALERTA: Deseja realmente excluir TODAS as aulas cadastradas no sistema? Isso permitirá recriar tudo manualmente do zero.")) {
      saveSchedule([]);
      triggerNotification("success", "Grade de horários esvaziada com sucesso!");
      resetManualForm();
    }
  };

  // Real-time vs Simulated Clock State
  const [isSimulated, setIsSimulated] = useState(false);
  const [simulatedDay, setSimulatedDay] = useState("Terça"); // Good default for testing afternoon classes too!
  const [simulatedTime, setSimulatedTime] = useState("10:30");

  // Real time clock
  const [realDate, setRealDate] = useState(() => new Date());

  // Parser upload state
  const [pastedText, setPastedText] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [showHelperModal, setShowHelperModal] = useState(false);
  const [showFeedbackAlert, setShowFeedbackAlert] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Connected Google Calendar Accounts list
  const [connectedCalendars, setConnectedCalendars] = useState<string[]>(() => {
    const saved = localStorage.getItem("connected_google_calendars");
    return saved ? JSON.parse(saved) : [];
  });

  const handleImportGoogleCalendar = async (existingEmail?: string, existingAccessToken?: string) => {
    try {
      let email = existingEmail;
      let accessToken = existingAccessToken;

      if (!accessToken) {
        const provider = new GoogleAuthProvider();
        // Add necessary scopes
        provider.addScope("https://www.googleapis.com/auth/calendar.readonly");
        provider.addScope("https://www.googleapis.com/auth/calendar.events.readonly");
        provider.setCustomParameters({ prompt: "select_account" });

        let result;

        if (auth.currentUser) {
          // Logged in! Let's check if the user is already linked with Google
          const isGoogleLinked = auth.currentUser.providerData.some(p => p.providerId === "google.com");
          
          try {
            if (!isGoogleLinked) {
              // Try linking the Google account popup to the existing email account session
              result = await linkWithPopup(auth.currentUser, provider);
            } else {
              // Already linked, retrieve fresh tokens by re-authenticating
              result = await signInWithPopup(auth, provider);
            }
            const credential = GoogleAuthProvider.credentialFromResult(result);
            accessToken = credential?.accessToken || undefined;
          } catch (linkErr: any) {
            console.warn("Could not link with popup, using fallback standalone popup sign-in:", linkErr);
            if (linkErr.code === "auth/credential-already-in-use" || linkErr.code === "auth/email-already-in-use") {
              const proceed = window.confirm(
                "Esta conta do Google já está associada a outra conta de e-mail cadastrada neste sistema.\n\n" +
                "Deseja alternar para essa outra conta do Google para visualizar seus horários? (Isso efetuará o logout do usuário atual)."
              );
              if (proceed) {
                result = await signInWithPopup(auth, provider);
                const credential = GoogleAuthProvider.credentialFromResult(result);
                accessToken = credential?.accessToken || undefined;
              } else {
                triggerNotification("error", "Vinculação cancelada: a conta Google já está sendo utilizada por outro usuário.");
                return;
              }
            } else {
              throw linkErr;
            }
          }
        } else {
          // Not logged in (guest mode), simply use normal sign-in popup
          result = await signInWithPopup(auth, provider);
          const credential = GoogleAuthProvider.credentialFromResult(result);
          accessToken = credential?.accessToken || undefined;
        }

        if (!accessToken || !result) {
          triggerNotification("error", "Não foi possível resgatar o token de acesso do Google.");
          return;
        }

        email = result.user?.email || "Google Agenda";
      }

      triggerNotification("success", `Conectado com sucesso à conta ${email}. Buscando eventos...`);

      // Let's call users/me/calendarList to see what calendars are active
      const calListRes = await fetch("https://www.googleapis.com/calendar/v3/users/me/calendarList", {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      if (!calListRes.ok) {
        throw new Error("Falha ao recuperar a lista de calendários do Google.");
      }

      const calListData = await calListRes.json();
      const items = calListData.items || [];
      
      // Let's search standard calendars or primary calendars
      const primaryCal = items.find((itm: any) => itm.primary) || { id: "primary", summary: "Principal" };
      
      // Fetch events from the primary calendar
      // Limit to 100 events to keep it fast
      const eventsRes = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(primaryCal.id)}/events?maxResults=100`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      if (!eventsRes.ok) {
        throw new Error("Falha ao ler os eventos do calendário principal.");
      }

      const eventsData = await eventsRes.json();
      const events = eventsData.items || [];

      if (events.length === 0) {
        triggerNotification("error", "Não foram encontrados eventos neste calendário.");
        return;
      }

      // Map Google events to ScheduleSession
      const daysOfWeekMap = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
      const newGoogleSessions: ScheduleSession[] = [];

      for (const ev of events) {
        if (!ev.summary) continue;
        
        // Find start / end dates
        const startVal = ev.start?.dateTime || ev.start?.date;
        const endVal = ev.end?.dateTime || ev.end?.date;
        if (!startVal || !endVal) continue;

        const startDate = new Date(startVal);
        const endDate = new Date(endVal);

        const diaSemana = daysOfWeekMap[startDate.getDay()];
        
        // Convert to HH:MM format
        const formatTime = (d: Date) => {
          return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        };

        const inicio = formatTime(startDate);
        const fim = formatTime(endDate);

        const id = `google_event_${ev.id || Math.random().toString(36).substring(2, 9)}`;

        // Determine turno
        const startHour = startDate.getHours();
        const turno = startHour >= 12 ? "Vespertino" : "Matutino";

        newGoogleSessions.push({
          id,
          diaSemana,
          horario: `${inicio} – ${fim}`,
          inicio,
          fim,
          turma: "Google Agenda",
          materia: ev.summary,
          professor: selectedTeacher, // Filter automatically by current active professor so that it appears in their grid!
          sala: ev.location || "Google Agenda",
          turno,
          instituicao: `Conta: ${email}`,
          isGoogleEvent: true,
          googleLink: ev.htmlLink || "https://calendar.google.com"
        });
      }

      if (newGoogleSessions.length === 0) {
        triggerNotification("error", "Nenhum evento do Google pôde ser mapeado para os horários.");
        return;
      }

      // Filter out previous google events for this specific account/email to avoid duplicates on re-import
      const cleanSchedule = schedule.filter(s => !(s.isGoogleEvent && s.instituicao === `Conta: ${email}`));
      const updatedSchedule = [...cleanSchedule, ...newGoogleSessions];

      saveSchedule(updatedSchedule);

      // Add account to connected calendars list
      if (!connectedCalendars.includes(email)) {
        const nextCals = [...connectedCalendars, email];
        setConnectedCalendars(nextCals);
        localStorage.setItem("connected_google_calendars", JSON.stringify(nextCals));
      }

      triggerNotification("success", `Importados ${newGoogleSessions.length} eventos da conta ${email} com sucesso!`);

    } catch (err: any) {
      console.error("Google Calendar import failure:", err);
      const isPopupClosed = err.code === "auth/popup-closed-by-user" || err.message?.includes("popup-closed-by-user");
      if (isPopupClosed) {
        triggerNotification(
          "error",
          "A janela do Google Agenda foi fechada ou bloqueada. Dica: Se estiver visualizando o preview no AI Studio, clique no botão 'Open App' ou 'Abrir em Nova Aba' no canto superior direito para liberar popups."
        );
      } else {
        triggerNotification("error", `Erro na importação: ${err.message || "por favor confira suas credenciais."}`);
      }
    }
  };

  const handleRemoveGoogleCalendarAccount = (email: string) => {
    if (window.confirm(`Deseja realmente desconectar e remover todos os eventos importados da conta ${email}?`)) {
      const nextCals = connectedCalendars.filter(e => e !== email);
      setConnectedCalendars(nextCals);
      localStorage.setItem("connected_google_calendars", JSON.stringify(nextCals));
      
      const updatedSchedule = schedule.filter(s => !(s.isGoogleEvent && s.instituicao === `Conta: ${email}`));
      saveSchedule(updatedSchedule);
      
      triggerNotification("success", `Conta ${email} e seus eventos foram removidos.`);
    }
  };

  // Suggested teacher list compiled from the current schedule data
  const [suggestedTeachers, setSuggestedTeachers] = useState<string[]>([]);

  useEffect(() => {
    // Collect unique teacher names, filtering out empty names or generic headers like 'Geral'
    const names = Array.from(new Set(schedule.map(s => s.professor)))
      .filter((p): p is string => typeof p === 'string' && p.trim() !== "" && p.toLowerCase() !== "geral" && p.toLowerCase() !== "---")
      .sort((a, b) => a.localeCompare(b));
    
    // Always include current logged-in user's custom name if it's not present
    if (userProfile && userProfile.name) {
      const alreadyHas = names.some(n => n.toLowerCase() === userProfile.name.toLowerCase());
      if (!alreadyHas) {
        names.push(userProfile.name);
        names.sort((a, b) => a.localeCompare(b));
      }
    }
    setSuggestedTeachers(names);
  }, [schedule, userProfile]);

  // Keep real-time clock ticking
  useEffect(() => {
    const interval = setInterval(() => {
      setRealDate(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Update schedule to local storage whenever it changes
  const saveSchedule = async (newSchedule: ScheduleSession[]) => {
    setSchedule(newSchedule);
    localStorage.setItem("professor_schedule", JSON.stringify(newSchedule));
    
    if (auth.currentUser && auth.currentUser.emailVerified) {
      try {
        await setDoc(doc(db, "schedules", auth.currentUser.uid), {
          userId: auth.currentUser.uid,
          sessions: newSchedule,
          updatedAt: serverTimestamp()
        });
        console.log("Schedule successfully synchronized with Firestore");
      } catch (err: any) {
        console.error("Failed to sync schedule with Firestore:", err);
        const isOfflineErr = !navigator.onLine || err.message?.toLowerCase().includes("offline") || err.code === "unavailable";
        if (isOfflineErr) {
          triggerNotification("success", "Alterações salvas localmente! Elas serão sincronizadas com o servidor quando você estiver online.");
        } else {
          triggerNotification("error", "Não foi possível sincronizar suas alterações com a nuvem.");
        }
      }
    }
  };

  // Restore the original schedule
  const restoreDefaultSchedule = () => {
    if (window.confirm("Deseja realmente restaurar os horários originais da escola? Todos os dados customizados serão substituídos.")) {
      saveSchedule(DEFAULT_SCHEDULE);
      setTeacherInput("Miquéias");
      setSelectedTeacher("Miquéias");
      triggerNotification("success", "Grade de horários restaurada para o padrão com sucesso!");
    }
  };

  const triggerNotification = (type: 'success' | 'error', text: string) => {
    setShowFeedbackAlert({ type, text });
    setTimeout(() => {
      setShowFeedbackAlert(null);
    }, 5000);
  };

  // Resolve current time configurations based on Real vs Simulated settings
  const getCurrentDayAndHour = () => {
    if (isSimulated) {
      return {
        dayName: simulatedDay,
        timeStr: simulatedTime,
        secondsLeft: 0
      };
    } else {
      // Get real day of week from standard browser date
      const dayIdx = realDate.getDay();
      const dayName = COMM_DAYS[dayIdx];
      
      const hr = realDate.getHours().toString().padStart(2, '0');
      const min = realDate.getMinutes().toString().padStart(2, '0');
      const sec = realDate.getSeconds();
      
      return {
        dayName: dayName,
        timeStr: `${hr}:${min}`,
        secondsLeft: 60 - sec
      };
    }
  };

  const { dayName, timeStr } = getCurrentDayAndHour();

  // Resolve Active and Next sessions
  const { currentSession, nextSession, intervaloInfo } = getActiveAndNextSession(
    schedule,
    selectedTeacher,
    dayName,
    timeStr
  );

  // Percentage progress calculation for dynamic indicator in current session
  const getProgressPercentage = () => {
    if (!currentSession) return 0;
    const startMin = timeToMinutes(currentSession.inicio);
    const endMin = timeToMinutes(currentSession.fim);
    const currentMin = timeToMinutes(timeStr);
    
    if (currentMin < startMin) return 0;
    if (currentMin >= endMin) return 100;
    
    const elapsed = currentMin - startMin;
    const total = endMin - startMin;
    return (elapsed / total) * 100;
  };

  // Remaining minutes calculator
  const getRemainingMinutesLabel = () => {
    if (!currentSession) return "";
    const endMin = timeToMinutes(currentSession.fim);
    const currentMin = timeToMinutes(timeStr);
    const remaining = endMin - currentMin;
    
    if (remaining <= 0) return "Sessão concluída";
    if (remaining === 1) return "Falta 1 minuto";
    return `Restam ${remaining} minutos`;
  };

  // Handle server-side Gemini parsing
  const handleParseDocument = async (e: FormEvent) => {
    e.preventDefault();
    if (!pastedText.trim() && !uploadedFile) {
      triggerNotification("error", "Por favor, cole o texto da tabela ou selecione um arquivo.");
      return;
    }

    setIsParsing(true);
    setParseError(null);

    let payload: { type: string; content: string; fileName?: string; mimeType?: string } = {
      type: "text",
      content: pastedText
    };

    if (uploadedFile) {
      // Read file as base64 or plain text
      try {
        const fileData = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          if (uploadedFile.type === "application/pdf") {
            reader.readAsDataURL(uploadedFile);
            reader.onload = () => {
              const base64String = (reader.result as string).split(',')[1];
              resolve(base64String);
            };
          } else {
            // Text or doc
            reader.readAsText(uploadedFile);
            reader.onload = () => resolve(reader.result as string);
          }
          reader.onerror = error => reject(error);
        });

        payload = {
          type: uploadedFile.type === "application/pdf" ? "pdf" : "text",
          content: fileData,
          fileName: uploadedFile.name,
          mimeType: uploadedFile.type
        };
      } catch (err: any) {
        setParseError(`Falha ao ler arquivo físico: ${err.message}`);
        setIsParsing(false);
        return;
      }
    }

    try {
      const response = await fetch("/api/parse-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Erro na conversão dos dados.");
      }

      if (result.success && result.data && result.data.length > 0) {
        saveSchedule(result.data);
        triggerNotification("success", `Fantástico! Extraímos ${result.count} aulas com sucesso e atualizamos seu quadro de horários!`);
        
        // Try to identify a likely teacher from the parsed schedule to set as active automatically
        const parsedTeachers = Array.from(new Set(result.data.map((s: any) => s.professor))).filter(Boolean) as string[];
        if (parsedTeachers.length > 0) {
          // If there's a name similar to Miquéias or let's select the first teacher
          const foundMiqueias = parsedTeachers.find(t => t.toLowerCase().includes("miq"));
          const autoSelect = foundMiqueias || parsedTeachers[0];
          setTeacherInput(autoSelect);
          setSelectedTeacher(autoSelect);
        }
        
        setPastedText("");
        setUploadedFile(null);
        setShowHelperModal(false);
      } else {
        throw new Error("Não foi possível encontrar agendas de aulas reconhecíveis.");
      }
    } catch (err: any) {
      setParseError(err.message || "Falha ao conectar com o servidor.");
      triggerNotification("error", err.message || "Erro de servidor ao processar o arquivo.");
    } finally {
      setIsParsing(false);
    }
  };

  // Helper file drophandler
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setUploadedFile(file);
      triggerNotification("success", `Arquivo selecionado: ${file.name}`);
    }
  };

  // Retrieve today's timeline for the selected teacher
  const getTeacherTodayClasses = () => {
    return schedule
      .filter(s => s.diaSemana === dayName && matchTeacherName(selectedTeacher, s.professor))
      .sort((a, b) => timeToMinutes(a.inicio) - timeToMinutes(b.inicio));
  };

  const todayClasses = getTeacherTodayClasses();

  if (!user && !isGuest) {
    return (
      <LoginScreen 
        onSuccess={(u) => { 
          setUser(u); 
          setIsGuest(false); 
        }} 
        onContinueAsGuest={() => setIsGuest(true)} 
      />
    );
  }

  return (
    <div id="container_main" className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col md:flex-row antialiased">
      {/* Alert Banners */}
      {showFeedbackAlert && (
        <div 
          id="alert_feedback" 
          className={`fixed top-4 right-4 z-50 p-4 rounded-xl shadow-lg border flex items-center gap-3 transition-all duration-300 transform scale-100 ${
            showFeedbackAlert.type === 'success' 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {showFeedbackAlert.type === 'success' ? (
            <CheckCircle className="h-5 w-5 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 text-rose-600 flex-shrink-0" />
          )}
          <span className="text-sm font-medium">{showFeedbackAlert.text}</span>
        </div>
      )}

      {/* Sidebar Navigation - Sleek Interface */}
      <aside className="w-full md:w-20 flex md:flex-col items-center py-4 md:py-8 bg-slate-900 text-white shrink-0 justify-between md:justify-start gap-4 md:gap-0 px-6 md:px-0 border-b md:border-b-0 md:border-r border-slate-800">
        <div className="md:mb-12 flex items-center gap-3 md:block">
          <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center font-bold text-xl shadow-lg shadow-blue-500/20">
            {selectedTeacher.charAt(0).toUpperCase() || 'M'}
          </div>
          <div className="md:hidden">
            <span className="text-sm font-bold text-white leading-tight">Horário Prático</span>
            <p className="text-[10px] text-slate-400 font-mono">Colégio Adventista</p>
          </div>
        </div>
        
        <nav className="flex md:flex-col gap-4 md:gap-8">
          <button 
            onClick={() => setViewMode('iterative')}
            title="Acompanhamento (Agora & Próxima)"
            className={`p-3 rounded-xl transition-all ${
              viewMode === 'iterative' 
                ? 'bg-slate-800 text-blue-400 shadow-inner' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Clock className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setViewMode('daily')}
            title="Roteiro do Dia"
            className={`p-3 rounded-xl transition-all ${
              viewMode === 'daily' 
                ? 'bg-slate-800 text-blue-400 shadow-inner' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <BookOpen className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setViewMode('weekly')}
            title="Grade Semanal Completa"
            className={`p-3 rounded-xl transition-all ${
              viewMode === 'weekly' 
                ? 'bg-slate-800 text-blue-400 shadow-inner' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <CalendarDays className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setViewMode('manual')}
            title="Editar Horários Manualmente"
            className={`p-3 rounded-xl transition-all ${
              viewMode === 'manual' 
                ? 'bg-slate-800 text-blue-400 shadow-inner' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Sliders className="w-6 h-6" />
          </button>
          
          <button 
            onClick={() => setViewMode('conflicts')}
            title="Análise de Choques"
            className={`p-3 rounded-xl transition-all relative ${
              viewMode === 'conflicts' 
                ? 'bg-slate-800 text-amber-400 shadow-inner' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <AlertCircle className="w-6 h-6" />
            {detectAllConflicts(schedule).length > 0 && (
              <span className="absolute top-2 right-2 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
              </span>
            )}
          </button>

          <button 
            onClick={() => setViewMode('janelas')}
            title="Cálculo de Janelas"
            className={`p-3 rounded-xl transition-all ${
              viewMode === 'janelas' 
                ? 'bg-slate-800 text-blue-400 shadow-inner' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Calculator className="w-6 h-6" />
          </button>
        </nav>
        
        <div className="md:mt-auto hidden md:block">
          <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
            <span className="text-xs font-semibold text-slate-300">
              {selectedTeacher.slice(0, 2).toUpperCase() || 'PF'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main content wrapper beside sidebar */}
      <div className="flex-1 flex flex-col min-w-0 max-h-screen overflow-y-auto">
        
        {/* Primary Header Navbar styled as a sleek dashboard greeting */}
        <header id="app_navbar" className="bg-white border-b border-slate-200 px-6 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sticky top-0 z-30 shadow-xs">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-tight">
              Olá, Prof. {userProfile?.name || selectedTeacher}
            </h1>
            <p className="text-sm font-medium text-slate-500 mt-0.5">
              {dayName}-feira • {timeStr} {isSimulated ? '(Simulado)' : ''} • Colégio Adventista de Itabuna
            </p>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* Account auth status badge with Dropdown Trigger */}
            <div className="relative">
              {!user ? (
                <button
                  type="button"
                  onClick={() => setIsGuest(false)}
                  className="flex items-center gap-2 border border-slate-200 pl-2 pr-4 py-1.5 rounded-full bg-slate-50 hover:bg-slate-100/50 text-xs font-semibold text-slate-700 transition cursor-pointer"
                >
                  <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center font-bold text-[10px]">
                    G
                  </div>
                  <span className="font-sans text-slate-600">Modo Convidado</span>
                  <div className="w-px h-4 bg-slate-200"></div>
                  <span className="text-violet-600 hover:text-violet-800 font-bold font-sans">
                    Entrar
                  </span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                    className="flex items-center gap-2 border border-slate-200 pl-2 pr-3.5 py-1.5 rounded-full bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 hover:border-slate-300 transition duration-150 cursor-pointer shadow-3xs"
                  >
                    <div className="w-6 h-6 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white flex items-center justify-center font-bold text-[10px] shadow-sm shrink-0">
                      {userProfile?.name 
                        ? userProfile.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()
                        : user.email?.slice(0, 2).toUpperCase() || 'US'}
                    </div>
                    <span className="max-w-[120px] truncate font-sans text-slate-700 font-bold text-left">
                      {userProfile?.name || user.email || 'Usuário'}
                    </span>
                    <svg className="h-3 w-3 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {showProfileDropdown && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setShowProfileDropdown(false)}></div>
                      
                      <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-150 p-4.5 z-50 space-y-3.5">
                        <div className="space-y-1">
                          <div className="text-[10px] font-bold text-violet-600 uppercase tracking-wider">Sua Conta</div>
                          <div className="text-sm font-black text-slate-900 truncate">{userProfile?.name || 'Inexistente'}</div>
                          <div className="text-xs text-slate-500 truncate">{user.email}</div>
                          {userProfile?.sector && (
                            <div className="text-[10px] bg-slate-100 text-slate-600 font-black px-2 py-0.5 rounded-md inline-block mt-1">
                              {userProfile.sector}
                            </div>
                          )}
                        </div>
                        
                        {userProfile?.info && (
                          <p className="text-[11px] text-slate-400 leading-normal border-t pt-2 border-slate-100 italic">
                            "{userProfile.info}"
                          </p>
                        )}

                        <div className="border-t border-slate-100 pt-2.5 flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setShowProfileModal(true);
                              setShowProfileDropdown(false);
                            }}
                            className="w-full text-left text-xs text-slate-700 hover:text-violet-700 font-bold py-2 px-2.5 hover:bg-violet-50 rounded-lg transition"
                          >
                            ✏️ Atualizar Perfil / Nome
                          </button>
                          
                          <button
                            type="button"
                            onClick={async () => {
                              await signOut(auth);
                              setUser(null);
                              setIsGuest(false);
                              setShowProfileDropdown(false);
                              triggerNotification("success", "Desconectado com sucesso!");
                            }}
                            className="w-full text-left text-xs text-rose-600 hover:text-rose-800 font-bold py-2 px-2.5 hover:bg-rose-50 rounded-lg transition border-t border-slate-50"
                          >
                            🚪 Sair do Sistema
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>

            {/* Real or Simulated Clock Status badge */}
            <div 
              id="clock_badge" 
              className={`hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-medium font-mono ${
                isSimulated 
                  ? 'bg-amber-50 border-amber-200 text-amber-800 animate-pulse' 
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{dayName}, {timeStr} {isSimulated ? '(Simulado)' : ''}</span>
            </div>

            <button 
              id="btn_view_weekly"
              onClick={() => {
                setViewMode(viewMode === 'weekly' ? 'iterative' : 'weekly');
              }}
              className="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-semibold shadow-xs hover:bg-slate-50 transition-all text-xs"
            >
              {viewMode === 'weekly' ? "Acompanhamento Diário" : "Visualizar Semana"}
            </button>
            <button 
              id="btn_open_import"
              onClick={() => setShowHelperModal(true)}
              className="bg-blue-600 text-white hover:bg-blue-700 text-xs font-semibold px-5 py-2.5 rounded-xl flex items-center justify-center gap-2 transition shadow-md shadow-blue-500/10"
            >
              <UploadCloud className="h-4 w-4" />
              Importar Horários
            </button>
          </div>
        </header>

        {/* Main Work Area */}
        <main className="flex-1 p-6 sm:p-8 lg:p-10 flex flex-col gap-8">
        
        {/* Top Control Panel Grid */}
        <section id="panel_controls" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Teacher Selector Card (Col 7) */}
          <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 flex flex-col justify-between gap-5 shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-slate-800 flex items-center gap-2" htmlFor="teacher_field">
                  <User className="h-4 w-4 text-blue-500" />
                  Professor Ativo:
                </label>
                <span className="text-xs text-slate-400 font-semibold">{suggestedTeachers.length} cadastrados</span>
              </div>

              {/* Input Form with fast suggestions */}
              <form 
                onSubmit={(e) => { e.preventDefault(); setSelectedTeacher(teacherInput); }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                    <Search className="h-4 w-4" />
                  </span>
                  <input
                    id="teacher_field"
                    type="text"
                    value={teacherInput}
                    onChange={(e) => setTeacherInput(e.target.value)}
                    placeholder="Digite o nome do professor para filtrar..."
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium transition"
                  />
                  {teacherInput !== selectedTeacher && (
                    <button 
                      type="submit"
                      className="absolute right-2 top-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                    >
                      Aplicar
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Suggested teachers pill buttons */}
            <div>
              <p className="text-xs text-slate-400 font-semibold mb-2">Sugestões rápidas para testar:</p>
              <div className="flex flex-wrap gap-2" id="teacher_pills">
                {["Miquéias", "Rosália", "Valéria", "Leandro", "Vagner"].map((t) => (
                  <button
                    key={t}
                    onClick={() => {
                      setTeacherInput(t);
                      setSelectedTeacher(t);
                    }}
                    className={`text-xs px-3 py-1.5 rounded-lg transition font-medium border ${
                      matchTeacherName(selectedTeacher, t)
                        ? "bg-blue-50 text-blue-700 border-blue-200 font-semibold"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {t === "Miquéias" ? "Miquéias (Você)" : t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Time & Simulator Setting Card (Col 5) */}
          <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 flex flex-col justify-between gap-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                <Sliders className="h-4 w-4 text-amber-500" />
                Simulador de Horário
              </h3>
              
              {/* Simulator Switch */}
              <button
                id="btn_switch_sim"
                onClick={() => setIsSimulated(!isSimulated)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors border ${
                  isSimulated
                    ? "bg-amber-100 border-amber-300 text-amber-800"
                    : "bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {isSimulated ? "Desativar" : "Simular Horário"}
              </button>
            </div>

            {isSimulated ? (
              <div className="space-y-3" id="sim_controls">
                {/* Select Day and Input Time Container */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-500 font-semibold block mb-1">Dia da Semana:</label>
                    <select
                      value={simulatedDay}
                      onChange={(e) => setSimulatedDay(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-amber-500"
                    >
                      <option value="Segunda">Segunda-feira</option>
                      <option value="Terça">Terça-feira</option>
                      <option value="Quarta">Quarta-feira</option>
                      <option value="Quinta">Quinta-feira</option>
                      <option value="Sexta">Sexta-feira</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-slate-500 font-semibold block mb-1">Hora:</label>
                    <input
                      type="time"
                      value={simulatedTime}
                      onChange={(e) => setSimulatedTime(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>

                {/* Quick Shift buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const minutes = timeToMinutes(simulatedTime);
                      setSimulatedTime(minutesToTime(Math.max(0, minutes - 45)));
                    }}
                    className="flex-1 bg-slate-50 hover:bg-slate-100 text-[11px] text-slate-600 py-1 border border-slate-200 rounded font-medium transition"
                  >
                    -45 min
                  </button>
                  <button
                    onClick={() => {
                      const minutes = timeToMinutes(simulatedTime);
                      setSimulatedTime(minutesToTime(Math.max(0, minutes - 15)));
                    }}
                    className="flex-1 bg-slate-50 hover:bg-slate-100 text-[11px] text-slate-600 py-1 border border-slate-200 rounded font-medium transition"
                  >
                    -15 min
                  </button>
                  <button
                    onClick={() => {
                      const minutes = timeToMinutes(simulatedTime);
                      setSimulatedTime(minutesToTime(Math.min(1439, minutes + 15)));
                    }}
                    className="flex-1 bg-slate-50 hover:bg-slate-100 text-[11px] text-slate-600 py-1 border border-slate-200 rounded font-medium transition"
                  >
                    +15 min
                  </button>
                  <button
                    onClick={() => {
                      const minutes = timeToMinutes(simulatedTime);
                      setSimulatedTime(minutesToTime(Math.min(1439, minutes + 45)));
                    }}
                    className="flex-1 bg-slate-50 hover:bg-slate-100 text-[11px] text-slate-600 py-1 border border-slate-200 rounded font-medium transition"
                  >
                    +45 min
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-slate-500 text-xs flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-dashed border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span>Utilizando relógio real da estação.</span>
                </div>
                <button
                  onClick={() => setIsSimulated(true)}
                  className="bg-white hover:bg-slate-50 text-slate-705 border border-slate-200 text-[11px] px-2 py-1 rounded font-semibold transition"
                >
                  Sintonizar Simulação
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Display Presentation Mode Tabs Menu */}
        <nav id="nav_modes" className="flex border-b border-slate-200 overflow-x-auto gap-2">
          <button
            onClick={() => setViewMode('iterative')}
            className={`py-3 px-5 text-sm font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition ${
              viewMode === 'iterative'
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>Painel de Acompanhamento (Agora & Próxima)</span>
          </button>
          <button
            onClick={() => setViewMode('daily')}
            className={`py-3 px-5 text-sm font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition ${
              viewMode === 'daily'
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Roteiro do Dia ({dayName})</span>
          </button>
          <button
            onClick={() => setViewMode('weekly')}
            className={`py-3 px-5 text-sm font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition ${
              viewMode === 'weekly'
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            <span>Grade Semanal Completa</span>
          </button>
          <button
            onClick={() => setViewMode('manual')}
            className={`py-3 px-5 text-sm font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition ${
              viewMode === 'manual'
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Sliders className="h-4 w-4" />
            <span>Definir Horários Manualmente</span>
          </button>
          <button
            onClick={() => setViewMode('conflicts')}
            className={`py-3 px-5 text-sm font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition ${
              viewMode === 'conflicts'
                ? "border-amber-600 text-amber-700 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <AlertCircle className="h-4 w-4 text-amber-500" />
            <span>Análise de Choques</span>
            {detectAllConflicts(schedule).length > 0 && (
              <span className="bg-rose-100 text-rose-800 text-[10px] uppercase font-black px-1.5 py-0.5 rounded-full ml-1">
                {detectAllConflicts(schedule).length}
              </span>
            )}
          </button>
          <button
            onClick={() => setViewMode('janelas')}
            className={`py-3 px-5 text-sm font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition ${
              viewMode === 'janelas'
                ? "border-blue-600 text-blue-700 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Calculator className="h-4 w-4 text-blue-500" />
            <span>Cálculo de Janelas</span>
          </button>
        </nav>

        {/* Content Panel Area */}
        <section id="content_deck" className="space-y-6">
          
          {viewMode === 'iterative' && (
            <div id="deck_iterative" className="grid grid-cols-1 md:grid-cols-2 gap-8">
              
              {/* CURRENT ACTIVE LECTURE */}
              <div 
                id="panel_class_current" 
                className={`p-8 rounded-2xl border transition-all duration-300 relative overflow-hidden ${
                  currentSession 
                    ? (currentSession.isGoogleEvent 
                        ? "bg-emerald-50/40 border-emerald-250 ring-4 ring-emerald-500/5 shadow-sm" 
                        : "bg-white border-blue-150 ring-4 ring-blue-500/5 shadow-sm")
                    : intervaloInfo 
                      ? "bg-amber-50/50 border-amber-200" 
                      : "bg-slate-100/50 border-slate-200/60 text-slate-500"
                }`}
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/60 rounded-full -mr-16 -mt-16 z-0 pointer-events-none"></div>

                <div className="z-10 relative flex flex-col h-full justify-between min-h-60">
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <span className={`text-[10px] uppercase tracking-widest font-bold px-3 py-1 rounded-full ${
                        currentSession 
                          ? (currentSession.isGoogleEvent ? "bg-emerald-100 text-emerald-800 animate-pulse" : "bg-blue-100 text-blue-700 animate-pulse")
                          : intervaloInfo 
                            ? "bg-amber-100 text-amber-800" 
                            : "bg-slate-200 text-slate-600"
                      }`}>
                        {currentSession ? (currentSession.isGoogleEvent ? "Agenda do Google Ocorrendo" : "Aula Ocorrendo Agora") : intervaloInfo ? "Intervalo Escolar" : "Sem Aula no Momento"}
                      </span>
                      
                      {currentSession && (
                        <span className={`text-xs font-mono font-medium ${currentSession.isGoogleEvent ? "text-emerald-600" : "text-blue-600"}`}>
                          {currentSession.horario}
                        </span>
                      )}
                    </div>

                    {currentSession ? (
                      <div className="space-y-6" id="session_current_active">
                        <div>
                          {currentSession.isGoogleEvent ? (
                            <a 
                              href={currentSession.googleLink} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-4xl font-extrabold tracking-tight text-emerald-800 hover:text-emerald-950 hover:underline flex items-center gap-2"
                            >
                              <span>📅 {currentSession.materia}</span>
                              <ExternalLink className="h-6 w-6 text-emerald-600 shrink-0" />
                            </a>
                          ) : (
                            <h2 className="text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
                              {currentSession.materia}
                            </h2>
                          )}
                          <div className="flex items-center gap-4 mt-3 text-slate-600">
                            <span className="flex items-center gap-1.5 text-sm font-semibold bg-slate-100 text-slate-700 px-3 py-1 rounded-lg">
                              Turma: {currentSession.isGoogleEvent ? "Google" : currentSession.turma}
                            </span>
                            <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-705 bg-blue-50 border border-blue-100 px-3 py-1 rounded-lg">
                              <MapPin className="h-4 w-4 text-blue-500" />
                              {currentSession.sala}
                            </span>
                            <span className="flex items-center gap-1.5 text-sm font-bold text-amber-800 bg-amber-50 border border-amber-100 px-3 py-1 rounded-lg">
                              {currentSession.instituicao || "Adventista"}
                            </span>
                          </div>
                        </div>

                        {/* Progress tracking bar */}
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs font-semibold text-slate-500">
                            <span>Horário: {currentSession.inicio} às {currentSession.fim}</span>
                            <span className="text-blue-600 font-mono">{getRemainingMinutesLabel()}</span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-blue-600 transition-all duration-1000 ease-out"
                              style={{ width: `${Math.max(3, getProgressPercentage())}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    ) : intervaloInfo ? (
                      <div className="py-12 flex flex-col items-center justify-center text-center gap-4">
                        <Clock className="h-14 w-14 text-amber-500 animate-bounce" />
                        <div>
                          <h4 className="text-xl font-bold text-slate-800">{intervaloInfo.label}</h4>
                          <p className="text-xs text-slate-500 mt-1">Tempo livre para descanso dos professores e alunos.</p>
                          <p className="text-sm font-mono mt-3 font-semibold text-amber-700">Término previsto: {intervaloInfo.fim}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="py-20 flex flex-col items-center justify-center text-center gap-4">
                        <Clock className="h-12 w-12 text-slate-300" />
                        <div>
                          <h4 className="text-md font-bold text-slate-600">Nenhuma aula ocorrendo agora</h4>
                          <p className="text-xs text-slate-400 mt-1 max-w-[280px]">Fora de horário de aula ou no intervalo para o professor {selectedTeacher}.</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* NEXT UPCOMING LECTURE */}
              <div 
                id="panel_class_next" 
                className={`p-8 rounded-3xl border transition-all shadow-xl ${
                  nextSession 
                    ? (nextSession.isGoogleEvent 
                        ? "bg-slate-900 border-emerald-850 text-white"
                        : "bg-slate-900 border-slate-800 text-white")
                    : "bg-slate-100/50 border-slate-200/60 text-slate-500"
                }`}
              >
                <div className="flex flex-col h-full justify-between min-h-60">
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <span className={`text-[10px] uppercase tracking-widest font-bold px-3 py-1 rounded-full ${
                        nextSession 
                          ? (nextSession.isGoogleEvent ? "bg-emerald-950 text-emerald-300" : "bg-slate-800 text-slate-300")
                          : "bg-slate-200 text-slate-600"
                      }`}>
                        {nextSession ? (nextSession.isGoogleEvent ? "Próxima (Google)" : "Próxima Aula") : "Próxima Aula"}
                      </span>
                      
                      {nextSession && (
                        <span className="text-xs font-mono font-medium text-slate-400 bg-slate-800 px-2 py-1 rounded">
                          {nextSession.diaSemana === dayName ? "Hoje" : nextSession.diaSemana} • {nextSession.horario}
                        </span>
                      )}
                    </div>

                    {nextSession ? (
                      <div className="space-y-6" id="session_next_upcoming">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            {nextSession.isGoogleEvent ? (
                              <a 
                                href={nextSession.googleLink} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="text-4xl font-extrabold tracking-tight text-emerald-400 hover:text-emerald-300 hover:underline flex items-center gap-2"
                              >
                                <span>📅 {nextSession.materia}</span>
                                <ExternalLink className="h-6 w-6 text-emerald-400 shrink-0" />
                              </a>
                            ) : (
                              <h2 className="text-4xl font-extrabold tracking-tight text-white leading-tight">
                                {nextSession.materia}
                              </h2>
                            )}
                            <div className="flex items-center gap-4 mt-3 text-slate-400">
                              <span className="flex items-center gap-1.5 text-sm font-semibold bg-slate-800 text-slate-200 px-3 py-1 rounded-lg">
                                Turma: {nextSession.isGoogleEvent ? "Google" : nextSession.turma}
                              </span>
                              <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-200 bg-slate-800 border border-slate-700 px-3 py-1 rounded-lg">
                                <MapPin className="h-4 w-4 text-blue-400" />
                                {nextSession.sala}
                              </span>
                              <span className="flex items-center gap-1.5 text-sm font-bold text-amber-200 bg-slate-800 border border-slate-700 px-3 py-1 rounded-lg">
                                {nextSession.instituicao || "Adventista"}
                              </span>
                            </div>
                          </div>
                          
                          {/* Interactive prompt pointer */}
                          <div className="bg-slate-800 text-blue-400 p-3 rounded-2xl border border-slate-700 hidden sm:block">
                            <ChevronRight className="h-6 w-6 animate-pulse" />
                          </div>
                        </div>

                        <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                          <div className="text-xs text-slate-400 font-semibold">
                            <span>Horário marcado: {nextSession.inicio} às {nextSession.fim} ({nextSession.turno})</span>
                          </div>
                          <span className="text-[11px] font-bold uppercase text-blue-400 bg-slate-800 px-2.5 py-1 rounded-md">
                            Sala pronta
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="py-20 flex flex-col items-center justify-center text-center gap-4">
                        <CheckCircle className="h-12 w-12 text-emerald-300" />
                        <div>
                          <h4 className="text-md font-bold text-slate-450">Todas as aulas foram concluídas!</h4>
                          <p className="text-xs text-slate-500 mt-1 max-w-[280px]">Não há mais aulas programadas para o professor {selectedTeacher} no sistema.</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* 2. DAILY AGENDA TIMELINE */}
          {viewMode === 'daily' && (
            <div id="deck_daily" className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-lg font-bold text-slate-950 flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-blue-600" />
                    Roteiro para {dayName}-feira
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">Visão do cronograma diário individual para o professor {selectedTeacher}</p>
                </div>
                
                <span className="bg-blue-50 text-blue-700 text-xs font-semibold px-3 py-1.5 rounded-lg font-mono border border-blue-105">
                  {todayClasses.length} {todayClasses.length === 1 ? 'Aula prevista' : 'Aulas previstas'}
                </span>
              </div>

              {todayClasses.length > 0 ? (
                <div className="relative border-l-2 border-slate-100 ml-4 sm:ml-6 pl-6 sm:pl-8 space-y-6">
                  {todayClasses.map((cl, idx) => {
                    const isBefore = timeToMinutes(timeStr) >= timeToMinutes(cl.fim);
                    const isCurrent = timeToMinutes(timeStr) >= timeToMinutes(cl.inicio) && timeToMinutes(timeStr) < timeToMinutes(cl.fim);
                    
                    return (
                      <div 
                        key={cl.id} 
                        id={`timeline_item_${idx}`}
                        className={`relative p-5 rounded-2xl border transition-all duration-300 transform ${
                          isCurrent 
                            ? (cl.isGoogleEvent ? "bg-emerald-50/75 border-emerald-300 ring-2 ring-emerald-500/20 scale-102" : "bg-blue-50/75 border-blue-300 ring-2 ring-blue-500/20 scale-102")
                            : isBefore 
                              ? (cl.isGoogleEvent ? "bg-emerald-50/40 border-emerald-200/55 opacity-60 hover:opacity-90" : "bg-slate-50 border-slate-200/60 opacity-60 hover:opacity-90")
                              : (cl.isGoogleEvent ? "bg-emerald-50/20 border-emerald-200 hover:border-emerald-300" : "bg-white border-slate-200 hover:border-slate-300")
                        }`}
                      >
                        {/* Bullet indicators */}
                        {isCurrent ? (
                          <div className={`absolute -left-12 top-11 ring-4 rounded-full h-5.5 w-5.5 flex items-center justify-center animate-ping ${
                            cl.isGoogleEvent ? "bg-emerald-600 ring-emerald-200" : "bg-blue-600 ring-blue-200"
                          }`}>
                            <span className="bg-white rounded-full h-1.5 w-1.5"></span>
                          </div>
                        ) : isBefore ? (
                          <div className={`absolute -left-11 top-10 rounded-full h-3.5 w-3.5 border-4 border-white ${
                            cl.isGoogleEvent ? "bg-emerald-300" : "bg-slate-300"
                          }`}></div>
                        ) : (
                          <div className={`absolute -left-11 top-10 rounded-full h-3.5 w-3.5 border-4 border-white ring-2 ${
                            cl.isGoogleEvent ? "bg-emerald-150 ring-emerald-200" : "bg-slate-100 ring-slate-200"
                          }`}></div>
                        )}

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className="text-xs font-bold font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                {cl.horario}
                              </span>
                              {cl.isGoogleEvent && (
                                <span className="bg-emerald-100 text-emerald-850 text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded flex items-center gap-1">
                                  Google Agenda
                                </span>
                              )}
                              {isCurrent && (
                                <span className="bg-blue-100 text-blue-850 text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded">
                                  Aula ocorrendo agora
                                </span>
                              )}
                              {isBefore && (
                                <span className="bg-slate-200 text-slate-600 text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded">
                                  Concluída
                                </span>
                              )}
                            </div>

                            {cl.isGoogleEvent ? (
                              <a 
                                href={cl.googleLink} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="text-lg font-bold text-emerald-800 hover:text-emerald-950 hover:underline flex items-center gap-1.5"
                              >
                                <span>📅 {cl.materia}</span>
                                <ExternalLink className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                              </a>
                            ) : (
                              <h4 className="text-lg font-bold text-slate-900">{cl.materia}</h4>
                            )}
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold bg-slate-100 border border-slate-200 text-slate-700 px-3 py-1 rounded-lg">
                              Turma: {cl.turma}
                            </span>
                            <span className="text-xs font-semibold bg-blue-50 border border-blue-100 text-blue-700 px-3 py-1 rounded-lg flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {cl.sala}
                            </span>
                            <span className="text-xs font-bold bg-amber-50 border border-amber-100 text-amber-800 px-3 py-1 rounded-lg">
                              {cl.instituicao || "Adventista"}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-20 flex flex-col items-center justify-center text-center gap-4">
                  <CalendarDays className="h-16 w-16 text-slate-300" />
                  <div>
                    <h4 className="text-md font-bold text-slate-600">Sem aulas no roteiro hoje</h4>
                    <p className="text-xs text-slate-400 mt-1 max-w-[325px]">O professor {selectedTeacher} não possui nenhuma aula programada nesta {dayName}-feira.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. WEEKLY GRID PLANNER */}
          {viewMode === 'weekly' && (
            <div id="deck_weekly" className="space-y-6">
              
              {/* Organized weekday block view */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                {["Segunda", "Terça", "Quarta", "Quinta", "Sexta"].map((dia) => {
                  const diaClasses = schedule
                    .filter(s => s.diaSemana === dia && matchTeacherName(selectedTeacher, s.professor))
                    .sort((a, b) => timeToMinutes(a.inicio) - timeToMinutes(b.inicio));

                  const isToday = dia === dayName;

                  return (
                    <div 
                      key={dia} 
                      id={`weekly_column_${dia}`}
                      className={`bg-white rounded-2xl border transition-all shadow-xs ${
                        isToday 
                          ? "border-blue-400 ring-2 ring-blue-500/10 shadow-sm" 
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {/* Weekday heading */}
                      <div className={`p-4 rounded-t-2xl border-b border-slate-100 flex items-center justify-between text-xs font-bold uppercase ${
                        isToday ? "bg-blue-50 text-blue-700" : "bg-slate-50 text-slate-600"
                      }`}>
                        <span>{dia}-feira</span>
                        <span className="font-mono text-[10px] bg-white border px-1.5 py-0.5 rounded-md text-slate-800">
                          {diaClasses.length} {diaClasses.length === 1 ? 'aula' : 'aulas'}
                        </span>
                      </div>

                      {/* Weekday item listing */}
                      <div className="p-3.5 space-y-3.5 min-h-[220px]">
                        {diaClasses.length > 0 ? (
                          diaClasses.map((cl) => {
                            const isCurrent = isToday && timeToMinutes(timeStr) >= timeToMinutes(cl.inicio) && timeToMinutes(timeStr) < timeToMinutes(cl.fim);
                            
                            return (
                              <div 
                                key={cl.id} 
                                className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 transition ${
                                  cl.isGoogleEvent
                                    ? (isCurrent 
                                        ? "bg-emerald-100/90 border-emerald-300 ring-1 ring-emerald-300 text-emerald-950" 
                                        : "bg-emerald-50 border-emerald-250 text-emerald-900 shadow-3xs hover:bg-emerald-100/30")
                                    : (isCurrent 
                                        ? "bg-blue-50 border-blue-200 ring-1 ring-blue-200" 
                                        : "bg-slate-50 border-slate-200")
                                }`}
                              >
                                <div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded font-bold font-mono text-slate-600">
                                      {cl.inicio}-{cl.fim}
                                    </span>
                                    <span className={`text-[10px] font-bold ${cl.isGoogleEvent ? "text-emerald-600" : "text-blue-600"}`}>
                                      {cl.isGoogleEvent ? "Agenda" : cl.turma}
                                    </span>
                                  </div>
                                  
                                  {cl.isGoogleEvent ? (
                                    <a 
                                      href={cl.googleLink} 
                                      target="_blank" 
                                      rel="noopener noreferrer" 
                                      className="text-sm font-bold text-emerald-800 hover:text-emerald-950 mt-2 truncate hover:underline flex items-center justify-between gap-1"
                                    >
                                      <span>{cl.materia}</span>
                                      <ExternalLink className="h-3.5 w-3.5 text-emerald-600 flex-shrink-0" />
                                    </a>
                                  ) : (
                                    <h5 className="text-sm font-bold text-slate-900 mt-2 truncate">{cl.materia}</h5>
                                  )}
                                </div>

                                <div className="text-[10px] text-slate-500 font-semibold border-t border-slate-100 pt-2 flex flex-col gap-1 bg-transparent">
                                  <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-1">
                                      <MapPin className="h-3 w-3 text-slate-400" />
                                      {cl.sala}
                                    </span>
                                    <span className="uppercase text-[9px] text-slate-400 font-bold">
                                      {cl.turno}
                                    </span>
                                  </div>
                                  <div className="text-[9px] text-amber-800 font-bold tracking-wide truncate bg-amber-50 hover:bg-amber-100 rounded px-1 mt-0.5 w-max max-w-full">
                                    {cl.instituicao || "Adventista"}
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="flex flex-col items-center justify-center text-center py-16 gap-1.5">
                            <CheckCircle className="h-8 w-8 text-slate-200" />
                            <span className="text-xs text-slate-500 font-medium">Dia livre</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Master reference schedule overview indicator */}
              <div className="bg-slate-100 p-4 rounded-xl border border-slate-200/60 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <span>Esta tabela foi gerada de forma síncrona a partir dos dados escolares padrão e das regras do Colégio Adventista de Itabuna.</span>
                <button
                  onClick={restoreDefaultSchedule}
                  className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 self-start sm:self-auto transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurar Horários Originais
                </button>
              </div>

            </div>
          )}

          {viewMode === 'manual' && (
            <div id="deck_manual" className="grid grid-cols-1 xl:grid-cols-12 gap-8">
              
              {/* Left Column: Form Card (Col 5) */}
              <div className="xl:col-span-5 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs h-fit xl:sticky xl:top-24">
                <div className="border-b pb-4 border-slate-100 mb-6">
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Sliders className="h-5 w-5 text-blue-600" />
                    {editingSessionId ? "Editar Aula Cadastrada" : "Definir Nova Aula"}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {editingSessionId 
                      ? "Modifique os campos abaixo para salvar as novas informações." 
                      : "Cadastre uma nova aula especificando o horário e local."}
                  </p>
                </div>

                <form onSubmit={handleSaveManualSession} className="space-y-4">
                  {/* Row: Nível & Série & Letra (Turma) */}
                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-3.5">
                    <span className="text-xs font-bold text-blue-800 block">Configuração Rígida da Turma</span>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 block mb-1">Nível *</label>
                        <select
                          required
                          value={manualNivel}
                          onChange={(e) => setManualNivel(e.target.value as 'Anos Iniciais' | 'Anos Finais' | 'Ensino Médio')}
                          className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500 transition"
                        >
                          <option value="Anos Iniciais">Anos Iniciais</option>
                          <option value="Anos Finais">Anos Finais</option>
                          <option value="Ensino Médio">Ensino Médio</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-600 block mb-1">Série *</label>
                        <select
                          required
                          value={manualSerie}
                          onChange={(e) => setManualSerie(e.target.value)}
                          className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500 transition"
                        >
                          {manualNivel === 'Anos Iniciais' && (
                            <>
                              <option value="1º">1º Ano</option>
                              <option value="2º">2º Ano</option>
                              <option value="3º">3º Ano</option>
                              <option value="4º">4º Ano</option>
                              <option value="5º">5º Ano</option>
                            </>
                          )}
                          {manualNivel === 'Anos Finais' && (
                            <>
                              <option value="6º">6º Ano</option>
                              <option value="7º">7º Ano</option>
                              <option value="8º">8º Ano</option>
                              <option value="9º">9º Ano</option>
                            </>
                          )}
                          {manualNivel === 'Ensino Médio' && (
                            <>
                              <option value="1º">1º Ano</option>
                              <option value="2º">2º Ano</option>
                              <option value="3º">3º Ano</option>
                            </>
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-600 block mb-1">Letra (A-Z) *</label>
                        <select
                          required
                          value={manualLetra}
                          onChange={(e) => setManualLetra(e.target.value)}
                          className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500 transition"
                        >
                          {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letra) => (
                            <option key={letra} value={letra}>{letra}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Row: Professor & Instituição */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Professor *</label>
                      <select
                        value={isNewProfessor ? "NEW" : selectedManualProfessor}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "NEW") {
                            setIsNewProfessor(true);
                            setNewProfessorName("");
                          } else {
                            setIsNewProfessor(false);
                            setSelectedManualProfessor(val);
                          }
                        }}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium transition"
                      >
                        {existingProfessors.map((prof) => (
                          <option key={prof} value={prof}>{prof}</option>
                        ))}
                        <option value="NEW" className="text-blue-600 font-bold">+ Cadastrar Novo Professor</option>
                      </select>

                      {isNewProfessor && (
                        <input 
                          type="text"
                          required
                          value={newProfessorName}
                          onChange={(e) => setNewProfessorName(e.target.value)}
                          placeholder="Nome do Novo Professor"
                          className="w-full px-3 py-1.5 mt-2 bg-white border-2 border-dashed border-blue-200 text-blue-900 placeholder-blue-300 rounded-xl text-xs focus:outline-none focus:border-blue-500 transition font-medium"
                        />
                      )}
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Instituição</label>
                      <select
                        value={isNewInstituicao ? "NEW" : selectedManualInstituicao}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "NEW") {
                            setIsNewInstituicao(true);
                            setNewInstituicaoName("");
                          } else {
                            setIsNewInstituicao(false);
                            setSelectedManualInstituicao(val);
                          }
                        }}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium transition"
                      >
                        {existingInstituicoes.map((inst) => (
                          <option key={inst} value={inst}>{inst}</option>
                        ))}
                        <option value="NEW" className="text-blue-600 font-bold">+ Cadastrar Nova Instituição</option>
                      </select>

                      {isNewInstituicao && (
                        <input
                          type="text"
                          required
                          value={newInstituicaoName}
                          onChange={(e) => setNewInstituicaoName(e.target.value)}
                          placeholder="Nome da Nova Instituição"
                          className="w-full px-3 py-1.5 mt-2 bg-white border-2 border-dashed border-blue-200 text-blue-900 placeholder-blue-300 rounded-xl text-xs focus:outline-none focus:border-blue-500 transition font-medium"
                        />
                      )}
                    </div>
                  </div>

                  {/* Row: Materia & Sala */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Matéria *</label>
                      <select
                        value={isNewMateria ? "NEW" : selectedManualMateria}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "NEW") {
                            setIsNewMateria(true);
                            setNewMateriaName("");
                          } else {
                            setIsNewMateria(false);
                            setSelectedManualMateria(val);
                          }
                        }}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium transition"
                      >
                        {existingMaterias.map((mat) => (
                          <option key={mat} value={mat}>{mat}</option>
                        ))}
                        <option value="NEW" className="text-blue-600 font-bold">+ Cadastrar Nova Matéria</option>
                      </select>

                      {isNewMateria && (
                        <input 
                          type="text"
                          required
                          value={newMateriaName}
                          onChange={(e) => setNewMateriaName(e.target.value)}
                          placeholder="Nome de Nova Matéria"
                          className="w-full px-3 py-1.5 mt-2 bg-white border-2 border-dashed border-blue-200 text-blue-900 placeholder-blue-300 rounded-xl text-xs focus:outline-none focus:border-blue-500 transition font-medium"
                        />
                      )}
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Sala *</label>
                      <select
                        value={isNewSala ? "NEW" : selectedManualSala}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "NEW") {
                            setIsNewSala(true);
                            setNewSalaName("");
                          } else {
                            setIsNewSala(false);
                            setSelectedManualSala(val);
                          }
                        }}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium transition"
                      >
                        {existingSalas.map((salaVal) => (
                          <option key={salaVal} value={salaVal}>{salaVal}</option>
                        ))}
                        <option value="NEW" className="text-blue-600 font-bold">+ Cadastrar Nova Sala</option>
                      </select>

                      {isNewSala && (
                        <input 
                          type="text"
                          required
                          value={newSalaName}
                          onChange={(e) => setNewSalaName(e.target.value)}
                          placeholder="Nome da Nova Sala"
                          className="w-full px-3 py-1.5 mt-2 bg-white border-2 border-dashed border-blue-200 text-blue-900 placeholder-blue-300 rounded-xl text-xs focus:outline-none focus:border-blue-500 transition font-medium"
                        />
                      )}
                    </div>
                  </div>

                  {/* Row: Turno & Dia */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Turno *</label>
                      <select 
                        value={manualTurno}
                        onChange={(e) => setManualTurno(e.target.value as 'Matutino' | 'Vespertino')}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium transition"
                      >
                        <option value="Matutino">Matutino</option>
                        <option value="Vespertino">Vespertino</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Dia da Semana *</label>
                      <select 
                        value={manualDia}
                        onChange={(e) => setManualDia(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium transition"
                      >
                        <option value="Segunda">Segunda</option>
                        <option value="Terça">Terça</option>
                        <option value="Quarta">Quarta</option>
                        <option value="Quinta">Quinta</option>
                        <option value="Sexta">Sexta</option>
                        <option value="Sábado">Sábado</option>
                        <option value="Domingo">Domingo</option>
                      </select>
                    </div>
                  </div>

                  {/* Row: Hour limits */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Horário de Início *</label>
                      <input 
                        type="time"
                        required
                        value={manualInicio}
                        onChange={(e) => setManualInicio(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono transition font-medium"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Horário de Término *</label>
                      <input 
                        type="time"
                        required
                        value={manualFim}
                        onChange={(e) => setManualFim(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono transition font-medium"
                      />
                    </div>
                  </div>

                  {/* Form Trigger Buttons */}
                  <div className="pt-4 flex gap-3 border-t border-slate-100">
                    {editingSessionId && (
                      <button
                        type="button"
                        onClick={resetManualForm}
                        className="flex-grow py-2.5 text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl transition"
                      >
                        Cancelar
                      </button>
                    )}
                    <button
                      type="submit"
                      className="flex-grow py-2.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md shadow-blue-500/10 flex items-center justify-center gap-2 transition"
                    >
                      <Check className="h-4 w-4" />
                      {editingSessionId ? "Salvar" : "Salvar Aula"}
                    </button>
                  </div>
                </form>
              </div>

              {/* Right Column: List Card (Col 7) */}
              <div className="xl:col-span-7 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-6">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4 border-slate-100">
                  <div>
                    <h3 className="text-lg font-bold text-slate-950 flex items-center gap-2">
                      <BookOpen className="h-5 w-5 text-blue-600" />
                      Grade Cadastrada ({schedule.length})
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">Gerencie os horários de todos os professores cadastrados</p>
                  </div>

                  {schedule.length > 0 && (
                    <button
                      onClick={clearWholeSchedule}
                      className="text-xs font-bold border border-rose-200 text-rose-700 hover:bg-rose-55 px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 self-start sm:self-auto"
                    >
                      <Trash2 className="h-4 w-4" />
                      Limpar Tudo
                    </button>
                  )}
                </div>

                {/* Filter / Search Bar */}
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                    <Search className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    value={manualSearchQuery}
                    onChange={(e) => setManualSearchQuery(e.target.value)}
                    placeholder="Filtrar por professor, matéria, turma, sala ou dia..."
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium transition"
                  />
                </div>

                {/* List Scroll Area */}
                <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                  {(() => {
                    const filteredManualSessions = schedule.filter(s => {
                      if (!manualSearchQuery.trim()) return true;
                      const q = manualSearchQuery.toLowerCase();
                      return (
                        s.professor.toLowerCase().includes(q) ||
                        s.materia.toLowerCase().includes(q) ||
                        s.turma.toLowerCase().includes(q) ||
                        s.sala.toLowerCase().includes(q) ||
                        s.diaSemana.toLowerCase().includes(q)
                      );
                    });

                    const dayOrder = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
                    const sortedManualSessions = [...filteredManualSessions].sort((a, b) => {
                      const dayDiff = dayOrder.indexOf(a.diaSemana) - dayOrder.indexOf(b.diaSemana);
                      if (dayDiff !== 0) return dayDiff;
                      return timeToMinutes(a.inicio) - timeToMinutes(b.inicio);
                    });

                    if (sortedManualSessions.length > 0) {
                      return sortedManualSessions.map((cl) => {
                        const isEditing = editingSessionId === cl.id;
                        return (
                          <div 
                            key={cl.id}
                            className={`p-4 rounded-xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition duration-200 ${
                              isEditing 
                                ? "bg-blue-50/70 border-blue-400 ring-2 ring-blue-500/10 animate-pulse" 
                                : "bg-slate-50 border-slate-200 hover:bg-slate-100/50"
                            }`}
                          >
                            <div className="space-y-1.5 min-w-0 flex-1">
                              {/* Day, Hour & Turn tags */}
                              <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 font-semibold font-mono">
                                <span className="bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-sans uppercase text-[10px] tracking-wider">
                                  {cl.diaSemana}-feira
                                </span>
                                <span>•</span>
                                <span>{cl.horario}</span>
                                <span>•</span>
                                <span className="text-[10px] text-slate-400 font-sans uppercase">
                                  {cl.turno}
                                </span>
                              </div>

                              {/* Class name / Subject and professor name info */}
                              <div>
                                <h4 className="text-base font-bold text-slate-900 truncate">
                                  {cl.materia} <span className="text-slate-400 font-medium text-sm">({cl.turma})</span>
                                </h4>
                                <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                                  <span className="text-blue-600 font-semibold">{cl.professor}</span>
                                  <span>|</span>
                                  <span className="flex items-center gap-1 text-slate-400">
                                    <MapPin className="h-3.5 w-3.5" />
                                    {cl.sala}
                                  </span>
                                  <span>|</span>
                                  <span className="text-amber-800 font-bold bg-amber-50 px-1.5 py-0.5 rounded text-[10px]">
                                    {cl.instituicao || "Adventista"}
                                  </span>
                                </p>
                              </div>
                            </div>

                            {/* Quick Modify actions */}
                            <div className="flex items-center gap-2 ml-auto shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditing(cl)}
                                disabled={isEditing}
                                className={`p-2 rounded-lg border transition ${
                                  isEditing 
                                    ? "bg-slate-100 text-slate-300 border-slate-150 cursor-not-allowed" 
                                    : "bg-white border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 shadow-sm"
                                }`}
                                title="Editar esta aula"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSession(cl.id)}
                                className="p-2 bg-white border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-300 rounded-lg shadow-sm transition"
                                title="Remover esta aula"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      });
                    } else {
                      return (
                        <div className="py-16 text-center flex flex-col items-center justify-center gap-3">
                          <BookOpen className="h-12 w-12 text-slate-300" />
                          <div>
                            <h4 className="text-sm font-bold text-slate-600">Nenhum horário correspondente</h4>
                            <p className="text-xs text-slate-400 mt-1 max-w-[280px]">Não há aulas cadastradas com este filtro de busca.</p>
                          </div>
                        </div>
                      );
                    }
                  })()}
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <span>Adicione horários de aula manualmente ou redefina o padrão de demonstração.</span>
                  <button
                    onClick={restoreDefaultSchedule}
                    className="bg-white hover:bg-slate-55 text-slate-700 border border-slate-200 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 self-start sm:self-auto transition"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restaurar Originais
                  </button>
                </div>

              </div>

            </div>
          )}

        </section>

      </main>

      {/* FOOTER */}
      <footer id="app_footer" className="bg-white border-t border-slate-200 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500 font-medium">
            © 2026 Colégio Adventista de Itabuna • Controle Escolar Integrado
          </p>
          <div className="flex items-center gap-1 border border-slate-200 px-3 py-1 rounded bg-slate-50">
            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
            <span className="text-[10px] text-slate-600 font-bold">ANALISADOR DETERMINÍSTICO DE ALTA PRECISÃO</span>
          </div>
        </div>
      </footer>

      </div>

      {/* IMPORT / UPDATE MODAL FOR WORD/PDF TABLES */}
      {showHelperModal && (
        <div id="modal_importer" className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 flex flex-col gap-6 max-h-[90vh] overflow-y-auto">
            
            {/* Modal Heading */}
            <div className="flex items-start justify-between border-b pb-4 border-slate-100">
              <div className="flex items-center gap-3">
                <div className="bg-violet-100 text-violet-700 p-2.5 rounded-xl">
                  <UploadCloud className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Importar Grade de Horários</h3>
                  <p className="text-xs text-slate-500">Insira sua nova tabela de horários geral de forma instantânea e determinística</p>
                </div>
              </div>
              
              <button 
                onClick={() => { setShowHelperModal(false); setParseError(null); }}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1 bg-slate-50 hover:bg-slate-100 rounded-lg transition"
              >
                ✕
              </button>
            </div>

            {isParsing ? (
              /* Parsing Animated Loading State */
              <div className="py-16 flex flex-col items-center text-center gap-5" id="parsing_loading animate-pulse">
                <div className="relative">
                  <div className="animate-spin rounded-full h-16 w-16 border-4 border-violet-200 border-t-violet-600"></div>
                  <Sparkles className="h-6 w-6 text-violet-500 absolute top-5 left-5 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-md font-bold text-slate-800">Processando grade de horários...</h4>
                  <p className="text-xs text-slate-500 mt-2 max-w-md">O analisador integrador está lendo e estruturando as colunas de cada turma de forma instantânea, organizando todas as disciplinas e professores.</p>
                </div>
                <div className="flex items-center gap-2 bg-violet-50 text-violet-700 text-xs font-semibold px-3 py-1.5 rounded-full border border-violet-100">
                  <span className="h-1.5 w-1.5 rounded-full bg-violet-600 animate-ping"></span>
                  Lendo documento escolar...
                </div>
              </div>
            ) : (
              /* Importer forms */
              <form onSubmit={handleParseDocument} className="space-y-5">
                
                {/* Format documentation and example loader */}
                <div className="bg-slate-50 p-4.5 rounded-2xl border border-slate-150 space-y-2.5">
                  <div className="flex justify-between items-center bg-white px-3 py-1.5 rounded-xl border border-slate-100 shadow-3xs">
                    <span className="text-xs font-bold text-violet-700 uppercase tracking-wide">Padrão do Aplicativo (JSON)</span>
                    <button
                      type="button"
                      onClick={() => setPastedText(`[
  {
    "materia": "Matemática",
    "diaSemana": "Terça",
    "turma": "2ºB",
    "nivel": "Ensino Médio",
    "serie": "2º",
    "letra": "B",
    "horario": "10:20-11:05",
    "professor": "Miqueias"
  },
  {
    "materia": "Física",
    "diaSemana": "Terça",
    "turma": "2ºB",
    "nivel": "Ensino Médio",
    "serie": "2º",
    "letra": "B",
    "horario": "11:05-11:50",
    "professor": "Valéria"
  }
]`)}
                      className="text-[11px] font-bold text-violet-600 hover:text-violet-800 bg-violet-50 hover:bg-violet-100 px-2.5 py-1 rounded transition flex items-center gap-1"
                    >
                      <Sparkles className="h-3 w-3" />
                      Carregar Exemplo
                    </button>
                  </div>
                  
                  <div className="text-[11px] text-slate-600 space-y-1">
                    <p className="font-semibold">Os seguintes campos são suportados para cada aula:</p>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-500 font-mono text-[10px]">
                      <li><strong className="text-slate-700">materia</strong> (ex: "Matemática", "Física")</li>
                      <li><strong className="text-slate-700">diaSemana</strong> (ex: "Segunda", "Terça", "Quarta", "Quinta", "Sexta")</li>
                      <li><strong className="text-slate-700">turma</strong> (ex: "1ºA", "2ºB", "3ºA")</li>
                      <li><strong className="text-slate-700 font-semibold text-xs border-r pr-1 border-slate-200">nivel</strong> (Opcional - ex: "Anos Iniciais", "Anos Finais", "Ensino Médio")</li>
                      <li><strong className="text-slate-700 font-semibold text-xs border-r pr-1 border-slate-200">serie</strong> (Opcional - ex: "1º", "6º", "3º")</li>
                      <li><strong className="text-slate-700 font-semibold text-xs border-r pr-1 border-slate-200">letra</strong> (Opcional - ex: "A", "B", "C")</li>
                      <li><strong className="text-slate-700">horario</strong> (ex: "10:20-11:05" ou "11:05-11:50")</li>
                      <li><strong className="text-slate-700">professor</strong> (ex: "Miqueias", "Valéria")</li>
                    </ul>
                  </div>
                </div>

                {/* Method 1: File drop zone */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">Método 1: Enviar Arquivo de Dados (.json ou .txt)</label>
                  <div className="border-2 border-dashed border-slate-200 hover:border-violet-400 rounded-2xl p-6 text-center transition cursor-pointer relative bg-slate-50">
                    <input 
                      type="file" 
                      accept=".json,.txt"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <UploadCloud className="h-10 w-10 text-slate-400 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-slate-800">Carregar arquivo de horários</p>
                    <p className="text-xs text-slate-400 mt-1">Selecione um arquivo de texto ou JSON contendo a estrutura de horários.</p>
                    
                    {uploadedFile && (
                      <div className="mt-4 bg-emerald-50 text-emerald-800 text-xs font-semibold px-3 py-2 rounded-xl flex items-center justify-center gap-2 border border-emerald-100">
                        <CheckCircle className="h-4 w-4 text-emerald-600" />
                        <span>Arquivo Pronto para Processamento: {uploadedFile.name} ({(uploadedFile.size / 1024).toFixed(1)} KB)</span>
                        <button 
                          type="button" 
                          onClick={(e) => { e.stopPropagation(); setUploadedFile(null); }}
                          className="text-rose-600 hover:text-rose-800 ml-2 text-xs uppercase font-bold"
                        >
                          Remover
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Separador */}
                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-slate-150"></div>
                  <span className="flex-shrink mx-4 text-slate-400 text-xs font-bold uppercase">Ou</span>
                  <div className="flex-grow border-t border-slate-150"></div>
                </div>

                {/* Method 2: Copied Textbox parser */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">Método 2: Escrever ou Colar Dados no Padrão</label>
                  <span className="text-[11px] text-slate-400 block">Insira ou edite os dados JSON da sua grade de horários no campo abaixo:</span>
                  <textarea
                    rows={6}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder='[
  {
    "materia": "Matemática",
    "diaSemana": "Terça",
    "turma": "2ºB",
    "horario": "10:20-11:05",
    "professor": "Miqueias"
  }
]'
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-slate-800 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
                  ></textarea>
                </div>

                {/* Separador */}
                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-slate-150"></div>
                  <span className="flex-shrink mx-4 text-slate-400 text-xs font-bold uppercase">Ou</span>
                  <div className="flex-grow border-t border-slate-150"></div>
                </div>

                {/* Method 3: Google Calendar Integration */}
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">Método 3: Sincronizar com o Google Agenda</label>
                  <p className="text-[11px] text-slate-400">
                    Importe automaticamente os eventos da sua conta Google ou de várias contas. Eles aparecerão em verde na grade com hyperlinks correspondentes para o calendário.
                  </p>

                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4.5 space-y-4">
                    <button
                      type="button"
                      onClick={handleImportGoogleCalendar}
                      className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition shadow-md shadow-emerald-500/10 cursor-pointer"
                    >
                      <svg viewBox="0 0 48 48" className="h-4 w-4 shrink-0 fill-current">
                        <path d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                      </svg>
                      {connectedCalendars.length > 0 ? "Conectar Outra Conta do Google Agenda" : "Conectar Conta do Google Agenda"}
                    </button>

                    {connectedCalendars.length > 0 && (
                      <div className="space-y-2.5 border-t border-slate-200 pt-3">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Contas Conectadas e Sincronizadas:</div>
                        <div className="flex flex-col gap-2">
                          {connectedCalendars.map((email) => (
                            <div key={email} className="flex justify-between items-center bg-white px-3 py-1.5 rounded-xl border border-slate-150 text-xs shadow-3xs">
                              <span className="font-semibold text-slate-700 truncate max-w-[200px]">{email}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveGoogleCalendarAccount(email)}
                                className="text-[10px] bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold px-2.5 py-1 rounded-lg transition"
                              >
                                Desconectar
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Error presentation block */}
                {parseError && (
                  <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-start gap-2.5">
                    <AlertCircle className="h-4 w-4 text-rose-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Ocorreu um problema:</span>
                      <p className="mt-1">{parseError}</p>
                    </div>
                  </div>
                )}

                {/* Form Action Controls buttons */}
                <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                  <button 
                    type="button" 
                    onClick={restoreDefaultSchedule}
                    className="bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold px-4.5 py-2.5 rounded-xl transition"
                  >
                    Restaurar Padrão
                  </button>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => { setShowHelperModal(false); setParseError(null); }}
                      className="bg-white hover:bg-slate-50 text-slate-500 text-xs font-semibold px-4.5 py-2.5 rounded-xl border border-slate-200 transition"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isParsing || (!pastedText.trim() && !uploadedFile)}
                      className={`text-xs font-bold px-5 py-2.5 rounded-xl shadow-xs transition flex items-center gap-2 ${
                        isParsing || (!pastedText.trim() && !uploadedFile)
                          ? "bg-slate-150 text-slate-400 cursor-not-allowed border"
                          : "bg-violet-600 text-white hover:bg-violet-700 hover:shadow-md"
                      }`}
                    >
                      <Sparkles className="h-4 w-4" />
                      Analisar e Importar tabela
                    </button>
                  </div>
                </div>

              </form>
            )}

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-[11px] text-slate-500">
              <span className="font-bold block mb-1">Dica de Sucesso:</span>
              <span>Ao colar a estrutura no formato recomendado, as regras de professores e turmas do Colégio Adventista de Itabuna serão atualizadas instantaneamente sem necessidade de análise por Inteligência Artificial.</span>
            </div>

          </div>
        </div>
      )}

      {viewMode === 'conflicts' && (
        <ConflictAnalysis 
          schedule={schedule}
          onSaveSchedule={saveSchedule}
          onRestoreOriginals={restoreDefaultSchedule}
        />
      )}

      {viewMode === 'janelas' && (
        <JanelaCalculator
          schedule={schedule}
          activeTeacher={selectedTeacher}
        />
      )}

      {user && (
        <UserProfileModal
          user={user}
          profile={userProfile}
          isOpen={showProfileModal}
          onClose={() => setShowProfileModal(false)}
          onSave={(updatedProfile) => {
            setUserProfile(updatedProfile);
            localStorage.setItem("user_profile_cache_" + user.uid, JSON.stringify(updatedProfile));
            setShowProfileModal(false);
            setIsFirstLogin(false);
            setSelectedTeacher(updatedProfile.name);
            setTeacherInput(updatedProfile.name);
            triggerNotification("success", "Perfil atualizado com sucesso!");
          }}
          isFirstTime={isFirstLogin}
          onLogout={async () => {
            await signOut(auth);
            setUser(null);
            setIsGuest(false);
            setShowProfileModal(false);
          }}
          onGoogleLinked={handleImportGoogleCalendar}
          onGoogleUnlinked={handleRemoveGoogleCalendarAccount}
        />
      )}
    </div>
  );
}
