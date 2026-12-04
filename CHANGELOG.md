# Changelog — SAlemanyReyes Plataforma de Idiomas

Todas as alterações relevantes do projeto estão documentadas neste arquivo seguindo versionamento semântico simplificado.

---

## [1.37.0] — 2026-12-04
### Adicionado
- **Automação de Envio de Comprovantes (PDF + JPEG) por E-mail e WhatsApp**:
  - Nova configuração privada no Firestore (`settings/automation`) protegida por `firestore.rules` exclusivamente para administradores (`isAdmin()`).
  - Painel **⚡ Automação** no `/admin` com geração de chave secreta, cópia em 1 clique do script pronto para Google Apps Script, seleção de formato (`PDF + JPEG`, `PDF`, `JPEG`) e botão de teste real (`PIX R$ 1,00`).
  - Backend serverless pronto em `automation/SAlemanyReyes_AutoReceipt_AppsScript.gs` com envio gratuito de anexos reais (`.pdf` + `.jpg`) via Gmail (`GmailApp`) e suporte nativo opcional a **WhatsApp Cloud API (Meta)**, **Evolution API** e **Z-API**.
  - Disparo automático em segundo plano ao confirmar pagamentos no `/admin` com registro na auditoria imutável (`COMPROVANTE_ENVIADO_AUTO`).
- **Portfólio Profissional & GitHub Pages (`docs/index.html`)**: estudo de caso interativo com galeria real Desktop/Mobile, arquitetura e publicador automático (`publicar_github.mjs`).

---

## [1.36.0] — 2026-12-04
### Alterado / Segurança
- Removido completamente o botão flutuante `← Painel Admin` (`#portalBackToAdminBtn`) do portal público, garantindo zero exposição de elementos administrativos nas rotas públicas.

---

## [1.35.0] — 2026-12-04
### Adicionado / Corrigido
- **Gerador Nativo de Comprovante Oficial em PDF Binário (`%PDF-1.4`) e JPEG (`1200×1480px`)** em `public/receipt.js`, 100% em JavaScript puro (zero bibliotecas externas):
  - Pré-geração instantânea em memória (eliminando bloqueio de pop-ups no navegador).
  - Campo editável de **WhatsApp de destino** direto no modal de comprovante.
  - Compartilhamento nativo com arquivo anexado via Web Share API no celular e download automático + cópia para `Ctrl+V` + abertura da conversa do contato no Desktop.
  - Gravação automática do resumo do comprovante (protocolo, tipo de plano, valor pago e autenticação digital) na ficha do contato do aluno.

---

## [1.32.0] — 2026-12-03
### Adicionado / Corrigido
- **Busca Inteligente Instantânea no Cabeçalho** (`public/portal.js`):
  - Pesquisa sem sensibilidade a acentos (`NFD`) em todo o catálogo da plataforma (planos dinâmicos do Firestore, cursos/idiomas, aulas gravadas, planos de aula PDF, FAQ, matrícula, agendamento e documentos legais).
  - Painel de sugestões rápidas ao clicar na lupa mesmo com o campo vazio, navegação por teclado (`↑/↓/Enter/Esc`), botão de limpar (`×`) e ajuste responsivo com `z-index` acima da aba lateral mobile.

---

## [1.30.0] — 2026-12-03
### Adicionado / Alterado
- **Player YouTube Embutido Sem Sair da Plataforma (`v29`)**: migração das aulas gravadas para a **YouTube IFrame Player API** (`youtube-nocookie.com`, `controls: 0`, `rel: 0`, `disablekb: 1`, `fs: 0`) com camada transparente bloqueando redirecionamento externo, controles próprios (Play/Pause, barra `00:00–02:00`, Som), miniaturas automáticas (`i.ytimg.com`) e trava rígida de 2 minutos.
- **Identidade Visual Padronizada em Azul Turquesa + Laranja CTA (`v22–v28`)**:
  - Layout institucional completo com tipografia `Montserrat`, Hero com Big Numbers sobrepostos, Card Sticky lateral, cards horizontais de planos, seção de diferenciais com vitrine de vídeo e rodapé 4 colunas com CNPJ `66.454.598/0001-05` e e-mail `alemanyjrsamuel@gmail.com`.
  - Padronização das bordas, barras superior/inferior mobile, cabeçalhos de modais/drawer, menu hambúrguer e lupa de busca em **Azul Turquesa** (`#007C89` / `#0097A7` / `#00B8C5`), botões de ação em **Laranja CTA** (`#F07E26 → #F95F00`) e botão flutuante do WhatsApp com animação **Radar** (`#00C800`).

---

## [1.18.0] — 2026-12-02
### Adicionado
- **Páginas dedicadas com roteamento amigável (`history.pushState`)**: `/`, `/aulas`, `/apoio`, `/gravadas`, `/matricula`, `/agendar`.
- **Bloqueio de pagamentos duplicados em 3 camadas**: trava em voo, trava local com recuperação do PIX já gerado e trava imutável no Firestore via `payment_locks/{sha256}`.
- **Material de Apoio (Planos de Aula)** em `public/lessonPlans.js` (Aluno & Professor) com exportação formatada em PDF.
- **Retrato oficial do Prof. Samuel** (`public/prof-samuel.jpg`) com fundo desfocado para privacidade de terceiros e vinculado às metatags `og:image` / `Schema.org`.

---

## [1.14.0] — 2026-12-01
### Adicionado
- **Modo Alto Contraste (WCAG AAA)** persistente em `localStorage` no site público, mobile e painel admin.
- **Espaço de Prévias de Aulas Gravadas** (`preview_lessons`) com bloqueio automático ao completar 2 minutos (`120s`).
### Corrigido
- Corrigida a seleção visual dinâmica de planos (`.ed-plan-card.selected`).

---

## [1.10.0] — 2026-12-01
### Adicionado
- Versão Mobile dedicada (navegação inferior, PWA `manifest.json` + `icon.svg`) e alternador manual Mobile/Desktop.
- Agendamento interativo do aluno com detecção automática de conflitos e sugestão clicável de horários alternativos usando projeções públicas sem PII (`public_teachers`, `busy_slots`).

---

## [1.5.0] — 2026-11-30
### Adicionado
- Publicação na nuvem com **Firebase Hosting**, **Cloud Firestore** em tempo real e **Firebase Authentication (Google Sign-In)**.
- Matrícula Online com **PIX Padrão Banco Central (EMVCo/DICT + CRC16-CCITT)** em `public/pix.js`.
- **Log de Acesso e Auditoria imutável** (`access_logs`) com exportação CSV.

---

## [1.0.0] — 2026-11-30
### Adicionado
- Versão inicial da plataforma com servidor Node.js local (`server.js`), gestão de professores, alunos, calendário de videoaulas e Sala de Vídeo WebRTC integrada com chat e quadro de vocabulário.
