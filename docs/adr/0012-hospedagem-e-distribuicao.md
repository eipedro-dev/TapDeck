# ADR-012 — Onde a nuvem roda e como os programas chegam às pessoas

- **Status:** Aceita
- **Data:** 2026-12-16

## Contexto
O projeto é gratuito e para poucos amigos, e quem publica não tem experiência com servidores. A hospedagem,
o banco, o e-mail e os arquivos para baixar precisam custar zero e caber em um guia curto
([PUBLICAR](../PUBLICAR.md)).

## Decisão
- **API e web no Render**, no mesmo endereço. Sem CORS para configurar, e os cookies da sessão ficam com
  `SameSite=Strict`.
- **Banco no Turso** (SQLite online). O Drizzle e o SQL são os que o projeto já usava.
- **E-mail por um Google Apps Script** na conta do Gmail do projeto: o Render grátis bloqueia SMTP.
- **APK e programa do PC pelo GitHub Actions**, a partir de uma tag, publicados no GitHub Releases. O APK é
  gerado sem a chave por perto e assinado em um passo separado.
- **Programa do PC em um `.zip`** com o Node dentro e o código em um arquivo só (`esbuild`).

## Alternativas consideradas
- EAS Build, do Expo: 15 APKs por mês no plano grátis, exige outra conta, e o arquivo ainda precisaria de
  um lugar para ficar.
- Postgres no Render: o grátis é apagado depois de um mês.
- Resend e parecidos para e-mail: exigem um domínio próprio para enviar a qualquer pessoa.
- Instalador (Inno Setup, MSI): mais bonito, mas o Windows avisa do mesmo jeito sem um certificado pago.
- Executável único do Node (SEA): o SQLite é um módulo nativo e ficaria de fora do arquivo.
- Enviar o `node_modules` no `.zip`: são 8.800 arquivos, e o Windows levaria minutos para extrair.

## Consequências
- A nuvem dorme após 15 minutos sem uso e leva até um minuto para acordar. Um PC ligado a mantém acordada.
- O Windows e o Android avisam que o programa é desconhecido. A página `/baixar` explica.
- `dev.eipedro.tapdeck` e a chave do APK são definitivos: trocar qualquer um vira outro app.
- O programa do PC não se atualiza sozinho: a pessoa baixa de novo e troca a pasta.
- O banco também roda em um arquivo comum: mudar de hospedagem não exige reescrever nada.
