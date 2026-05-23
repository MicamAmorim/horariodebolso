import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const pdf = require("pdf-parse");

dotenv.config();

// Initialize Gemini Client (optional backup / keeping rest equal)
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.log("GEMINI_API_KEY not defined. Deterministic local parser will be used 100% of the time, seamlessly offline.");
}

const app = express();
const PORT = 3000;

// Set high limits for document base64 payloads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Serve static assets out of public folder if any
app.use(express.static(path.join(process.cwd(), "public")));

// Helper lexical structures for precise non-AI matching and normalization
const knownTeachers = [
  "Isabela", "Vagner", "Leandro", "Valéria", "Valeria", "Rosália", "Rosalia", "Miquéias", "Miqueias", 
  "Simone", "Felipe Eduardo", "Felipe", "Flamarion", "Mariane", "Kally Diego", "Kally", "Alimiro", 
  "Felipe Lira", "Aidil", "Geral"
];

const knownSubjects = [
  "Redação", "História", "Biologia", "Física", "Português", "Matemática", "Projeto de Vida", 
  "Inglês", "Eletiva 2", "Eletiva 1", "Eletiva", "Aprofundamento História", "Aprofundamento Biologia", 
  "Aprofundamento Geografia", "Arte", "Educação Física", "Religião", "Filosofia", 
  "Investigação Matemática", "Debates Contemporâneos", "Aprofundamento Química", "Capela", 
  "Sociologia", "Aprofundamento Física", "Química"
];

const dayOrder = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

function cleanTurma(val: string): string {
  // Normalize strings like "1A", "1º A", "2°B" into standard "1ºA"
  const clean = val.replace(/[\sº°o°]/gi, "").toUpperCase();
  const match = clean.match(/^([123456789])([A-Z])$/i);
  if (match) {
    return `${match[1]}º${match[2]}`;
  }
  return val.trim();
}

function parseTurmaInServer(turmaStr: string, explicitNivel?: string, explicitSerie?: string, explicitLetra?: string): { nivel: 'Anos Iniciais' | 'Anos Finais' | 'Ensino Médio'; serie: string; letra: string } {
  const cleanNivel = explicitNivel?.trim();
  const validNivels = ["Anos Iniciais", "Anos Finais", "Ensino Médio"];
  const finalNivel = validNivels.includes(cleanNivel || "") ? (cleanNivel as 'Anos Iniciais' | 'Anos Finais' | 'Ensino Médio') : null;
  
  const finalSerie = explicitSerie?.trim();
  const finalLetra = explicitLetra?.trim()?.toUpperCase();

  const clean = turmaStr.replace(/\s+/g, "").toUpperCase();
  const match = clean.match(/^([1-9])([º°oOA-Z]?)?([A-Z])$/i);
  let parsedNivel: 'Anos Iniciais' | 'Anos Finais' | 'Ensino Médio' = "Ensino Médio";
  let parsedSerie = "1º";
  let parsedLetra = "A";

  if (match) {
    const num = parseInt(match[1]);
    const letra = match[3] || "A";
    parsedSerie = `${num}º`;
    parsedLetra = letra;
    if (num >= 1 && num <= 5) {
      parsedNivel = "Anos Iniciais";
    } else if (num >= 6 && num <= 9) {
      parsedNivel = "Anos Finais";
    } else {
      parsedNivel = "Ensino Médio";
    }
  }

  return {
    nivel: finalNivel || parsedNivel,
    serie: finalSerie || parsedSerie,
    letra: finalLetra || parsedLetra
  };
}

