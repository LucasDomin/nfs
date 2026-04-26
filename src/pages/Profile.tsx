import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, CheckCircle, Building2 } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { getCompanyProfile, createCompanyProfile, updateCompanyProfile } from '@/lib/supabase';
import type { CompanyProfile } from '@/types';

const REGIME_OPTIONS = [
  { value: 'simples', label: 'Simples Nacional' },
  { value: 'presumido', label: 'Lucro Presumido' },
  { value: 'real', label: 'Lucro Real' },
];

const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export function Profile() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    cnpj: '',
    ie: '',
    razao_social: '',
    regime_tributario: 'simples' as 'simples' | 'presumido' | 'real',
    municipio: '',
    uf: '',
    endereco_completo: '',
  });

  useEffect(() => {
    if (!user) return;
    const loadCompany = async () => {
      try {
        const data = await getCompanyProfile(user.id);
        if (data) {
          setCompany(data);
          setFormData({
            cnpj: data.cnpj,
            ie: data.ie,
            razao_social: data.razao_social,
            regime_tributario: data.regime_tributario,
            municipio: data.municipio,
            uf: data.uf,
            endereco_completo: data.endereco_completo,
          });
        }
      } finally {
        setLoading(false);
      }
    };
    loadCompany();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setSuccess(false);
    try {
      if (company) {
        await updateCompanyProfile(company.id, formData);
      } else {
        await createCompanyProfile({ user_id: user.id, ...formData });
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      alert('Erro ao salvar dados fiscais');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Perfil fiscal" breadcrumb={['Home', 'Perfil']}>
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
      title="Perfil fiscal"
      breadcrumb={['Home', 'Perfil']}
      actions={
        <button form="profile-form" type="submit" disabled={saving} className="btn btn-primary">
          <Save className="w-4 h-4" />
          {saving ? 'Salvando…' : 'Salvar dados'}
        </button>
      }
    >
      <div className="max-w-4xl space-y-4">
        {success && (
          <div
            className="card p-3.5 flex items-center gap-2.5"
            style={{
              backgroundColor: 'var(--color-accent-soft)',
              borderColor: 'rgba(45,212,191,0.3)',
            }}
          >
            <CheckCircle className="w-4 h-4" style={{ color: 'var(--color-accent)' }} />
            <span className="text-[13.5px] font-medium" style={{ color: 'var(--color-accent)' }}>
              Dados salvos com sucesso!
            </span>
          </div>
        )}

        <form id="profile-form" onSubmit={handleSubmit} className="card p-6 space-y-5">
          <div className="flex items-center gap-3 pb-5 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{
                backgroundColor: 'var(--color-accent-soft)',
                color: 'var(--color-accent)',
              }}
            >
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold">Dados da empresa</h2>
              <p className="text-[12.5px]" style={{ color: 'var(--color-text-muted)' }}>
                Esses dados serão usados em todas as notas fiscais emitidas.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="label">Razão social *</label>
              <input
                type="text"
                required
                value={formData.razao_social}
                onChange={(e) => setFormData({ ...formData, razao_social: e.target.value })}
                className="input"
                placeholder="Nome empresarial completo"
              />
            </div>

            <div>
              <label className="label">CNPJ *</label>
              <input
                type="text"
                required
                value={formData.cnpj}
                onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })}
                className="input"
                placeholder="00.000.000/0000-00"
              />
            </div>

            <div>
              <label className="label">Inscrição estadual *</label>
              <input
                type="text"
                required
                value={formData.ie}
                onChange={(e) => setFormData({ ...formData, ie: e.target.value })}
                className="input"
                placeholder="ISENTO ou número"
              />
            </div>

            <div>
              <label className="label">Regime tributário *</label>
              <select
                required
                value={formData.regime_tributario}
                onChange={(e) =>
                  setFormData({ ...formData, regime_tributario: e.target.value as any })
                }
                className="input"
              >
                {REGIME_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">UF *</label>
              <select
                required
                value={formData.uf}
                onChange={(e) => setFormData({ ...formData, uf: e.target.value })}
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

            <div className="md:col-span-2">
              <label className="label">Município *</label>
              <input
                type="text"
                required
                value={formData.municipio}
                onChange={(e) => setFormData({ ...formData, municipio: e.target.value })}
                className="input"
                placeholder="Cidade"
              />
            </div>

            <div className="md:col-span-2">
              <label className="label">Endereço completo *</label>
              <textarea
                required
                rows={3}
                value={formData.endereco_completo}
                onChange={(e) =>
                  setFormData({ ...formData, endereco_completo: e.target.value })
                }
                className="input resize-none"
                placeholder="Rua, número, complemento, bairro, CEP"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
            <button type="button" onClick={() => navigate('/')} className="btn btn-secondary">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              <Save className="w-4 h-4" />
              {saving ? 'Salvando…' : 'Salvar dados'}
            </button>
          </div>
        </form>

        <div
          className="card p-4 text-[13px]"
          style={{
            backgroundColor: 'rgba(45,212,191,0.05)',
            borderColor: 'rgba(45,212,191,0.2)',
          }}
        >
          <p className="font-semibold mb-1.5" style={{ color: 'var(--color-accent)' }}>
            Importante
          </p>
          <ul className="space-y-1" style={{ color: 'var(--color-text-muted)' }}>
            <li>• O regime tributário afeta o cálculo de impostos da NFe.</li>
            <li>• Confirme CNPJ e Inscrição Estadual antes de emitir.</li>
            <li>• Seus dados ficam isolados por usuário (multi-tenant).</li>
          </ul>
        </div>
      </div>
    </Layout>
  );
}
