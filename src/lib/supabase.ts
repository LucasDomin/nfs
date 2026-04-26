import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { User, CompanyProfile, Invoice, InvoiceItem, Template, AuditLog } from '@/types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

const realSupabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey)
  : null;

type MockSessionUser = {
  id: string;
  email: string;
  user_metadata: { full_name: string; name: string };
};

type MockSession = {
  user: MockSessionUser;
};

const STORAGE_KEYS = {
  session: 'etus_nfe_session',
  users: 'etus_nfe_users',
  company_profiles: 'etus_nfe_company_profiles',
  invoices: 'etus_nfe_invoices',
  invoice_items: 'etus_nfe_invoice_items',
  templates: 'etus_nfe_templates',
  audit_logs: 'etus_nfe_audit_logs',
} as const;

const authListeners = new Set<(event: string, session: MockSession | null) => void>();

function safeJsonParse<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function readStore<T>(key: keyof typeof STORAGE_KEYS, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  return safeJsonParse<T>(window.localStorage.getItem(STORAGE_KEYS[key]), fallback);
}

function writeStore<T>(key: keyof typeof STORAGE_KEYS, value: T) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(value));
}

function notifyAuth(event: string, session: MockSession | null) {
  authListeners.forEach((listener) => listener(event, session));
}

function getMockSession(): MockSession | null {
  if (typeof window === 'undefined') return null;
  return safeJsonParse<MockSession | null>(window.localStorage.getItem(STORAGE_KEYS.session), null);
}

function setMockSession(session: MockSession | null) {
  if (typeof window === 'undefined') return;
  if (session) {
    window.localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
  } else {
    window.localStorage.removeItem(STORAGE_KEYS.session);
  }
  notifyAuth(session ? 'SIGNED_IN' : 'SIGNED_OUT', session);
}

function buildMockUser(email = 'demo@etus.com.br', name = 'Usuário Demo'): MockSessionUser {
  return {
    id: 'demo-user',
    email,
    user_metadata: {
      full_name: name,
      name,
    },
  };
}

function seedMockData() {
  if (typeof window === 'undefined') return;
  if (!window.localStorage.getItem(STORAGE_KEYS.users)) {
    writeStore<User[]>('users', []);
  }
  if (!window.localStorage.getItem(STORAGE_KEYS.company_profiles)) {
    writeStore<CompanyProfile[]>('company_profiles', []);
  }
  if (!window.localStorage.getItem(STORAGE_KEYS.invoices)) {
    writeStore<Invoice[]>('invoices', []);
  }
  if (!window.localStorage.getItem(STORAGE_KEYS.invoice_items)) {
    writeStore<InvoiceItem[]>('invoice_items', []);
  }
  if (!window.localStorage.getItem(STORAGE_KEYS.templates)) {
    writeStore<Template[]>('templates', []);
  }
  if (!window.localStorage.getItem(STORAGE_KEYS.audit_logs)) {
    writeStore<AuditLog[]>('audit_logs', []);
  }
}

seedMockData();

function nowIso() {
  return new Date().toISOString();
}

function mockId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// Auth helpers
export const signInWithGoogle = async () => {
  if (realSupabase) {
    return await realSupabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  }

  const session = { user: buildMockUser() };
  setMockSession(session);
  return { data: { session }, error: null };
};

export const signOut = async () => {
  if (realSupabase) {
    return await realSupabase.auth.signOut();
  }

  setMockSession(null);
  return { error: null };
};

export const getCurrentUser = async () => {
  if (realSupabase) {
    const { data: { user } } = await realSupabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await realSupabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) throw error;
    return data as User;
  }

  const session = getMockSession();
  if (!session) return null;

  const users = readStore<User[]>('users', []);
  const existing = users.find((item) => item.id === session.user.id);
  return existing ?? {
    id: session.user.id,
    email: session.user.email,
    name: session.user.user_metadata.full_name,
    created_at: nowIso(),
  };
};

export const ensureMockUser = async (email: string, name: string) => {
  const users = readStore<User[]>('users', []);
  const existing = users.find((item) => item.email === email);
  if (existing) return existing;

  const newUser: User = {
    id: mockId('user'),
    email,
    name,
    created_at: nowIso(),
  };

  users.push(newUser);
  writeStore('users', users);
  return newUser;
};

export const getStoredMockSessionUser = () => getMockSession()?.user ?? null;

