# 🌍 Explorador de Países - Guia de Viagens e Destinos

Aplicativo em **React Native (Expo)** + **Firebase** para explorar países do mundo
(REST Countries API v3.1) e montar roteiros pessoais ("Quero Visitar" / "Visitados") salvos no Firestore.
Roda no celular (Expo Go) e no navegador (Expo Web).

## Funcionalidades
- **Login e cadastro com E-mail/Senha** (Firebase Auth), com mensagens de erro em português.
- **Login com Google (SSO)** pelo botão "Continuar com Google" (`GoogleAuthProvider` + `signInWithPopup`).
- **Encerrar sessão com animação**: confirmação → tela de saída animada (globo girando, avião cruzando a
  tela e "Até a próxima viagem!") → `signOut` → volta para o login.
- **Lista de países** com filtro por continente e **busca bilíngue**: aceita o nome em português ou inglês,
  sem diferenciar acentos e maiúsculas ("japão", "Japao" e "Japan" encontram o mesmo país).
- **"Sem resultados" que ajuda**: se a busca não acha nada no continente selecionado, o app mostra onde o país
  foi encontrado (ex.: "Encontrado em: Ásia (1)") e oferece "Ver em Ásia" e "Buscar em todos os continentes".
  Se não achar em lugar nenhum, oferece "Limpar busca".
- **Bandeiras sempre visíveis**: se a imagem da API falhar (ex.: Afeganistão), o app tenta o SVG, depois o
  `flagcdn.com` pelo código de 2 letras e, por último, mostra um ícone de bandeira (`FlagImage.js`).
- **Detalhes do país**: capital, região, sub-região, população, idiomas, moedas e fusos horários.
- **Roteiros no Firestore**: salvar como "Quero Visitar" ou "Visitado", com notas; no perfil, editar notas,
  trocar o status ou excluir.
- **Próximos passos depois de salvar**: em vez de um alerta, aparece um painel "Salvo!" com
  **Voltar para os países**, **Planejar viagem** (só para "Quero Visitar") e **Ver meus roteiros**.
- **Planejamento de viagem** (botão "Planejar viagem" no painel pós-salvar ou em cada país do perfil),
  com salvamento automático e indicador "Salvando... / Salvo":
  - **Guiado em 3 etapas:** um indicador no topo (1 Cronograma → 2 Checklist → 3 Orçamento) mostra a etapa
    atual e marca com ✓ as concluídas; o rodapé fixo tem **Voltar**, **Próximo: ...** e, no fim,
    **Concluir planejamento**.
  - **Cronograma dia a dia:** datas de início e fim geram Dia 1, Dia 2... (até 60 dias). Uma faixa de dias
    rolável mostra cada data e quantas atividades ela tem; a tela exibe **um dia por vez**, com
    **Dia anterior / Próximo dia**. Em cada dia, atividades com horário e tipo (Atração, Restaurante,
    Transporte, Outro), ordenadas pelo horário.
  - **Checklist personalizado:** já vem com Comprar passagens, Reservar hotel, Tirar visto, Seguro viagem e
    Fazer mala; dá para marcar, adicionar e remover tarefas, com barra de progresso.
  - **Orçamento:** Hospedagem, Alimentação, Passeios e Transporte em BRL, USD ou EUR, com o total convertido
    automaticamente para a moeda local do país pela cotação do dia.
- **Layout responsivo**: lista em grade de 1 a 4 colunas e telas centralizadas em tablet e navegador.

## Stack
- React Native + Expo (JavaScript), apenas componentes funcionais e Hooks
- `@react-navigation/native` + `stack` + `drawer` (combinados)
- Firebase v9+ Modular SDK (`firebase/auth` E-mail/Senha + Google, `firebase/firestore`)
- `@expo/vector-icons` (Ionicons) e `Animated` do React Native (animação de logout)
- `react-native-web` para rodar no navegador

## Estrutura
```
App.js                      # NavigationContainer
firebaseConfig.js           # credenciais e inicialização do Firebase (Auth + Firestore)
firestore.rules             # regras de segurança do Firestore
src/
  components/  CountryCard.js · RegionFilter.js · LoadingIndicator.js · LogoutButton.js · FlagImage.js
    planner/   ItineraryTab.js · ChecklistTab.js · BudgetTab.js   # abas do planejamento
  screens/     LoginScreen.js · HomeScreen.js · DetailsScreen.js · ProfileScreen.js · TripPlannerScreen.js
  navigation/  AppNavigator.js · DrawerNavigator.js · HomeStack.js · ProfileStack.js
  services/    api.js · firestoreService.js · currencyService.js
  hooks/       useAuth.js · useCountries.js · useResponsive.js · useTripPlan.js · useExchangeRate.js
  utils/       alerts.js    # Alert no celular, window.alert/confirm no navegador
               dates.js     # datas DD/MM/AAAA <-> ISO, máscaras de data/hora
               planner.js   # categorias, checklist sugerido e cálculos do planejamento
  theme.js                  # paleta de cores
```

