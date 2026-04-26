import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Shield, Users, Zap } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { isSupabaseConfigured, signInWithGoogle } from '@/lib/supabase';

export function Login() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleGoogleLogin = async () => {
    try {
      const { error } = await signInWithGoogle();
      if (error) throw error;
      if (!isSupabaseConfigured) {
        navigate('/');
      }
    } catch (error: any) {
      alert('Erro ao fazer login: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: 'var(--color-bg)' }}
      >
        <div
          className="w-10 h-10 rounded-full animate-spin border-2 border-transparent"
          style={{ borderTopColor: 'var(--color-accent)' }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--color-bg)' }}>
      {/* Left side */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 0% 0%, rgba(45,212,191,0.18), transparent 50%), radial-gradient(circle at 100% 100%, rgba(20,184,166,0.12), transparent 55%), var(--color-surface)',
          borderRight: '1px solid var(--color-border)',
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #5eead4, #0d9488 70%)',
              boxShadow: '0 0 24px rgba(45,212,191,0.4)',
            }}
          >
            <span className="font-bold text-sm" style={{ color: '#062b27' }}>e</span>
          </div>
          <div>
            <div className="font-semibold tracking-tight">ETUS NFe</div>
            <div className="text-[11px]" style={{ color: 'var(--color-text-dim)' }}>
              Fiscal Suite
            </div>
          </div>
        </div>

        <div className="max-w-md">
          <h2 className="text-4xl font-semibold tracking-tight mb-4">
            Emita NFe em segundos,<br />
            <span style={{ color: 'var(--color-accent)' }}>sem fricção fiscal.</span>
          </h2>
          <p className="text-[15px] leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
            Sistema integrado à Focus NFe com templates inteligentes,
            histórico completo e auditoria automática para o time ETUS.
          </p>

          <div className="grid grid-cols-1 gap-3 mt-10">
            {[
              { icon: Zap, title: 'Emissão rápida', desc: 'Templates inteligentes preenchem o formulário' },
              { icon: Shield, title: 'Conformidade SEFAZ', desc: 'XML padrão NFe 4.00 com validação backend' },
              { icon: Users, title: 'Multi-tenant', desc: 'Cada usuário com seus próprios dados fiscais' },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="flex items-start gap-3 p-3.5 rounded-xl border"
                style={{
                  borderColor: 'var(--color-border)',
                  backgroundColor: 'rgba(20, 26, 33, 0.5)',
                }}
              >
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{
                    backgroundColor: 'var(--color-accent-soft)',
                    color: 'var(--color-accent)',
                  }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-medium text-[14px]">{title}</div>
                  <div className="text-[12.5px]" style={{ color: 'var(--color-text-muted)' }}>
                    {desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-[11.5px]" style={{ color: 'var(--color-text-dim)' }}>
          © {new Date().getFullYear()} ETUS Tecnologia · NFe 4.00 · Focus NFe
        </div>
      </div>

      {/* Right side */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2.5 justify-center mb-8">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{
                background: 'radial-gradient(circle at 30% 30%, #5eead4, #0d9488 70%)',
              }}
            >
              <FileText className="w-4 h-4" style={{ color: '#062b27' }} />
            </div>
            <span className="font-semibold">ETUS NFe</span>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-semibold tracking-tight mb-1.5">Bem-vindo de volta</h1>
            <p className="text-[14px]" style={{ color: 'var(--color-text-muted)' }}>
              Entre com sua conta corporativa Google @etus.com.br
            </p>
          </div>

          <button
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-3 px-5 py-3 rounded-xl border transition-all hover:-translate-y-px"
            style={{
              backgroundColor: 'var(--color-surface-2)',
              borderColor: 'var(--color-border)',
            }}
          >
            <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            <span className="font-medium text-[14px]">
              {isSupabaseConfigured ? 'Continuar com Google' : 'Entrar em modo demo'}
            </span>
          </button>

          <div
            className="mt-5 p-3.5 rounded-xl border text-[12.5px] leading-relaxed"
            style={{
              backgroundColor: 'var(--color-accent-soft)',
              borderColor: 'rgba(45,212,191,0.25)',
              color: 'var(--color-accent)',
            }}
          >
            <strong className="font-semibold">Acesso restrito.</strong>{' '}
            <span style={{ color: 'var(--color-text)' }}>
              Apenas e-mails @etus.com.br. A validação ocorre no backend.
            </span>
          </div>

          {!isSupabaseConfigured && (
            <div
              className="mt-4 p-3.5 rounded-xl border text-[12px] leading-relaxed"
              style={{
                backgroundColor: 'rgba(245,158,11,0.08)',
                borderColor: 'rgba(245,158,11,0.25)',
                color: '#fbbf24',
              }}
            >
              Ambiente sem Supabase. Você está em modo demo local com dados persistidos no navegador.
            </div>
          )}

          <div className="mt-10 text-[11.5px] text-center" style={{ color: 'var(--color-text-dim)' }}>
            Ao fazer login você concorda com os termos de uso
            <br />e política de privacidade da ETUS Tecnologia.
          </div>
        </div>
      </div>
    </div>
  );
}