export const setStoredMockSession = (user: MockSessionUser | null) => {
  setMockSession(user ? { user } : null);
};

// Company Profile helpers
export const getCompanyProfile = async (userId: string) => {
  if (realSupabase) {
    const { data, error } = await realSupabase
      .from('company_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data as CompanyProfile | null;
  }

  const profiles = readStore<CompanyProfile[]>('company_profiles', []);
  return profiles.find((profile) => profile.user_id === userId) ?? null;
};

export const createCompanyProfile = async (profile: Omit<CompanyProfile, 'id' | 'created_at' | 'updated_at'>) => {
  if (realSupabase) {
    const { data, error } = await realSupabase
      .from('company_profiles')
      .insert(profile)
      .select()
      .single();

    if (error) throw error;
    return data as CompanyProfile;
  }

  const profiles = readStore<CompanyProfile[]>('company_profiles', []);
  const created: CompanyProfile = {
    ...(profile as CompanyProfile),
    id: mockId('company'),
    created_at: nowIso(),
    updated_at: nowIso(),
  };
  profiles.push(created);
  writeStore('company_profiles', profiles);
  return created;
};

export const updateCompanyProfile = async (id: string, profile: Partial<CompanyProfile>) => {
  if (realSupabase) {
    const { data, error } = await realSupabase
      .from('company_profiles')
      .update({ ...profile, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as CompanyProfile;
  }

  const profiles = readStore<CompanyProfile[]>('company_profiles', []);
  const updated = profiles.map((item) => (item.id === id ? { ...item, ...profile, updated_at: nowIso() } : item));
  writeStore('company_profiles', updated);
  const found = updated.find((item) => item.id === id);
  if (!found) throw new Error('Perfil não encontrado');
  return found;
};

// Invoice helpers
export const getInvoices = async (userId: string) => {
  if (realSupabase) {
    const { data, error } = await realSupabase
      .from('invoices')
      .select('*, items:invoice_items(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data as Invoice[];
  }

  const invoices = readStore<Invoice[]>('invoices', []);
  const items = readStore<InvoiceItem[]>('invoice_items', []);
  return invoices
    .filter((invoice) => invoice.user_id === userId)
    .map((invoice) => ({
      ...invoice,
      items: items.filter((item) => item.invoice_id === invoice.id),
    }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
};

export const getInvoiceById = async (id: string, userId: string) => {
  if (realSupabase) {
    const { data, error } = await realSupabase
      .from('invoices')
      .select('*, items:invoice_items(*)')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error) throw error;
    return data as Invoice;
  }

  const invoice = (readStore<Invoice[]>('invoices', [])).find((item) => item.id === id && item.user_id === userId);
  if (!invoice) throw new Error('Nota não encontrada');
  const items = readStore<InvoiceItem[]>('invoice_items', []).filter((item) => item.invoice_id === id);
  return { ...invoice, items };
};

export const createInvoice = async (invoice: Omit<Invoice, 'id' | 'created_at' | 'issued_at'>, items: Omit<InvoiceItem, 'id' | 'invoice_id'>[]) => {
  if (realSupabase) {
    const { data: invoiceData, error: invoiceError } = await realSupabase
      .from('invoices')
      .insert(invoice)
      .select()
      .single();

    if (invoiceError) throw invoiceError;

    const invoiceId = invoiceData.id;

    if (items.length > 0) {
      const itemsWithInvoiceId = items.map((item) => ({ ...item, invoice_id: invoiceId }));
      const { error: itemsError } = await realSupabase
        .from('invoice_items')
        .insert(itemsWithInvoiceId);

      if (itemsError) throw itemsError;
    }

    return invoiceData as Invoice;
  }

  const invoices = readStore<Invoice[]>('invoices', []);
  const invoiceItems = readStore<InvoiceItem[]>('invoice_items', []);

  const duplicate = invoices.some(
    (item) => item.user_id === invoice.user_id && item.serie === invoice.serie && item.numero === invoice.numero
  );
  if (duplicate) {
    throw new Error('Número da nota duplicado para esta série');
  }

  const created: Invoice = {
    ...(invoice as Invoice),
    id: mockId('invoice'),
    created_at: nowIso(),
    issued_at: invoice.status === 'approved' ? nowIso() : undefined,
  };

  invoices.push(created);
  writeStore('invoices', invoices);

  const createdItems = items.map((item) => ({
    ...item,
    id: mockId('item'),
    invoice_id: created.id,
  }));
  writeStore('invoice_items', [...invoiceItems, ...createdItems]);

  return created;
};

export const updateInvoiceStatus = async (id: string, status: Invoice['status'], responseApi?: any, xml?: string) => {
  const updateData: any = { status };
  if (responseApi) updateData.response_api = responseApi;
  if (xml) updateData.xml = xml;
  if (status === 'approved') updateData.issued_at = new Date().toISOString();

  if (realSupabase) {
    const { data, error } = await realSupabase
      .from('invoices')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as Invoice;
  }

  const invoices = readStore<Invoice[]>('invoices', []);
  const updated = invoices.map((invoice) => (invoice.id === id ? { ...invoice, ...updateData } : invoice));
  writeStore('invoices', updated);
  const found = updated.find((invoice) => invoice.id === id);
  if (!found) throw new Error('Nota não encontrada');
  return found;
};

// Template helpers
export const getTemplates = async (userId: string) => {
  if (realSupabase) {
    const { data, error } = await realSupabase
      .from('templates')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data as Template[];
  }

  return readStore<Template[]>('templates', []).filter((template) => template.user_id === userId);
};

export const getLastUsedTemplate = async (userId: string) => {
  if (realSupabase) {
    const { data, error } = await realSupabase
      .from('templates')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data as Template | null;
  }

  const templates = readStore<Template[]>('templates', []).filter((template) => template.user_id === userId);
  return templates.sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0] ?? null;
};

export const createTemplate = async (template: Omit<Template, 'id' | 'created_at' | 'updated_at'>) => {
  if (realSupabase) {
    const { data, error } = await realSupabase
      .from('templates')
      .insert(template)
      .select()
      .single();

    if (error) throw error;
    return data as Template;
  }

  const templates = readStore<Template[]>('templates', []);
  const created: Template = {
    ...(template as Template),
    id: mockId('template'),
    created_at: nowIso(),
    updated_at: nowIso(),
  };
  templates.push(created);
  writeStore('templates', templates);
  return created;
};

export const updateTemplate = async (id: string, template: Partial<Template>) => {
  if (realSupabase) {
    const { data, error } = await realSupabase
      .from('templates')
      .update({ ...template, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as Template;
  }

  const templates = readStore<Template[]>('templates', []);
  const updated = templates.map((item) => (item.id === id ? { ...item, ...template, updated_at: nowIso() } : item));
  writeStore('templates', updated);
  const found = updated.find((item) => item.id === id);
  if (!found) throw new Error('Template não encontrado');
  return found;
};

export const deleteTemplate = async (id: string) => {
  if (realSupabase) {
    const { error } = await realSupabase
      .from('templates')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return;
  }

  const templates = readStore<Template[]>('templates', []).filter((item) => item.id !== id);
  writeStore('templates', templates);
};

// Audit Log helpers
export const createAuditLog = async (log: Omit<AuditLog, 'id' | 'created_at'>) => {
  if (realSupabase) {
    const { data, error } = await realSupabase
      .from('audit_logs')
      .insert(log)
      .select()
      .single();

    if (error) throw error;
    return data as AuditLog;
  }

  const logs = readStore<AuditLog[]>('audit_logs', []);
  const created: AuditLog = {
    ...(log as AuditLog),
    id: mockId('audit'),
    created_at: nowIso(),
  };
  logs.push(created);
  writeStore('audit_logs', logs);
  return created;
};

export const getAuditLogs = async (invoiceId: string) => {
  if (realSupabase) {
    const { data, error } = await realSupabase
      .from('audit_logs')
      .select('*')
      .eq('invoice_id', invoiceId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data as AuditLog[];
  }

  return readStore<AuditLog[]>('audit_logs', [])
    .filter((log) => log.invoice_id === invoiceId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
};

export const supabase = (realSupabase ?? {
  auth: {
    signInWithOAuth: async () => signInWithGoogle(),
    signOut: async () => signOut(),
    getUser: async () => {
      const session = getMockSession();
      return { data: { user: session?.user ?? null }, error: null };
    },
    getSession: async () => {
      const session = getMockSession();
      return { data: { session }, error: null };
    },
    onAuthStateChange: (callback: (event: string, session: MockSession | null) => void) => {
      authListeners.add(callback);
      return {
        data: {
          subscription: {
            unsubscribe: () => authListeners.delete(callback),
          },
        },
      };
    },
  },
} as unknown) as SupabaseClient;
