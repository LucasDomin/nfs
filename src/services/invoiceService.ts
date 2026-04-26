import type { Invoice, InvoiceItem, Template, CompanyProfile } from '@/types';
import { createNFeBuilder } from './nfeBuilder';
import { focusNFeClient } from '@/lib/focusNfe';
import { 
  createInvoice, 
  updateInvoiceStatus, 
  createAuditLog, 
  updateTemplate,
  createTemplate 
} from '@/lib/supabase';
import { format } from 'date-fns';

export interface InvoiceFormData {
  cliente_nome: string;
  cliente_cpf_cnpj: string;
  cliente_municipio: string;
  cliente_uf: string;
  cliente_endereco: string;
  cliente_numero: string;
  cliente_bairro: string;
  cliente_cep: string;
  natureza_operacao: string;
  items: {
    descricao: string;
    ncm: string;
    cfop: string;
    quantidade: number;
    valor_unitario: number;
  }[];
  informacoes_complementares?: string;
}

export interface SuggestionData {
  descricao?: string;
  valor_unitario?: number;
  quantidade?: number;
  ncm?: string;
  cfop?: string;
}

export class InvoiceService {
  private userId: string;
  private company: CompanyProfile;

  constructor(userId: string, company: CompanyProfile) {
    this.userId = userId;
    this.company = company;
  }

  /**
   * Aplica sugestões de template aos dados do formulário
   */
  applyTemplateSuggestions(_formData: Partial<InvoiceFormData>, template: Template | null): SuggestionData {
    if (!template) return {};

    return {
      descricao: template.descricao_padrao || undefined,
      valor_unitario: template.valor_padrao || undefined,
      quantidade: template.quantidade_padrao || undefined,
      ncm: template.ncm_default || undefined,
      cfop: template.cfop_default || undefined,
    };
  }

  /**
   * Mescla dados do formulário com sugestões do template
   */
  mergeWithSuggestions(formData: InvoiceFormData): InvoiceFormData {
    return { ...formData };
  }

  /**
   * Valida os dados da NFe antes do envio
   */
  validateInvoiceData(data: InvoiceFormData): string[] {
    const errors: string[] = [];

    if (!data.cliente_nome?.trim()) {
      errors.push('Nome do cliente é obrigatório');
    }

    if (!data.cliente_cpf_cnpj?.trim()) {
      errors.push('CPF/CNPJ do cliente é obrigatório');
    } else {
      const clean = data.cliente_cpf_cnpj.replace(/\D/g, '');
      if (clean.length !== 11 && clean.length !== 14) {
        errors.push('CPF/CNPJ inválido');
      }
    }

    if (!data.cliente_municipio?.trim()) {
      errors.push('Município do cliente é obrigatório');
    }

    if (!data.cliente_uf?.trim()) {
      errors.push('UF do cliente é obrigatória');
    }

    if (!data.cliente_endereco?.trim()) {
      errors.push('Endereço do cliente é obrigatório');
    }

    if (!data.natureza_operacao?.trim()) {
      errors.push('Natureza da operação é obrigatória');
    }

    if (!data.items || data.items.length === 0) {
      errors.push('Pelo menos um item é obrigatório');
    } else {
      data.items.forEach((item, index) => {
        if (!item.descricao?.trim()) {
          errors.push(`Item ${index + 1}: Descrição é obrigatória`);
        }
        if (!item.ncm?.trim()) {
          errors.push(`Item ${index + 1}: NCM é obrigatório`);
        }
        if (!item.cfop?.trim()) {
          errors.push(`Item ${index + 1}: CFOP é obrigatório`);
        }
        if (item.quantidade <= 0) {
          errors.push(`Item ${index + 1}: Quantidade deve ser maior que zero`);
        }
        if (item.valor_unitario <= 0) {
          errors.push(`Item ${index + 1}: Valor unitário deve ser maior que zero`);
        }
      });
    }

    return errors;
  }

