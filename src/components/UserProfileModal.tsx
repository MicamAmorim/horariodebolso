import React, { useState, useEffect } from 'react';
import { User, linkWithPopup, unlink, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { UserProfile } from '../types';
import { User as UserIcon, Building2, AlignLeft, RefreshCw, LogOut, Check, X, ShieldAlert } from 'lucide-react';

interface UserProfileModalProps {
  user: User;
  profile: UserProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedProfile: UserProfile) => void;
  isFirstTime: boolean;
  onLogout: () => void;
  onGoogleLinked?: (email: string, accessToken: string) => Promise<void>;
  onGoogleUnlinked?: (email: string) => void;
}

export default function UserProfileModal({
  user,
  profile,
  isOpen,
  onClose,
  onSave,
  isFirstTime = false,
  onLogout,
  onGoogleLinked,
  onGoogleUnlinked
}: UserProfileModalProps) {
  const [name, setName] = useState('');
  const [sector, setSector] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isGoogleLinked, setIsGoogleLinked] = useState(() => 
    user.providerData.some(p => p.providerId === 'google.com')
  );
  const [googleEmail, setGoogleEmail] = useState(() => 
    user.providerData.find(p => p.providerId === 'google.com')?.email || ''
  );

  useEffect(() => {
    setIsGoogleLinked(user.providerData.some(p => p.providerId === 'google.com'));
    setGoogleEmail(user.providerData.find(p => p.providerId === 'google.com')?.email || '');
  }, [user, isOpen]);

  const handleLinkGoogle = async () => {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.addScope("https://www.googleapis.com/auth/calendar.readonly");
      provider.addScope("https://www.googleapis.com/auth/calendar.events.readonly");
      provider.setCustomParameters({ prompt: "select_account" });

      let result;
      if (!isGoogleLinked) {
        result = await linkWithPopup(user, provider);
      } else {
        result = await signInWithPopup(auth, provider);
      }

      const email = result.user.providerData.find(p => p.providerId === 'google.com')?.email || result.user.email || 'Conta Google';
      
      setIsGoogleLinked(true);
      setGoogleEmail(email);
      
      if (email) {
        const saved = localStorage.getItem("connected_google_calendars");
        const list = saved ? JSON.parse(saved) : [];
        if (!list.includes(email)) {
          list.push(email);
          localStorage.setItem("connected_google_calendars", JSON.stringify(list));
        }
      }

      const credential = GoogleAuthProvider.credentialFromResult(result);
      const accessToken = credential?.accessToken;

      if (accessToken && onGoogleLinked) {
        await onGoogleLinked(email, accessToken);
      } else {
        alert(`Sua conta Google (${email}) foi sincronizada e vinculada com sucesso! Conecte-se também na página principal para importar.`);
      }
    } catch (err: any) {
      console.error("Error linking Google account:", err);
      let errMsg = "Erro ao vincular conta do Google.";
      if (err.code === "auth/credential-already-in-use" || err.code === "auth/email-already-in-use") {
        errMsg = "Esta conta do Google já está vinculada a outro usuário no sistema. Para usá-la, por favor faça login diretamente com o Google na tela de acesso.";
      } else if (err.code === "auth/popup-closed-by-user" || err.message?.includes("popup-closed-by-user")) {
        errMsg = "A janela de sincronização foi fechada ou bloqueada. Para funcionar perfeitamente dentro do preview do AI Studio, use o botão 'Open App' / 'Abrir em Nova Aba' no canto superior direito para liberar popups.";
      } else if (err.message) {
        errMsg = err.message;
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleUnlinkGoogle = async () => {
    if (!window.confirm("Deseja realmente desvincular sua conta Google? Você não poderá importar sincronizações do Google Agenda de forma automática.")) {
      return;
    }
    
    setLoading(true);
    setError(null);
    try {
      const oldEmail = googleEmail || user.email || 'google.com';
      await unlink(user, 'google.com');
      setIsGoogleLinked(false);
      setGoogleEmail('');
      
      if (onGoogleUnlinked) {
        onGoogleUnlinked(oldEmail);
      } else {
        alert("Conta do Google desvinculada com sucesso.");
      }
    } catch (err: any) {
      console.error("Error unlinking Google account:", err);
      setError("Erro ao desvincular conta do Google: " + (err.message || err.code || "tente novamente."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setSector(profile.sector || '');
      setInfo(profile.info || '');
    } else {
      setName('');
      setSector('');
      setInfo('');
    }
    setError(null);
  }, [profile, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('O nome é obrigatório para personalizar seus filtros.');
      return;
    }

    setLoading(true);
    try {
      const updatedProfile: UserProfile = {
        userId: user.uid,
        name: name.trim(),
        sector: sector.trim() || undefined,
        info: info.trim() || undefined,
        updatedAt: new Date() // Will be local here but actual server timestamp in DB
      };

      // Set profile doc in Firestore under "profiles"
      await setDoc(doc(db, 'profiles', user.uid), {
        userId: user.uid,
        name: updatedProfile.name,
        sector: updatedProfile.sector || '',
        info: updatedProfile.info || '',
        updatedAt: serverTimestamp()
      });

      onSave(updatedProfile);
    } catch (err: any) {
      console.error('Error saving profile:', err);
      setError('Houve um erro ao salvar o perfil. Por favor, tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="modal_profile" className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-100 flex flex-col gap-5 relative overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-violet-500 to-indigo-600"></div>

        {/* Modal Close Button (Only if not first login) */}
        {!isFirstTime && (
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1 bg-slate-50 hover:bg-slate-100 rounded-full transition"
            title="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Header Heading */}
        <div className="text-center space-y-2 pb-2">
          <div className="mx-auto w-12 h-12 bg-violet-50 text-violet-600 rounded-2xl flex items-center justify-center border border-violet-100">
            <UserIcon className="h-6 w-6" />
          </div>
          
          <h3 className="text-xl font-black text-slate-900 tracking-tight">
            {isFirstTime ? 'Configure seu Perfil' : 'Atualizar Dados do Perfil'}
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            {isFirstTime 
              ? 'Bem-vindo! Preencha as informações básicas para começarmos. O nome definido será o seu filtro padrão do sistema.' 
              : 'Mantenha suas informações curriculares e seus filtros de visualização de horários atualizados.'}
          </p>
        </div>

        {/* Feedback errors */}
        {error && (
          <div className="bg-rose-50 border border-rose-150 text-rose-850 text-xs p-3.5 rounded-2xl flex gap-2.5 items-start">
            <ShieldAlert className="h-4.5 w-4.5 text-rose-600 shrink-0 mt-0.5" />
            <p className="font-medium leading-relaxed">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nome (Mandatory) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              Nome de Professor <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Felipe ou Prof. Felipe"
                className="w-full bg-slate-50 border border-slate-200 focus:border-violet-500 focus:bg-white rounded-2xl py-3 pl-11 pr-4 text-sm text-slate-800 transition focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>
          </div>

          {/* Sector (Optional) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              Setor ou Atuação <span className="text-slate-450">(Opcional)</span>
            </label>
            <div className="relative">
              <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
              <input
                type="text"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="Ex: Ensino Médio, Fundamental II"
                className="w-full bg-slate-50 border border-slate-200 focus:border-violet-500 focus:bg-white rounded-2xl py-3 pl-11 pr-4 text-sm text-slate-800 transition focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>
          </div>

          {/* Basic Info (Optional) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              Informações Básicas / Matérias <span className="text-slate-450">(Opcional)</span>
            </label>
            <div className="relative">
              <AlignLeft className="absolute left-4 top-3 h-4.5 w-4.5 text-slate-400" />
              <textarea
                value={info}
                onChange={(e) => setInfo(e.target.value)}
                placeholder="Ex: Aulas de Matemática, Física e Geometria."
                rows={3}
                className="w-full bg-slate-50 border border-slate-200 focus:border-violet-500 focus:bg-white rounded-2xl py-3 pl-11 pr-4 text-sm text-slate-800 transition focus:outline-none focus:ring-2 focus:ring-violet-500/20 resize-none"
              />
            </div>
          </div>

          {/* Sincronização Google Agenda Section */}
          <div className="border-t border-slate-100 my-4 pt-4 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">Sincronização com o Google</span>
            <p className="text-[11px] text-slate-450 leading-relaxed">
              Vincule sua conta do Google para importar e unificar eventos e cronogramas do Google Agenda diretamente na sua grade em verde.
            </p>
            
            {isGoogleLinked ? (
              <div className="bg-emerald-50/60 border border-emerald-150 rounded-2xl p-3.5 flex flex-col gap-2.5 animate-fade-in">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-2 w-2 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span className="text-xs font-bold text-emerald-800">Google Sincronizado</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleUnlinkGoogle}
                    className="text-[10px] bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold px-2.5 py-1 rounded-lg transition"
                  >
                    Desvincular
                  </button>
                </div>
                <div className="bg-white/70 border border-emerald-100 px-3 py-2 rounded-xl text-xs font-mono font-medium text-slate-600 truncate">
                  {googleEmail || user.email}
                </div>
                <button
                  type="button"
                  onClick={handleLinkGoogle}
                  className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-[11px] flex items-center justify-center gap-1.5 shadow-sm transition active:scale-98 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Sincronizar Eventos do Google Agenda Agora
                </button>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 space-y-3">
                <div className="text-[11px] text-slate-500 flex items-start gap-1.5 leading-relaxed">
                  <span className="text-slate-400 font-bold">ℹ</span> 
                  Você está conectado por e-mail/senha. Sincronize sua conta do Google para ter acesso às funcionalidades do Google Agenda.
                </div>
                <button
                  type="button"
                  onClick={handleLinkGoogle}
                  className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 rounded-xl font-bold text-xs flex items-center justify-center gap-2.5 shadow-3xs transition active:scale-98 cursor-pointer"
                >
                  <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" fill="none">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                  </svg>
                  Sincronizar Conta Google
                </button>
              </div>
            )}
          </div>

          <div className="pt-2 flex flex-col gap-2.5">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-sm px-6 py-3.5 rounded-2xl transition shadow-lg shadow-violet-200 hover:shadow-violet-400/30 flex items-center justify-center gap-2"
            >
              {loading ? (
                <RefreshCw className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <>
                  <Check className="h-4.5 w-4.5" />
                  Salvar Informações
                </>
              )}
            </button>

            {/* If first time onboarding, they might want to register a different account */}
            {isFirstTime && (
              <button
                type="button"
                onClick={onLogout}
                className="text-slate-500 hover:text-slate-800 font-bold text-xs flex items-center justify-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-4 py-2.5 rounded-2xl transition mt-2.5"
              >
                <LogOut className="h-3.5 w-3.5 text-rose-500" />
                Sair da Conta ou Voltar e Entrar de Novo
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
