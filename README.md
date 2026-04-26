# ETUS NFe - Sistema de Emissão de Notas Fiscais

Sistema web multiusuário para emissão de NFe (Nota Fiscal Eletrônica) integrado à API da Focus NFe.

## 🚀 Funcionalidades

- **Autenticação Google OAuth** - Acesso restrito a emails @etus.com.br
- **Multi-tenant** - Cada usuário possui dados fiscais isolados
- **Emissão de NFe** - Integração completa com Focus NFe API
- **Templates Inteligentes** - Reutilização de dados com sugestões automáticas
- **Histórico Completo** - Auditoria de todas as emissões
- **Dashboard** - Estatísticas e acompanhamento em tempo real

## 🛠️ Tecnologias

- **Frontend**: React + TypeScript + Vite + Tailwind CSS
- **Backend**: Supabase (Postgres + Auth)
- **API Fiscal**: Focus NFe
- **UI**: Lucide Icons + date-fns

## ⚙️ Configuração

### 1. Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
VITE_SUPABASE_URL=sua_url_do_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_anon_do_supabase
VITE_FOCUS_NFE_TOKEN=seu_token_da_focus_nfe
VITE_GOOGLE_CLIENT_ID=seu_client_id_do_google
```

### 2. Configuração do Supabase

Execute o seguinte SQL no SQL Editor do Supabase:

```sql
-- Tabela de usuários
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de perfil da empresa
CREATE TABLE company_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cnpj VARCHAR(14) NOT NULL,
  ie VARCHAR(20) NOT NULL,
  razao_social VARCHAR(255) NOT NULL,
  regime_tributario VARCHAR(20) NOT NULL CHECK (regime_tributario IN ('simples', 'presumido', 'real')),
  municipio VARCHAR(100) NOT NULL,
  uf VARCHAR(2) NOT NULL,
  endereco_completo TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Tabela de notas fiscais
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  serie VARCHAR(3) NOT NULL,
  numero VARCHAR(20) NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('draft', 'sent', 'approved', 'rejected')),
  cliente_nome VARCHAR(255) NOT NULL,
  cliente_cpf_cnpj VARCHAR(14) NOT NULL,
  cliente_municipio VARCHAR(100) NOT NULL,
  cliente_uf VARCHAR(2) NOT NULL,
  cliente_endereco TEXT NOT NULL,
  natureza_operacao VARCHAR(100) NOT NULL,
  tipo VARCHAR(10) DEFAULT 'NFe',
  valor_total DECIMAL(15,2) NOT NULL DEFAULT 0,
  xml TEXT,
  response_api JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  issued_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(user_id, serie, numero)
);

-- Tabela de itens da nota
CREATE TABLE invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  descricao VARCHAR(255) NOT NULL,
  ncm VARCHAR(8) NOT NULL,
  cfop VARCHAR(4) NOT NULL,
  quantidade DECIMAL(15,3) NOT NULL,
  valor_unitario DECIMAL(15,2) NOT NULL,
  valor_total DECIMAL(15,2) NOT NULL
);

-- Tabela de templates
CREATE TABLE templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  nome VARCHAR(100) NOT NULL,
  descricao_padrao VARCHAR(255),
  valor_padrao DECIMAL(15,2) DEFAULT 0,
  quantidade_padrao DECIMAL(15,3) DEFAULT 1,
  ncm_default VARCHAR(8),
  cfop_default VARCHAR(4),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de auditoria
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  action VARCHAR(20) NOT NULL CHECK (action IN ('created', 'sent', 'approved', 'rejected')),
  payload_json JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Políticas de segurança (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Política: usuários só veem seus próprios dados
CREATE POLICY "Users can view own data" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can view own company" ON company_profiles
  FOR SELECT USING (auth.uid() = user_id);
  
CREATE POLICY "Users can manage own company" ON company_profiles
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own invoices" ON invoices
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own invoices" ON invoices
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own invoice items" ON invoice_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM invoices 
      WHERE invoices.id = invoice_items.invoice_id 
      AND invoices.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage own invoice items" ON invoice_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM invoices 
      WHERE invoices.id = invoice_items.invoice_id 
      AND invoices.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view own templates" ON templates
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own templates" ON templates
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own audit logs" ON audit_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM invoices 
      WHERE invoices.id = audit_logs.invoice_id 
      AND invoices.user_id = auth.uid()
    )
  );
```

### 3. Configuração do Google OAuth

1. Acesse [Google Cloud Console](https://console.cloud.google.com/)
2. Crie um projeto ou selecione um existente
3. Ative a API "Google+ API" ou "Google Identity Toolkit"
4. Configure a tela de consentimento OAuth
5. Crie credenciais OAuth 2.0 (Client ID)
6. Adicione os URIs autorizados:
   - Origem JavaScript: `http://localhost:5173` (dev) / seu domínio (prod)
   - URI de redirecionamento: `http://localhost:5173/auth/callback`

### 4. Configuração do Supabase Auth

1. No painel do Supabase, vá em Authentication > Providers
2. Ative o provider "Google"
3. Insira o Client ID e Client Secret do Google
4. Configure o Authorized Redirect URI no Google Cloud:
   - `https://seu-projeto.supabase.co/auth/v1/callback`

### 5. Focus NFe

1. Crie uma conta em [Focus NFe](https://focusnfe.com.br/)
2. Obtenha seu token de API
3. Configure o webhook (opcional) para receber notificações de status

## 🚀 Executando o Projeto

```bash
# Instalar dependências
npm install

# Executar em modo desenvolvimento
npm run dev

# Fazer build para produção
npm run build
```

## 📋 Fluxo do Sistema

1. **Login**: Usuário faz login com Google (apenas @etus.com.br)
2. **Cadastro de Dados Fiscais**: Primeiro acesso requer configuração do perfil
3. **Dashboard**: Visualização de estatísticas e notas recentes
4. **Emissão**: Preenchimento do formulário com sugestões de templates
5. **Validação**: Backend valida dados e gera XML NFe 4.00
6. **Envio**: Integração com Focus NFe para transmissão à SEFAZ
7. **Retorno**: Status atualizado (aprovada/rejeitada) e auditoria salva

## 🔒 Segurança

- Todas as chamadas à API fiscal são feitas via backend (Supabase)
- Isolamento multi-tenant por user_id
- Validação de email @etus.com.br no backend
- Logs de auditoria obrigatórios
- RLS (Row Level Security) ativado em todas as tabelas

## 📝 Notas

- O sistema não preenche automaticamente dados fiscais críticos (CFOP, natureza, etc)
- Templates sugerem valores mas usuário sempre confirma
- XML segue padrão SEFAZ 4.00
- Números de nota são únicos por usuário
