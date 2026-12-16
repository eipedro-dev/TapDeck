# ADR-011 — Contas na nuvem, ação no Wi-Fi

- **Status:** Aceita
- **Data:** 2026-12-16

## Contexto
O Tapdeck era de uma pessoa só: a web, o deck e o PIN viviam no PC dela. Para os amigos usarem, cada um
precisa de uma conta, acessível de qualquer navegador, sem enxergar nem controlar o PC do outro. Um
servidor online que mandasse nos PCs seria um alvo: quem o invadisse controlaria todos.

## Decisão
A conta, o deck, os celulares e os PCs ficam em uma nuvem (`apps/cloud`). O programa do PC guarda uma cópia
do deck, e **o toque vai do celular direto ao PC, pelo Wi-Fi**. A nuvem não tem nenhuma rota nem evento de
executar: o único aviso que ela manda ao PC é `sync:changed`, sem dados, e o PC busca a cópia nova.

- Um deck por conta, igual em todos os PCs dela.
- O PC se vincula com um código curto, aprovado na web por quem está com a conta aberta. Ele recebe um token
  próprio e mantém só uma conexão de saída: nada é aberto no roteador.
- O celular entra na conta (QR da web, ou e-mail e senha) e recebe um token. Os PCs da conta recebem só o
  hash dele, e é assim que o PC sabe quem aceitar.
- A central local com PIN, o pareamento antigo e o "Testar agora" deixam de existir.

## Alternativas consideradas
- Toque passando pela nuvem: funcionaria fora de casa, mas com mais demora, dependência da internet e um
  servidor capaz de mandar nos PCs.
- Contas só para baixar o app, com a central ainda local: mais simples, mas cada um precisaria estar no
  próprio PC para editar, e trocar de PC perderia o deck.
- Serviço de login pronto (Auth0, Clerk): menos código de segurança, mas mais uma empresa com os e-mails dos
  amigos e limites próprios. O necessário cabe em poucas rotas, com Argon2id do próprio Node.

## Consequências
- Com a nuvem fora do ar, os toques continuam: o PC tem a cópia. Só editar e vincular param.
- Um celular revogado com o PC sem internet continua aceito até o PC voltar a falar com a nuvem.
- Quem invadir a nuvem pode trocar botões, mas não executar. O PC valida cada ação no catálogo fechado e
  recusa programas em rede (`\\servidor\x.exe`).
- A RNF-10 ("dados 100% locais") mudou: nome, e-mail e deck ficam na nuvem; a senha, só como hash.
- A nuvem roda em **uma instância**: códigos curtos, limites de tentativas e presença ficam na memória.
