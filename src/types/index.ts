// Tipos do sistema NFe

export interface User {
  id: string;
  email: string;
  name: string;
  created_at: string;
}

export interface CompanyProfile {
  id: string;
  user_id: string;
  cnpj: string;
  ie: string;
  razao_social: string;
  regime_tributario: 'simples' | 'presumido' | 'real';
  municipio: string;
  uf: string;
  endereco_completo: string;
  created_at: string;
  updated_at: string;
}

export interface InvoiceItem {
  id?: string;
  invoice_id?: string;
  descricao: string;
  ncm: string;
  cfop: string;
  quantidade: number;
  valor_unitario: number;
  valor_total: number;
}

export type InvoiceStatus = 'draft' | 'sent' | 'approved' | 'rejected';

export interface Invoice {
  id: string;
  user_id: string;
  serie: string;
  numero: string;
  status: InvoiceStatus;
  cliente_nome: string;
  cliente_cpf_cnpj: string;
  cliente_municipio: string;
  cliente_uf: string;
  cliente_endereco: string;
  natureza_operacao: string;
  tipo: 'NFe';
  valor_total: number;
  xml?: string;
  response_api?: any;
  created_at: string;
  issued_at?: string;
  items?: InvoiceItem[];
}

export interface Template {
  id: string;
  user_id: string;
  nome: string;
  descricao_padrao: string;
  valor_padrao: number;
  quantidade_padrao: number;
  ncm_default: string;
  cfop_default: string;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  invoice_id: string;
  action: 'created' | 'sent' | 'approved' | 'rejected';
  payload_json: any;
  created_at: string;
}

export interface NFePayload {
  natureza_operacao: string;
  data_emissao: string;
  data_entrada_saida: string;
  hora_entrada_saida: string;
  tipo_documento: string;
  finalidade_emissao: string;
  cnpj_emitente: string;
  inscricao_estadual_emitente: string;
  regime_tributario_emitente: number;
  cnpj_destinatario?: string;
  cpf_destinatario?: string;
  nome_destinatario: string;
  inscricao_estadual_destinatario?: string;
  indicador_inscricao_estadual_destinatario: string;
  logradouro_destinatario: string;
  numero_destinatario: string;
  bairro_destinatario: string;
  municipio_destinatario: string;
  uf_destinatario: string;
  pais_destinatario: string;
  cep_destinatario: string;
  icms_base_calculo: number;
  icms_valor_total: number;
  icms_base_calculo_st: number;
  icms_valor_total_st: number;
  valor_produtos: number;
  valor_frete: number;
  valor_seguro: number;
  valor_desconto: number;
  valor_total_tributos: number;
  valor_outras_despesas: number;
  valor_total: number;
  modalidade_frete: number;
  informacoes_adicionais_fisco?: string;
  informacoes_complementares_contribuinte?: string;
  items: NFeItem[];
}

export interface NFeItem {
  numero_item: number;
  codigo_produto: string;
  descricao: string;
  cfop: string;
  unidade_comercial: string;
  quantidade_comercial: number;
  valor_unitario_comercial: number;
  valor_unitario_tributavel: number;
  unidade_tributavel: string;
  quantidade_tributavel: number;
  valor_bruto: number;
  icms_situacao_tributaria: string;
  icms_base_calculo: number;
  icms_aliquota: number;
  icms_valor: number;
  pis_situacao_tributaria: string;
  pis_base_calculo: number;
  pis_aliquota_porcentual: number;
  pis_valor: number;
  cofins_situacao_tributaria: string;
  cofins_base_calculo: number;
  cofins_aliquota_porcentual: number;
  cofins_valor: number;
  valor_total_tributos: number;
  ncm: string;
}
