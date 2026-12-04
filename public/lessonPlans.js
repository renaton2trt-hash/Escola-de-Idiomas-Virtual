/**
 * Planos de Aula & Material de Apoio — SAlemanyReyes Escola de Idiomas
 * Disponibiliza:
 *  - Plano de Aula do Aluno (roteiro da sessão de 1h, checklist pré-aula, rotina semanal e trilha CEFR)
 *  - Plano de Aula do Professor (roteiro pedagógico minuto a minuto de 60 min, banco de temas Inglês/Espanhol e ficha imprimível em PDF)
 */
(function () {
  const STUDENT_PLAN = {
    title: 'Plano de Aula do Aluno — Guia da Sessão de 1 Hora',
    subtitle: 'Como aproveitar ao máximo cada encontro ao vivo com o Prof. Samuel Alemany Reyes (Inglês & Espanhol)',
    timeline: [
      {
        time: '00–10 min',
        phase: 'Aquecimento (Warm-up)',
        desc: 'Conversa leve sobre a sua semana para destravar a fala sem pressão e ativar o pensamento no idioma.',
      },
      {
        time: '10–25 min',
        phase: 'Vocabulário & Pronúncia Nativa',
        desc: 'Apresentação do tema da aula com expressões reais do cotidiano americano/hispânico e ajuste fino de pronúncia.',
      },
      {
        time: '25–45 min',
        phase: 'Prática Guiada & Situações Reais',
        desc: 'Simulações (viagens, reuniões, entrevistas ou dia a dia) onde você fala a maior parte do tempo com apoio imediato.',
      },
      {
        time: '45–55 min',
        phase: 'Conversação Livre & Correção Construtiva',
        desc: 'Diálogo espontâneo seguido da revisão organizada dos pontos de melhoria anotados pelo professor.',
      },
      {
        time: '55–60 min',
        phase: 'Resumo Salvo & Missão da Semana',
        desc: 'Revisão das novas expressões registradas na sala e definição de uma atividade curta (15 min/dia) até a próxima aula.',
      },
    ],
    preClassChecklist: [
      'Entre 3 minutos antes e teste fone/microfone em local tranquilo.',
      'Tenha um caderno ou bloco digital para anotar 5 a 10 expressões novas.',
      'Traga 1 dúvida real da sua semana (um e-mail, vídeo, frase ou situação do trabalho).',
      'Não tenha medo de errar: cada erro é exatamente o material que acelera a sua fluência.',
    ],
    weeklyRoutine: [
      { day: 'Dia 1 (pós-aula)', task: 'Releia em voz alta o vocabulário salvo na aula (5 min) e crie 3 frases próprias.' },
      { day: 'Dia 2 e 3', task: 'Ouça 10 min de áudio/vídeo curto no idioma (notícia, podcast ou trecho de série com legenda no idioma alvo).' },
      { day: 'Dia 4 e 5', task: 'Pratique 5 min de shadowing (repetir em voz alta imitando entonação e ritmo nativo).' },
      { day: 'Antes da próxima aula', task: 'Escolha 1 tema ou dúvida prática que gostaria de treinar ao vivo com o Prof. Samuel.' },
    ],
    cefrTracks: {
      'Inglês': [
        { level: 'A1–A2 (Iniciante / Básico)', focus: 'Sobrevivência real: apresentações, rotina, pedidos em restaurantes/hotéis, tempos verbais essenciais e sons críticos (th, r americano, terminação -ed).' },
        { level: 'B1–B2 (Intermediário)', focus: 'Conversação contínua: reuniões de trabalho, contar histórias, phrasal verbs frequentes, entrevistas e redução de tradução literal do português.' },
        { level: 'C1–C2 (Avançado)', focus: 'Naturalidade nativa: nuances culturais dos EUA, negociações, apresentações executivas, expressões idiomáticas e precisão estilística.' },
      ],
      'Espanhol': [
        { level: 'A1–A2 (Iniciante / Básico)', focus: 'Base sólida sem portunhol: saudações, viagens, artigos/contrações, falsos cognatos essenciais (exquisito, embarazada, oficina) e pronúncia de r/rr/j/z.' },
        { level: 'B1–B2 (Intermediário)', focus: 'Fluidez profissional e cotidiana: pretéritos, subjuntivo prático, ligações/reuniões na América Latina e Espanha e vocabulário corporativo.' },
        { level: 'C1–C2 (Avançado)', focus: 'Domínio cultural e argumentação: variações regionais, debates complexos, negociação, ironia e fluência espontânea.' },
      ],
    },
  };

  const TEACHER_PLAN = {
    title: 'Plano de Aula do Professor — Roteiro Pedagógico (60 min)',
    subtitle: 'Estrutura didática padrão SAlemanyReyes para aulas particulares 100% online (foco 70% tempo de fala do aluno)',
    timeline: [
      {
        time: '00–10 min',
        phase: '1. Rapport & Warm-up Comunicativo',
        teacherRole: 'Receber o aluno com energia positiva, retomar 2–3 expressões da aula anterior e lançar 2 perguntas abertas sobre a semana.',
        tip: 'Evite corrigir cada sílaba aqui — o objetivo é baixar a ansiedade e ativar o idioma.',
      },
      {
        time: '10–25 min',
        phase: '2. Input Contextualizado & Pronúncia',
        teacherRole: 'Apresentar o tema da sessão com 6–8 expressões de alta frequência no Quadro de Vocabulário da Sala. Modelar entonação nativa e pedir repetição (drilling natural).',
        tip: 'Sempre dê exemplos de uso real no cotidiano antes de explicar qualquer regra gramatical.',
      },
      {
        time: '25–45 min',
        phase: '3. Produção Oral Guiada (Role-play)',
        teacherRole: 'Conduzir simulação prática alinhada ao objetivo do aluno (ex.: entrevista, viagem, atendimento, apresentação). Manter relação 70% fala do aluno / 30% fala do professor.',
        tip: 'Anote deslizes no Quadro sem cortar o raciocínio do aluno no meio da frase.',
      },
      {
        time: '45–55 min',
        phase: '4. Feedback Direcionado & Armadilhas de Brasileiros',
        teacherRole: 'Revisar os 3–5 pontos mais relevantes anotados (pronúncia, falsos cognatos ou preposições) pedindo que o próprio aluno reformule a frase correta.',
        tip: 'Priorize erros que afetam clareza ou naturalidade; celebre 2 acertos claros da sessão.',
      },
      {
        time: '55–60 min',
        phase: '5. Fechamento, Salvamento & Micro-tarefa',
        teacherRole: 'Salvar o Quadro de Vocabulário e Feedback na plataforma, passar uma tarefa leve (10–15 min) e confirmar o foco da próxima sessão.',
        tip: 'Se a aula foi gravada com autorização, avalie publicar um trecho de 2 min nas Prévias Gravadas.',
      },
    ],
    topicBank: {
      'Inglês': [
        { level: 'A1–A2', topic: 'Apresentação pessoal & rotina', grammar: 'Simple Present + frequência', focus: 'Pronúncia de TH e vogais curtas/longas' },
        { level: 'A1–A2', topic: 'Aeroporto, hotel e restaurante nos EUA', grammar: 'Would like / Can I / Polite requests', focus: 'Entonação educada e números/preços' },
        { level: 'B1–B2', topic: 'Entrevista de emprego internacional', grammar: 'Present Perfect vs Simple Past (método STAR)', focus: 'Fluidez ao narrar resultados profissionais' },
        { level: 'B1–B2', topic: 'Reuniões online e small talk corporativo', grammar: 'Phrasal verbs essenciais (wrap up, follow up, figure out)', focus: 'Naturalidade e conectores de opinião' },
        { level: 'C1–C2', topic: 'Negociação, persuasão e nuances culturais EUA × Brasil', grammar: 'Hedging & diplomatic language', focus: 'Ritmo, stress frasal e redução de sotaque' },
      ],
      'Espanhol': [
        { level: 'A1–A2', topic: 'Primeiro contato sem portunhol', grammar: 'Ser/Estar + falsos cognatos críticos', focus: 'Sons de J, G, R/RR e distinção B/V' },
        { level: 'A1–A2', topic: 'Viagens, gastronomia e compras', grammar: 'Querer / Poder / Gustar', focus: 'Vocabulário real (propina, cubiertos, cuenta)' },
        { level: 'B1–B2', topic: 'Trabalho remoto e reuniões na América Latina', grammar: 'Pretérito indefinido vs imperfecto', focus: 'Clareza profissional e evitar interferência do português' },
        { level: 'B1–B2', topic: 'Relatar experiências e projetos', grammar: 'Presente do subjuntivo em opiniões', focus: 'Conectores naturais (sin embargo, de hecho, o sea)' },
        { level: 'C1–C2', topic: 'Debates executivos e variações regionais', grammar: 'Condicionais compostas e registro formal', focus: 'Precisão lexical e expressões idiomáticas' },
      ],
    },
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function printDocument(title, bodyHtml) {
    const win = window.open('', '_blank', 'width=920,height=780');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)} — SAlemanyReyes</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', Inter, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      padding: 32px 38px;
      line-height: 1.55;
      font-size: 13.5px;
    }
    .doc-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 2px solid #007C89;
      padding-bottom: 14px;
      margin-bottom: 22px;
      gap: 16px;
    }
    .doc-brand { font-family: 'Montserrat', Arial, sans-serif; font-size: 22px; color: #007C89; font-weight: 800; }
    .doc-brand-sub { font-size: 11px; color: #7B7B7B; letter-spacing: 0.08em; text-transform: uppercase; margin-top: 2px; }
    .doc-meta { text-align: right; font-size: 11.5px; color: #52525C; }
    h1 { font-size: 19px; color: #007C89; margin-bottom: 4px; }
    .lead { font-size: 13px; color: #52525C; margin-bottom: 20px; }
    h2 { font-size: 14.5px; color: #007C89; margin: 20px 0 10px; border-left: 4px solid #F95F00; padding-left: 10px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    th, td { border: 1px solid #E7E7E7; padding: 8px 10px; text-align: left; vertical-align: top; font-size: 12.5px; }
    th { background: #ecfeff; color: #007C89; font-weight: 700; }
    ul { margin: 8px 0 14px 20px; }
    li { margin-bottom: 5px; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; margin-bottom: 14px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px; }
    .doc-foot {
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px solid #cbd5e1;
      text-align: center;
      font-size: 11px;
      color: #64748b;
    }
    @media print {
      body { padding: 14px 18px; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="doc-head">
    <div>
      <div class="doc-brand">samuel</div>
      <div class="doc-brand-sub">SAlemanyReyes • Inglês & Espanhol 100% Online</div>
    </div>
    <div class="doc-meta">
      <div>Prof. Samuel Alemany Reyes (Nativo Americano)</div>
      <div>CNPJ: 66.454.598/0001-05 • salemanyreyes-idiomas.web.app</div>
    </div>
  </div>
  ${bodyHtml}
  <div class="doc-foot">
    SAlemanyReyes — Ensino de Idiomas Online • CNPJ: 66.454.598/0001-05 • Atendimento: alemanyjrsamuel@gmail.com
  </div>
  <script>window.onload = function () { setTimeout(function () { window.print(); }, 250); };</script>
</body>
</html>`);
    win.document.close();
  }

  function buildStudentPrintHtml(language = 'Inglês') {
    const tracks = STUDENT_PLAN.cefrTracks[language] || STUDENT_PLAN.cefrTracks['Inglês'];
    return `
      <h1>${escapeHtml(STUDENT_PLAN.title)} (${escapeHtml(language)})</h1>
      <p class="lead">${escapeHtml(STUDENT_PLAN.subtitle)}</p>

      <h2>1. Como funciona sua aula ao vivo de 60 minutos</h2>
      <table>
        <thead><tr><th style="width:92px;">Tempo</th><th style="width:210px;">Etapa</th><th>O que você pratica</th></tr></thead>
        <tbody>
          ${STUDENT_PLAN.timeline.map((t) => `<tr><td><strong>${escapeHtml(t.time)}</strong></td><td><strong>${escapeHtml(t.phase)}</strong></td><td>${escapeHtml(t.desc)}</td></tr>`).join('')}
        </tbody>
      </table>

      <div class="grid-2">
        <div class="box">
          <h2 style="margin-top:0;">2. Checklist antes da aula</h2>
          <ul>${STUDENT_PLAN.preClassChecklist.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
        </div>
        <div class="box">
          <h2 style="margin-top:0;">3. Rotina de apoio (15 min/dia)</h2>
          <ul>${STUDENT_PLAN.weeklyRoutine.map((r) => `<li><strong>${escapeHtml(r.day)}:</strong> ${escapeHtml(r.task)}</li>`).join('')}</ul>
        </div>
      </div>

      <h2>4. Trilha de Evolução — ${escapeHtml(language)} (CEFR)</h2>
      <table>
        <thead><tr><th style="width:200px;">Nível</th><th>Foco principal das sessões</th></tr></thead>
        <tbody>
          ${tracks.map((tr) => `<tr><td><strong>${escapeHtml(tr.level)}</strong></td><td>${escapeHtml(tr.focus)}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  function buildTeacherPrintHtml(language = 'Inglês', custom = null) {
    const bank = TEACHER_PLAN.topicBank[language] || TEACHER_PLAN.topicBank['Inglês'];
    const customSection = custom
      ? `
        <h2>Ficha da Sessão Personalizada</h2>
        <div class="box">
          <div class="grid-2" style="margin-bottom:8px;">
            <div><strong>Aluno:</strong> ${escapeHtml(custom.studentName || '____________________')}</div>
            <div><strong>Data / Idioma / Nível:</strong> ${escapeHtml(custom.date || '___/___/____')} · ${escapeHtml(custom.language || language)} (${escapeHtml(custom.level || 'B1')})</div>
          </div>
          <p style="margin-bottom:6px;"><strong>Tema da Aula:</strong> ${escapeHtml(custom.topic || 'Conversação aplicada')}</p>
          <p style="margin-bottom:6px;"><strong>Objetivo Comunicativo:</strong> ${escapeHtml(custom.objective || 'Desenvolver fluência e segurança oral no tema proposto.')}</p>
          <p style="margin-bottom:6px;"><strong>Vocabulário & Expressões-chave:</strong> ${escapeHtml(custom.vocab || 'Registrar 6 a 8 expressões naturais durante a aula.')}</p>
          <p><strong>Tarefa de Casa (15 min):</strong> ${escapeHtml(custom.homework || 'Revisar expressões em voz alta e preparar 3 frases para o próximo encontro.')}</p>
        </div>
      `
      : '';

    return `
      <h1>${escapeHtml(TEACHER_PLAN.title)} (${escapeHtml(language)})</h1>
      <p class="lead">${escapeHtml(TEACHER_PLAN.subtitle)}</p>
      ${customSection}

      <h2>1. Roteiro Pedagógico Cronometrado (60 minutos)</h2>
      <table>
        <thead><tr><th style="width:88px;">Bloco</th><th style="width:190px;">Etapa</th><th>Condução do Professor</th><th style="width:210px;">Dica Didática</th></tr></thead>
        <tbody>
          ${TEACHER_PLAN.timeline.map((t) => `<tr><td><strong>${escapeHtml(t.time)}</strong></td><td><strong>${escapeHtml(t.phase)}</strong></td><td>${escapeHtml(t.teacherRole)}</td><td>${escapeHtml(t.tip)}</td></tr>`).join('')}
        </tbody>
      </table>

      <h2>2. Banco de Temas Prontos — ${escapeHtml(language)}</h2>
      <table>
        <thead><tr><th style="width:76px;">Nível</th><th style="width:210px;">Tema da Sessão</th><th style="width:190px;">Estrutura / Gramática</th><th>Foco de Pronúncia & Naturalidade</th></tr></thead>
        <tbody>
          ${bank.map((b) => `<tr><td><strong>${escapeHtml(b.level)}</strong></td><td>${escapeHtml(b.topic)}</td><td>${escapeHtml(b.grammar)}</td><td>${escapeHtml(b.focus)}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  function openStudentPlanModal(initialLang = 'Inglês') {
    let lang = initialLang;
    const overlay = document.getElementById('modalOverlay');
    const titleEl = document.getElementById('modalTitle');
    const subEl = document.getElementById('modalSubtitle');
    const bodyEl = document.getElementById('modalBody');
    if (!overlay || !bodyEl) return;

    function renderBody() {
      const tracks = STUDENT_PLAN.cefrTracks[lang] || STUDENT_PLAN.cefrTracks['Inglês'];
      titleEl.textContent = STUDENT_PLAN.title;
      subEl.textContent = STUDENT_PLAN.subtitle;
      bodyEl.innerHTML = `
        <div class="lp-modal-wrap">
          <div class="lp-lang-bar">
            <span class="ed-item-kicker" style="margin:0;">IDIOMA DO GUIA</span>
            <div class="segmented">
              <button type="button" class="${lang === 'Inglês' ? 'active' : ''}" data-lp-lang="Inglês">🇺🇸 Inglês</button>
              <button type="button" class="${lang === 'Espanhol' ? 'active' : ''}" data-lp-lang="Espanhol">🇪🇸 Espanhol</button>
            </div>
          </div>

          <div class="lp-section">
            <h3 class="lp-h3">1. Roteiro da sua aula de 1 hora</h3>
            <div class="lp-timeline">
              ${STUDENT_PLAN.timeline.map((t) => `
                <div class="lp-step">
                  <span class="lp-time">${escapeHtml(t.time)}</span>
                  <div>
                    <strong>${escapeHtml(t.phase)}</strong>
                    <p>${escapeHtml(t.desc)}</p>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="lp-two-col">
            <div class="lp-box">
              <h3 class="lp-h3">2. Checklist pré-aula</h3>
              <ul class="lp-list">${STUDENT_PLAN.preClassChecklist.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
            </div>
            <div class="lp-box">
              <h3 class="lp-h3">3. Rotina semanal (15 min/dia)</h3>
              <ul class="lp-list">${STUDENT_PLAN.weeklyRoutine.map((r) => `<li><strong>${escapeHtml(r.day)}:</strong> ${escapeHtml(r.task)}</li>`).join('')}</ul>
            </div>
          </div>

          <div class="lp-section">
            <h3 class="lp-h3">4. Trilha de evolução em ${escapeHtml(lang)} (CEFR)</h3>
            <div class="lp-tracks">
              ${tracks.map((tr) => `
                <div class="lp-track-item">
                  <strong>${escapeHtml(tr.level)}</strong>
                  <p>${escapeHtml(tr.focus)}</p>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="lpCloseBtn">Fechar</button>
            <button type="button" class="btn btn-primary" id="lpPrintStudentBtn">🖨️ Imprimir / Salvar em PDF</button>
          </div>
        </div>
      `;

      bodyEl.querySelectorAll('[data-lp-lang]').forEach((btn) => {
        btn.addEventListener('click', () => {
          lang = btn.dataset.lpLang;
          renderBody();
        });
      });
      bodyEl.querySelector('#lpCloseBtn')?.addEventListener('click', () => overlay.classList.add('hidden'));
      bodyEl.querySelector('#lpPrintStudentBtn')?.addEventListener('click', () => {
        printDocument(`Plano de Aula do Aluno (${lang})`, buildStudentPrintHtml(lang));
      });
    }

    renderBody();
    overlay.classList.remove('hidden');
  }

  function openTeacherPlanModal(initialLang = 'Inglês', prefill = {}) {
    let lang = initialLang;
    const overlay = document.getElementById('modalOverlay');
    const titleEl = document.getElementById('modalTitle');
    const subEl = document.getElementById('modalSubtitle');
    const bodyEl = document.getElementById('modalBody');
    if (!overlay || !bodyEl) return;

    function renderBody() {
      const bank = TEACHER_PLAN.topicBank[lang] || TEACHER_PLAN.topicBank['Inglês'];
      titleEl.textContent = TEACHER_PLAN.title;
      subEl.textContent = TEACHER_PLAN.subtitle;
      bodyEl.innerHTML = `
        <div class="lp-modal-wrap">
          <div class="lp-lang-bar">
            <span class="ed-item-kicker" style="margin:0;">IDIOMA DO ROTEIRO</span>
            <div class="segmented">
              <button type="button" class="${lang === 'Inglês' ? 'active' : ''}" data-lp-lang="Inglês">🇺🇸 Inglês</button>
              <button type="button" class="${lang === 'Espanhol' ? 'active' : ''}" data-lp-lang="Espanhol">🇪🇸 Espanhol</button>
            </div>
          </div>

          <div class="lp-section">
            <h3 class="lp-h3">1. Estrutura cronometrada da aula (60 minutos · 70% fala do aluno)</h3>
            <div class="lp-timeline">
              ${TEACHER_PLAN.timeline.map((t) => `
                <div class="lp-step">
                  <span class="lp-time">${escapeHtml(t.time)}</span>
                  <div>
                    <strong>${escapeHtml(t.phase)}</strong>
                    <p>${escapeHtml(t.teacherRole)}</p>
                    <p class="lp-tip">💡 ${escapeHtml(t.tip)}</p>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="lp-section">
            <h3 class="lp-h3">2. Banco de temas prontos — ${escapeHtml(lang)} (clique para preencher a ficha)</h3>
            <div class="lp-bank-grid">
              ${bank.map((b, idx) => `
                <button type="button" class="lp-bank-card" data-pick-topic="${idx}">
                  <span class="badge badge-level">${escapeHtml(b.level)}</span>
                  <strong>${escapeHtml(b.topic)}</strong>
                  <span>${escapeHtml(b.grammar)} · ${escapeHtml(b.focus)}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="lp-box">
            <h3 class="lp-h3">3. Gerador de Ficha de Aula Personalizada (Imprimir / Enviar PDF)</h3>
            <div class="form-grid" style="margin-top:10px;">
              <div class="form-field">
                <label class="form-label" for="lpStudentName">Nome do aluno</label>
                <input class="input" id="lpStudentName" value="${escapeHtml(prefill.studentName || '')}" placeholder="Ex: Maria Clara" />
              </div>
              <div class="form-field">
                <label class="form-label" for="lpLevel">Nível (CEFR)</label>
                <select class="select" id="lpLevel">
                  <option value="A1">A1 — Iniciante</option>
                  <option value="A2">A2 — Básico</option>
                  <option value="B1" selected>B1 — Intermediário</option>
                  <option value="B2">B2 — Intermediário Superior</option>
                  <option value="C1">C1 — Avançado</option>
                  <option value="C2">C2 — Proficiente</option>
                </select>
              </div>
              <div class="form-field full">
                <label class="form-label" for="lpTopic">Tema da sessão</label>
                <input class="input" id="lpTopic" value="${escapeHtml(prefill.topic || '')}" placeholder="Ex: Entrevista de emprego internacional" />
              </div>
              <div class="form-field full">
                <label class="form-label" for="lpObjective">Objetivo comunicativo</label>
                <input class="input" id="lpObjective" placeholder="Ex: Responder perguntas sobre experiência profissional usando método STAR" />
              </div>
              <div class="form-field full">
                <label class="form-label" for="lpVocab">Vocabulário e expressões-chave</label>
                <input class="input" id="lpVocab" placeholder="Ex: take the lead, meet a deadline, hand over, wrap up" />
              </div>
              <div class="form-field full">
                <label class="form-label" for="lpHomework">Micro-tarefa pós-aula (15 min)</label>
                <input class="input" id="lpHomework" placeholder="Ex: Gravar áudio de 2 minutos se apresentando e revisar 5 expressões em voz alta" />
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="lpCloseBtn">Fechar</button>
            <button type="button" class="btn btn-primary" id="lpPrintTeacherBtn">🖨️ Gerar PDF / Imprimir Plano do Professor</button>
          </div>
        </div>
      `;

      bodyEl.querySelectorAll('[data-lp-lang]').forEach((btn) => {
        btn.addEventListener('click', () => {
          lang = btn.dataset.lpLang;
          renderBody();
        });
      });

      bodyEl.querySelectorAll('[data-pick-topic]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = bank[Number(btn.dataset.pickTopic)];
          if (!item) return;
          const topicEl = bodyEl.querySelector('#lpTopic');
          const objEl = bodyEl.querySelector('#lpObjective');
          const vocabEl = bodyEl.querySelector('#lpVocab');
          const lvEl = bodyEl.querySelector('#lpLevel');
          if (topicEl) topicEl.value = item.topic;
          if (objEl) objEl.value = `Praticar ${item.topic.toLowerCase()} com foco em ${item.focus.toLowerCase()}.`;
          if (vocabEl) vocabEl.value = `${item.grammar} — ${item.focus}`;
          if (lvEl) {
            const firstCode = item.level.slice(0, 2);
            if (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(firstCode)) lvEl.value = firstCode;
          }
        });
      });

      bodyEl.querySelector('#lpCloseBtn')?.addEventListener('click', () => overlay.classList.add('hidden'));
      bodyEl.querySelector('#lpPrintTeacherBtn')?.addEventListener('click', () => {
        const custom = {
          studentName: bodyEl.querySelector('#lpStudentName')?.value.trim(),
          level: bodyEl.querySelector('#lpLevel')?.value,
          language: lang,
          date: new Date().toLocaleDateString('pt-BR'),
          topic: bodyEl.querySelector('#lpTopic')?.value.trim(),
          objective: bodyEl.querySelector('#lpObjective')?.value.trim(),
          vocab: bodyEl.querySelector('#lpVocab')?.value.trim(),
          homework: bodyEl.querySelector('#lpHomework')?.value.trim(),
        };
        printDocument(`Plano de Aula do Professor (${lang})`, buildTeacherPrintHtml(lang, custom));
      });
    }

    renderBody();
    overlay.classList.remove('hidden');
  }

  window.SAlemanyLessonPlans = {
    STUDENT_PLAN,
    TEACHER_PLAN,
    openStudentPlanModal,
    openTeacherPlanModal,
    printStudentPlan: (lang = 'Inglês') => printDocument(`Plano de Aula do Aluno (${lang})`, buildStudentPrintHtml(lang)),
    printTeacherPlan: (lang = 'Inglês') => printDocument(`Plano de Aula do Professor (${lang})`, buildTeacherPrintHtml(lang)),
  };
})();
