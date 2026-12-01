
<!-- ===== README.md — na raiz do repositório, com esse nome exato ===== -->

# GoTrip

Aplicativo desenvolvido para ajudar as pessoas a organizar suas viagens de maneira simples e prática, reunindo informações importantes em um só lugar.

## O problema

Organizar uma viagem pode ser complicado, principalmente quando é necessário pesquisar destinos e reunir informações em diferentes lugares. O GoTrip foi desenvolvido para facilitar esse processo, ajudando os usuários a planejar e organizar suas viagens em um só aplicativo.

## Telas

| Tela | O que faz |
|---|---|
| Home | Apresenta o aplicativo e suas principais opções. |
| Cadastro | Permite que novos usuários criem uma conta. |
| Login | Permite que os usuários acessem suas contas. |
| Destinos | Apresenta opções de destinos para conhecer e visitar. |
| Cidades e atrações | Exibe informações detalhadas dos destinos e pontos turísticos. |
| Mapa | Mostra atrações por cidade em um mapa interativo. |
| Agenda | Permite planejar atividades por dia. |
| Perfil | Exibe e atualiza viagens e lugares salvos no navegador. |
| Ajuda e equipe | Reúne orientações de uso e informações sobre as criadoras. |

## Tecnologias

- React
- Vite
- JavaScript
- CSS

## Como rodar

1. Instale o Node.js (versão 20 ou superior).
2. Na pasta do projeto, instale as dependências:
   `npm install`
3. Inicie o servidor local:
   `npm run dev`
4. Abra o endereço informado pelo Vite no navegador.

Para gerar a versão de produção, execute `npm run build`. Os arquivos finais ficam em `dist/`.

## Supabase

O esquema inicial do banco está em [`supabase/schema.sql`](./supabase/schema.sql). Execute o arquivo no SQL Editor do projeto Supabase. Ele cria o catálogo de cidades e atrações, perfis, viagens, itens da agenda, lugares salvos e preferências, com RLS habilitado. O catálogo permite leitura pública; os dados pessoais só podem ser acessados pelo usuário autenticado correspondente.

Para conectar o frontend:

1. Copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` com os valores do projeto Supabase.
2. Reinicie o Vite com `npm run dev`. No Vercel, configure as mesmas variáveis em **Settings → Environment Variables** e faça um novo deploy.
3. Em **Authentication → URL Configuration** no Supabase, permita os redirecionamentos de confirmação e recuperação de senha. Adicione, entre as URLs permitidas:
   - `http://localhost:5173/redefinir-senha`
   - `https://go-trip-equipe.vercel.app/redefinir-senha`

O cadastro e login usam Supabase Auth; perfil, viagens, lugares visitados, agenda e preferências são lidos e gravados no Supabase. O SDK mantém tokens de sessão no navegador para preservar o login, mas os dados pessoais ficam no servidor. Nunca use uma chave `service_role` no frontend.

Contas e dados que foram salvos anteriormente no `localStorage` não são migrados automaticamente. Os usuários precisam criar uma conta no Supabase Auth; viagens e lugares antigos devem ser cadastrados novamente.

## Quem fez o quê

| Integrante | Parte |
|---|---|
| Isabella | Desenvolvimento das telas e organização do projeto. |
| Salomé | Desenvolvimento das telas e organização do projeto. |

## Status

- [x] Estrutura das telas do projeto
- [x] Home
- [x] Cadastro
- [x] Login
- [x] Destinos
- [x] Perfil
- [ ] Revisar e testar todas as funcionalidades