function normalizeMateria(materia: string): string {
  const lower = materia.trim().toLowerCase();
  if (lower.startsWith("mat")) return "Matemática";
  if (lower.startsWith("fis")) return "Física";
  if (lower.startsWith("his")) return "História";
  if (lower.startsWith("por")) return "Português";
  if (lower.startsWith("red")) return "Redação";
  if (lower.startsWith("bio")) return "Biologia";
  if (lower === "ed. fisica" || lower === "ed. física" || lower.startsWith("educ")) return "Educação Física";
  if (lower.startsWith("relig")) return "Religião";
  if (lower.startsWith("ing")) return "Inglês";
  if (lower.startsWith("art")) return "Arte";
  if (lower.startsWith("filo")) return "Filosofia";
  if (lower.startsWith("soci")) return "Sociologia";
  if (lower.startsWith("quim") || lower.startsWith("quím")) return "Química";
  if (lower.startsWith("cap")) return "Capela";
  if (lower.startsWith("aprof. his") || lower.startsWith("aprofundamento his")) return "Aprofundamento História";
  if (lower.startsWith("aprof. bio") || lower.startsWith("aprofundamento bio")) return "Aprofundamento Biologia";
  if (lower.startsWith("aprof. geo") || lower.startsWith("aprofundamento geo")) return "Aprofundamento Geografia";
  if (lower.startsWith("aprof. fis") || lower.startsWith("aprofundamento fis")) return "Aprofundamento Física";
  if (lower.startsWith("aprof. qui") || lower.startsWith("aprofundamento qui")) return "Aprofundamento Química";
  if (lower.startsWith("investig") || lower === "inv. mat") return "Investigação Matemática";
  if (lower.startsWith("debat")) return "Debates Contemporâneos";
  if (lower.startsWith("proj") || lower === "pv") return "Projeto de Vida";
  
  return materia.trim().charAt(0).toUpperCase() + materia.trim().slice(1);
}

function normalizeProfessor(prof: string): string {
  const lower = prof.trim().toLowerCase();
  if (lower === "miqueias") return "Miquéias";
  if (lower === "valeria") return "Valéria";
  if (lower === "rosalia") return "Rosália";
  return prof.trim().split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
}

function findDayInText(text: string): string | null {
  for (const day of dayOrder) {
    if (new RegExp("\\b" + day, "i").test(text)) {
      return day;
    }
  }
  return null;
}

