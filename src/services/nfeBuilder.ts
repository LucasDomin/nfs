import type { NFePayload, NFeItem, InvoiceItem, CompanyProfile } from '@/types';

export class NFeBuilder {
  private payload: Partial<NFePayload>;

  constructor() {
    this.payload = {
      tipo_documento: '1', // Saída
      finalidade_emissao: '1', // Normal
      indicador_inscricao_estadual_destinatario: '9', // Não contribuinte
      pais_destinatario: 'Brasil',
      icms_base_calculo: 0,
      icms_valor_total: 0,
      icms_base_calculo_st: 0,
      icms_valor_total_st: 0,
      valor_frete: 0,
      valor_seguro: 0,
      valor_desconto: 0,
      valor_total_tributos: 0,
      valor_outras_despesas: 0,
      modalidade_frete: 9, // Sem frete
      items: [],
    };
  }

  setEmitente(company: CompanyProfile): this {
    this.payload.cnpj_emitente = company.cnpj.replace(/\D/g, '');
    this.payload.inscricao_estadual_emitente = company.ie.replace(/\D/g, '');
    
    // Regime tributário
    const regimeMap = {
      'simples': 1,
      'presumido': 2,
      'real': 3,
    };
    this.payload.regime_tributario_emitente = regimeMap[company.regime_tributario] || 1;
    
    return this;
  }

  setDestinatario(
    nome: string,
    cpfCnpj: string,
    endereco: string,
    numero: string,
    bairro: string,
    municipio: string,
    uf: string,
    cep: string
  ): this {
    const cleanCpfCnpj = cpfCnpj.replace(/\D/g, '');
    
    if (cleanCpfCnpj.length === 11) {
      this.payload.cpf_destinatario = cleanCpfCnpj;
    } else {
      this.payload.cnpj_destinatario = cleanCpfCnpj;
    }
    
    this.payload.nome_destinatario = nome;
    this.payload.logradouro_destinatario = endereco;
    this.payload.numero_destinatario = numero;
    this.payload.bairro_destinatario = bairro;
    this.payload.municipio_destinatario = municipio;
    this.payload.uf_destinatario = uf;
    this.payload.cep_destinatario = cep.replace(/\D/g, '');
    
    return this;
  }

  setNaturezaOperacao(natureza: string): this {
    this.payload.natureza_operacao = natureza;
    return this;
  }

  setDatas(dataEmissao: string, dataEntradaSaida: string, hora: string): this {
    this.payload.data_emissao = dataEmissao;
    this.payload.data_entrada_saida = dataEntradaSaida;
    this.payload.hora_entrada_saida = hora;
    return this;
  }

  addItem(item: NFeItem): this {
    if (!this.payload.items) {
      this.payload.items = [];
    }
    this.payload.items.push(item);
    this.recalcularTotais();
    return this;
  }

  addItemsFromInvoice(items: InvoiceItem[]): this {
    items.forEach((item, index) => {
      const nfeItem: NFeItem = {
        numero_item: index + 1,
        codigo_produto: String(index + 1).padStart(3, '0'),
        descricao: item.descricao,
        cfop: item.cfop,
        unidade_comercial: 'UN',
        quantidade_comercial: item.quantidade,
        valor_unitario_comercial: item.valor_unitario,
        valor_unitario_tributavel: item.valor_unitario,
        unidade_tributavel: 'UN',
        quantidade_tributavel: item.quantidade,
        valor_bruto: item.valor_total,
        icms_situacao_tributaria: '102', // Tributada sem permissão de crédito
        icms_base_calculo: 0,
        icms_aliquota: 0,
        icms_valor: 0,
        pis_situacao_tributaria: '99', // Outras operações
        pis_base_calculo: item.valor_total,
        pis_aliquota_porcentual: 0,
        pis_valor: 0,
        cofins_situacao_tributaria: '99', // Outras operações
        cofins_base_calculo: item.valor_total,
        cofins_aliquota_porcentual: 0,
        cofins_valor: 0,
        valor_total_tributos: 0,
        ncm: item.ncm.replace(/\D/g, ''),
      };
      this.addItem(nfeItem);
    });
    return this;
  }

  setInformacoesAdicionais(fisco?: string, contribuinte?: string): this {
    if (fisco) this.payload.informacoes_adicionais_fisco = fisco;
    if (contribuinte) this.payload.informacoes_complementares_contribuinte = contribuinte;
    return this;
  }

  private recalcularTotais(): void {
    if (!this.payload.items) return;
    
    const valorProdutos = this.payload.items.reduce((sum, item) => sum + item.valor_bruto, 0);
    this.payload.valor_produtos = valorProdutos;
    this.payload.valor_total = valorProdutos + 
      (this.payload.valor_frete || 0) + 
      (this.payload.valor_seguro || 0) + 
      (this.payload.valor_outras_despesas || 0) - 
      (this.payload.valor_desconto || 0);
  }

  build(): NFePayload {
    if (!this.payload.cnpj_emitente) {
      throw new Error('Emitente não configurado');
    }
    if (!this.payload.nome_destinatario) {
      throw new Error('Destinatário não configurado');
    }
    if (!this.payload.items || this.payload.items.length === 0) {
      throw new Error('Pelo menos um item é obrigatório');
    }
    if (!this.payload.natureza_operacao) {
      throw new Error('Natureza da operação é obrigatória');
    }

    return this.payload as NFePayload;
  }
}

export const createNFeBuilder = () => new NFeBuilder();
