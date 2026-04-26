import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Save,
  Send,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle,
  FileStack,
  User,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { createInvoiceService, type InvoiceFormData } from '@/services/invoiceService';
import { getCompanyProfile, getTemplates, getLastUsedTemplate } from '@/lib/supabase';
import type { CompanyProfile, Template } from '@/types';

const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export function InvoiceForm() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState<InvoiceFormData>({
    cliente_nome: '',
    cliente_cpf_cnpj: '',
    cliente_municipio: '',
    cliente_uf: '',
    cliente_endereco: '',
    cliente_numero: '',
    cliente_bairro: '',
    cliente_cep: '',
    natureza_operacao: '',
    items: [{ descricao: '', ncm: '', cfop: '', quantidade: 1, valor_unitario: 0 }],
    informacoes_complementares: '',
  });

  const [suggestions, setSuggestions] = useState<{
    descricao?: string;
    valor_unitario?: number;
    quantidade?: number;
    ncm?: string;
    cfop?: string;
  }>({});

  useEffect(() => {
    if (!user) return;
    const loadData = async () => {
      try {
        const [companyData, templatesData, lastTemplate] = await Promise.all([
          getCompanyProfile(user.id),
          getTemplates(user.id),
          getLastUsedTemplate(user.id),
        ]);
        setCompany(companyData);
        setTemplates(templatesData);
        if (lastTemplate) {
          setSelectedTemplate(lastTemplate);
          setSuggestions({
            descricao: lastTemplate.descricao_padrao || undefined,
            valor_unitario: lastTemplate.valor_padrao || undefined,
            quantidade: lastTemplate.quantidade_padrao || undefined,
            ncm: lastTemplate.ncm_default || undefined,
            cfop: lastTemplate.cfop_default || undefined,
          });
        }
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user]);

  const handleTemplateSelect = (templateId: string) => {
    const template = templates.find((t) => t.id === templateId);
    if (!template) {
      setSelectedTemplate(null);
      setSuggestions({});
      return;
    }
    setSelectedTemplate(template);
    setSuggestions({
      descricao: template.descricao_padrao || undefined,
      valor_unitario: template.valor_padrao || undefined,
      quantidade: template.quantidade_padrao || undefined,
      ncm: template.ncm_default || undefined,
      cfop: template.cfop_default || undefined,
    });
  };

  const handleItemChange = (
    index: number,
    field: keyof typeof formData.items[0],
    value: any
  ) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, items: newItems });
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [
        ...formData.items,
        {
          descricao: suggestions.descricao || '',
          ncm: suggestions.ncm || '',
          cfop: suggestions.cfop || '',
          quantidade: suggestions.quantidade || 1,
          valor_unitario: suggestions.valor_unitario || 0,
        },
      ],
    });
  };

  const removeItem = (index: number) => {
    if (formData.items.length === 1) return;
    setFormData({ ...formData, items: formData.items.filter((_, i) => i !== index) });
  };

  const validateForm = () => {
    if (!company) {
      setErrors(['Configure seus dados fiscais antes de emitir notas']);
      return false;
    }
    const service = createInvoiceService(user!.id, company);
    const validationErrors = service.validateInvoiceData(formData);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return false;
    }
    return true;
  };

  const handleSaveDraft = async () => {
    if (!company || !user) return;
    setSaving(true);
    setErrors([]);
    try {
      const service = createInvoiceService(user.id, company);
      await service.createDraft(formData);
      setSuccess('Rascunho salvo com sucesso!');
      setTimeout(() => navigate('/invoices'), 1200);
    } catch (error: any) {
      setErrors([error.message || 'Erro ao salvar rascunho']);
    } finally {
      setSaving(false);
    }
  };

  const handleSendInvoice = async () => {
    if (!validateForm() || !company || !user) return;
    setSaving(true);
    setErrors([]);
    try {
      const service = createInvoiceService(user.id, company);
      const draft = await service.createDraft(formData);
      const sentInvoice = await service.sendInvoice(draft, draft.items || []);
      if (selectedTemplate) {
        await service.saveTemplateFromInvoice(selectedTemplate.id, selectedTemplate.nome, formData);
      }
      setSuccess(
        `NFe ${sentInvoice.status === 'approved' ? 'aprovada' : 'enviada'} com sucesso!`
      );
      setTimeout(() => navigate('/invoices'), 1500);
    } catch (error: any) {
      setErrors([error.message || 'Erro ao enviar nota']);
    } finally {
      setSaving(false);
    }
  };

  const calculateTotal = () =>
    formData.items.reduce((sum, item) => sum + item.quantidade * item.valor_unitario, 0);

  if (loading) {
    return (
      <Layout title="Nova NFe" breadcrumb={['Home', 'Notas', 'Nova']}>
        <div className="flex items-center justify-center h-64">
          <div
            className="w-9 h-9 rounded-full animate-spin border-2 border-transparent"
            style={{ borderTopColor: 'var(--color-accent)' }}
          />
        </div>
      </Layout>
    );
  }

  if (!company) {
    return (
      <Layout title="Nova NFe" breadcrumb={['Home', 'Notas', 'Nova']}>
        <div className="max-w-xl mx-auto text-center py-16">
          <div
            className="w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center"
            style={{
              backgroundColor: 'rgba(245,158,11,0.1)',
              color: '#fbbf24',
            }}
          >
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold mb-1.5">Dados fiscais incompletos</h2>
          <p className="text-[14px] mb-6" style={{ color: 'var(--color-text-muted)' }}>
            Configure os dados fiscais da sua empresa antes de emitir notas.
          </p>
          <button onClick={() => navigate('/profile')} className="btn btn-primary">
            Configurar agora
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title="Nova NFe"
      breadcrumb={['Home', 'Notas', 'Nova']}
      actions={
        <>
          <button onClick={handleSaveDraft} disabled={saving} className="btn btn-secondary">
            <Save className="w-4 h-4" />
            Rascunho
          </button>
          <button onClick={handleSendInvoice} disabled={saving} className="btn btn-primary">
            <Send className="w-4 h-4" />
            {saving ? 'Processando…' : 'Emitir NFe'}
          </button>
        </>
      }
    >
      <div className="max-w-5xl space-y-4">
        {/* Alerts */}
        {errors.length > 0 && (
          <div
            className="card p-4 flex items-start gap-3"
            style={{
              backgroundColor: 'rgba(248,113,113,0.06)',
              borderColor: 'rgba(248,113,113,0.3)',
            }}
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#f87171' }} />
            <div className="flex-1">
              <h3 className="font-medium text-[13.5px]" style={{ color: '#f87171' }}>
                Erros de validação
              </h3>
              <ul className="mt-1.5 space-y-0.5">
                {errors.map((error, idx) => (
                  <li key={idx} className="text-[13px]" style={{ color: 'var(--color-text-muted)' }}>
                    • {error}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {success && (
          <div
            className="card p-4 flex items-center gap-2.5"
            style={{
              backgroundColor: 'var(--color-accent-soft)',
              borderColor: 'rgba(45,212,191,0.3)',
            }}
          >
            <CheckCircle className="w-4 h-4" style={{ color: 'var(--color-accent)' }} />
            <span className="text-[13.5px] font-medium" style={{ color: 'var(--color-accent)' }}>
              {success}
            </span>
          </div>
        )}

        {/* Template */}
        <Section
          icon={FileStack}
          title="Template inteligente"
          description="Aplique um template para sugerir descrição, NCM, CFOP, quantidade e valor."
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <label className="label">Selecione um template (opcional)</label>
              <select
                value={selectedTemplate?.id || ''}
                onChange={(e) => handleTemplateSelect(e.target.value)}
                className="input"
              >
                <option value="">Sem template</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.nome}
                  </option>
                ))}
              </select>
            </div>
            {selectedTemplate && (
              <div
                className="text-[12.5px] flex items-center gap-2 px-3 py-2.5 rounded-lg"
                style={{
                  backgroundColor: 'var(--color-accent-soft)',
                  color: 'var(--color-accent)',
                }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Sugestões aplicadas
              </div>
            )}
          </div>
        </Section>

        {/* Cliente */}
        <Section icon={User} title="Dados do cliente">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="label">Nome / razão social *</label>
              <input
                type="text"
                value={formData.cliente_nome}
                onChange={(e) => setFormData({ ...formData, cliente_nome: e.target.value })}
                className="input"
                placeholder="Nome completo ou razão social"
              />
            </div>

            <div>
              <label className="label">CPF / CNPJ *</label>
              <input
                type="text"
                value={formData.cliente_cpf_cnpj}
                onChange={(e) => setFormData({ ...formData, cliente_cpf_cnpj: e.target.value })}
                className="input"
                placeholder="000.000.000-00"
              />
            </div>

            <div>
              <label className="label">CEP</label>
              <input
                type="text"
                value={formData.cliente_cep}
                onChange={(e) => setFormData({ ...formData, cliente_cep: e.target.value })}
                className="input"
                placeholder="00000-000"
              />
            </div>

            <div className="md:col-span-2">
              <label className="label">Endereço *</label>
              <input
                type="text"
                value={formData.cliente_endereco}
                onChange={(e) => setFormData({ ...formData, cliente_endereco: e.target.value })}
                className="input"
                placeholder="Rua, avenida..."
              />
            </div>

            <div>
              <label className="label">Número *</label>
              <input
                type="text"
                value={formData.cliente_numero}
                onChange={(e) => setFormData({ ...formData, cliente_numero: e.target.value })}
                className="input"
                placeholder="123"
              />
            </div>

            <div>
              <label className="label">Bairro *</label>
              <input
                type="text"
                value={formData.cliente_bairro}
                onChange={(e) => setFormData({ ...formData, cliente_bairro: e.target.value })}
                className="input"
                placeholder="Bairro"
              />
            </div>

            <div>
              <label className="label">Município *</label>
              <input
                type="text"
                value={formData.cliente_municipio}
                onChange={(e) => setFormData({ ...formData, cliente_municipio: e.target.value })}
                className="input"
                placeholder="Cidade"
              />
            </div>

            <div>
              <label className="label">UF *</label>
              <select
                value={formData.cliente_uf}
                onChange={(e) => setFormData({ ...formData, cliente_uf: e.target.value })}
                className="input"
              >
                <option value="">Selecione…</option>
                {UFS.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Section>

        {/* Operação */}
        <Section icon={Receipt} title="Operação">
          <div>
            <label className="label">Natureza da operação *</label>
            <input
              type="text"
              value={formData.natureza_operacao}
              onChange={(e) => setFormData({ ...formData, natureza_operacao: e.target.value })}
              className="input"
              placeholder="Ex: Venda de mercadoria"
            />
          </div>
        </Section>

        {/* Items */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[15px] font-semibold flex items-center gap-2">
                <FileStack className="w-4 h-4" style={{ color: 'var(--color-accent)' }} />
                Itens da nota
              </h2>
              <p className="text-[12px] mt-0.5" style={{ color: 'var(--color-text-dim)' }}>
                {formData.items.length} item(ns) — total preliminar abaixo
              </p>
            </div>
            <button onClick={addItem} className="btn btn-secondary">
              <Plus className="w-4 h-4" />
              Adicionar item
            </button>
          </div>

          <div className="space-y-3">
            {formData.items.map((item, index) => (
              <div
                key={index}
                className="rounded-xl p-4 border"
                style={{
                  borderColor: 'var(--color-border)',
                  backgroundColor: 'var(--color-surface-2)',
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <span
                    className="text-[12px] font-medium px-2 py-0.5 rounded-md"
                    style={{
                      backgroundColor: 'var(--color-surface-3)',
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    Item {index + 1}
                  </span>
                  {formData.items.length > 1 && (
                    <button
                      onClick={() => removeItem(index)}
                      className="text-[12.5px] flex items-center gap-1 transition-colors"
                      style={{ color: '#f87171' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remover
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="md:col-span-2">
                    <label className="label">Descrição *</label>
                    <input
                      type="text"
                      value={item.descricao}
                      onChange={(e) => handleItemChange(index, 'descricao', e.target.value)}
                      placeholder={suggestions.descricao || 'Descrição do produto/serviço'}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">NCM *</label>
                    <input
                      type="text"
                      value={item.ncm}
                      onChange={(e) => handleItemChange(index, 'ncm', e.target.value)}
                      placeholder={suggestions.ncm || '0000.00.00'}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">CFOP *</label>
                    <input
                      type="text"
                      value={item.cfop}
                      onChange={(e) => handleItemChange(index, 'cfop', e.target.value)}
                      placeholder={suggestions.cfop || '5102'}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">Quantidade *</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.quantidade}
                      onChange={(e) =>
                        handleItemChange(index, 'quantidade', parseFloat(e.target.value) || 0)
                      }
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">Valor unit. (R$) *</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.valor_unitario}
                      onChange={(e) =>
                        handleItemChange(index, 'valor_unitario', parseFloat(e.target.value) || 0)
                      }
                      placeholder={suggestions.valor_unitario?.toString()}
                      className="input"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="label">Subtotal</label>
                    <div
                      className="input flex items-center"
                      style={{ color: 'var(--color-text-muted)', cursor: 'default' }}
                    >
                      R${' '}
                      {(item.quantidade * item.valor_unitario).toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div
            className="mt-4 pt-4 border-t flex items-center justify-end"
            style={{ borderColor: 'var(--color-border)' }}
          >
            <div className="text-right">
              <div className="text-[11.5px] uppercase tracking-wider" style={{ color: 'var(--color-text-dim)' }}>
                Valor total da nota
              </div>
              <div className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--color-accent)' }}>
                R$ {calculateTotal().toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>
        </div>

        {/* Info adicional */}
        <Section title="Informações complementares">
          <textarea
            value={formData.informacoes_complementares}
            onChange={(e) =>
              setFormData({ ...formData, informacoes_complementares: e.target.value })
            }
            rows={3}
            className="input resize-none"
            placeholder="Observações adicionais para impressão na nota..."
          />
        </Section>

        <div className="flex items-center justify-end gap-2">
          <button onClick={handleSaveDraft} disabled={saving} className="btn btn-secondary">
            <Save className="w-4 h-4" />
            Salvar rascunho
          </button>
          <button onClick={handleSendInvoice} disabled={saving} className="btn btn-primary">
            <Send className="w-4 h-4" />
            {saving ? 'Processando…' : 'Emitir NFe'}
          </button>
        </div>
      </div>
    </Layout>
  );
}

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon?: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card p-5">
      <div className="mb-4">
        <h2 className="text-[15px] font-semibold flex items-center gap-2">
          {Icon && <Icon className="w-4 h-4" style={{ color: 'var(--color-accent)' }} />}
          {title}
        </h2>
        {description && (
          <p className="text-[12px] mt-1" style={{ color: 'var(--color-text-dim)' }}>
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}
