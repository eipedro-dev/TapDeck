import { Inject, Injectable } from '@nestjs/common';
import { PC_LINK_TTL_MS } from '@tapdeck/shared';
import { APP_CONFIG, APP_VERSION, type AppConfig } from '../config/config';
import { LinkStore } from '../database/link-store';
import { CloudLinkService, type LinkProgress } from './cloud-link.service';

const ENTER = 'Aperte Enter para gerar um código.';

/** A janela do programa: mostra o código do vínculo e como está a conexão. */
@Injectable()
export class LinkTerminal {
  private last = '';

  constructor(
    private readonly links: CloudLinkService,
    private readonly store: LinkStore,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  start(
    input: NodeJS.ReadableStream = process.stdin,
    print: (text: string) => void = console.log,
  ): void {
    print(`\nTapdeck ${APP_VERSION}`);
    this.links.progress.subscribe((progress) => {
      const text = plain(this.describe(progress));
      // Uma falha que se repete aparece uma vez só.
      if (text !== this.last) print(`\n${text}`);
      this.last = text;
    });
    input.on('data', () => void this.links.link());
    this.links.start();
  }

  private describe(progress: LinkProgress): string {
    switch (progress.step) {
      case 'code':
        return [
          'Vincule este PC à sua conta. O navegador abriu com um código: confira se é este e aceite.',
          '',
          `    ${progress.code}`,
          '',
          `Se o navegador não abriu, entre em ${progress.url}`,
          `O código vale por ${PC_LINK_TTL_MS / 60_000} minutos.`,
        ].join('\n');
      case 'waiting':
        return 'A nuvem do Tapdeck não respondeu. Tentando de novo: pode levar um minuto.';
      case 'expired':
        return `O código venceu. ${ENTER}`;
      case 'too-many-pcs':
        return `A sua conta já tem PCs demais. Desvincule um em Dispositivos, na web. ${ENTER}`;
      case 'linked':
        return `Pronto! Este PC agora é da conta de ${progress.accountName}.`;
      case 'online':
        return `Conectado${this.account()}. Deixe esta janela aberta para usar o celular.`;
      case 'offline':
        return 'Sem conexão com a nuvem. O celular continua funcionando com o último Deck salvo.';
      case 'unlinked':
        return `Este PC foi desvinculado da conta, e a cópia do Deck foi apagada. ${ENTER}`;
      case 'outdated':
        return `Esta versão do Tapdeck é antiga. Baixe a nova em ${this.config.cloudOrigin}/baixar`;
    }
  }

  private account(): string {
    const { state } = this.store;
    return state ? ` à conta de ${state.accountName}` : '';
  }
}

/** Nomes vêm da nuvem: sem caracteres de controle, não mexem na janela. */
const plain = (text: string): string => text.replace(/[^\P{Cc}\n]/gu, '');
