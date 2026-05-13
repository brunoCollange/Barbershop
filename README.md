# Armazém Barbearia — Sistema de Agendamentoss

Sistema completo de agendamentos online para barbearia. Tema vintage verde escuro e bege, 100% offline (sem dependências de CDN externo).

## Tecnologias

- **Node.js** + **Express 5**
- **EJS** — templates HTML server-side
- **sql.js** — SQLite rodando em memória, persistido em arquivo local (`data/barbershop.db`)
- **bcryptjs** — hash de senhas
- **express-session** + **connect-flash** — sessões e mensagens de feedback
- **Lucide Icons** — ícones (servidos localmente)
- **Google Fonts** — Cinzel, Playfair Display, Lato (servidas localmente)

---

## Como rodar

```bash
npm install
node app.js
```

Acesse: `http://localhost:3000`

| Área | URL | Credenciais padrão |
|---|---|---|
| Site | `/` | — |
| Admin | `/admin` | `admin@barbearia.com` / `admin123` |

---

## Funcionalidades

### Área do Cliente

| Funcionalidade | Detalhe |
|---|---|
| **Home** | Exibe serviços ativos, seção de Instagram embed (SnapWidget) e botão WhatsApp flutuante |
| **Cadastro** | Nome, email, telefone e senha (mín. 6 caracteres) |
| **Login / Logout** | Sessão via cookie; admin é redirecionado para `/admin` automaticamente |
| **Agendamento** | Calendário interativo — só dias com horários disponíveis ficam clicáveis |
| **Slots de horário** | Gerados dinamicamente em intervalos de 30 min conforme configuração do admin |
| **Meus Agendamentos** | Lista todos os agendamentos do usuário logado com opção de cancelar |

**Regras de agendamento:**
- Exige login (não-autenticados são redirecionados para `/login`)
- Máximo de **2 agendamentos por mês** por usuário (excluindo cancelados)
- Verifica conflito de horário em tempo real
- Verifica se a data está bloqueada pelo admin

**Validações no cadastro:**
- Formato de email obrigatório
- Bloqueio de domínios de email descartáveis (mailinator, tempmail, yopmail etc.)
- Senhas devem coincidir e ter no mínimo 6 caracteres
- Email duplicado redireciona para login

---

### Painel Admin (`/admin`)

Todas as rotas do admin exigem role `admin` — usuários comuns são bloqueados pelo middleware.

#### Dashboard (`/admin`)
- Agendamentos do dia (nome do cliente, telefone, horário, status)
- Cards de estatísticas: agendamentos hoje, clientes cadastrados, agendamentos no mês, pendentes

#### Agendamentos (`/admin/agendamentos`)
- Lista completa com filtro por **data** e por **status**
- Atualização de status: `pending` → `confirmed` → `completed` / `cancelled`
- Link direto para WhatsApp do cliente
- Exibe até 100 registros por vez (ordem: mais recentes primeiro)

#### Clientes (`/admin/clientes`)
- Lista todos os usuários com role `client`
- Colunas: nome, email, telefone, total de agendamentos (sem cancelados), data de cadastro
- Botão direto para WhatsApp de cada cliente

#### Serviços (`/admin/servicos`)
- Criar novo serviço (nome, descrição, preço, duração em minutos)
- Editar qualquer campo de um serviço existente
- Ativar / desativar serviço (inativo não aparece na home)

**Serviços criados por padrão:**
| Serviço | Preço | Duração |
|---|---|---|
| Corte Clássico | R$ 45,00 | 30 min |
| Barba Completa | R$ 35,00 | 25 min |
| Corte + Barba | R$ 70,00 | 50 min |
| Pigmentação | R$ 80,00 | 60 min |

#### Disponibilidade (`/admin/disponibilidade`)
- Configurar horário de atendimento por **dia da semana** (seg–dom)
- Definir hora de início e fim para cada dia
- Ativar / desativar dias individualmente

**Padrão inicial:** Segunda a Sábado, 09:00 às 19:00

#### Datas Bloqueadas (`/admin/bloqueios`)
- Bloquear datas específicas (feriados, férias, eventos)
- Informar motivo do bloqueio
- Remover bloqueios existentes
- Datas bloqueadas ficam indisponíveis no calendário do cliente

---

### API interna (usada pelo calendário)

| Endpoint | Descrição |
|---|---|
| `GET /api/calendar?year=&month=` | Retorna dias da semana disponíveis e datas bloqueadas do mês |
| `GET /api/slots?date=` | Retorna horários livres para uma data específica |

---

## Banco de dados

SQLite via sql.js — arquivo salvo em `data/barbershop.db` a cada operação de escrita.

**Tabelas:**
- `users` — id, name, email, phone, password (hash), role, created_at
- `services` — id, name, description, price, duration_minutes, active
- `availability` — id, day_of_week (0=dom … 6=sáb), start_time, end_time, active
- `blocked_dates` — id, date, reason, created_at
- `appointments` — id, user_id, date, time, status, notes, created_at

---

## Design

- **Paleta:** verde escuro `#2c4a2e` + bege `#f5f0e8` + dourado `#c9a84c`
- **Fontes:** Cinzel (títulos), Playfair Display (subtítulos), Lato (corpo)
- **Ícones:** Lucide Icons
- **100% offline** — fontes e ícones servidos localmente em `public/fonts/` e `public/js/`

---

## Estrutura de arquivos

```
barbershop/
├── app.js
├── src/
│   ├── database.js           # sql.js, schema, seed, query/run helpers
│   ├── middleware/auth.js    # requireAuth, requireAdmin
│   └── routes/
│       ├── auth.js           # /login, /cadastro, /logout
│       ├── client.js         # /, /agendar, /meus-agendamentos, /api/*
│       └── admin.js          # /admin (dashboard, agendamentos, clientes, serviços, disponibilidade, bloqueios)
├── views/
│   ├── auth/                 # login.ejs, register.ejs
│   ├── client/               # home.ejs, booking.ejs, my-appointments.ejs
│   ├── admin/                # dashboard.ejs, appointments.ejs, clients.ejs, services.ejs, availability.ejs, blocked.ejs
│   └── partials/             # head.ejs, navbar.ejs, footer.ejs, flash.ejs
├── public/
│   ├── css/
│   │   ├── style.css         # tema cliente
│   │   ├── admin.css         # tema admin
│   │   └── fonts.css         # @font-face locais
│   ├── fonts/                # arquivos .woff2 (Cinzel, Playfair Display, Lato)
│   ├── js/
│   │   ├── booking.js        # calendário e seleção de slots
│   │   └── lucide.min.js     # ícones (local)
│   └── logo.png
└── data/
    └── barbershop.db         # banco SQLite (gerado automaticamente)
```

---

## Personalização

### Número de WhatsApp
Em `views/partials/footer.ejs`, altere o número no link:
```
https://wa.me/5511999999999
```
Formato: `55` + DDD + número (sem espaços ou traços).

### Instagram
Em `views/partials/footer.ejs` e `views/client/home.ejs`, altere o handle e a URL do perfil.

### Widget do Instagram (feed embed)
O sistema suporta embed via **SnapWidget** (gratuito):
1. Acesse https://snapwidget.com e conecte seu Instagram
2. Crie um widget do tipo "Feed" (grid)
3. Copie o Widget ID
4. Em `views/client/home.ejs`, substitua `COLE_SEU_WIDGET_ID_AQUI` pelo ID gerado
