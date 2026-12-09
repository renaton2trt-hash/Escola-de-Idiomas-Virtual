<div align="center">

# 🌐 SAlemanyReyes — Plataforma Full-Stack de Ensino de Idiomas Online

**Arquitetura Serverless + EdTech + PIX EMVCo + Gerador Nativo de PDF/JPEG + Automação de Comprovantes**

[![Ao Vivo](https://img.shields.io/badge/Aplicação%20ao%20Vivo-salemanyreyes--idiomas.web.app-007C89?style=for-the-badge&logo=firebase&logoColor=white)](https://salemanyreyes-idiomas.web.app)
[![Portfólio GitHub Pages](https://img.shields.io/badge/Estudo%20de%20Caso-GitHub%20Pages-F95F00?style=for-the-badge&logo=github&logoColor=white)](https://renaton2trt-hash.github.io/Escola-de-Idiomas-Virtual/)
[![Versão](https://img.shields.io/badge/Versão-1.37.0-005662?style=for-the-badge)](./CHANGELOG.md)
[![Licença MIT](https://img.shields.io/badge/Licença-MIT-10b981?style=for-the-badge)](./LICENSE)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript ES2022](https://img.shields.io/badge/JavaScript-ES2022%20Vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18%20(Zero%20Deps)-339933?style=flat-square&logo=node.js&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Hosting%20%2B%20Firestore%20%2B%20Auth-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-Automação%20Gmail%20%2B%20WhatsApp-4285F4?style=flat-square&logo=google&logoColor=white)
![WCAG AAA](https://img.shields.io/badge/Acessibilidade-WCAG%20AAA-007C89?style=flat-square)

</div>

---

## 🎯 Visão Geral do Case

A **SAlemanyReyes** é uma plataforma web **full-stack em produção** projetada e desenvolvida de ponta a ponta por **Renato Silva Pereira** para a escola online do **Prof. Samuel Alemany Reyes** (professor nativo americano residente no Brasil, especializado em aulas particulares ao vivo de **Inglês e Espanhol**).

O desafio foi criar um produto completo de **EdTech + Gestão Escolar + Pagamento Seguro + Automação Pós-Pagamento** mantendo **custo operacional zero de infraestrutura** (Firebase Spark + Google Apps Script), **zero dependências de frameworks pesados no frontend/backend** e **segurança rigorosa de dados pessoais (LGPD)**.

> 🔗 **Aplicação em produção:** https://salemanyreyes-idiomas.web.app  
> 📖 **Página interativa de Portfólio (GitHub Pages):** https://renaton2trt-hash.github.io/Escola-de-Idiomas-Virtual/

---

## 📸 Galeria da Aplicação em Produção

### Desktop — Portal Institucional, Planos e Comprovante Oficial (PDF/JPEG)
| Página Inicial (Hero, Big Numbers & Card Sticky) | Planos Dinâmicos & Diferenciais |
| :---: | :---: |
| ![Home Desktop](./docs/screenshots/portfolio_home_desktop.png) | ![Planos Desktop](./docs/screenshots/portfolio_planos_desktop.png) |

| Comprovante Oficial (PDF Binário & JPEG — PIX R$ 1,00) | Versão Mobile App / PWA (`390px`, Zero Overflow) |
| :---: | :---: |
| ![Comprovante PDF/JPEG](./docs/screenshots/portfolio_comprovante_desktop.png) | <img src="./docs/screenshots/portfolio_home_mobile.png" width="240" alt="Home Mobile" /> |

---

## ✨ Destaques de Engenharia

| Módulo | O que foi construído | Destaque Técnico |
| :--- | :--- | :--- |
| **💳 PIX Banco Central (EMVCo)** | Geração dinâmica de QR Code + *Copia e Cola* com normalização DICT (`+55`, CPF, CNPJ, e-mail, EVP) | Cálculo nativo de **CRC16-CCITT** em [`public/pix.js`](./public/pix.js) + trava contra pagamento duplicado em **3 camadas** (in-flight, `localStorage` e documento imutável `payment_locks/{sha256}` no Firestore). |
| **🧾 Comprovante PDF + JPEG Nativo** | Emissão de comprovante oficial com protocolo, plano, valor pago, CNPJ e código de autenticação digital | Renderização em **Canvas HTML5 (`1200×1480px`)** + **gerador binário de `%PDF-1.4` (`/DCTDecode`) escrito em JavaScript puro**, sem nenhuma biblioteca externa ([`public/receipt.js`](./public/receipt.js)). |
| **⚡ Automação Pós-Pagamento** | Envio automático do comprovante (`.pdf` + `.jpg` anexados) por **E-mail (Gmail)** e suporte a **WhatsApp API** ao confirmar pagamento | Integração segura via `settings/automation` (estritamente privado no Firestore) + webhook serverless em [`automation/SAlemanyReyes_AutoReceipt_AppsScript.gs`](./automation/SAlemanyReyes_AutoReceipt_AppsScript.gs) compatível com Meta Cloud API, Evolution API, Z-API, Make e n8n. |
| **▶️ Degustação YouTube (2 min)** | Sala de prévias de aulas gravadas onde o aluno assiste sem sair da plataforma | **YouTube IFrame Player API** (`youtube-nocookie.com`) com escudo transparente anti-redirecionamento, controles próprios (`00:00–02:00`), miniaturas automáticas e corte definitivo aos 120s. |
| **🔎 Busca Inteligente Instantânea** | Barra de pesquisa no cabeçalho com resultados em tempo real e acesso rápido | Indexação dinâmica sem sensibilidade a acentos (`NFD`) abrangendo planos do Firestore, cursos, vídeos gravados, planos de aula PDF, FAQ e políticas legais. |
| **📅 Agendamento Sem Conflitos** | Sugestão interativa de dias/horários com detecção de conflitos em tempo real | Projeções públicas sanitizadas (**zero PII** em `public_teachers` e `busy_slots`) + motor que recomenda até 8 horários alternativos livres com 1 clique. |
| **🎥 Sala de Vídeo WebRTC** | Videoaula ao vivo com câmera/microfone, compartilhamento de tela, chat e quadro de vocabulário salvo | WebRTC nativo (`getUserMedia` / `getDisplayMedia`) + integração opcional Jitsi / Meet / Zoom em [`public/videoRoom.js`](./public/videoRoom.js). |
| **♿ Acessibilidade & SEO** | **Modo Alto Contraste (WCAG AAA)**, controle de fonte (`A− / 100% / A+`), PWA e Schema.org | Persistência em `localStorage`, alternador manual Desktop/Mobile, `manifest.json`, `robots.txt` (bloqueando `/admin`) e `sitemap.xml`. |

---

## 🏗️ Arquitetura do Sistema

```mermaid
flowchart LR
  subgraph Publico["Portal Público (Sem Login)"]
    Home["/ · Home Institucional & Busca"]
    Aulas["/aulas · Metodologia"]
    Gravadas["/gravadas · YouTube Embutido (2 min)"]
    Apoio["/apoio · Planos de Aula PDF & FAQ"]
    Matricula["/matricula · PIX EMVCo + Trava SHA-256"]
    Agendar["/agendar · Agenda Sem Conflitos"]
  end

  subgraph Admin["Área Administrativa Privada (/admin)"]
    Auth["Firebase Auth (Google Sign-In)"]
    Panel["Gestão Escolar, Matrículas & Logs"]
    Receipt["Gerador Nativo PDF 1.4 & JPEG"]
    Video["Sala WebRTC + Vocabulário"]
  end

  subgraph Cloud["Google Firebase (southamerica-east1)"]
    Rules["Firestore Rules (RBAC + Zero-PII)"]
    DB["Cloud Firestore (Tempo Real)"]
    Hosting["Firebase Hosting (CDN + HTTPS)"]
  end

  subgraph Auto["Automação Serverless"]
    GAS["Google Apps Script / Webhook"]
    Mail["Gmail (PDF + JPEG Anexados)"]
    WA["WhatsApp API (Meta / Evolution / Z-API)"]
  end

  Publico -->|Leitura pública sem PII| Rules
  Publico -->|Create protegido + SHA-256 lock| Rules
  Auth --> Panel
  Panel --> Video
  Panel --> Receipt
  Panel -->|CRUD Admin + settings/automation| Rules
  Rules --> DB
  Receipt -->|POST Base64 + Secret| GAS
  GAS --> Mail
  GAS --> WA
```

---

## 🔐 Segurança, RBAC e Conformidade LGPD

As regras em [`firestore.rules`](./firestore.rules) aplicam defesa em profundidade:

- **Zero PII nas coleções públicas:** visitantes leem apenas `plans`, `settings/checkout`, `public_teachers`, `busy_slots` e `preview_lessons`.
- **Segregação de credenciais de automação:** `settings/automation` (URL do webhook e segredo) tem leitura e escrita **exclusivas para administradores autenticados (`isAdmin()`)**, jamais expostas ao público.
- **Anti-fraude em formulários públicos:** `enrollments` e `schedule_requests` aceitam apenas `create` público com campos travados (`paymentStatus == 'aguardando_pagamento'`, `approvalStatus == 'pendente'`, `studentId == ''`), impedindo auto-aprovação.
- **Trava imutável contra pagamento duplicado:** `payment_locks/{sha256}` (hash de `e-mail + plano + data`) impede cobranças duplicadas sem armazenar nenhum dado pessoal.
- **Auditoria imutável (`access_logs`):** registros append-only (`update: false`, `delete: false`) para logins, tentativas negadas, alterações de PIX/planos e envios automáticos de comprovantes, com exportação CSV.
- **Zero dados bancários/cartão armazenados:** pagamentos PIX ocorrem no app do banco do aluno.

---

## 📁 Estrutura do Repositório

```text
salemanyreyes-idiomas/
├── docs/                                # Portfólio interativo (GitHub Pages) + screenshots reais
│   ├── index.html                       # Landing page de estudo de caso
│   └── screenshots/                     # Capturas Desktop e Mobile em produção
├── public/                              # Frontend estático (Firebase Hosting + fallback Node.js)
│   ├── index.html                       # SPA multi-rota, SEO, Schema.org e UI Portal/Admin
│   ├── styles.css                       # Design System Azul Turquesa + Laranja + WCAG AAA
│   ├── portal.js                        # Roteamento público, busca inteligente, player YouTube e checkout
│   ├── app.js                           # Painel Admin completo, CRM escolar, logs e automação
│   ├── receipt.js                       # Canvas JPEG 1200×1480 + PDF 1.4 binário puro + disparo automático
│   ├── pix.js                           # PIX EMVCo/BACEN (normalização DICT + CRC16-CCITT)
│   ├── lessonPlans.js                   # Planos de aula (Aluno & Professor) + ficha PDF
│   ├── videoRoom.js                     # Sala de videoaula WebRTC + chat + vocabulário
│   ├── firebase-client.js               # Firebase Auth + Firestore realtime + payment_locks
│   ├── api.js                           # Cliente REST para modo servidor local / offline
│   └── prof-samuel.jpg                  # Retrato institucional otimizado com privacidade de fundo
├── automation/
│   ├── SAlemanyReyes_AutoReceipt_AppsScript.gs  # Webhook gratuito Gmail + WhatsApp API
│   └── COMO_ATIVAR_AUTOMACAO.md         # Guia de ativação em 2 minutos
├── server.js                            # Servidor Node.js nativo (zero dependências) para uso local
├── firestore.rules                      # Regras de segurança Cloud Firestore (RBAC + LGPD)
├── firebase.json                        # Hosting rewrites SPA + headers Cache-Control
├── publicar_github.mjs                  # Publicador automático via GitHub REST API
├── DEPLOY_FIREBASE.md                   # Guia de deploy no Firebase
├── CHANGELOG.md                         # Histórico detalhado (v1.0.0 → v1.37.0)
└── LICENSE                              # Licença MIT
```

---

## 🚀 Como Executar Localmente

Pré-requisito: **Node.js `>= 18.0.0`** (nenhum `npm install` é necessário — zero dependências externas).

```bash
git clone https://github.com/renaton2trt-hash/Escola-de-Idiomas-Virtual.git
cd Escola-de-Idiomas-Virtual
npm start
```

- **Portal Público:** `http://localhost:3456`
- **Painel Administrativo:** `http://localhost:3456/admin`
- **Verificação de sintaxe:** `npm run check`

---

## 👨‍💻 Autor & Créditos

- **Arquitetura, Design & Desenvolvimento Full-Stack:** **Renato Silva Pereira** — [`@renaton2trt-hash`](https://github.com/renaton2trt-hash) · [Portfólio](https://renaton2trt-hash.github.io/Portfolio-PRINCIPAL/) · [LinkedIn](https://www.linkedin.com/in/renato-silva-pereira-analisededados) · `renato.n2.trt@gmail.com`
- **Cliente / Coordenação Pedagógica:** **Prof. Samuel Alemany Reyes** — SAlemanyReyes Ensino de Idiomas Online (CNPJ `66.454.598/0001-05`)
- **Licença:** [MIT](./LICENSE)
