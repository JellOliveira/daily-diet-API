# Daily Diet API

API para controle de dieta diaria, desenvolvida como desafio da trilha de Node.js da Rocketseat (modulo Criando APIs RESTful com Node.js).

## Sobre o desafio

A aplicacao permite que um usuario registre as refeicoes feitas ao longo do dia, marcando se cada uma esta dentro ou fora da dieta, e acompanhe metricas sobre o proprio progresso.

Layout de referencia (aplicativo React Native que consumiria esta API): https://www.figma.com/community/file/1218573349379609244/daily-diet-desafio-react-native

## Funcionalidades

- Criacao de usuario
- Identificacao do usuario entre requisicoes via cookie de sessao
- Registro, edicao, exclusao, listagem e visualizacao de refeicoes
- Metricas do usuario: total de refeicoes, total dentro da dieta, total fora da dieta e melhor sequencia de refeicoes dentro da dieta

## Regras de negocio

- O usuario e identificado entre requisicoes por um cookie de sessao gerado na criacao do cadastro, sem necessidade de login e senha
- Toda refeicao pertence a um unico usuario
- Um usuario so pode visualizar, editar e apagar as proprias refeicoes

## Stack

- Node.js e TypeScript
- Fastify
- Knex, com SQLite
- Zod para validacao de dados
- Vitest e Supertest para os testes automatizados

## Como rodar o projeto

```bash
npm install
cp .env.example .env
npm run knex migrate:latest
npm run dev
```

A API sobe em `http://localhost:3333`.

## Como rodar os testes

```bash
npm install
cp .env.example .env.test
```

Depois, edite o `.env.test` recem criado trocando `NODE_ENV` para `test` e `DATABASE_URL` para um arquivo separado (por exemplo `./db/test.db`), para nao misturar com o banco de desenvolvimento. Em seguida:

```bash
npm test
```

Os testes sao end to end, batendo direto nas rotas HTTP, e cuidam de rodar as migrations automaticamente antes de cada teste.

## Rotas

| Metodo | Rota | Descricao |
|---|---|---|
| POST | /users | Cria um usuario e devolve o cookie de sessao |
| POST | /meals | Registra uma nova refeicao |
| GET | /meals | Lista as refeicoes do usuario autenticado |
| GET | /meals/metrics | Retorna as metricas do usuario autenticado |
| GET | /meals/:mealId | Retorna uma refeicao especifica |
| PUT | /meals/:mealId | Edita uma refeicao |
| DELETE | /meals/:mealId | Apaga uma refeicao |
