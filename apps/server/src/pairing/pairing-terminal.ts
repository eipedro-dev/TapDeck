import { Inject, Injectable } from '@nestjs/common';
import { buildPairingUrl, PAIRING_TTL_MS } from '@tapdeck/shared';
import qrcode from 'qrcode-terminal';
import { APP_CONFIG, type AppConfig } from '../config/config';
import { lanAddresses } from './lan-address';
import { PairingService } from './pairing.service';

/** Mostra o QR de pareamento no terminal, até a central web assumir essa função (T2.6). */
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
    this.showQr(print);
    input.on('data', () => this.showQr(print));
  }

  private showQr(print: (text: string) => void): void {
    const addresses = this.config.host ? [this.config.host] : lanAddresses();
    const [host, ...others] = addresses;
    if (!host) {
      print(
        'Nenhuma rede local encontrada. Conecte o PC à rede ou defina TAPDECK_HOST com o IP dele.',
      );
      return;
    }
    const { code } = this.pairing.createSession();
    // O endereço com o código só aparece dentro do QR, nunca como texto.
    const url = buildPairingUrl({ host, port: this.config.port, code });
    qrcode.generate(url, { small: true }, (qr) => {
      print(`\n${qr}`);
      print(
        `Escaneie no app Tapdeck. Vale por ${PAIRING_TTL_MS / 60_000} minutos e para um aparelho. Enter gera outro.`,
      );
      print(`Endereço deste PC: ${host}:${this.config.port}`);
      if (others.length > 0) {
        print(
          `Se o celular não conectar, defina TAPDECK_HOST com outro IP: ${others.join(', ')}`,
        );
      }
    });
  }
}