function parseViaStringEvaluation(text: string): any[] {
  const sessions: any[] = [];
  // Use regex to locate elements between { and }
  const blockRegex = /\{([^}]+)\}/g;
  let match;
  while ((match = blockRegex.exec(text)) !== null) {
    const blockContent = match[1];
    
    // Split by comma
    const pairs = blockContent.split(/,/);
    const item: any = {};
    for (const pair of pairs) {
      const idx = pair.indexOf(":");
      if (idx !== -1) {
        let key = pair.substring(0, idx).replace(/['"{}]+/g, "").trim().toLowerCase();
        let val = pair.substring(idx + 1).replace(/['"{}]+/g, "").trim();
        if (key) {
          item[key] = val;
        }
      }
    }
    
    if (Object.keys(item).length > 0) {
      // Normalize accents
      const keysNormalized: { [key: string]: any } = {};
      for (const k of Object.keys(item)) {
        const normK = k.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
        keysNormalized[normK] = item[k];
      }

      const rawMateria = keysNormalized["materia"] || keysNormalized["disciplina"] || "";
      const rawDia = keysNormalized["dia"] || keysNormalized["diasemana"] || keysNormalized["dia_semana"] || "Segunda";
      const rawTurma = keysNormalized["turma"] || "";
      const rawProfessor = keysNormalized["professor"] || keysNormalized["prof"] || "A definir";
      const rawSala = keysNormalized["sala"] || "";
      const rawTurno = keysNormalized["turno"] || "";
      const rawInstituicao = keysNormalized["instituicao"] || keysNormalized["escola"] || "Adventista";
      
      const rawNivel = keysNormalized["nivel"] || "";
      const rawSerie = keysNormalized["serie"] || "";
      const rawLetra = keysNormalized["letra"] || keysNormalized["turma_letra"] || "";
      
      let inicio = "07:00";
      let fim = "07:45";
      const rawHorario = keysNormalized["horario"] || "";
      if (rawHorario) {
        const times = rawHorario.split(/[-–/]/);
        if (times.length === 2) {
          inicio = times[0].trim();
          fim = times[1].trim();
        }
      } else {
        inicio = keysNormalized["inicio"] || "07:00";
        fim = keysNormalized["fim"] || "07:45";
      }

      let turno = "Matutino";
      if (rawTurno) {
        const tLower = String(rawTurno).toLowerCase();
        if (tLower.includes("vespertino") || tLower.includes("tarde") || tLower.startsWith("v")) {
          turno = "Vespertino";
        }
      } else {
        const startHour = parseInt(inicio.split(":")[0]) || 7;
        if (startHour >= 12) {
          turno = "Vespertino";
        }
      }

      let dia = "Segunda";
      const dLower = String(rawDia).toLowerCase();
      if (dLower.includes("seg") || dLower.includes("2")) dia = "Segunda";
      else if (dLower.includes("ter") || dLower.includes("3")) dia = "Terça";
      else if (dLower.includes("qua") || dLower.includes("4")) dia = "Quarta";
      else if (dLower.includes("qui") || dLower.includes("5")) dia = "Quinta";
      else if (dLower.includes("sex") || dLower.includes("6")) dia = "Sexta";
      else if (dLower.includes("sab") || dLower.includes("7")) dia = "Sábado";
      else if (dLower.includes("dom") || dLower.includes("1")) dia = "Domingo";

      const finalTurma = cleanTurma(String(rawTurma));
      const finalMateria = normalizeMateria(String(rawMateria));
      const finalProfessor = normalizeProfessor(String(rawProfessor));

      const classProps = parseTurmaInServer(finalTurma, String(rawNivel), String(rawSerie), String(rawLetra));

      if (finalMateria && finalTurma) {
        sessions.push({
          id: `session_import_${dia}_${inicio.replace(":", "")}_${finalTurma}_${Math.random().toString(36).substring(2, 6)}`,
          diaSemana: dia,
          horario: `${inicio} – ${fim}`,
          inicio,
          fim,
          turma: finalTurma,
          nivel: classProps.nivel,
          serie: classProps.serie,
          letra: classProps.letra,
          materia: finalMateria,
          professor: finalProfessor,
          sala: rawSala ? String(rawSala).trim() : `Sala ${finalTurma}`,
          turno,
          instituicao: String(rawInstituicao).trim()
        });
      }
    }
  }
  return sessions;
}

function formatParsedObjectsList(rawItems: any): any[] {
  const items = Array.isArray(rawItems) ? rawItems : [rawItems];
  const sessions: any[] = [];

  for (const item of items) {
    if (!item || typeof item !== "object") continue;

    // Unify key cases
    const entry: { [key: string]: any } = {};
    for (const key of Object.keys(item)) {
      const normalizedKey = key.toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .trim();
      entry[normalizedKey] = item[key];
    }

        const rawMateria = entry["materia"] || entry["disciplina"] || "";
    const rawDia = entry["dia"] || entry["diasemana"] || entry["dia_semana"] || "Segunda";
    const rawTurma = entry["turma"] || "";
    const rawProfessor = entry["professor"] || entry["prof"] || "A definir";
    const rawSala = entry["sala"] || "";
    const rawTurno = entry["turno"] || "";
    const rawInstituicao = entry["instituicao"] || entry["escola"] || "Adventista";

    const rawNivel = entry["nivel"] || "";
    const rawSerie = entry["serie"] || "";
    const rawLetra = entry["letra"] || entry["turma_letra"] || "";

    if (!rawMateria || !rawTurma) continue;

    // Timing extraction
    let inicio = "07:00";
    let fim = "07:45";
    const rawInicio = entry["inicio"] || "";
    const rawFim = entry["fim"] || "";
    const rawHorario = entry["horario"] || entry["horarios"] || "";

    if (rawInicio && rawFim) {
      inicio = String(rawInicio).trim();
      fim = String(rawFim).trim();
    } else if (rawHorario) {
      // split by dash/slash or whatever
      const parts = String(rawHorario).split(/[-–/]/);
      if (parts.length === 2) {
        inicio = parts[0].trim();
        fim = parts[1].trim();
      }
    }

    // HH:MM standard
    if (inicio.includes(":") && inicio.length === 4 && !inicio.startsWith("0")) inicio = "0" + inicio;
    if (fim.includes(":") && fim.length === 4 && !fim.startsWith("0")) fim = "0" + fim;

    let dia = "Segunda";
    const dLower = String(rawDia).toLowerCase();
    if (dLower.includes("seg") || dLower.includes("2")) dia = "Segunda";
    else if (dLower.includes("ter") || dLower.includes("3")) dia = "Terça";
    else if (dLower.includes("qua") || dLower.includes("4")) dia = "Quarta";
    else if (dLower.includes("qui") || dLower.includes("5")) dia = "Quinta";
    else if (dLower.includes("sex") || dLower.includes("6")) dia = "Sexta";
    else if (dLower.includes("sab") || dLower.includes("7")) dia = "Sábado";
    else if (dLower.includes("dom") || dLower.includes("1")) dia = "Domingo";

    const finalTurma = cleanTurma(String(rawTurma));
    const finalMateria = normalizeMateria(String(rawMateria));
    const finalProfessor = normalizeProfessor(String(rawProfessor));

    const classProps = parseTurmaInServer(finalTurma, String(rawNivel), String(rawSerie), String(rawLetra));

    let turno = "Matutino";
    if (rawTurno) {
      const tLower = String(rawTurno).toLowerCase();
      if (tLower.includes("vespertino") || tLower.includes("tarde") || tLower.startsWith("v")) {
        turno = "Vespertino";
      }
    } else {
      const startHour = parseInt(inicio.split(":")[0]) || 7;
      if (startHour >= 12) {
        turno = "Vespertino";
      }
    }

    sessions.push({
      id: `session_json_${dia}_${inicio.replace(":", "")}_${finalTurma}_${Math.random().toString(36).substring(2, 6)}`,
      diaSemana: dia,
      horario: `${inicio} – ${fim}`,
      inicio,
      fim,
      turma: finalTurma,
      nivel: classProps.nivel,
      serie: classProps.serie,
      letra: classProps.letra,
      materia: finalMateria,
      professor: finalProfessor,
      sala: rawSala ? String(rawSala).trim() : `Sala ${finalTurma}`,
      turno,
      instituicao: String(rawInstituicao).trim()
    });
  }

  return sessions;
}

function parseUnifiedJSONStandard(text: string): any[] {
  const cleaned = text.trim();
  if (!cleaned) return [];

  // Try parsing direct JSON
  try {
    let parsed: any;
    if (cleaned.startsWith("{") && !cleaned.includes("[")) {
      parsed = JSON.parse("[" + cleaned + "]");
    } else {
      parsed = JSON.parse(cleaned);
    }
    return formatParsedObjectsList(parsed);
  } catch (e1) {
    // Try to fix common unquoted JSON properties to make it extremely tolerant
    try {
      let relaxed = cleaned;
      // Add quotes around unquoted keys
      relaxed = relaxed.replace(/([a-zA-Z0-9_]+)\s*:/g, '"$1":');
      // Replace single quotes with double quotes
      relaxed = relaxed.replace(/'/g, '"');
      
      let parsed: any;
      if (relaxed.startsWith("{") && !relaxed.includes("[")) {
        parsed = JSON.parse("[" + relaxed + "]");
      } else {
        parsed = JSON.parse(relaxed);
      }
      return formatParsedObjectsList(parsed);
    } catch (e2) {
      // Last-ditch: look for block chunk matching
      return parseViaStringEvaluation(cleaned);
    }
  }
}

// Define API routes FIRST
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", aiEnabled: !!ai });
});

// Endpoint to parse schedule deterministically without LLM / AI dependencies
app.post("/api/parse-schedule", async (req, res) => {
  try {
    const { type, content, fileName, mimeType } = req.body;

    if (!content) {
      return res.status(400).json({ error: "Nenhum conteúdo enviado para análise." });
    }

    let textForParsing = "";

    if (type === "pdf" || (mimeType && mimeType.includes("pdf"))) {
      // PDF base64 text extraction using pdf-parse library
      const pdfBuffer = Buffer.from(content, 'base64');
      const pdfData = await pdf(pdfBuffer);
      textForParsing = pdfData.text;
    } else {
      // Raw Copied text
      textForParsing = content;
    }

    const parsedSessions = parseUnifiedJSONStandard(textForParsing);

    if (parsedSessions.length === 0) {
      return res.status(422).json({
        error: "Nenhum horário correspondente foi identificado no formato inserido. Utilize a estrutura sugerida: { materia: 'Matemática', diaSemana: 'Terça', turma: '2ºB', inicio: '10:20', fim: '11:05', professor: 'Miqueias' }."
      });
    }

    return res.json({ 
      success: true, 
      count: parsedSessions.length, 
      data: parsedSessions 
    });

  } catch (error: any) {
    console.error("Erro ao processar tabela determinística:", error);
    return res.status(500).json({
      error: "Falha ao processar tabela ou extrair PDF de forma determinística.",
      details: error.message
    });
  }
});

// Vite Middleware for Development / static fallback for Production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // In development mode, load Vite
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // In production mode, serve the static dist folder
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Rodando em http://localhost:${PORT}`);
  });
}

startServer();
