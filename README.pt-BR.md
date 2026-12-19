<div align="center">

# 💸 FinSight

**Um monitor de finanças pessoais construído de ponta a ponta: API, banco de dados, cloud e pipelines de dados.**

🇺🇸 [Read in English](README.md)

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Status](https://img.shields.io/badge/status-em%20desenvolvimento-orange)

</div>

---

## 📖 Sobre

O FinSight permite registrar receitas e despesas, organizá-las em categorias, dividi-las por mês e, nas próximas etapas, visualizar o fluxo de caixa e planejar uma reserva de emergência.

Também é um **projeto de portfólio de aprendizado em público**: cada etapa é construída à mão, revisada por pull request e documentada aqui. O objetivo é uma arquitetura no estilo de produção que cubra desenvolvimento full-stack, DevOps/cloud e engenharia de dados, e não apenas um CRUD.

> **Status atual: Etapas 1–4 concluídas ✅ · Etapa 5 (Autenticação) é a próxima 🔜**
> A API já suporta categorias e transações. A autenticação ainda usa um usuário de teste fixo, então **não exponha esta versão na internet ainda**.

## ✨ Funcionalidades

**Disponíveis agora**
- CRUD de categorias (receita / despesa)
- CRUD de transações com validação de regras de negócio:
  - valores sempre positivos, com no máximo 2 casas decimais
  - despesas precisam ser `fixed` (fixa) ou `variable` (variável); receitas não podem ter tipo de despesa
  - a categoria precisa existir, pertencer ao usuário e ter o mesmo tipo da transação (`income` / `expense`)
- Valores monetários guardados como `NUMERIC(12,2)` (nunca `float`), com suporte a `BRL` e `USD`
- Listagem com filtros por mês, tipo e categoria, mais paginação
- Isolamento de dados por usuário: toda consulta é filtrada por `user_id`
- Esquema do banco versionado com migrations do Alembic
- Ambiente local com um único comando via Docker Compose

**Planejadas**
- Login e autenticação (JWT)
- Dashboard web com gráficos dinâmicos de entrada/saída e divisão mensal
- Planejador de reserva de emergência: meta, aporte mensal e tempo para atingir o objetivo
- Importação de extrato (CSV/OFX) e cotação USD/BRL
- Despesas recorrentes
- Deploy na AWS com Infraestrutura como Código
- Grupos compartilhados (divisão de despesas, metas em grupo)

## 🏗️ Arquitetura

Caixas contínuas existem hoje; caixas tracejadas são planejadas.

```mermaid
flowchart LR
    U([Usuário]) --> W[App web Next.js]
    W -->|HTTPS + JWT| A[API FastAPI]
    A --> D[(PostgreSQL)]
    A -.-> S[(S3 raw / parquet)]
    S -.-> E[ETL: Polars + DuckDB]
    E -.-> A

    classDef planned stroke-dasharray: 5 5,color:#888,stroke:#888
    class W,S,E planned
```

### Modelo de dados

```mermaid
erDiagram
    USERS ||--o{ CATEGORIES : possui
    USERS ||--o{ TRANSACTIONS : possui
    CATEGORIES ||--o{ TRANSACTIONS : classifica

    USERS {
        int id PK
        string email UK
        string password_hash
        datetime created_at
    }
    CATEGORIES {
        int id PK
        int user_id FK
        string name
        string kind
    }
    TRANSACTIONS {
        int id PK
        int user_id FK
        int category_id FK
        numeric amount
        string currency
        string kind
        string expense_type
        string description
        date occurred_on
        datetime created_at
    }
```

O salário é apenas uma transação com `kind = income`, o que mantém o modelo enxuto.

## 🧰 Stack

| Camada | Tecnologia | Status |
|---|---|---|
| API | Python 3.12, FastAPI, Pydantic | ✅ |
| Banco de dados | PostgreSQL 16 | ✅ |
| ORM / migrations | SQLAlchemy 2.0, Alembic | ✅ |
| Containers | Docker, Docker Compose | ✅ |
| Autenticação | JWT, hash de senha | ✅ |
| Frontend | Next.js (React) | 🔜 |
| Cloud | AWS (Lambda, S3, CloudFront, Cognito) | ⏳ |
| Infraestrutura como Código | Terraform | ⏳ |
| CI/CD | GitHub Actions | ⏳ |
| Camada de dados | Polars, DuckDB, Parquet no S3 | ⏳ |

Legenda: ✅ pronto · 🔜 próxima · ⏳ planejado

## 🚀 Como rodar

### Pré-requisitos
- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (em execução)

### Rodando localmente

```bash
git clone https://github.com/<seu-usuario>/finsight.git
cd finsight

# crie seu arquivo de ambiente e defina uma senha
cp .env.example .env            # PowerShell: Copy-Item .env.example .env

# construa e suba a API e o banco
docker compose up -d --build

# crie as tabelas
docker compose exec api alembic upgrade head
```

Seu `.env` deve definir:

```
POSTGRES_USER=finsight
POSTGRES_PASSWORD=escolha_uma_senha
POSTGRES_DB=finsight
```

### Crie o usuário de teste temporário

Até a Etapa 5 trazer o login de verdade, a API atua como o usuário `id = 1`:

```bash
docker compose exec db psql -U finsight -d finsight -c "INSERT INTO users (email, password_hash) VALUES ('teste@finsight.dev', 'placeholder');"
```

### Experimente

- Documentação interativa da API: <http://localhost:8000/docs>
- Health checks: <http://localhost:8000/health> e <http://localhost:8000/health/db>

### Parar

```bash
docker compose down        # para os containers, mantém seus dados
```
> ⚠️ `docker compose down -v` também apaga o volume do banco.

## 🔌 Visão geral da API

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/health`, `/health/db` | Saúde do serviço e do banco |
| `POST` | `/categories` | Criar categoria |
| `GET` | `/categories` | Listar categorias |
| `PUT` | `/categories/{id}` | Renomear categoria |
| `DELETE` | `/categories/{id}` | Apagar (409 se tiver transações) |
| `POST` | `/transactions` | Criar transação |
| `GET` | `/transactions` | Listar com `month=AAAA-MM`, `kind`, `category_id`, `limit`, `offset` |
| `GET` | `/transactions/{id}` | Buscar uma transação |
| `PUT` | `/transactions/{id}` | Substituir uma transação |
| `DELETE` | `/transactions/{id}` | Apagar uma transação |

Os valores monetários são devolvidos como texto (ex.: `"5000.00"`) para preservar a precisão.

## 🗂️ Estrutura do projeto

```
finsight/
├── apps/
│   └── api/
│       ├── app/
│       │   ├── routers/          # categories.py, transactions.py
│       │   ├── db.py             # engine e dependência de sessão
│       │   ├── deps.py           # usuário atual (provisório)
│       │   ├── models.py         # modelos SQLAlchemy
│       │   ├── schemas.py        # schemas Pydantic e validações
│       │   └── main.py           # aplicação FastAPI
│       ├── migrations/           # migrations do Alembic
│       ├── alembic.ini
│       ├── Dockerfile
│       └── requirements.txt
├── docker-compose.yml
├── .env.example
└── README.md
```

Adições planejadas: `apps/web` (frontend), `infra/` (Terraform), `data/` (ETL), `docs/` (ADRs e guias).

## 🗺️ Roadmap

| # | Etapa | O que é construído | Status |
|---|---|---|---|
| 1 | Ambiente e primeira API | Git, virtualenv, FastAPI, primeira imagem Docker | ✅ Concluída |
| 2 | Banco e Compose | Container PostgreSQL, volumes, conexão API ↔ banco | ✅ Concluída |
| 3 | Modelagem e migrations | Modelos SQLAlchemy, Alembic, migration inicial | ✅ Concluída |
| 4 | CRUD | Categorias e transações, validação, filtros, paginação, isolamento por usuário | ✅ Concluída |
| 5 | Autenticação | Cadastro, login, hash de senha, JWT, usuário atual real | 🔜 Próxima |
| 6 | Frontend | App Next.js, dashboard, gráficos dinâmicos, divisão mensal | ⏳ |
| 7 | Deploy na cloud | AWS, Terraform, CI/CD com GitHub Actions | ⏳ |
| 8 | Camada de dados e planejador | ETL, importação de extrato, câmbio, reserva de emergência | ⏳ |
| – | Depois | Categorização com IA, despesas recorrentes, grupos compartilhados | 💭 |

## 🧭 Práticas de engenharia

- **Uma branch por etapa**, integrada à `main` por pull request revisado (squash merge)
- **Conventional commits** (`feat:`, `fix:`, `chore:`, `docs:`, `build:`)
- **Mudanças de esquema versionadas**: o banco só muda por migrations do Alembic
- **Segredos fora do Git**: a configuração vem de variáveis de ambiente (`.env` é ignorado)
- **Validação em dois níveis**: Pydantic para o formato da requisição e regras entre campos, lógica da rota para regras que dependem do banco

## 🧠 Decisões principais

- **Postgres hospedado fora da AWS (planejado para produção).** O objetivo é custo próximo de zero depois que os créditos da AWS acabarem, e o RDS não faz parte da oferta Always Free. Compute, armazenamento, autenticação e infraestrutura ficam na AWS. Como é Postgres padrão gerenciado pelo Alembic, migrar para o RDS depois é simples.
- **Dinheiro em `NUMERIC`/`Decimal`, nunca `float`**, para evitar erros de arredondamento.
- **O `user_id` sempre vem do servidor**, nunca do corpo da requisição.

## 🔒 Limitações conhecidas

- A autenticação é provisória (usuário de teste fixo) até a Etapa 5.
- Ainda não há testes automatizados nem CI; estão planejados junto da Etapa 7.
- Totais multimoeda e cotações ainda não foram implementados.

## 📄 Licença

Ainda não definida.

---

<div align="center">

Construído passo a passo como um projeto prático de aprendizado em full-stack, cloud e engenharia de dados.

</div>
