import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  TrendingUp,
  CheckCircle,
  Clock,
  AlertCircle,
  Plus,
  ArrowRight,
  Receipt,
  FileStack,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { getInvoices, getCompanyProfile } from '@/lib/supabase';
import type { Invoice, CompanyProfile } from '@/types';

export function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const loadData = async () => {
      try {
        const [invoicesData, companyData] = await Promise.all([
          getInvoices(user.id),
          getCompanyProfile(user.id),
        ]);
        setInvoices(invoicesData);
        setCompany(companyData);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user]);

  const stats = {
    total: invoices.length,
    approved: invoices.filter((i) => i.status === 'approved').length,
    pending: invoices.filter((i) => i.status === 'sent' || i.status === 'draft').length,
    rejected: invoices.filter((i) => i.status === 'rejected').length,
    totalValue: invoices
      .filter((i) => i.status === 'approved')
      .reduce((sum, i) => sum + (i.valor_total || 0), 0),
  };

  const recentInvoices = invoices.slice(0, 6);

  const statusBadge = (status: Invoice['status']) => {
    switch (status) {
      case 'approved':
        return <span className="badge badge-accent"><CheckCircle className="w-3 h-3" /> Aprovada</span>;
      case 'sent':
        return <span className="badge badge-warn"><Clock className="w-3 h-3" /> Enviada</span>;
      case 'rejected':
        return <span className="badge badge-danger"><AlertCircle className="w-3 h-3" /> Rejeitada</span>;
      default:
        return <span className="badge badge-muted"><FileText className="w-3 h-3" /> Rascunho</span>;
    }
  };

  if (loading) {
    return (
      <Layout title="Dashboard" breadcrumb={['Home']}>
        <div className="flex items-center justify-center h-64">
          <div
            className="w-9 h-9 rounded-full animate-spin border-2 border-transparent"
            style={{ borderTopColor: 'var(--color-accent)' }}
          />
        </div>
      </Layout>
    );
  }

  const cards = [
    {
      label: 'Total',
      value: stats.total,
      desc: 'Notas emitidas',
      icon: Receipt,
    },
    {
      label: 'Aprovadas',
      value: stats.approved,
      desc: 'Autorizadas SEFAZ',
      icon: CheckCircle,
      accent: true,
    },
    {
      label: 'Pendentes',
      value: stats.pending,
      desc: 'Em processamento',
      icon: Clock,
    },
    {
      label: 'Faturamento',
      value: `R$ ${stats.totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
      desc: 'Total aprovado',
      icon: TrendingUp,
    },
  ];

  return (
    <Layout
      title="Dashboard"
      breadcrumb={[company?.razao_social || 'ETUS Tecnologia', 'Dashboard']}
      actions={
        <button onClick={() => navigate('/invoices/new')} className="btn btn-primary">
          <Plus className="w-4 h-4" />
          Nova NFe
        </button>
      }
    >
      <div className="space-y-6">
        {/* Empty profile alert */}
        {!company && (
          <div
            className="card p-4 flex items-start gap-3"
            style={{ borderColor: 'rgba(245,158,11,0.3)', backgroundColor: 'rgba(245,158,11,0.06)' }}
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: '#fbbf24' }} />
            <div className="flex-1">
              <h3 className="font-medium text-[14px]" style={{ color: '#fbbf24' }}>
                Dados fiscais incompletos
              </h3>
              <p className="text-[13px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
                Configure o perfil da sua empresa antes de emitir notas fiscais.
              </p>
            </div>
            <button onClick={() => navigate('/profile')} className="btn btn-secondary">
              Configurar
            </button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.label} className="card card-hover p-5">
                <div className="flex items-center justify-between mb-4">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center"
                    style={{
                      backgroundColor: c.accent ? 'var(--color-accent-soft)' : 'var(--color-surface-3)',
                      color: c.accent ? 'var(--color-accent)' : 'var(--color-text-muted)',
                    }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--color-text-dim)' }}>
                    {c.label}
                  </span>
                </div>
                <div className="text-[26px] font-semibold tracking-tight">{c.value}</div>
                <div className="text-[12.5px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
                  {c.desc}
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent invoices + Quick actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 card overflow-hidden">
            <div
              className="flex items-center justify-between px-5 py-4 border-b"
              style={{ borderColor: 'var(--color-border)' }}
            >
              <div>
                <h2 className="text-[15px] font-semibold">Notas recentes</h2>
                <p className="text-[12px]" style={{ color: 'var(--color-text-dim)' }}>
                  Últimas {recentInvoices.length} emissões
                </p>
              </div>
              <button
                onClick={() => navigate('/invoices')}
                className="text-[12.5px] flex items-center gap-1 transition-colors"
                style={{ color: 'var(--color-accent)' }}
              >
                Ver todas <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentInvoices.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="Nenhuma nota emitida"
                description="Quando você emitir sua primeira NFe ela aparecerá aqui."
                actionLabel="Emitir NFe"
                onAction={() => navigate('/invoices/new')}
              />
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
                {recentInvoices.map((invoice) => (
                  <div
                    key={invoice.id}
                    onClick={() => navigate(`/invoices/${invoice.id}`)}
                    className="px-5 py-3.5 flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--color-surface-2)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: 'var(--color-surface-2)' }}
                      >
                        <FileText className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-[13.5px] truncate">
                          NFe {invoice.serie}-{invoice.numero}
                        </div>
                        <div className="text-[12px] truncate" style={{ color: 'var(--color-text-dim)' }}>
                          {invoice.cliente_nome}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="font-medium text-[13.5px]">
                          R$ {(invoice.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </div>
                      </div>
                      {statusBadge(invoice.status)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Side column */}
          <div className="space-y-4">
            <div className="card p-5">
              <h3 className="text-[13px] font-semibold mb-3" style={{ color: 'var(--color-text-muted)' }}>
                AÇÕES RÁPIDAS
              </h3>
              <div className="space-y-1.5">
                <QuickLink icon={Plus} label="Emitir nova NFe" onClick={() => navigate('/invoices/new')} />
                <QuickLink icon={FileStack} label="Gerenciar templates" onClick={() => navigate('/templates')} />
                <QuickLink icon={Receipt} label="Ver histórico" onClick={() => navigate('/invoices')} />
              </div>
            </div>

            <div className="card p-5">
              <h3 className="text-[13px] font-semibold mb-3" style={{ color: 'var(--color-text-muted)' }}>
                EMPRESA
              </h3>
              {company ? (
                <div className="space-y-2 text-[13px]">
                  <Field label="Razão social" value={company.razao_social} />
                  <Field label="CNPJ" value={company.cnpj} />
                  <Field label="Regime" value={regimeLabel(company.regime_tributario)} />
                  <Field label="UF / Município" value={`${company.uf} · ${company.municipio}`} />
                </div>
              ) : (
                <p className="text-[13px]" style={{ color: 'var(--color-text-muted)' }}>
                  Nenhum perfil fiscal configurado.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function regimeLabel(r?: string) {
  if (r === 'simples') return 'Simples Nacional';
  if (r === 'presumido') return 'Lucro Presumido';
  if (r === 'real') return 'Lucro Real';
  return '—';
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span style={{ color: 'var(--color-text-dim)' }}>{label}</span>
      <span className="text-right truncate" style={{ color: 'var(--color-text)' }}>
        {value}
      </span>
    </div>
  );
}

function QuickLink({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13.5px] transition-colors"
      style={{ backgroundColor: 'transparent', color: 'var(--color-text)' }}
      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--color-surface-2)')}
      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
    >
      <Icon className="w-4 h-4" style={{ color: 'var(--color-accent)' }} />
      <span>{label}</span>
      <ArrowRight className="w-3.5 h-3.5 ml-auto" style={{ color: 'var(--color-text-dim)' }} />
    </button>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="px-5 py-12 text-center">
      <div
        className="w-12 h-12 mx-auto mb-3 rounded-2xl flex items-center justify-center"
        style={{ backgroundColor: 'var(--color-surface-2)' }}
      >
        <Icon className="w-5 h-5" style={{ color: 'var(--color-text-dim)' }} />
      </div>
      <h3 className="font-semibold text-[14px]">{title}</h3>
      <p className="text-[13px] mt-1 mb-4" style={{ color: 'var(--color-text-muted)' }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <button onClick={onAction} className="btn btn-primary">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