  /**
   * Cria uma nova NFe em modo rascunho
   */
  async createDraft(data: InvoiceFormData, serie: string = '1'): Promise<Invoice> {
    const numero = await this.generateInvoiceNumber();
    
    const items: Omit<InvoiceItem, 'id' | 'invoice_id'>[] = data.items.map((item) => ({
      descricao: item.descricao,
      ncm: item.ncm,
      cfop: item.cfop,
      quantidade: item.quantidade,
      valor_unitario: item.valor_unitario,
      valor_total: item.quantidade * item.valor_unitario,
    }));

    const valorTotal = items.reduce((sum, item) => sum + item.valor_total, 0);

    const invoice: Omit<Invoice, 'id' | 'created_at' | 'issued_at'> = {
      user_id: this.userId,
      serie,
      numero,
      status: 'draft',
      cliente_nome: data.cliente_nome,
      cliente_cpf_cnpj: data.cliente_cpf_cnpj,
      cliente_municipio: data.cliente_municipio,
      cliente_uf: data.cliente_uf,
      cliente_endereco: `${data.cliente_endereco}, ${data.cliente_numero} - ${data.cliente_bairro}`,
      natureza_operacao: data.natureza_operacao,
      tipo: 'NFe',
      valor_total: valorTotal,
    };

    const createdInvoice = await createInvoice(invoice, items);
    
    await createAuditLog({
      invoice_id: createdInvoice.id,
      action: 'created',
      payload_json: { invoice, items },
    });

    return createdInvoice;
  }

  /**
   * Envia a NFe para a SEFAZ via Focus NFe
   */
  async sendInvoice(invoice: Invoice, items: InvoiceItem[]): Promise<Invoice> {
    const now = new Date();
    const dataEmissao = format(now, 'yyyy-MM-dd');
    const horaEmissao = format(now, 'HH:mm:ss');

    // Construir payload NFe
    const builder = createNFeBuilder()
      .setEmitente(this.company)
      .setDestinatario(
        invoice.cliente_nome,
        invoice.cliente_cpf_cnpj,
        invoice.cliente_endereco.split(',')[0] || '',
        invoice.cliente_endereco.match(/(\d+)/)?.[0] || 'S/N',
        invoice.cliente_endereco.split('-')[1]?.trim() || '',
        invoice.cliente_municipio,
        invoice.cliente_uf,
        ''
      )
      .setNaturezaOperacao(invoice.natureza_operacao)
      .setDatas(dataEmissao, dataEmissao, horaEmissao)
      .addItemsFromInvoice(items);

    const payload = builder.build();
    const referencia = `${invoice.serie}-${invoice.numero}-${Date.now()}`;

    // Enviar para Focus NFe
    const response = await focusNFeClient.emitirNFe(payload, referencia);

    // Determinar status baseado na resposta
    let status: Invoice['status'] = 'rejected';
    if (response.status === 'aprovado' || response.status_sefaz === '100') {
      status = 'approved';
    } else if (response.status === 'processando_autorizacao') {
      status = 'sent';
    }

    // Atualizar invoice com resposta
    const updatedInvoice = await updateInvoiceStatus(
      invoice.id,
      status,
      response,
      response.caminho_xml_nota_fiscal
    );

    // Criar log de auditoria
    await createAuditLog({
      invoice_id: invoice.id,
      action: status === 'approved' ? 'approved' : status === 'sent' ? 'sent' : 'rejected',
      payload_json: { response, payload, referencia },
    });

    return updatedInvoice;
  }

  /**
   * Salva ou atualiza um template baseado nos dados da nota
   */
  async saveTemplateFromInvoice(
    templateId: string | null,
    nome: string,
    data: InvoiceFormData
  ): Promise<void> {
    const templateData = {
      user_id: this.userId,
      nome,
      descricao_padrao: data.items[0]?.descricao || '',
      valor_padrao: data.items[0]?.valor_unitario || 0,
      quantidade_padrao: data.items[0]?.quantidade || 1,
      ncm_default: data.items[0]?.ncm || '',
      cfop_default: data.items[0]?.cfop || '',
    };

    if (templateId) {
      await updateTemplate(templateId, templateData);
    } else {
      await createTemplate(templateData);
    }
  }

  /**
   * Gera número único para a nota fiscal
   */
  private async generateInvoiceNumber(): Promise<string> {
    // Em produção, isso deve consultar o último número usado no banco
    // e garantir atomicidade
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${timestamp}${random}`.slice(-9);
  }
}

export const createInvoiceService = (userId: string, company: CompanyProfile) => {
  return new InvoiceService(userId, company);
};
