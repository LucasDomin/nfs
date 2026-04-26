import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Search,
  Download,
  Eye,
  CheckCircle,
  Clock,
  AlertCircle,
  ChevronDown,
  Plus,
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { getInvoices } from '@/lib/supabase';
import type { Invoice } from '@/types';

const STATUS_OPTIONS = [
  { value: 'all', label: 'Todos os status' },
  { value: 'draft', label: 'Rascunho' },
  { value: 'sent', label: 'Enviada' },
  { value: 'approved', label: 'Aprovada' },
  { value: 'rejected', label: 'Rejeitada' },
];

export function InvoiceList() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    if (!user) return;
    const loadInvoices = async () => {
      try {
        const data = await getInvoices(user.id);
        setInvoices(data);
      } finally {
        setLoading(false);
      }
    };
    loadInvoices();
  }, [user]);

  const filtered = useMemo(() => {
    let list = invoices;
    if (searchTerm) {
      const t = searchTerm.toLowerCase();
      list = list.filter(
        (invoice) =>
          (invoice.cliente_nome || '').toLowerCase().includes(t) ||
          (invoice.numero || '').toString().includes(t) ||
          (invoice.serie || '').toString().includes(t) ||
          (invoice.cliente_cpf_cnpj || '').toLowerCase().includes(t)
      );
    }
    if (statusFilter !== 'all') {
      list = list.filter((invoice) => invoice.status === statusFilter);
    }
    return list;
  }, [invoices, searchTerm, statusFilter]);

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

  const handleDownloadXml = (invoice: Invoice) => {
    if (!invoice.xml) return;
    const blob = new Blob([invoice.xml], { type: 'application/xml' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NFe_${invoice.serie}_${invoice.numero}.xml`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <Layout title="Histórico" breadcrumb={['Home', 'Notas']}>
        <div className="flex items-center justify-center h-64">
          <div
            className="w-9 h-9 rounded-full animate-spin border-2 border-transparent"
            style={{ borderTopColor: 'var(--color-accent)' }}
          />
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title="Histórico de Notas"
      breadcrumb={['Home', 'Notas']}
      actions={
        <button onClick={() => navigate('/invoices/new')} className="btn btn-primary">
          <Plus className="w-4 h-4" />
          Nova NFe
        </button>
      }
    >
      <div className="space-y-4">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[260px] max-w-lg">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--color-text-dim)' }}
            />
            <input
              type="text"
              placeholder="Buscar por cliente, número, CNPJ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-9"
            />
          </div>

          <SelectFilter value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} />

          <span className="badge badge-muted ml-auto">
            {filtered.length} de {invoices.length}
          </span>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          {filtered.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div
                className="w-12 h-12 mx-auto mb-3 rounded-2xl flex items-center justify-center"
                style={{ backgroundColor: 'var(--color-surface-2)' }}
              >
                <FileText className="w-5 h-5" style={{ color: 'var(--color-text-dim)' }} />
              </div>
              <h3 className="font-semibold text-[14px]">Nenhuma nota encontrada</h3>
              <p className="text-[13px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
                {searchTerm || statusFilter !== 'all'
                  ? 'Tente ajustar os filtros.'
                  : 'Você ainda não emitiu nenhuma nota.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13.5px]">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <Th>Nota</Th>
                    <Th>Cliente</Th>
                    <Th>Data</Th>
                    <Th>Valor</Th>
                    <Th>Status</Th>
                    <Th align="right">Ações</Th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className="transition-colors cursor-pointer"
                      style={{ borderBottom: '1px solid var(--color-border)' }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--color-surface-2)')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      onClick={() => navigate(`/invoices/${invoice.id}`)}
                    >
                      <Td>
                        <div className="font-medium">
                          {invoice.serie}-{invoice.numero}
                        </div>
                        <div className="text-[11.5px]" style={{ color: 'var(--color-text-dim)' }}>
                          {invoice.tipo}
                        </div>
                      </Td>
                      <Td>
                        <div className="font-medium truncate max-w-[260px]">{invoice.cliente_nome}</div>
                        <div className="text-[11.5px]" style={{ color: 'var(--color-text-dim)' }}>
                          {invoice.cliente_cpf_cnpj}
                        </div>
                      </Td>
                      <Td>
                        <div>{format(new Date(invoice.created_at), 'dd MMM yyyy', { locale: ptBR })}</div>
                        <div className="text-[11.5px]" style={{ color: 'var(--color-text-dim)' }}>
                          {format(new Date(invoice.created_at), 'HH:mm', { locale: ptBR })}
                        </div>
                      </Td>
                      <Td>
                        <span className="font-medium">
                          R$ {(invoice.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      </Td>
                      <Td>{statusBadge(invoice.status)}</Td>
                      <Td align="right">
                        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                          <IconBtn label="Visualizar" onClick={() => navigate(`/invoices/${invoice.id}`)}>
                            <Eye className="w-3.5 h-3.5" />
                          </IconBtn>
                          {invoice.xml && (
                            <IconBtn label="Download XML" onClick={() => handleDownloadXml(invoice)}>
                              <Download className="w-3.5 h-3.5" />
                            </IconBtn>
                          )}
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

function Th({ children, align = 'left' }: { children: React.ReactNode; align?: 'left' | 'right' }) {
  return (
    <th
      className={`px-5 py-3 text-[11px] uppercase tracking-wider font-semibold text-${align}`}
      style={{ color: 'var(--color-text-dim)' }}
    >
      {children}
    </th>
  );
}

function Td({ children, align = 'left' }: { children: React.ReactNode; align?: 'left' | 'right' }) {
  return <td className={`px-5 py-3.5 text-${align}`}>{children}</td>;
}

function IconBtn({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      title={label}
      onClick={onClick}
      className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
      style={{ color: 'var(--color-text-muted)' }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = 'var(--color-surface-3)';
        e.currentTarget.style.color = 'var(--color-accent)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = 'transparent';
        e.currentTarget.style.color = 'var(--color-text-muted)';
      }}
    >
      {children}
    </button>
  );
}

function SelectFilter({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input pr-9 appearance-none cursor-pointer"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
        style={{ color: 'var(--color-text-dim)' }}
      />
    </div>
  );
}
