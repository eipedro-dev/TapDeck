# Como publicar o Tapdeck

Este guia leva o Tapdeck do seu PC para a internet, para os seus amigos usarem. Você não precisa ter publicado nada antes: cada passo diz onde clicar e como saber se deu certo.

**No fim, você terá:**

- a web no ar, em um endereço `https://`;
- um link para baixar o app do celular (APK) e o programa do PC;
- a sua conta de administrador e o primeiro convite.

Os passos 1 a 7 são feitos **uma vez só**. Reserve perto de uma hora. Depois, publicar uma versão nova é só o [passo 8](#8-publicar-uma-versão-nova).

| Serviço             | Para quê                                        | Custo  | Limite que importa                                                |
| ------------------- | ----------------------------------------------- | ------ | ----------------------------------------------------------------- |
| Render              | Deixa a web e a API no ar                       | grátis | Dorme após 15 min sem uso e leva até 1 min para acordar           |
| Turso               | Guarda as contas e os decks                     | grátis | 5 GB, e dá para voltar o banco a qualquer ponto das últimas 24 h  |
| Gmail + Apps Script | Envia o e-mail de "esqueci a senha"             | grátis | 100 e-mails por dia                                               |
| GitHub              | Gera e hospeda os arquivos para baixar          | grátis | Nenhum que você vá atingir em um repositório público              |

Os sites mudam o nome dos botões de vez em quando. Se algum não estiver igual, procure o mais parecido.

## 1. Antes de começar

**O que é um segredo.** É um texto que dá acesso a alguma coisa, como uma senha. Quem tem o token do banco, por exemplo, lê e apaga tudo.

- **Nunca coloque um segredo no Git**, nem por um minuto. O repositório é público, e o histórico guarda tudo para sempre.
- **Nunca mande por mensagem nem cole em um chat**, nem no de um assistente de IA.
- **Guarde uma cópia em um gerenciador de senhas** (Bitwarden, 1Password ou o do próprio navegador).

Crie uma nota no gerenciador com o nome "Tapdeck" e vá preenchendo:

| Nome                           | Aparece no passo | Onde você vai colar           |
| ------------------------------ | :--------------: | ----------------------------- |
| `TAPDECK_CLOUD_DATABASE_URL`   |        2         | Render                        |
| `TAPDECK_CLOUD_DATABASE_TOKEN` |        2         | Render                        |
| `TAPDECK_CLOUD_MAIL_SECRET`    |        3         | Apps Script **e** Render      |
| `TAPDECK_CLOUD_MAIL_URL`       |        3         | Render                        |
| `TAPDECK_CLOUD_SETUP_INVITE`   |        4         | Render                        |
| `ANDROID_KEYSTORE_BASE64`      |        5         | GitHub                        |
| `ANDROID_KEYSTORE_PASSWORD`    |        5         | GitHub                        |

**O código precisa estar na `master`.** O Render publica o que está nela. Abra os pull requests no GitHub, espere o CI ficar verde e faça o merge.

**Como gerar um segredo.** Abra o **Git Bash** (menu Iniciar, digite "Git Bash") e rode:

```bash
openssl rand -hex 24
```

Aparece uma linha com 48 letras e números. Cada vez que você roda, sai uma diferente. Você vai usar este comando nos passos 3 e 4.

## 2. Banco de dados (Turso)

1. Entre em <https://app.turso.tech> e crie a conta. Não precisa de cartão.
2. Crie um **grupo**. Na localização, escolha **AWS US East (Virginia)**: é a mesma região do Render, e os dois conversam mais rápido. Ela não muda depois.
3. Dentro do grupo, crie um banco chamado `tapdeck`. Se ele perguntar o tipo, escolha **libSQL**.
4. Abra o banco e copie o endereço, que começa com `libsql://`. Guarde como `TAPDECK_CLOUD_DATABASE_URL`.
5. Ainda no banco, crie um **token** com leitura e escrita e **sem validade**. Guarde como `TAPDECK_CLOUD_DATABASE_TOKEN`. Ele aparece uma vez só.

**Deu certo se** você tem um endereço `libsql://…turso.io` e um token comprido, que começa com `eyJ`. O banco fica vazio: a nuvem cria as tabelas sozinha ao ligar.

## 3. E-mail (Gmail do projeto)

O Tapdeck só envia um e-mail: o link para criar uma senha nova. Use uma conta do Gmail **só para o projeto**, porque o endereço dela aparece para quem recebe.

1. Crie a conta em <https://accounts.google.com/signup> e ligue a verificação em duas etapas.
2. Gere um segredo (passo 1) e guarde como `TAPDECK_CLOUD_MAIL_SECRET`.
3. Com essa conta, abra <https://script.google.com> e clique em **Novo projeto**. Dê o nome "Tapdeck".
4. Apague o que estiver no editor, cole o código abaixo e salve (`Ctrl+S`):

```js
// Recebe o pedido da nuvem do Tapdeck e envia o e-mail por esta conta.
function doPost(request) {
  const secret = PropertiesService.getScriptProperties().getProperty('TAPDECK_CLOUD_MAIL_SECRET');
  const mail = JSON.parse(request.postData.contents);
  if (!secret || mail.secret !== secret) return answer('refused');
  MailApp.sendEmail({ to: mail.to, subject: mail.subject, body: mail.text, name: 'Tapdeck' });
  return answer('ok');
}

function answer(text) {
  return ContentService.createTextOutput(text);
}
```

5. Na barra da esquerda, abra a engrenagem (**Configurações do projeto**). Em **Propriedades do script**, adicione uma: nome `TAPDECK_CLOUD_MAIL_SECRET`, valor o segredo do item 2. Salve.
6. Clique em **Implantar › Nova implantação**. Na engrenagem ao lado de "Selecionar tipo", escolha **App da Web** e preencha:
   - **Executar como:** Eu
   - **Quem pode acessar:** Qualquer pessoa
7. Clique em **Implantar** e autorize. O Google avisa que não verificou o app, porque o app é seu: clique em **Avançado** e em **Acessar Tapdeck**.
8. Copie o **URL** do app da Web, que termina em `/exec`. Guarde como `TAPDECK_CLOUD_MAIL_URL`.

"Qualquer pessoa" parece perigoso, mas é necessário: a nuvem não tem conta no Google. Quem protege é o segredo. Sem ele, o script responde `refused` e não envia nada.

**Deu certo se**, ao colar o comando abaixo no Git Bash com o seu endereço, aparecer `refused`:

```bash
curl -sL -d '{"secret":"errado"}' "COLE_O_ENDERECO_AQUI"
```

## 4. Web e API (Render)

1. Gere mais um segredo (passo 1) e guarde como `TAPDECK_CLOUD_SETUP_INVITE`. É o convite da **sua** conta.
2. Entre em <https://dashboard.render.com> com a sua conta do GitHub.
3. Clique em **New › Blueprint** e escolha o repositório **TapDeck**. O Render lê o arquivo `render.yaml` e já sabe o que criar.
4. Ele pede cinco valores. Cole cada um da sua nota:
   - `TAPDECK_CLOUD_DATABASE_URL`
   - `TAPDECK_CLOUD_DATABASE_TOKEN`
   - `TAPDECK_CLOUD_SETUP_INVITE`
   - `TAPDECK_CLOUD_MAIL_URL`
   - `TAPDECK_CLOUD_MAIL_SECRET`
5. Confirme (**Deploy Blueprint**) e espere. A primeira vez leva alguns minutos.
6. Abra o serviço **tapdeck** e copie o endereço do topo, como `https://tapdeck.onrender.com`. Se esse nome já tiver dono, o Render acrescenta umas letras.

O segredo que assina as sessões (`TAPDECK_CLOUD_JWT_SECRET`) o Render cria sozinho. Você não precisa copiar.

**Deu certo se** a conferência passar. No terminal do projeto, com o seu endereço:

```powershell
pnpm check:cloud https://tapdeck.onrender.com
```

Ela confere HTTPS, proteção, acesso sem conta e de onde a nuvem lê o IP. Se ela mandar mudar `TAPDECK_CLOUD_PROXY_HOPS`, faça isso em **Environment**, no Render, salve, espere publicar e rode de novo. Depois, coloque o mesmo número no `render.yaml`, senão ele volta no próximo ajuste.

## 5. Chave que assina o app do celular

O Android só atualiza um app se a versão nova tiver a **mesma assinatura**. A chave é essa assinatura. Ela não tem segunda via: se você perder, os seus amigos precisam desinstalar o app para instalar o próximo.

1. Abra o Git Bash, cole tudo de uma vez e aperte Enter:

```bash
SENHA=$(openssl rand -hex 24)
MSYS_NO_PATHCONV=1 openssl req -x509 -newkey rsa:4096 -sha256 -days 10000 -noenc \
  -subj /CN=Tapdeck -keyout - -out - 2>/dev/null |
  openssl pkcs12 -export -name tapdeck -passout "pass:$SENHA" -out ~/tapdeck-chave.p12
echo "Senha da chave: $SENHA"
```

2. Guarde a senha que apareceu como `ANDROID_KEYSTORE_PASSWORD`.
3. O arquivo `tapdeck-chave.p12` está na sua pasta de usuário (`C:\Users\SeuNome`). Guarde **duas cópias em lugares diferentes**: anexado no gerenciador de senhas e em um pendrive, por exemplo. Não coloque na pasta do projeto.
4. Ainda no Git Bash, copie a chave em formato de texto:

```bash
base64 -w0 ~/tapdeck-chave.p12 | clip
```

Ela está na área de transferência, pronta para o próximo passo. Não aparece nada na tela, e é assim mesmo.

**Deu certo se** este comando mostrar `tapdeck` no meio da resposta:

```bash
openssl pkcs12 -in ~/tapdeck-chave.p12 -passin "pass:$SENHA" -nokeys | grep friendlyName
```

## 6. Segredos no GitHub

1. Abra o repositório no GitHub e vá em **Settings › Secrets and variables › Actions**.
2. Na aba **Secrets**, clique em **New repository secret** duas vezes:
   - `ANDROID_KEYSTORE_BASE64`: cole (`Ctrl+V`) o que o passo 5 copiou.
   - `ANDROID_KEYSTORE_PASSWORD`: a senha da chave.
3. Na aba **Variables**, clique em **New repository variable**:
   - `TAPDECK_CLOUD_URL`: o endereço do passo 4, com `https://` e sem nada depois. Ele não é segredo. Fica gravado dentro do app e do programa do PC.

**Deu certo se** a aba Secrets lista dois nomes, e a Variables, um. O GitHub nunca mostra de novo o valor de um segredo.

## 7. Primeiro acesso

1. Monte o endereço com o seu convite do passo 4 e abra no navegador:

```text
https://tapdeck.onrender.com/cadastro#convite=COLE_O_CONVITE_AQUI
```

2. Crie a sua conta. A primeira é a do administrador, e depois dela esse convite não serve para mais ninguém.
3. Confira o e-mail: saia da conta, clique em **Esqueci a senha** e peça o link. Ele chega em alguns minutos. Olhe também o spam.
4. Para trazer o seu deck, vá em **Configurações** e importe o backup.
5. Ainda em **Configurações › Convites**, crie um convite para cada amigo e mande o link. Cada um vale para uma conta e por 7 dias.

**Deu certo se** você entrou, recebeu o e-mail e criou um convite.

Antes de chamar alguém, publique a primeira versão (passo 8), para o botão de baixar funcionar.

## 8. Publicar uma versão nova

A **web** se publica sozinha: todo merge na `master` que passa no CI vai para o ar em alguns minutos.

O **app do celular** e o **programa do PC** saem quando você cria uma tag. No terminal do projeto, com a `master` atualizada:

```powershell
git switch master
git pull
git tag v0.2.0
git push origin v0.2.0
```

Use sempre um número maior que o anterior: `v0.2.1` para correções, `v0.3.0` para novidades. O Android recusa um número menor.

**Deu certo se:**

1. na aba **Actions** do GitHub, o trabalho **Release** ficou verde (leva de 15 a 30 minutos);
2. na página **Releases** aparece a versão com `tapdeck.apk` e `tapdeck-pc.zip`;
3. em `/baixar`, na sua web, os dois botões baixam os arquivos. O link aponta sempre para a versão mais nova.

**Como cada um atualiza:** abre `/baixar` de novo. No celular, instala por cima. No PC, fecha o Tapdeck e troca a pasta. Ninguém perde a conta nem o deck.

Antes de enviar para os amigos, instale você primeiro: no A10 e no seu PC.

## 9. Se algo der errado

| O que aconteceu                                    | O que fazer                                                                                                                                                                                       |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No Render, "Faltam variáveis de produção"          | Um dos cinco valores ficou vazio. Corrija em **Environment** e salve.                                                                                                                             |
| No Render, "Configuração inválida"                 | A mensagem diz qual variável. Costuma ser um espaço no fim ou um pedaço que faltou ao copiar.                                                                                                     |
| No Render, erro com `libsql` ou `SERVER_ERROR`     | O token do Turso não combina com o endereço. Crie outro token **nesse** banco.                                                                                                                    |
| O Render não aceita o Blueprint                    | Crie por **New › Web Service** e copie os valores do `render.yaml`: plano, região, comandos, caminho da checagem e variáveis. Em `TAPDECK_CLOUD_JWT_SECRET`, use um segredo gerado no passo 1.     |
| A web demora um minuto para abrir                  | É o plano grátis acordando. Com algum PC ligado no Tapdeck, ela não dorme.                                                                                                                        |
| O e-mail não chega                                 | Olhe o spam e os **Logs** do Render. `Apps Script refused` quer dizer que o segredo não é o mesmo nos dois lugares, ou que a implantação não está como "Qualquer pessoa".                          |
| **Release** vermelho: "TAPDECK_CLOUD_URL precisa…" | Falta a variável do passo 6, ou ela tem algo depois do endereço. Corrija e clique em **Re-run jobs**.                                                                                             |
| **Release** vermelho em `sign-apk`                 | A chave ou a senha do passo 6 está errada. Refaça os itens 2 e 4 do passo 5 com a mesma chave.                                                                                                    |
| O Android diz "App não instalado"                  | O app antigo tem outra assinatura. Desinstale e instale de novo. Se acontecer com todos, a chave mudou.                                                                                           |
| O celular não acha o PC                            | Os dois no mesmo Wi-Fi, e "Liberar no firewall" na pasta do Tapdeck.                                                                                                                              |

**Voltar a versão anterior**

- **Web:** no Render, abra o serviço, vá em **Events** e clique em **Rollback** na publicação que funcionava. O plano grátis guarda as duas últimas. Depois, corrija na `master`, senão o próximo merge traz o problema de volta.
- **App e programa do PC:** corrija e publique um número maior. Para esconder a versão ruim enquanto isso, apague-a em **Releases**: o link volta para a anterior. Quem já instalou no celular precisa esperar a corrigida.
- **Banco:** no Turso, dá para criar um banco novo com os dados de qualquer momento das últimas 24 horas. Depois, troque o endereço e o token no Render.

**Um segredo vazou**

Troque na hora. Apagar o texto do lugar onde vazou não resolve.

| Segredo                        | Como trocar                                                                                                                | O que acontece                                    |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `TAPDECK_CLOUD_DATABASE_TOKEN` | No Turso, invalide os tokens do banco e crie outro. Cole no Render.                                                        | A web para por um minuto.                         |
| `TAPDECK_CLOUD_JWT_SECRET`     | Gere outro (passo 1) e cole no Render.                                                                                     | Nada visível: as sessões se renovam sozinhas.     |
| `TAPDECK_CLOUD_MAIL_SECRET`    | Gere outro e troque **nos dois lugares**: Propriedades do script e Render.                                                 | O e-mail falha até os dois ficarem iguais.        |
| `TAPDECK_CLOUD_SETUP_INVITE`   | Nada a fazer se a sua conta já existe.                                                                                     | Ele não serve mais.                               |
| Chave do APK ou a senha dela   | Gere outra (passo 5) e troque no GitHub.                                                                                   | Todos precisam desinstalar e instalar o app.      |
| Senha de uma conta             | A pessoa troca em **Configurações** ou em **Esqueci a senha**.                                                             | Os outros navegadores e os celulares saem dela.   |