### Fluxo de navegação
```
AppNavigator (useAuth)
 ├─ LoginScreen                      (usuário deslogado: e-mail/senha ou Google)
 └─ DrawerNavigator                  (usuário logado)
     ├─ "Início" → HomeStack
     │     ├─ HomeScreen             (botão de sair no cabeçalho)
     │     └─ DetailsScreen          (painel pós-salvar → lista, planejamento ou perfil)
     ├─ "Meu Perfil / Roteiros" → ProfileStack
     │     ├─ ProfileScreen          (botão de sair no cabeçalho e na tela)
     │     └─ TripPlannerScreen      (Cronograma · Checklist · Orçamento)
     └─ botão "Sair" customizado     (LogoutButton com animação)
```

## Autenticação

### E-mail/Senha
`createUserWithEmailAndPassword` (cadastro) e `signInWithEmailAndPassword` (login), em `LoginScreen.js`.

### Google (SSO)
O botão **"Continuar com Google"** abre o popup de contas do Google (`signInWithPopup`).
No perfil aparecem o nome e a foto da conta Google.

- **Navegador:** funciona normalmente.
- **Celular (Expo Go):** o botão mostra um aviso para usar e-mail e senha. O Expo Go não permite login
  com Google; para isso é preciso um *development build* com credenciais OAuth do Google Cloud.

Na web, o Auth é criado com `getAuth`, que inclui o `popupRedirectResolver` exigido pelo
`signInWithPopup`. No celular, `initializeAuth` + `AsyncStorage` mantém o usuário logado.

### Logout com animação
`src/components/LogoutButton.js` tem três variantes, usadas em quatro lugares:

| Variante | Onde aparece |
|----------|--------------|
| `icon`   | cabeçalho da tela Início e do Meu Perfil |
| `button` | botão vermelho "Encerrar sessão" dentro do Meu Perfil |
| `drawer` | item "Sair" no rodapé do menu lateral |

Ao confirmar, um `Modal` exibe a animação (feita com `Animated`) por cerca de 1,6 s e só então chama
`signOut(auth)`. O `useAuth` detecta a saída e o `AppNavigator` volta para a `LoginScreen`.

## Endpoints utilizados (REST Countries v3.1)
Todos com `?fields=name,flags,capital,region,subregion,population,languages,currencies,timezones,cca3`
- Todos: `https://restcountries.com/v3.1/all`
- Por região: `https://restcountries.com/v3.1/region/{region}`
- Por nome: `https://restcountries.com/v3.1/name/{nome}`
- Por código: `https://restcountries.com/v3.1/alpha/{cca3}`

### Busca bilíngue
A API só busca nomes em inglês (`/name/{nome}`). Para aceitar português, o app carrega a lista completa uma
única vez, junto com as traduções (`/all?fields=cca3,translations`), e filtra localmente comparando
`name.common`, `name.official` e `translations.por` sem acentos (`searchCountries` em `api.js`).

Se a API oficial falhar, o app usa automaticamente o espelho
`https://studies.cs.helsinki.fi/restcountries/api/all` (mesmo formato v3.1) e filtra os dados localmente.

## Cotação de moedas (orçamento)
`src/services/currencyService.js` busca quanto vale 1 unidade da moeda do usuário (BRL, USD ou EUR) na moeda
local do país (a primeira do campo `currencies`). APIs públicas, sem chave:
- `https://open.er-api.com/v6/latest/{MOEDA}`
- reserva: `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/{moeda}.json`

## Firestore - coleção `trips`
Documento com id `{uid}_{cca3}` (evita duplicar o mesmo país para o mesmo usuário):

| Campo        | Tipo      | Descrição                          |
|--------------|-----------|------------------------------------|
| uid          | string    | dono do registro                   |
| countryCode  | string    | código cca3                        |
| countryName  | string    | nome do país                       |
| capital      | string    |                                    |
| region       | string    |                                    |
| flagUrl      | string    | URL da bandeira (png)              |
| status       | string    | `want` (Quero Visitar) / `visited` |
| notes        | string    | notas do usuário                   |
| cca2         | string    | código de 2 letras (bandeira reserva) |
| currencies   | map       | moedas do país (orçamento)         |
| startDate    | string    | início da viagem (`AAAA-MM-DD`)    |
| endDate      | string    | fim da viagem (`AAAA-MM-DD`)       |
| itinerary    | map       | `{ "1": [{ id, time, title, type }], "2": [...] }` (atividades por dia) |
| checklist    | array     | `[{ id, text, done }]`             |
| budget       | map       | `{ baseCurrency, lodging, food, tours, transport }` |
| createdAt    | timestamp |                                    |
| updatedAt    | timestamp |                                    |

