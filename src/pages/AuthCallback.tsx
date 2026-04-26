import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ensureMockUser,
  getStoredMockSessionUser,
  isSupabaseConfigured,
  setStoredMockSession,
  supabase,
} from '@/lib/supabase';
import { Loader2, AlertCircle, CheckCircle } from 'lucide-react';

export function AuthCallback() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processando autenticação...');

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        if (!isSupabaseConfigured) {
          const sessionUser = getStoredMockSessionUser() ?? {
            id: 'demo-user',
            email: 'demo@etus.com.br',
            user_metadata: { full_name: 'Usuário Demo', name: 'Usuário Demo' },
          };

          setStoredMockSession(sessionUser);
          await ensureMockUser(sessionUser.email, sessionUser.user_metadata.full_name);
          setStatus('success');
          setMessage('Autenticação em modo demo realizada com sucesso!');
          setTimeout(() => navigate('/'), 800);
          return;
        }

        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;
        if (!session) throw new Error('Sessão não encontrada');

        const user = session.user;
        const email = user.email || '';

        if (!email.endsWith('@etus.com.br')) {
          await supabase.auth.signOut();
          setStatus('error');
          setMessage('Acesso negado: apenas e-mails @etus.com.br são permitidos');
          setTimeout(() => navigate('/login'), 3000);
          return;
        }

        const { data: existingUser, error: userError } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .single();

        if (userError && (userError as any).code !== 'PGRST116') throw userError;

        if (!existingUser) {
          const { error: createError } = await supabase.from('users').insert({
            id: user.id,
            email,
            name: user.user_metadata?.full_name || user.user_metadata?.name || email,
          });
          if (createError) throw createError;
        }

        setStatus('success');
        setMessage('Autenticação realizada com sucesso!');
        setTimeout(() => navigate('/'), 1000);
      } catch (error: any) {
        setStatus('error');
        setMessage(error.message || 'Erro na autenticação');
        setTimeout(() => navigate('/login'), 3000);
      }
    };

    handleAuthCallback();
  }, [navigate]);

  const accent =
    status === 'success'
      ? 'var(--color-accent)'
      : status === 'error'
      ? '#f87171'
      : 'var(--color-accent)';

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6"
      style={{ backgroundColor: 'var(--color-bg)' }}
    >
      <div
        className="max-w-md w-full p-8 rounded-2xl border text-center"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div
          className="w-14 h-14 mx-auto mb-5 rounded-2xl flex items-center justify-center"
          style={{
            backgroundColor: 'var(--color-surface-2)',
            border: `1px solid ${accent}`,
            color: accent,
          }}
        >
          {status === 'loading' && <Loader2 className="w-6 h-6 animate-spin" />}
          {status === 'success' && <CheckCircle className="w-6 h-6" />}
          {status === 'error' && <AlertCircle className="w-6 h-6" />}
        </div>
        <h2 className="text-lg font-semibold mb-1.5">
          {status === 'loading' && 'Processando'}
          {status === 'success' && 'Tudo certo'}
          {status === 'error' && 'Acesso negado'}
        </h2>
        <p className="text-[13.5px]" style={{ color: 'var(--color-text-muted)' }}>
          {message}
        </p>
      </div>
    </div>
  );
}
