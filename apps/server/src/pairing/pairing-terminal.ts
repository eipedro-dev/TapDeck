import { Inject, Injectable } from '@nestjs/common';
import { PAIRING_TTL_MS } from '@tapdeck/shared';
import qrcode from 'qrcode-terminal';
import { APP_CONFIG, type AppConfig } from '../config/config';
import { hasWeb } from '../web/serve-web';
import { announcedHosts } from './lan-address';
import { PairingService } from './pairing.service';

/** Diz onde abrir a central web e, com Enter, mostra um QR sem precisar dela. */
@Injectable()
export class PairingTerminal {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly pairing: PairingService,
  ) {}

  start(
    input: NodeJS.ReadableStream = process.stdin,
    print: (text: string) => void = console.log,
  ): void {
    print(
      hasWeb(this.config.webDir)
        ? `\nCentral web: http://localhost:${this.config.port}`
        : '\nA central web não foi compilada. Use "pnpm start:server".',
    );
    print('Enter mostra aqui um QR para parear um celular.\n');
    input.on('data', () => this.showQr(print));
  }

  private showQr(print: (text: string) => void): void {
    const [host, ...others] = announcedHosts(this.config);
    if (!host) {
      print(
        'Nenhuma rede local encontrada. Conecte o PC à rede ou defina TAPDECK_HOST com o IP dele.',
      );
      return;
    }
    // O endereço com o código só aparece dentro do QR, nunca como texto.
    const { qrPayload, port } = this.pairing.createSession();
    qrcode.generate(qrPayload, { small: true }, (qr) => {
      print(`\n${qr}`);
      print(
        `Escaneie no app Tapdeck. Vale por ${PAIRING_TTL_MS / 60_000} minutos e para um aparelho. Enter gera outro.`,
      );
      print(`Endereço deste PC: ${host}:${port}`);
      if (others.length > 0) {
        print(
          `Se o celular não conectar, defina TAPDECK_HOST com outro IP: ${others.join(', ')}`,
        );
      }
    });
  }
}