O planejamento é salvo automaticamente pelo hook `useTripPlan`: as mudanças são agrupadas por 0,8 s
(debounce) e gravadas com `updateDoc`; ao voltar para o perfil, o que estiver pendente é gravado na hora.

As regras (`firestore.rules`) só permitem que cada usuário leia e altere os próprios roteiros.

## 🚀 Tutorial: como rodar o projeto
O Firebase já está configurado no código: basta seguir os passos abaixo.

### Passo 1 - Instale o Node.js e o Git (só na primeira vez)
- **Node.js:** baixe a versão **LTS** em <https://nodejs.org> e instale (pode clicar em "Next" em tudo).
- **Git:** baixe em <https://git-scm.com/downloads> e instale com as opções padrão.

Feche e abra o terminal (PowerShell no Windows) e confira se os dois respondem com um número de versão:
```bash
node -v
git --version
```

### Passo 2 - Baixe o projeto
No terminal, vá para a pasta onde quer guardar o projeto e rode:
```bash
git clone https://github.com/DimitriRamos/entrega2mobile.git
cd entrega2mobile
```
> Se aparecer `already exists`, já existe uma pasta com esse nome. Use outro nome:
> `git clone https://github.com/DimitriRamos/entrega2mobile.git entrega2mobile-novo` e depois `cd entrega2mobile-novo`.

### Passo 3 - Instale as dependências
```bash
npm install
```
Demora alguns minutos. Avisos de *vulnerabilities* ou *install-scripts* no final são normais e podem ser ignorados.
**Não rode** `npm audit fix --force`: ele troca as versões e quebra o projeto.

### Passo 4 - Inicie o app
```bash
npx expo start
```
Aparece um QR Code no terminal. **Deixe esse terminal aberto** enquanto usa o app.

### Passo 5 - Abra o app
- **No navegador:** com o terminal do passo 4 selecionado, aperte a tecla **`w`**. Abre em `http://localhost:8081`.
- **No celular:** instale o app **Expo Go** (Play Store / App Store) e escaneie o QR Code. O celular precisa
  estar no **mesmo Wi-Fi** do PC. Se não conectar, pare com `Ctrl+C` e rode `npx expo start --tunnel`.

### Passo 6 - Use o app
1. Clique em **Cadastre-se** e crie uma conta (senha com 6+ caracteres) **ou** clique em **Continuar com Google**
   (só no navegador).
2. Busque um país em português ou inglês (ex.: `Japão` ou `Japan`) ou filtre por continente.
3. Abra um país, escolha **Quero Visitar** ou **Visitado**, escreva uma nota e clique em **Salvar no roteiro**.
   No painel que aparece, escolha **Voltar para os países**, **Planejar viagem** ou **Ver meus roteiros**.
4. Abra o menu **☰ › Meu Perfil / Roteiros** para ver, editar ou excluir seus países.
5. Clique em **Planejar viagem** e siga as 3 etapas com o botão **Próximo** no rodapé: defina as datas e
   adicione atividades dia a dia, marque o checklist e preencha o orçamento (tudo é salvo sozinho).
   No fim, clique em **Concluir planejamento**.
6. Para sair, clique no ícone de sair no cabeçalho ou em **Sair** no menu e veja a animação de saída.

### Para atualizar o projeto depois
Na pasta do projeto, pare o app com `Ctrl+C` e rode:
```bash
git pull
npm install
npx expo start
```

### Usando outro projeto Firebase
1. No [Console do Firebase](https://console.firebase.google.com/), crie um projeto e um **App Web**
   (sem Firebase Hosting) e copie os valores do `firebaseConfig` para `firebaseConfig.js`.
2. Em **Authentication › Método de login**, ative **E-mail/senha** e **Google** (escolha o e-mail de
   suporte do projeto).
3. Em **Authentication › Configurações › Domínios autorizados**, confirme que `localhost` está na lista.
4. Em **Firestore Database**, crie o banco e, na aba **Regras**, publique o conteúdo de `firestore.rules`.

## Problemas comuns
| Erro | Causa / solução |
|------|-----------------|
| `auth/operation-not-allowed` | Provedor desativado: ative E-mail/senha ou Google em Authentication › Método de login. |
| `auth/unauthorized-domain` | Adicione o domínio em Authentication › Configurações › Domínios autorizados. |
| Popup do Google não abre | O navegador bloqueou o popup: permita popups para o site. |
| `Database '(default)' not found` | Crie o banco no Firestore. |
| `Missing or insufficient permissions` | Publique as regras de `firestore.rules`. |
| Lista de países não carrega | Desative bloqueadores de anúncio para o site e recarregue com Ctrl+Shift+R. |
