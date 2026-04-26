import axios from 'axios';
import type { NFePayload } from '@/types';

const FOCUS_NFE_API_URL = 'https://api.focusnfe.com.br/v2';
const FOCUS_NFE_TOKEN = import.meta.env.VITE_FOCUS_NFE_TOKEN || '';

interface FocusNFeResponse {
  status: string;
  mensagem?: string;
  cnpj_emitente?: string;
  referencia?: string;
  status_sefaz?: string;
  mensagem_sefaz?: string;
  chave_nfe?: string;
  numero?: string;
  serie?: string;
  caminho_xml_nota_fiscal?: string;
  caminho_danfe?: string;
  codigo?: string;
  erro?: string;
}

class FocusNFeClient {
  private apiUrl: string;
  private token: string;

  constructor() {
    this.apiUrl = FOCUS_NFE_API_URL;
    this.token = FOCUS_NFE_TOKEN;
  }

  private getAuth() {
    return {
      username: this.token,
      password: '',
    };
  }

  async emitirNFe(payload: NFePayload, referencia: string): Promise<FocusNFeResponse> {
    try {
      const response = await axios.post(
        `${this.apiUrl}/nfe`,
        {
          ...payload,
          referencia,
        },
        {
          auth: this.getAuth(),
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error: any) {
      if (error.response) {
        return error.response.data as FocusNFeResponse;
      }
      throw new Error('Erro na comunicação com a Focus NFe');
    }
  }

  async consultarNFe(referencia: string): Promise<FocusNFeResponse> {
    try {
      const response = await axios.get(
        `${this.apiUrl}/nfe/${referencia}`,
        {
          auth: this.getAuth(),
        }
      );

      return response.data;
    } catch (error: any) {
      if (error.response) {
        return error.response.data as FocusNFeResponse;
      }
      throw new Error('Erro na consulta na Focus NFe');
    }
  }

  async cancelarNFe(referencia: string, justificativa: string): Promise<FocusNFeResponse> {
    try {
      const response = await axios.post(
        `${this.apiUrl}/nfe/${referencia}`,
        {
          justificativa,
        },
        {
          auth: this.getAuth(),
        }
      );

      return response.data;
    } catch (error: any) {
      if (error.response) {
        return error.response.data as FocusNFeResponse;
      }
      throw new Error('Erro no cancelamento na Focus NFe');
    }
  }

  async downloadXml(referencia: string): Promise<string> {
    try {
      const response = await axios.get(
        `${this.apiUrl}/nfe/${referencia}/xml`,
        {
          auth: this.getAuth(),
          responseType: 'text',
        }
      );

      return response.data;
    } catch (error: any) {
      throw new Error('Erro ao baixar XML');
    }
  }

  async downloadDanfe(referencia: string): Promise<Blob> {
    try {
      const response = await axios.get(
        `${this.apiUrl}/nfe/${referencia}/danfe`,
        {
          auth: this.getAuth(),
          responseType: 'blob',
        }
      );

      return response.data;
    } catch (error: any) {
      throw new Error('Erro ao baixar DANFE');
    }
  }
}

export const focusNFeClient = new FocusNFeClient();
export type { FocusNFeResponse };
