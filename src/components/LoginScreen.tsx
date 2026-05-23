import React, { useState, useEffect } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendEmailVerification, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User 
} from 'firebase/auth';
import { auth } from '../firebase';
import { Mail, Lock, LogIn, UserPlus, Sparkles, AlertCircle, CheckCircle, RefreshCw, X, Loader } from 'lucide-react';

interface LoginScreenProps {
  onSuccess: (user: User) => void;
  onContinueAsGuest?: () => void;
  showCloseButton?: boolean;
  onClose?: () => void;
}

export default function LoginScreen({ onSuccess, onContinueAsGuest, showCloseButton = false, onClose }: LoginScreenProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Auth states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [checkingVerification, setCheckingVerification] = useState(false);

  // Monitor Auth State for verifying flow
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setCurrentUser(user);
      if (user) {
        if (user.emailVerified) {
          onSuccess(user);
        } else {
          setVerificationSent(true);
        }
      } else {
        setVerificationSent(false);
      }
    });
    return unsubscribe;
  }, [onSuccess]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (!email.trim() || !password.trim()) {
      setError("Por favor, preencha todos os campos.");
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres.");
      setLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        if (password !== confirmPassword) {
          setError("As senhas não coincidem.");
          setLoading(false);
          return;
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const user = userCredential.user;
        
        // Send email verification
        await sendEmailVerification(user);
        setVerificationSent(true);
        setCurrentUser(user);
      } else {
        const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
        const user = userCredential.user;
        
        if (user.emailVerified) {
          onSuccess(user);
        } else {
          setVerificationSent(true);
          setError("Seu e-mail ainda não foi verificado. Por favor, verifique seu e-mail.");
        }
      }
    } catch (err: any) {
      console.error(err);
      let translatedErr = "Ocorreu um erro ao processar sua solicitação.";
      if (err.code === "auth/email-already-in-use") {
        translatedErr = "Este e-mail já está sendo utilizado.";
      } else if (err.code === "auth/invalid-email") {
        translatedErr = "E-mail inválido.";
      } else if (err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        translatedErr = "E-mail ou senha incorretos.";
      } else if (err.code === "auth/user-not-found") {
        translatedErr = "Usuário não encontrado.";
      } else if (err.code === "auth/too-many-requests") {
        translatedErr = "Acesso bloqueado temporariamente por excesso de tentativas.";
      }
      setError(translatedErr);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError(null);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;
      onSuccess(user);
    } catch (err: any) {
      console.error(err);
      if (err.code !== "auth/popup-closed-by-user") {
        setError("Erro ao autenticar com o Google. Tente novamente.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!currentUser) return;
    setError(null);
    setLoading(true);
    try {
      await sendEmailVerification(currentUser);
      setError("Link de verificação reenviado com sucesso! Verifique sua caixa de entrada e de spam.");
    } catch (err: any) {
      console.error(err);
      setError("Erro ao reenviar confirmação. Aguarde um momento e tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const checkEmailVerificationStatus = async () => {
    if (!currentUser) return;
    setCheckingVerification(true);
    setError(null);
    try {
      await currentUser.reload();
      const freshUser = auth.currentUser;
      if (freshUser?.emailVerified) {
        onSuccess(freshUser);
      } else {
        setError("O e-mail ainda não consta como verificado. Por favor, clique no link de confirmação que enviamos para o seu e-mail.");
      }
    } catch (err) {
      console.error(err);
      setError("Não foi possível atualizar o status de verificação. Tente novamente.");
    } finally {
      setCheckingVerification(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await signOut(auth);
      setVerificationSent(false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (verificationSent && currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 selection:bg-violet-500 selection:text-white">
        <div id="auth-verification-card" className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 p-8 space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-amber-400 to-amber-500"></div>
          
          <div className="text-center space-y-3">
            <div className="mx-auto w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center border border-amber-100 text-amber-500">
              <Mail className="h-8 w-8 animate-pulse" />
            </div>
            
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Ative sua Conta</h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              Enviamos um e-mail de confirmação para a conta <span className="font-bold text-slate-800">{currentUser.email}</span>. É necessário validar sua conta para ter acesso completo ao sistema de horários personalizados.
            </p>
          </div>

          {error && (
            <div className="bg-amber-50 border border-amber-200 text-amber-950 text-xs px-4 py-3 rounded-2xl flex gap-2.5 items-start">
              <AlertCircle className="h-4.5 w-4.5 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="leading-relaxed font-medium">{error}</p>
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={checkEmailVerificationStatus}
              disabled={checkingVerification}
              className="w-full bg-violet-600 hover:bg-violet-700 disabled:bg-violet-300 text-white font-bold text-sm px-6 py-3.5 rounded-2xl transition shadow-md shadow-violet-200 flex items-center justify-center gap-2"
            >
              {checkingVerification ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle className="h-4 w-4" />
              )}
              Já confirmei o e-mail
            </button>

            <button
              onClick={handleResendVerification}
              disabled={loading}
              className="w-full bg-slate-50 hover:bg-slate-100 disabled:bg-slate-50 text-slate-700 font-bold text-sm px-6 py-3.5 rounded-2xl border border-slate-200 transition flex items-center justify-center gap-2"
            >
              Reenviar link de confirmação
            </button>
          </div>

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-slate-150"></div>
            <span className="flex-shrink mx-4 text-slate-400 text-xs uppercase font-bold tracking-wider">Ou</span>
            <div className="flex-grow border-t border-slate-150"></div>
          </div>

          <button
            onClick={handleSignOut}
            className="w-full text-slate-500 hover:text-slate-800 font-bold text-xs hover:underline transition text-center block"
          >
            Sair e usar outra conta
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 selection:bg-violet-500 selection:text-white">
      <div id="auth-main-card" className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 p-8 space-y-6 relative overflow-hidden">
        {showCloseButton && onClose && (
          <button 
            type="button" 
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1 bg-slate-50 hover:bg-slate-100 rounded-full transition"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        )}
        
        <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-violet-500 to-indigo-600"></div>

        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 bg-violet-50 text-violet-700 px-3 py-1 rounded-full border border-violet-100 font-bold text-[10px] uppercase tracking-wider mb-2">
            <Sparkles className="h-3 w-3 text-violet-600" />
            Controle Integrado
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Colégio Adventista de Itabuna</h2>
          <p className="text-sm text-slate-500">
            {isSignUp ? 'Crie sua conta para salvar seus horários escolares' : 'Entre para gerenciar e sincronizar suas grades'}
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-950 text-xs px-4 py-3 rounded-2xl flex gap-2.5 items-start">
            <AlertCircle className="h-4.5 w-4.5 text-rose-600 flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed font-medium">{error}</p>
          </div>
        )}

        <form onSubmit={handleEmailAuth} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Endereço de E-mail</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@exemplo.com"
                className="w-full bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 focus:border-violet-500 rounded-2xl py-3.5 pl-11 pr-4 text-sm text-slate-800 transition focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Sua Senha</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo de 6 caracteres"
                className="w-full bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 focus:border-violet-500 rounded-2xl py-3.5 pl-11 pr-4 text-sm text-slate-800 transition focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>
          </div>

          {isSignUp && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Confirme a Senha</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a senha correspondente"
                  className="w-full bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 focus:border-violet-500 rounded-2xl py-3.5 pl-11 pr-4 text-sm text-slate-800 transition focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-sm px-6 py-3.5 rounded-2xl transition shadow-lg shadow-violet-200 hover:shadow-violet-300 flex items-center justify-center gap-2"
          >
            {loading ? (
              <RefreshCw className="h-4.5 w-4.5 animate-spin" />
            ) : isSignUp ? (
              <>
                <UserPlus className="h-4.5 w-4.5" />
                Cadastrar Conta
              </>
            ) : (
              <>
                <LogIn className="h-4.5 w-4.5" />
                Entrar no Sistema
              </>
            )}
          </button>
        </form>

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-slate-150"></div>
          <span className="flex-shrink mx-4 text-slate-400 text-[10px] uppercase font-bold tracking-wider">Ou continue com</span>
          <div className="flex-grow border-t border-slate-150"></div>
        </div>

        <button
          onClick={handleGoogleAuth}
          disabled={loading}
          type="button"
          className="w-full bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 font-bold text-sm px-6 py-3.5 rounded-2xl transition flex items-center justify-center gap-3 active:scale-98 shadow-sm"
        >
          <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
          </svg>
          Entrar com Google
        </button>

        <div className="space-y-4 pt-1 text-center">
          <p className="text-xs text-slate-500 font-medium">
            {isSignUp ? 'Já tem uma conta no sistema?' : 'Novo por aqui?'} &nbsp;
            <button
              onClick={() => { setError(null); setIsSignUp(!isSignUp); }}
              type="button"
              className="text-violet-600 hover:text-violet-800 font-bold hover:underline transition"
            >
              {isSignUp ? 'Acesse sua conta' : 'Crie uma nova conta'}
            </button>
          </p>

          {onContinueAsGuest && (
            <>
              <div className="flex justify-center items-center gap-1.5 w-full">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
              </div>
              
              <button
                type="button"
                onClick={onContinueAsGuest}
                className="text-slate-500 hover:text-slate-850 font-bold text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200 px-4 py-2 rounded-xl transition inline-flex items-center gap-1.5"
              >
                Continuar sem Login (Modo Demonstração)
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
