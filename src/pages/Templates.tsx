import { useEffect, useState } from 'react';
import { FileStack, Plus, Trash2, Edit2, Save, X } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { getTemplates, createTemplate, updateTemplate, deleteTemplate } from '@/lib/supabase';
import type { Template } from '@/types';

const emptyTemplate: Omit<Template, 'id' | 'user_id' | 'created_at' | 'updated_at'> = {
  nome: '',
  descricao_padrao: '',
  valor_padrao: 0,
  quantidade_padrao: 1,
  ncm_default: '',
  cfop_default: '',
};

export function Templates() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState(emptyTemplate);

  useEffect(() => {
    if (!user) return;
    loadTemplates();
  }, [user]);

  const loadTemplates = async () => {
    try {
      const data = await getTemplates(user!.id);
      setTemplates(data);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!user || !formData.nome.trim()) return;
    await createTemplate({ user_id: user.id, ...formData });
    setIsCreating(false);
    setFormData(emptyTemplate);
    loadTemplates();
  };

  const handleUpdate = async () => {
    if (!editingTemplate) return;
    await updateTemplate(editingTemplate.id, formData);
    setEditingTemplate(null);
    setFormData(emptyTemplate);
    loadTemplates();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir este template?')) return;
    await deleteTemplate(id);
    loadTemplates();
  };

  const startEditing = (template: Template) => {
    setEditingTemplate(template);
    setFormData({
      nome: template.nome,
      descricao_padrao: template.descricao_padrao,
      valor_padrao: template.valor_padrao,
      quantidade_padrao: template.quantidade_padrao,
      ncm_default: template.ncm_default,
      cfop_default: template.cfop_default,
    });
    setIsCreating(false);
  };

  const startCreating = () => {
    setIsCreating(true);
    setEditingTemplate(null);
    setFormData(emptyTemplate);
  };

  const cancelEdit = () => {
    setIsCreating(false);
    setEditingTemplate(null);
    setFormData(emptyTemplate);
  };

  if (loading) {
    return (
      <Layout title="Templates" breadcrumb={['Home', 'Templates']}>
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
      title="Templates"
      breadcrumb={['Home', 'Templates']}
      actions={
        !isCreating && !editingTemplate && (
          <button onClick={startCreating} className="btn btn-primary">
            <Plus className="w-4 h-4" />
            Novo template
          </button>
        )
      }
    >
      <div className="space-y-4">
        {/* Form */}
        {(isCreating || editingTemplate) && (
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-[15px] font-semibold">
                  {isCreating ? 'Novo template' : 'Editar template'}
                </h2>
                <p className="text-[12px]" style={{ color: 'var(--color-text-dim)' }}>
                  Defina valores padrão para acelerar próximas notas.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="label">Nome do template</label>
                <input
                  type="text"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  className="input"
                  placeholder="Ex: Serviço de consultoria mensal"
                />
              </div>

              <div className="md:col-span-2">
                <label className="label">Descrição padrão</label>
                <input
                  type="text"
                  value={formData.descricao_padrao}
                  onChange={(e) => setFormData({ ...formData, descricao_padrao: e.target.value })}
                  className="input"
                  placeholder="Descrição do produto/serviço"
                />
              </div>

              <div>
                <label className="label">Quantidade padrão</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={formData.quantidade_padrao}
                  onChange={(e) =>
                    setFormData({ ...formData, quantidade_padrao: parseFloat(e.target.value) || 1 })
                  }
                  className="input"
                />
              </div>

              <div>
                <label className="label">Valor unitário padrão (R$)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.valor_padrao}
                  onChange={(e) =>
                    setFormData({ ...formData, valor_padrao: parseFloat(e.target.value) || 0 })
                  }
                  className="input"
                />
              </div>

              <div>
                <label className="label">NCM padrão</label>
                <input
                  type="text"
                  value={formData.ncm_default}
                  onChange={(e) => setFormData({ ...formData, ncm_default: e.target.value })}
                  className="input"
                  placeholder="0000.00.00"
                />
              </div>

              <div>
                <label className="label">CFOP padrão</label>
                <input
                  type="text"
                  value={formData.cfop_default}
                  onChange={(e) => setFormData({ ...formData, cfop_default: e.target.value })}
                  className="input"
                  placeholder="5102"
                />
              </div>
            </div>

            <div
              className="flex items-center justify-end gap-2 mt-5 pt-4 border-t"
              style={{ borderColor: 'var(--color-border)' }}
            >
              <button onClick={cancelEdit} className="btn btn-secondary">
                <X className="w-4 h-4" />
                Cancelar
              </button>
              <button
                onClick={editingTemplate ? handleUpdate : handleCreate}
                className="btn btn-primary"
              >
                <Save className="w-4 h-4" />
                {editingTemplate ? 'Salvar alterações' : 'Criar template'}
              </button>
            </div>
          </div>
        )}

        {/* List */}
        <div className="card overflow-hidden">
          {templates.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div
                className="w-12 h-12 mx-auto mb-3 rounded-2xl flex items-center justify-center"
                style={{ backgroundColor: 'var(--color-surface-2)' }}
              >
                <FileStack className="w-5 h-5" style={{ color: 'var(--color-text-dim)' }} />
              </div>
              <h3 className="font-semibold text-[14px]">Nenhum template ainda</h3>
              <p className="text-[13px] mt-1 mb-4" style={{ color: 'var(--color-text-muted)' }}>
                Templates aceleram a emissão preenchendo automaticamente os campos mutáveis.
              </p>
              <button onClick={startCreating} className="btn btn-primary">
                <Plus className="w-4 h-4" />
                Criar template
              </button>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
              {templates.map((template) => (
                <div key={template.id} className="px-5 py-4 hover:bg-[var(--color-surface-2)] transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{
                          backgroundColor: 'var(--color-accent-soft)',
                          color: 'var(--color-accent)',
                        }}
                      >
                        <FileStack className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-[14px] truncate">{template.nome}</h3>
                        <p className="text-[12.5px] mt-0.5 truncate" style={{ color: 'var(--color-text-muted)' }}>
                          {template.descricao_padrao || '—'}
                        </p>

                        <div className="flex flex-wrap gap-1.5 mt-2">
                          <Pill label="Qtd" value={template.quantidade_padrao} />
                          <Pill
                            label="Valor"
                            value={`R$ ${template.valor_padrao.toLocaleString('pt-BR', {
                              minimumFractionDigits: 2,
                            })}`}
                          />
                          <Pill label="NCM" value={template.ncm_default || '—'} />
                          <Pill label="CFOP" value={template.cfop_default || '—'} />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => startEditing(template)}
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
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(template.id)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
                        style={{ color: 'var(--color-text-muted)' }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'rgba(248,113,113,0.1)';
                          e.currentTarget.style.color = '#f87171';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = 'var(--color-text-muted)';
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

function Pill({ label, value }: { label: string; value: string | number }) {
  return (
    <span className="badge">
      <span style={{ color: 'var(--color-text-dim)' }}>{label}</span>
      <span style={{ color: 'var(--color-text)' }}>{value}</span>
    </span>
  );
}
