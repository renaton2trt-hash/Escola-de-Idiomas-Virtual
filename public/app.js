/**
 * Aplicação principal LinguaViva — Plataforma de Curso de Idiomas.
 */
(function () {
  const LANGUAGES = [
    'Inglês', 'Espanhol', 'Francês', 'Alemão',
    'Italiano', 'Japonês', 'Mandarim', 'Português para Estrangeiros',
  ];
  const LEVELS = [
    { code: 'A1', label: 'A1 — Iniciante' },
    { code: 'A2', label: 'A2 — Básico' },
    { code: 'B1', label: 'B1 — Intermediário' },
    { code: 'B2', label: 'B2 — Intermediário Superior' },
    { code: 'C1', label: 'C1 — Avançado' },
    { code: 'C2', label: 'C2 — Proficiente' },
  ];
  const PLANS = ['Mensal', 'Trimestral', 'Intensivo', 'VIP'];
  const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const PLATFORMS = ['Sala Integrada', 'Jitsi Meet', 'Google Meet', 'Zoom'];
  const STATUS_LABELS = {
    agendada: 'Agendada',
    em_andamento: 'Em Andamento',
    concluida: 'Concluída',
    cancelada: 'Cancelada',
  };

  const state = {
    view: 'dashboard', // 'dashboard' | 'schedule' | 'teachers' | 'students' | 'enrollments' | 'admins' | 'logs'
    scheduleMode: 'calendar', // 'calendar' | 'list'
    enrollTab: 'requests', // 'requests' | 'plans'
    teachers: [],
    students: [],
    lessons: [],
    admins: [],
    plans: [],
    enrollments: [],
    scheduleRequests: [],
    previewLessons: [],
    accessLogs: [],
    checkoutSettings: {
      pixKey: '',
      pixMerchantName: 'SAlemanyReyes',
      pixMerchantCity: 'Rio de Janeiro',
      whatsapp: '',
      paymentInstructions: '',
    },
    automationSettings: {
      enabled: false,
      webhookUrl: '',
      secret: '',
      sendEmail: true,
      sendWhatsapp: false,
      ccSchoolEmail: true,
      fileFormat: 'pdf_and_jpeg',
    },
    filters: {
      teacherQuery: '',
      teacherLang: '',
      teacherStatus: '',
      studentQuery: '',
      studentLang: '',
      studentLevel: '',
      lessonStatus: '',
      lessonTeacher: '',
      lessonLang: '',
      logQuery: '',
      logCategory: '',
    },
    calendarDate: new Date(),
    selectedDate: toDateInput(new Date()),
  };

  // ===== Utilitários =====
  function toDateInput(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getInitials(name) {
    const parts = String(name || '?').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function formatDateBR(isoDate) {
    if (!isoDate) return '-';
    const [y, m, d] = isoDate.split('-');
    return `${d}/${m}/${y}`;
  }

  function formatShortDate(isoDate) {
    if (!isoDate) return '';
    const today = toDateInput(new Date());
    const tomDate = new Date();
    tomDate.setDate(tomDate.getDate() + 1);
    const tomorrow = toDateInput(tomDate);
    if (isoDate === today) return 'Hoje';
    if (isoDate === tomorrow) return 'Amanhã';
    const [, m, d] = isoDate.split('-');
    return `${d}/${m}`;
  }

  function formatCurrency(val) {
    return Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function teacherById(id) {
    return state.teachers.find((t) => t.id === id) || { name: 'Professor removido', avatarColor: '#64748b', languages: [] };
  }

  function studentById(id) {
    return state.students.find((s) => s.id === id) || { name: 'Aluno removido', avatarColor: '#64748b', level: '-' };
  }

  function sortLessonsAsc(list) {
    return [...list].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3600);
  }

  // ===== Navegação e Badges =====
  function updateSidebarCounts() {
    document.getElementById('navTeachersCount').textContent = state.teachers.length;
    document.getElementById('navStudentsCount').textContent = state.students.length;
    document.getElementById('navAdminsCount').textContent = state.admins.length;
    const logsBadge = document.getElementById('navLogsCount');
    if (logsBadge) logsBadge.textContent = state.accessLogs.length;
    const pendingEnrollments = state.enrollments.filter((e) => e.approvalStatus === 'pendente').length;
    const enrollBadge = document.getElementById('navEnrollmentsCount');
    if (enrollBadge) enrollBadge.textContent = pendingEnrollments;
    const upcoming = state.lessons.filter((l) => l.status === 'agendada' || l.status === 'em_andamento').length;
    const pendingReqs = state.scheduleRequests.filter((r) => r.status === 'pendente').length;
    document.getElementById('navLessonsCount').textContent = pendingReqs > 0 ? `${upcoming} (+${pendingReqs})` : upcoming;
  }

  function setView(viewName) {
    state.view = viewName;
    document.querySelectorAll('.nav-item, .admin-bottom-nav .mob-nav-btn[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });

    const titles = {
      dashboard: ['Visão Geral', 'Acompanhe professores, alunos e videoaulas em tempo real'],
      schedule: ['Agendamento de Videoaulas', 'Organize horários, evite conflitos e acesse as salas de vídeo'],
      teachers: ['Professores', 'Cadastre docentes, idiomas lecionados, tarifas e disponibilidade'],
      students: ['Alunos', 'Gerencie matrículas, níveis de proficiência (CEFR) e objetivos'],
      enrollments: ['Matrículas Online & Planos', 'Receba inscrições públicas de alunos e configure pagamentos seguros (Cartão/Link e PIX)'],
      admins: ['Administradores & Acessos', 'Gerencie os e-mails autorizados a administrar a plataforma SAlemanyReyes'],
      logs: ['Log de Acesso & Auditoria', 'Histórico imutável de logins, tentativas bloqueadas e alterações financeiras/administrativas'],
    };
    const [title, sub] = titles[viewName] || titles.dashboard;
    document.getElementById('pageTitle').textContent = title;
    document.getElementById('pageSubtitle').textContent = sub;

    closeMobileSidebar();
    render();
  }

  // ===== Renderização Principal =====
  function render() {
    updateSidebarCounts();
    const container = document.getElementById('mainContent');
    if (state.view === 'dashboard') {
      renderDashboard(container);
    } else if (state.view === 'schedule') {
      renderSchedule(container);
    } else if (state.view === 'teachers') {
      renderTeachers(container);
    } else if (state.view === 'students') {
      renderStudents(container);
    } else if (state.view === 'enrollments') {
      renderEnrollmentsAndPlans(container);
    } else if (state.view === 'admins') {
      renderAdmins(container);
    } else if (state.view === 'logs') {
      renderAccessLogs(container);
    }
  }

  // ===== VIEW: DASHBOARD =====
  function renderDashboard(container) {
    const today = toDateInput(new Date());
    const activeTeachers = state.teachers.filter((t) => t.status === 'ativo').length;
    const activeStudents = state.students.filter((s) => s.status === 'ativo').length;
    const scheduledLessons = state.lessons.filter((l) => l.status === 'agendada' || l.status === 'em_andamento');
    const todayLessons = scheduledLessons.filter((l) => l.date === today);
    const completedLessons = state.lessons.filter((l) => l.status === 'concluida');
    const totalHours = Math.round(
      state.lessons.filter((l) => l.status !== 'cancelada').reduce((acc, l) => acc + Number(l.duration || 60), 0) / 60
    );

    const nextLessons = sortLessonsAsc(scheduledLessons).slice(0, 5);

    // Distribuição por idioma (alunos + aulas)
    const langMap = {};
    state.students.forEach((s) => {
      langMap[s.language] = langMap[s.language] || { students: 0, lessons: 0 };
      langMap[s.language].students += 1;
    });
    state.lessons.forEach((l) => {
      if (l.status === 'cancelada') return;
      langMap[l.language] = langMap[l.language] || { students: 0, lessons: 0 };
      langMap[l.language].lessons += 1;
    });
    const langEntries = Object.entries(langMap).sort((a, b) => (b[1].students + b[1].lessons) - (a[1].students + a[1].lessons));
    const maxLangScore = Math.max(1, ...langEntries.map(([, v]) => v.students + v.lessons));

    container.innerHTML = `
      <section class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Professores</span>
            <div class="kpi-icon indigo">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
            </div>
          </div>
          <div class="kpi-value">${state.teachers.length}</div>
          <div class="kpi-foot">${activeTeachers} ativos em ${new Set(state.teachers.flatMap((t) => t.languages)).size} idiomas</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Alunos Matriculados</span>
            <div class="kpi-icon teal">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
          </div>
          <div class="kpi-value">${state.students.length}</div>
          <div class="kpi-foot">${activeStudents} alunos ativos no momento</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Videoaulas Agendadas</span>
            <div class="kpi-icon amber">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
            </div>
          </div>
          <div class="kpi-value">${scheduledLessons.length}</div>
          <div class="kpi-foot">${todayLessons.length} aula(s) programada(s) para hoje</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Aulas Concluídas</span>
            <div class="kpi-icon emerald">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            </div>
          </div>
          <div class="kpi-value">${completedLessons.length}</div>
          <div class="kpi-foot">${totalHours}h totais de ensino na grade</div>
        </div>
      </section>

      <section class="dashboard-grid">
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Próximas Videoaulas</h2>
              <p class="panel-subtitle">Clique em "Entrar na Sala" para iniciar a aula ao vivo</p>
            </div>
            <button class="btn btn-ghost btn-sm" data-goto="schedule">Ver agenda completa →</button>
          </div>
          <div class="panel-body">
            ${nextLessons.length === 0 ? `
              <div class="empty-state">
                <div class="empty-state-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                </div>
                <h3>Nenhuma videoaula agendada</h3>
                <p>Agende sua próxima videoaula escolhendo professor, aluno, idioma e horário.</p>
                <button class="btn btn-primary" data-action="new-lesson">Agendar Videoaula</button>
              </div>
            ` : `
              <div class="lesson-stack">
                ${nextLessons.map((lesson) => renderLessonCardHtml(lesson, true)).join('')}
              </div>
            `}
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:20px;">
          <div class="panel">
            <div class="panel-header">
              <div>
                <h2 class="panel-title">Idiomas em Destaque</h2>
                <p class="panel-subtitle">Alunos matriculados e aulas por idioma</p>
              </div>
            </div>
            <div class="panel-body">
              ${langEntries.length === 0 ? `<p class="page-subtitle">Cadastre alunos e aulas para ver estatísticas.</p>` : `
                <div class="lang-bars">
                  ${langEntries.map(([lang, stats]) => {
                    const pct = Math.round(((stats.students + stats.lessons) / maxLangScore) * 100);
                    return `
                      <div class="lang-bar-row">
                        <div class="lang-bar-head">
                          <span>${escapeHtml(lang)}</span>
                          <span class="lang-bar-meta">${stats.students} aluno(s) • ${stats.lessons} aula(s)</span>
                        </div>
                        <div class="lang-bar-track">
                          <div class="lang-bar-fill" style="width:${pct}%"></div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              `}
            </div>
          </div>

          <div class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Ações Rápidas</h2>
            </div>
            <div class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
              <button class="btn btn-primary btn-full" data-action="new-lesson">Agendar Nova Videoaula</button>
              <button class="btn btn-secondary btn-full" data-action="new-teacher">Cadastrar Novo Professor</button>
              <button class="btn btn-secondary btn-full" data-action="new-student">Matricular Novo Aluno</button>
            </div>
          </div>
        </div>
      </section>
    `;

    bindCommonContentEvents(container);
  }

  function renderLessonCardHtml(lesson, compact = false) {
    const teacher = teacherById(lesson.teacherId);
    const student = studentById(lesson.studentId);
    const canJoin = lesson.status === 'agendada' || lesson.status === 'em_andamento';

    return `
      <article class="lesson-card" data-lesson-id="${lesson.id}">
        <div class="lesson-time-box">
          <div class="lesson-time-hour">${escapeHtml(lesson.time)}</div>
          <div class="lesson-time-date">${escapeHtml(formatShortDate(lesson.date))} • ${lesson.duration}m</div>
        </div>
        <div class="lesson-main">
          <div class="lesson-top-row">
            <span class="lesson-title">${escapeHtml(lesson.title)}</span>
            <span class="badge badge-lang">${escapeHtml(lesson.language)}</span>
            <span class="badge badge-status-${lesson.status}">${STATUS_LABELS[lesson.status] || lesson.status}</span>
          </div>
          <div class="lesson-people">
            <span class="lesson-person">
              <span class="avatar avatar-sm" style="background:${teacher.avatarColor}">${getInitials(teacher.name)}</span>
              <span><strong>Prof.</strong> ${escapeHtml(teacher.name)}</span>
            </span>
            <span class="lesson-person">
              <span class="avatar avatar-sm" style="background:${student.avatarColor}">${getInitials(student.name)}</span>
              <span><strong>Aluno:</strong> ${escapeHtml(student.name)} (${escapeHtml(student.level || '-')})</span>
            </span>
            <span class="lesson-person" style="color:var(--text-muted)">
              ${escapeHtml(lesson.platform || 'Sala Integrada')} • ${escapeHtml(lesson.roomCode || '')}
            </span>
          </div>
          ${lesson.notes ? `<p class="lesson-notes-preview" title="${escapeHtml(lesson.notes)}">📝 ${escapeHtml(lesson.notes)}</p>` : ''}
        </div>
        <div class="lesson-actions">
          ${canJoin ? `
            <button class="btn btn-teal btn-sm" data-enter-room="${lesson.id}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>
              Entrar na Sala
            </button>
          ` : ''}
          ${!compact ? `
            ${lesson.status === 'agendada' ? `<button class="btn btn-secondary btn-sm" data-open-lesson-plan="${lesson.id}" title="Abrir plano de aula preenchido para esta sessão">📘 Plano</button>` : ''}
            ${lesson.status === 'agendada' ? `<button class="btn btn-secondary btn-sm" data-complete-lesson="${lesson.id}">Concluir</button>` : ''}
            ${lesson.status === 'concluida' ? `<button class="btn btn-teal btn-sm" data-publish-preview="${lesson.id}" title="Publicar gravação como prévia de 2 min no site">🎬 Publicar Prévia</button>` : ''}
            <button class="btn btn-secondary btn-sm" data-edit-lesson="${lesson.id}">Editar</button>
            ${lesson.status === 'agendada' ? `<button class="btn btn-ghost btn-sm" data-cancel-lesson="${lesson.id}">Cancelar</button>` : ''}
            <button class="btn btn-danger-soft btn-sm" data-delete-lesson="${lesson.id}" title="Excluir">Excluir</button>
          ` : `
            <button class="btn btn-secondary btn-sm" data-edit-lesson="${lesson.id}">Detalhes</button>
          `}
        </div>
      </article>
    `;
  }

  // ===== VIEW: SCHEDULE (VIDEOAULAS) =====
  function renderSchedule(container) {
    const pendingReqs = state.scheduleRequests.filter((r) => r.status === 'pendente').length;
    const filtered = sortLessonsAsc(
      state.lessons.filter((l) => {
        if (state.filters.lessonStatus && l.status !== state.filters.lessonStatus) return false;
        if (state.filters.lessonTeacher && l.teacherId !== state.filters.lessonTeacher) return false;
        if (state.filters.lessonLang && l.language !== state.filters.lessonLang) return false;
        return true;
      })
    );

    container.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-group">
          <div class="segmented">
            <button class="${state.scheduleMode === 'calendar' ? 'active' : ''}" data-schedule-mode="calendar">Calendário</button>
            <button class="${state.scheduleMode === 'list' ? 'active' : ''}" data-schedule-mode="list">Lista (${filtered.length})</button>
            <button class="${state.scheduleMode === 'requests' ? 'active' : ''}" data-schedule-mode="requests">Sugestões dos Alunos (${state.scheduleRequests.length}${pendingReqs ? ` · ${pendingReqs} nova(s)` : ''})</button>
            <button class="${state.scheduleMode === 'previews' ? 'active' : ''}" data-schedule-mode="previews">🎬 Prévias Gravadas (${state.previewLessons.length})</button>
          </div>

          <select class="select select-inline" id="filterLessonStatus">
            <option value="">Todos os status</option>
            <option value="agendada" ${state.filters.lessonStatus === 'agendada' ? 'selected' : ''}>Agendada</option>
            <option value="em_andamento" ${state.filters.lessonStatus === 'em_andamento' ? 'selected' : ''}>Em Andamento</option>
            <option value="concluida" ${state.filters.lessonStatus === 'concluida' ? 'selected' : ''}>Concluída</option>
            <option value="cancelada" ${state.filters.lessonStatus === 'cancelada' ? 'selected' : ''}>Cancelada</option>
          </select>

          <select class="select select-inline" id="filterLessonLang">
            <option value="">Todos os idiomas</option>
            ${LANGUAGES.map((l) => `<option value="${l}" ${state.filters.lessonLang === l ? 'selected' : ''}>${l}</option>`).join('')}
          </select>

          <select class="select select-inline" id="filterLessonTeacher">
            <option value="">Todos os professores</option>
            ${state.teachers.map((t) => `<option value="${t.id}" ${state.filters.lessonTeacher === t.id ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}
          </select>
        </div>

        <button class="btn btn-primary" data-action="new-lesson">+ Agendar Videoaula</button>
      </div>

      <div id="scheduleBody"></div>
    `;

    const body = container.querySelector('#scheduleBody');
    if (state.scheduleMode === 'calendar') {
      renderCalendarView(body, filtered);
    } else if (state.scheduleMode === 'requests') {
      renderScheduleRequestsView(body);
    } else if (state.scheduleMode === 'previews') {
      renderPreviewLessonsAdmin(body);
    } else {
      renderLessonListView(body, filtered);
    }

    container.querySelectorAll('[data-schedule-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.scheduleMode = btn.dataset.scheduleMode;
        render();
      });
    });

    container.querySelector('#filterLessonStatus').addEventListener('change', (e) => {
      state.filters.lessonStatus = e.target.value;
      render();
    });
    container.querySelector('#filterLessonLang').addEventListener('change', (e) => {
      state.filters.lessonLang = e.target.value;
      render();
    });
    container.querySelector('#filterLessonTeacher').addEventListener('change', (e) => {
      state.filters.lessonTeacher = e.target.value;
      render();
    });

    bindCommonContentEvents(container);
  }

  function renderPreviewLessonsAdmin(container) {
    const list = [...state.previewLessons].sort((a, b) =>
      String(b.recordedDate || b.createdAt || '').localeCompare(String(a.recordedDate || a.createdAt || ''))
    );

    container.innerHTML = `
      <div class="panel" style="margin-bottom:18px;">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Prévias de Aulas Gravadas (Degustação Pública)</h2>
            <p class="panel-subtitle">À medida que as aulas forem realizadas, publique aqui o link do vídeo gravado (YouTube, Vimeo, Google Drive ou MP4). O site libera automaticamente 2 minutos grátis e bloqueia o acesso após o tempo acabar.</p>
          </div>
          <button type="button" class="btn btn-primary" id="addPreviewLessonBtn">+ Publicar Prévia Gravada</button>
        </div>
        ${list.length === 0 ? `
          <div class="empty-state">
            <h3>Nenhuma prévia gravada publicada ainda</h3>
            <p>Clique em <strong>+ Publicar Prévia Gravada</strong> ou use o botão <strong>🎬 Publicar Prévia</strong> em qualquer videoaula já concluída.</p>
            <button type="button" class="btn btn-primary" id="emptyAddPreviewBtn">+ Publicar primeira prévia</button>
          </div>
        ` : `
          <div class="lesson-stack" style="padding:16px;">
            ${list.map((p) => {
              const limit = Number(p.previewLimitSeconds) || 120;
              const limitLabel = limit % 60 === 0 ? `${limit / 60} min (${limit}s)` : `${limit}s`;
              return `
                <article class="lesson-card">
                  <div class="lesson-main">
                    <div class="lesson-top-row">
                      <span class="lesson-title">${escapeHtml(p.title)}</span>
                      <span class="badge badge-lang">${escapeHtml(p.language || 'Inglês')}</span>
                      ${p.level ? `<span class="badge badge-level">${escapeHtml(p.level)}</span>` : ''}
                      <span class="badge ${p.active !== false ? 'badge-ativo' : 'badge-inativo'}">${p.active !== false ? 'Visível no site' : 'Oculta'}</span>
                    </div>
                    <div class="lesson-people">
                      <span><strong>Professor:</strong> ${escapeHtml(p.teacherName || 'Prof. Samuel Alemany Reyes')}</span>
                      <span><strong>Bloqueio automático:</strong> ${escapeHtml(limitLabel)}</span>
                      ${p.recordedDate ? `<span><strong>Data:</strong> ${formatDateBR(p.recordedDate)}</span>` : ''}
                    </div>
                    ${p.description ? `<p class="lesson-notes-preview">${escapeHtml(p.description)}</p>` : ''}
                    <p style="font-size:0.76rem; color:var(--text-muted); margin-top:4px; word-break:break-all;">
                      🔗 ${escapeHtml(p.videoUrl)}
                    </p>
                  </div>
                  <div class="lesson-actions">
                    <button type="button" class="btn btn-secondary btn-sm" data-toggle-preview-active="${p.id}">
                      ${p.active !== false ? 'Ocultar' : 'Exibir no site'}
                    </button>
                    <button type="button" class="btn btn-secondary btn-sm" data-edit-preview="${p.id}">Editar</button>
                    <button type="button" class="btn btn-danger-soft btn-sm" data-delete-preview="${p.id}">Excluir</button>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;

    container.querySelector('#addPreviewLessonBtn')?.addEventListener('click', () => openPreviewLessonModal());
    container.querySelector('#emptyAddPreviewBtn')?.addEventListener('click', () => openPreviewLessonModal());

    container.querySelectorAll('[data-edit-preview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = state.previewLessons.find((x) => x.id === btn.dataset.editPreview);
        if (item) openPreviewLessonModal(item);
      });
    });

    container.querySelectorAll('[data-toggle-preview-active]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const item = state.previewLessons.find((x) => x.id === btn.dataset.togglePreviewActive);
        if (!item) return;
        try {
          const updated = await window.LinguaAPI.updatePreviewLesson(item.id, { active: item.active === false });
          const idx = state.previewLessons.findIndex((x) => x.id === updated.id);
          if (idx !== -1) state.previewLessons[idx] = updated;
          showToast(updated.active !== false ? 'Prévia visível no site público!' : 'Prévia ocultada do site público.', 'success');
          render();
        } catch (err) {
          showToast(err.message || 'Erro ao atualizar prévia.', 'error');
        }
      });
    });

    container.querySelectorAll('[data-delete-preview]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Deseja excluir esta prévia gravada?')) return;
        try {
          await window.LinguaAPI.deletePreviewLesson(btn.dataset.deletePreview);
          state.previewLessons = state.previewLessons.filter((x) => x.id !== btn.dataset.deletePreview);
          showToast('Prévia gravada removida.', 'info');
          render();
        } catch (err) {
          showToast(err.message || 'Erro ao excluir prévia.', 'error');
        }
      });
    });
  }

  function openPreviewLessonModal(preview = null, defaults = {}) {
    const isEdit = Boolean(preview);
    const data = preview || defaults || {};
    const limitVal = Number(data.previewLimitSeconds) || 120;

    openModal(
      isEdit ? 'Editar Prévia de Aula Gravada' : 'Publicar Prévia de Aula Gravada',
      'O visitante poderá assistir gratuitamente até o limite configurado (padrão: 2 minutos / 120 segundos), quando o player é bloqueado automaticamente.',
      `
        <form id="previewLessonForm">
          <div id="previewLessonFormAlert" class="form-alert hidden"></div>
          <div class="form-grid">
            <div class="form-field full">
              <label class="form-label" for="pvTitle">Título da aula gravada *</label>
              <input class="input" id="pvTitle" required maxlength="160" value="${escapeHtml(data.title || '')}" placeholder="Ex: Conversação real — Como pedir em restaurantes nos EUA" />
            </div>
            <div class="form-field">
              <label class="form-label" for="pvLanguage">Idioma *</label>
              <select class="select" id="pvLanguage" required>
                ${LANGUAGES.map((l) => `<option value="${l}" ${(data.language || 'Inglês') === l ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="pvLevel">Nível</label>
              <select class="select" id="pvLevel">
                <option value="Todos" ${(!data.level || data.level === 'Todos') ? 'selected' : ''}>Todos os níveis</option>
                ${LEVELS.map((lv) => `<option value="${lv.code}" ${data.level === lv.code ? 'selected' : ''}>${lv.label}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="pvTeacher">Professor</label>
              <input class="input" id="pvTeacher" maxlength="120" value="${escapeHtml(data.teacherName || 'Prof. Samuel Alemany Reyes')}" />
            </div>
            <div class="form-field">
              <label class="form-label" for="pvDate">Data da aula</label>
              <input class="input" type="date" id="pvDate" value="${escapeHtml(data.recordedDate || toDateInput(new Date()))}" />
            </div>
            <div class="form-field full">
              <label class="form-label" for="pvVideoUrl">Link da gravação no YouTube (HTTPS) *</label>
              <input class="input" type="url" id="pvVideoUrl" required maxlength="600" value="${escapeHtml(data.videoUrl || '')}" placeholder="https://www.youtube.com/watch?v=... ou https://youtu.be/..." />
              <span style="font-size:0.75rem; color:var(--text-muted); margin-top:4px; display:block;">
                Suba a gravação no YouTube como <strong>Não listado</strong> (Unlisted) e cole o link aqui. O vídeo será reproduzido <strong>100% dentro da plataforma</strong> (sem direcionar para o YouTube), exibirá a capa automaticamente e bloqueará após 2 minutos.
              </span>
            </div>
            <div class="form-field">
              <label class="form-label" for="pvLimit">Tempo de degustação (segundos) *</label>
              <input class="input" type="number" id="pvLimit" min="15" max="600" required value="${limitVal}" />
              <span style="font-size:0.74rem; color:var(--text-muted); margin-top:3px; display:block;">120 segundos = 2 minutos exatos</span>
            </div>
            <div class="form-field">
              <label class="form-label" for="pvActive">Exibição no site</label>
              <select class="select" id="pvActive">
                <option value="true" ${data.active !== false ? 'selected' : ''}>Ativa (visível para visitantes)</option>
                <option value="false" ${data.active === false ? 'selected' : ''}>Oculta (rascunho)</option>
              </select>
            </div>
            <div class="form-field full">
              <label class="form-label" for="pvDescription">Resumo da aula (opcional)</label>
              <textarea class="textarea" id="pvDescription" rows="3" maxlength="500" placeholder="Conte em 1-2 frases o que o visitante vai aprender nesta prévia...">${escapeHtml(data.description || '')}</textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelPreviewModalBtn">Cancelar</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Salvar alterações' : 'Publicar prévia (2 min)'}</button>
          </div>
        </form>
      `
    );

    document.getElementById('cancelPreviewModalBtn')?.addEventListener('click', closeModal);
    document.getElementById('previewLessonForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('previewLessonFormAlert');
      alertBox.classList.add('hidden');

      const videoUrl = document.getElementById('pvVideoUrl').value.trim();
      if (!videoUrl.startsWith('https://')) {
        alertBox.textContent = 'O link da gravação deve começar com https://';
        alertBox.classList.remove('hidden');
        return;
      }

      const payload = {
        title: document.getElementById('pvTitle').value.trim(),
        language: document.getElementById('pvLanguage').value,
        level: document.getElementById('pvLevel').value,
        teacherName: document.getElementById('pvTeacher').value.trim() || 'Prof. Samuel Alemany Reyes',
        recordedDate: document.getElementById('pvDate').value || '',
        videoUrl,
        previewLimitSeconds: Math.max(15, Math.min(600, Number(document.getElementById('pvLimit').value) || 120)),
        active: document.getElementById('pvActive').value === 'true',
        description: document.getElementById('pvDescription').value.trim(),
      };

      try {
        if (isEdit) {
          const updated = await window.LinguaAPI.updatePreviewLesson(preview.id, payload);
          const idx = state.previewLessons.findIndex((x) => x.id === updated.id);
          if (idx !== -1) state.previewLessons[idx] = updated;
          showToast('Prévia gravada atualizada!', 'success');
        } else {
          const created = await window.LinguaAPI.createPreviewLesson(payload);
          if (!state.previewLessons.some((x) => x.id === created.id)) {
            state.previewLessons.unshift(created);
          }
          showToast('Prévia gravada publicada no site (bloqueio em 2 min)!', 'success');
        }
        closeModal();
        render();
      } catch (err) {
        alertBox.textContent = err.message || 'Erro ao salvar prévia gravada.';
        alertBox.classList.remove('hidden');
      }
    });
  }

  function renderScheduleRequestsView(container) {
    const list = [...state.scheduleRequests].sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );

    if (list.length === 0) {
      container.innerHTML = `
        <div class="panel">
          <div class="empty-state">
            <h3>Nenhuma sugestão de horário recebida ainda</h3>
            <p>Os alunos podem acessar a aba <strong>Sugerir Horário de Aula</strong> no site público (${escapeHtml(window.location.origin)}) para escolher horários livres.</p>
            <button type="button" class="btn btn-primary" id="openPortalSchedulePreviewBtn">Testar Aba "Sugerir Horário de Aula"</button>
          </div>
        </div>
      `;
      container.querySelector('#openPortalSchedulePreviewBtn')?.addEventListener('click', () => {
        if (window.SAlemanyPortal) window.SAlemanyPortal.open('agendar', true);
      });
      return;
    }

    const stLabels = {
      pendente: ['Pendente', 'badge-status-agendada'],
      aprovada: ['Agendada', 'badge-status-concluida'],
      recusada: ['Recusada', 'badge-status-cancelada'],
    };

    container.innerHTML = `
      <div class="lesson-stack">
        ${list.map((r) => {
          const [stText, stCls] = stLabels[r.status] || [r.status, 'badge-level'];
          const slots = Array.isArray(r.slots) ? r.slots : [];
          return `
            <article class="lesson-card">
              <div class="lesson-main">
                <div class="lesson-top-row">
                  <span class="lesson-title">${escapeHtml(r.studentName)}</span>
                  <span class="badge badge-level">${escapeHtml(r.protocol)}</span>
                  <span class="badge badge-lang">${escapeHtml(r.language)} (${escapeHtml(r.level || 'A1')})</span>
                  <span class="badge ${stCls}">${stText}</span>
                </div>
                <div class="lesson-people">
                  <span><strong>Contato:</strong> ${escapeHtml(r.studentEmail)} • ${escapeHtml(r.studentPhone)}</span>
                  <span><strong>Tema:</strong> ${escapeHtml(r.topic || 'Aula particular')}</span>
                </div>
                <div style="margin-top:8px; display:flex; flex-wrap:wrap; gap:6px;">
                  ${slots.map((s) => `
                    <span class="badge badge-level" style="background:#eef2ff; color:#3730a3; border-color:#c7d2fe;">
                      📅 ${formatDateBR(s.date)} às ${escapeHtml(s.time)} (${s.duration}m · Prof. ${escapeHtml(s.teacherName || teacherById(s.teacherId).name)})
                    </span>
                  `).join('')}
                </div>
                ${r.notes ? `<p class="lesson-notes-preview">📝 ${escapeHtml(r.notes)}</p>` : ''}
              </div>
              <div class="lesson-actions">
                ${r.status === 'pendente' ? `
                  <button class="btn btn-teal btn-sm" data-approve-req="${r.id}">✓ Aprovar e Agendar (${slots.length})</button>
                  <button class="btn btn-ghost btn-sm" data-reject-req="${r.id}">Recusar</button>
                ` : ''}
                <button class="btn btn-danger-soft btn-sm" data-delete-req="${r.id}">Excluir</button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;

    container.querySelectorAll('[data-approve-req]').forEach((btn) => {
      btn.addEventListener('click', () => handleApproveScheduleRequest(btn.dataset.approveReq));
    });
    container.querySelectorAll('[data-reject-req]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const updated = await window.LinguaAPI.updateScheduleRequest(btn.dataset.rejectReq, { status: 'recusada' });
          const idx = state.scheduleRequests.findIndex((x) => x.id === updated.id);
          if (idx !== -1) state.scheduleRequests[idx] = updated;
          showToast('Sugestão recusada.', 'info');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
    container.querySelectorAll('[data-delete-req]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Deseja excluir esta sugestão de agendamento?')) return;
        try {
          await window.LinguaAPI.deleteScheduleRequest(btn.dataset.deleteReq);
          state.scheduleRequests = state.scheduleRequests.filter((x) => x.id !== btn.dataset.deleteReq);
          showToast('Sugestão removida.', 'info');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  async function handleApproveScheduleRequest(id) {
    const req = state.scheduleRequests.find((r) => r.id === id);
    if (!req) return;

    try {
      // Encontra o aluno existente pelo e-mail ou cria automaticamente
      let student = state.students.find(
        (s) => String(s.email || '').toLowerCase() === String(req.studentEmail || '').toLowerCase()
      );
      if (!student) {
        student = await window.LinguaAPI.createStudent({
          name: req.studentName,
          email: req.studentEmail,
          phone: req.studentPhone,
          language: req.language,
          level: req.level || 'A1',
          plan: 'Mensal',
          goal: req.topic || '',
          notes: `Criado automaticamente a partir da sugestão de horário ${req.protocol}.`,
          status: 'ativo',
        });
        if (!state.students.some((s) => s.id === student.id)) {
          state.students.unshift(student);
        }
      }

      const createdLessonIds = [];
      const slots = Array.isArray(req.slots) ? req.slots : [];
      for (const s of slots) {
        const lesson = await window.LinguaAPI.createLesson({
          title: req.topic || `Aula de ${req.language}`,
          teacherId: s.teacherId || req.teacherId,
          studentId: student.id,
          language: req.language,
          date: s.date,
          time: s.time,
          duration: Number(s.duration) || 60,
          platform: 'Sala Integrada',
          notes: req.notes ? `Sugestão ${req.protocol}: ${req.notes}` : `Agendado via sugestão do aluno (${req.protocol}).`,
        });
        createdLessonIds.push(lesson.id);
        if (!state.lessons.some((l) => l.id === lesson.id)) {
          state.lessons.unshift(lesson);
        }
      }

      const updated = await window.LinguaAPI.updateScheduleRequest(id, {
        status: 'aprovada',
        lessonIds: createdLessonIds,
      });
      const idx = state.scheduleRequests.findIndex((r) => r.id === id);
      if (idx !== -1) state.scheduleRequests[idx] = updated;

      if (window.LinguaAPI.recordAccessLog) {
        window.LinguaAPI.recordAccessLog({
          eventType: 'AGENDAMENTO_APROVADO',
          summary: `Sugestão ${req.protocol} aprovada: ${createdLessonIds.length} videoaula(s) criada(s) para ${req.studentName}`,
          details: slots.map((s) => `${formatDateBR(s.date)} ${s.time}`).join(', '),
        });
      }

      showToast(`${createdLessonIds.length} videoaula(s) agendada(s) com sucesso para ${req.studentName}!`, 'success');
      render();
    } catch (err) {
      showToast(err.message || 'Erro ao aprovar sugestão (verifique se houve conflito recente).', 'error');
    }
  }

  function renderLessonListView(container, lessons) {
    if (lessons.length === 0) {
      container.innerHTML = `
        <div class="panel">
          <div class="empty-state">
            <h3>Nenhuma videoaula encontrada</h3>
            <p>Ajuste os filtros ou agende uma nova videoaula agora mesmo.</p>
            <button class="btn btn-primary" data-action="new-lesson">Agendar Videoaula</button>
          </div>
        </div>
      `;
      return;
    }
    container.innerHTML = `<div class="lesson-stack">${lessons.map((l) => renderLessonCardHtml(l, false)).join('')}</div>`;
  }

  function renderCalendarView(container, lessons) {
    const ref = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth(), 1);
    const year = ref.getFullYear();
    const month = ref.getMonth();
    const monthLabel = ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    const firstWeekday = ref.getDay(); // 0=Dom
    const startDate = new Date(year, month, 1 - firstWeekday);
    const todayStr = toDateInput(new Date());

    const lessonsByDate = {};
    lessons.forEach((l) => {
      lessonsByDate[l.date] = lessonsByDate[l.date] || [];
      lessonsByDate[l.date].push(l);
    });

    const cells = [];
    for (let i = 0; i < 42; i++) {
      const cellDate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
      const iso = toDateInput(cellDate);
      const isOther = cellDate.getMonth() !== month;
      const isToday = iso === todayStr;
      const isSelected = iso === state.selectedDate;
      const dayLessons = lessonsByDate[iso] || [];

      cells.push(`
        <button type="button" class="cal-day ${isOther ? 'other-month' : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" data-cal-date="${iso}">
          <span class="cal-day-num">${cellDate.getDate()}</span>
          ${dayLessons.slice(0, 2).map((l) => `
            <span class="cal-event-chip ${l.status}">${escapeHtml(l.time)} ${escapeHtml(l.language)}</span>
          `).join('')}
          ${dayLessons.length > 2 ? `<span class="cal-more">+${dayLessons.length - 2} aula(s)</span>` : ''}
        </button>
      `);
    }

    const selectedLessons = lessonsByDate[state.selectedDate] || [];

    container.innerHTML = `
      <div class="calendar-layout">
        <div class="panel">
          <div class="cal-header">
            <button class="btn btn-secondary btn-sm" id="calPrevBtn">← Anterior</button>
            <div style="display:flex; align-items:center; gap:10px;">
              <h3 class="cal-month-title">${escapeHtml(monthLabel)}</h3>
              <button class="btn btn-ghost btn-sm" id="calTodayBtn">Hoje</button>
            </div>
            <button class="btn btn-secondary btn-sm" id="calNextBtn">Próximo →</button>
          </div>
          <div class="cal-weekdays">
            <span>Dom</span><span>Seg</span><span>Ter</span><span>Qua</span><span>Qui</span><span>Sex</span><span>Sáb</span>
          </div>
          <div class="cal-days">${cells.join('')}</div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <h3 class="panel-title">Dia ${formatDateBR(state.selectedDate)}</h3>
              <p class="panel-subtitle">${selectedLessons.length} videoaula(s) neste dia</p>
            </div>
            <button class="btn btn-primary btn-sm" data-new-lesson-date="${state.selectedDate}">+ Agendar</button>
          </div>
          <div class="panel-body">
            ${selectedLessons.length === 0 ? `
              <div class="empty-state" style="padding:28px 12px;">
                <h3>Dia livre</h3>
                <p>Nenhuma videoaula marcada para ${formatDateBR(state.selectedDate)}.</p>
                <button class="btn btn-secondary btn-sm" data-new-lesson-date="${state.selectedDate}">Agendar neste dia</button>
              </div>
            ` : `
              <div class="lesson-stack">
                ${selectedLessons.map((l) => renderLessonCardHtml(l, false)).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    container.querySelector('#calPrevBtn').addEventListener('click', () => {
      state.calendarDate = new Date(year, month - 1, 1);
      render();
    });
    container.querySelector('#calNextBtn').addEventListener('click', () => {
      state.calendarDate = new Date(year, month + 1, 1);
      render();
    });
    container.querySelector('#calTodayBtn').addEventListener('click', () => {
      const now = new Date();
      state.calendarDate = new Date(now.getFullYear(), now.getMonth(), 1);
      state.selectedDate = toDateInput(now);
      render();
    });
    container.querySelectorAll('[data-cal-date]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedDate = btn.dataset.calDate;
        render();
      });
    });
    container.querySelectorAll('[data-new-lesson-date]').forEach((btn) => {
      btn.addEventListener('click', () => openLessonModal(null, { date: btn.dataset.newLessonDate }));
    });
  }

  // ===== VIEW: PROFESSORES =====
  function renderTeachers(container) {
    const q = state.filters.teacherQuery.toLowerCase();
    const filtered = state.teachers.filter((t) => {
      if (state.filters.teacherLang && !t.languages.includes(state.filters.teacherLang)) return false;
      if (state.filters.teacherStatus && t.status !== state.filters.teacherStatus) return false;
      if (q) {
        const hay = `${t.name} ${t.email} ${t.specialty} ${t.languages.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-group">
          <div class="search-box">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="search" class="input" id="searchTeacherInput" placeholder="Buscar professor ou especialidade..." value="${escapeHtml(state.filters.teacherQuery)}" />
          </div>
          <select class="select select-inline" id="filterTeacherLang">
            <option value="">Todos os idiomas</option>
            ${LANGUAGES.map((l) => `<option value="${l}" ${state.filters.teacherLang === l ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
          <select class="select select-inline" id="filterTeacherStatus">
            <option value="">Todos os status</option>
            <option value="ativo" ${state.filters.teacherStatus === 'ativo' ? 'selected' : ''}>Ativos</option>
            <option value="inativo" ${state.filters.teacherStatus === 'inativo' ? 'selected' : ''}>Inativos</option>
          </select>
        </div>
        <button class="btn btn-primary" data-action="new-teacher">+ Cadastrar Professor</button>
      </div>

      ${filtered.length === 0 ? `
        <div class="panel">
          <div class="empty-state">
            <h3>Nenhum professor encontrado</h3>
            <p>Cadastre professores indicando os idiomas que ensinam, horários e tarifa por hora.</p>
            <button class="btn btn-primary" data-action="new-teacher">Cadastrar Professor</button>
          </div>
        </div>
      ` : `
        <div class="cards-grid">
          ${filtered.map((t) => {
            const lessonCount = state.lessons.filter((l) => l.teacherId === t.id && l.status !== 'cancelada').length;
            return `
              <article class="profile-card">
                <div class="profile-head">
                  <div class="avatar avatar-lg" style="background:${t.avatarColor}">${getInitials(t.name)}</div>
                  <div class="profile-head-info">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                      <h3 class="profile-name">${escapeHtml(t.name)}</h3>
                      <span class="badge badge-${t.status}">${t.status === 'ativo' ? 'Ativo' : 'Inativo'}</span>
                    </div>
                    <p class="profile-sub">${escapeHtml(t.specialty || 'Professor de Idiomas')}</p>
                    <p class="profile-sub">${escapeHtml(t.email)} ${t.phone ? '• ' + escapeHtml(t.phone) : ''}</p>
                  </div>
                </div>

                <div class="tag-row">
                  ${t.languages.map((lang) => `<span class="badge badge-lang">${escapeHtml(lang)}</span>`).join('')}
                </div>

                ${t.bio ? `<p class="profile-bio">${escapeHtml(t.bio)}</p>` : ''}

                <div class="profile-meta-grid">
                  <div>
                    <span class="profile-meta-label">Valor / Hora</span>
                    <span class="profile-meta-value">${formatCurrency(t.hourlyRate)}</span>
                  </div>
                  <div>
                    <span class="profile-meta-label">Aulas na Grade</span>
                    <span class="profile-meta-value">${lessonCount} aula(s)</span>
                  </div>
                  <div style="grid-column: 1 / -1;">
                    <span class="profile-meta-label">Disponibilidade</span>
                    <span class="profile-meta-value">${escapeHtml((t.availability || []).join(', ') || 'Flexível')} • ${escapeHtml(t.hoursRange || '08:00 - 18:00')}</span>
                  </div>
                </div>

                <div class="profile-footer">
                  <button class="btn btn-primary btn-sm" data-schedule-for-teacher="${t.id}">Agendar Aula</button>
                  <div style="display:flex; gap:6px;">
                    <button class="btn btn-secondary btn-sm" data-edit-teacher="${t.id}">Editar</button>
                    <button class="btn btn-danger-soft btn-sm" data-delete-teacher="${t.id}">Excluir</button>
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `}
    `;

    const searchInput = container.querySelector('#searchTeacherInput');
    searchInput.addEventListener('input', (e) => {
      state.filters.teacherQuery = e.target.value;
      render();
      const el = document.getElementById('searchTeacherInput');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    container.querySelector('#filterTeacherLang').addEventListener('change', (e) => {
      state.filters.teacherLang = e.target.value;
      render();
    });
    container.querySelector('#filterTeacherStatus').addEventListener('change', (e) => {
      state.filters.teacherStatus = e.target.value;
      render();
    });

    container.querySelectorAll('[data-edit-teacher]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const teacher = state.teachers.find((t) => t.id === btn.dataset.editTeacher);
        openTeacherModal(teacher);
      });
    });
    container.querySelectorAll('[data-delete-teacher]').forEach((btn) => {
      btn.addEventListener('click', () => handleDeleteTeacher(btn.dataset.deleteTeacher));
    });
    container.querySelectorAll('[data-schedule-for-teacher]').forEach((btn) => {
      btn.addEventListener('click', () => openLessonModal(null, { teacherId: btn.dataset.scheduleForTeacher }));
    });

    bindCommonContentEvents(container);
  }

  // ===== VIEW: ALUNOS =====
  function renderStudents(container) {
    const q = state.filters.studentQuery.toLowerCase();
    const filtered = state.students.filter((s) => {
      if (state.filters.studentLang && s.language !== state.filters.studentLang) return false;
      if (state.filters.studentLevel && s.level !== state.filters.studentLevel) return false;
      if (q) {
        const hay = `${s.name} ${s.email} ${s.language} ${s.goal || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-group">
          <div class="search-box">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="search" class="input" id="searchStudentInput" placeholder="Buscar aluno, e-mail ou objetivo..." value="${escapeHtml(state.filters.studentQuery)}" />
          </div>
          <select class="select select-inline" id="filterStudentLang">
            <option value="">Todos os idiomas</option>
            ${LANGUAGES.map((l) => `<option value="${l}" ${state.filters.studentLang === l ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
          <select class="select select-inline" id="filterStudentLevel">
            <option value="">Todos os níveis</option>
            ${LEVELS.map((lv) => `<option value="${lv.code}" ${state.filters.studentLevel === lv.code ? 'selected' : ''}>${lv.label}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary" data-action="new-student">+ Matricular Aluno</button>
      </div>

      ${filtered.length === 0 ? `
        <div class="panel">
          <div class="empty-state">
            <h3>Nenhum aluno encontrado</h3>
            <p>Cadastre os alunos da escola com idioma desejado, nível CEFR e plano de estudo.</p>
            <button class="btn btn-primary" data-action="new-student">Matricular Aluno</button>
          </div>
        </div>
      ` : `
        <div class="panel">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Aluno</th>
                  <th>Idioma & Nível</th>
                  <th>Plano</th>
                  <th>Objetivo</th>
                  <th>Aulas</th>
                  <th>Status</th>
                  <th style="text-align:right;">Ações</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map((s) => {
                  const totalLessons = state.lessons.filter((l) => l.studentId === s.id && l.status !== 'cancelada').length;
                  const linkedEnroll = state.enrollments
                    .filter(
                      (en) =>
                        (en.studentId && en.studentId === s.id) ||
                        (en.email && s.email && en.email.toLowerCase() === s.email.toLowerCase())
                    )
                    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))[0];
                  const hasPaidEnroll = linkedEnroll && linkedEnroll.paymentStatus === 'pago';
                  return `
                    <tr>
                      <td>
                        <div class="cell-user">
                          <div class="avatar" style="background:${s.avatarColor}">${getInitials(s.name)}</div>
                          <div>
                            <div class="cell-user-name">${escapeHtml(s.name)}</div>
                            <div class="cell-user-sub">${escapeHtml(s.email)} ${s.phone ? '• ' + escapeHtml(s.phone) : ''}</div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Idioma">
                        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; justify-content:flex-end;">
                          <span class="badge badge-lang">${escapeHtml(s.language)}</span>
                          <span class="badge badge-level">${escapeHtml(s.level)}</span>
                        </div>
                      </td>
                      <td data-label="Plano">
                        <strong>${escapeHtml(s.plan || 'Mensal')}</strong>
                        ${hasPaidEnroll ? `<div style="font-size:0.72rem; color:#059669; font-weight:700; margin-top:2px;">✓ Pago · ${formatCurrency(linkedEnroll.planPrice)}</div>` : ''}
                      </td>
                      <td data-label="Objetivo" style="max-width:260px; color:var(--text-secondary);">${escapeHtml(s.goal || '—')}</td>
                      <td data-label="Aulas"><strong>${totalLessons}</strong></td>
                      <td data-label="Status"><span class="badge badge-${s.status}">${s.status === 'ativo' ? 'Ativo' : 'Inativo'}</span></td>
                      <td data-label="Ações">
                        <div style="display:flex; justify-content:flex-end; gap:6px; flex-wrap:wrap;">
                          <button class="btn btn-secondary btn-sm" data-student-receipt="${s.id}" title="Abrir comprovante de matrícula e pagamento deste contato">🧾 Comprovante</button>
                          <button class="btn btn-primary btn-sm" data-schedule-for-student="${s.id}">Agendar</button>
                          <button class="btn btn-secondary btn-sm" data-edit-student="${s.id}">Editar</button>
                          <button class="btn btn-danger-soft btn-sm" data-delete-student="${s.id}">Excluir</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;

    const searchInput = container.querySelector('#searchStudentInput');
    searchInput.addEventListener('input', (e) => {
      state.filters.studentQuery = e.target.value;
      render();
      const el = document.getElementById('searchStudentInput');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    container.querySelector('#filterStudentLang').addEventListener('change', (e) => {
      state.filters.studentLang = e.target.value;
      render();
    });
    container.querySelector('#filterStudentLevel').addEventListener('change', (e) => {
      state.filters.studentLevel = e.target.value;
      render();
    });

    container.querySelectorAll('[data-edit-student]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const student = state.students.find((s) => s.id === btn.dataset.editStudent);
        openStudentModal(student);
      });
    });
    container.querySelectorAll('[data-delete-student]').forEach((btn) => {
      btn.addEventListener('click', () => handleDeleteStudent(btn.dataset.deleteStudent));
    });
    container.querySelectorAll('[data-schedule-for-student]').forEach((btn) => {
      btn.addEventListener('click', () => openLessonModal(null, { studentId: btn.dataset.scheduleForStudent }));
    });
    container.querySelectorAll('[data-student-receipt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!window.SAlemanyReceipt) return;
        const student = state.students.find((s) => s.id === btn.dataset.studentReceipt);
        if (!student) return;
        const linkedEnroll = state.enrollments
          .filter(
            (en) =>
              (en.studentId && en.studentId === student.id) ||
              (en.email && student.email && en.email.toLowerCase() === student.email.toLowerCase())
          )
          .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))[0];

        const matchedPlan = state.plans.find((p) => p.name === student.plan) || state.plans[0];
        const receiptInput = linkedEnroll
          ? {
              ...linkedEnroll,
              name: student.name,
              email: student.email || linkedEnroll.email,
              phone: student.phone || linkedEnroll.phone,
              billingCycle: matchedPlan?.billingCycle || undefined,
            }
          : {
              protocol: `MAT-${new Date().getFullYear()}-${String(student.id || '0001').slice(-4).toUpperCase()}`,
              name: student.name,
              email: student.email,
              phone: student.phone,
              language: student.language,
              level: student.level,
              planName: student.plan || matchedPlan?.name || 'Plano Mensal',
              billingCycle: matchedPlan?.billingCycle || 'Mensal',
              sessionsCount: matchedPlan?.sessionsCount || 4,
              sessionDuration: matchedPlan?.sessionDuration || 60,
              planPrice: matchedPlan?.price ?? 100,
              paymentMethod: 'pix',
              paymentStatus: 'pago',
              createdAt: student.createdAt,
            };

        window.SAlemanyReceipt.openReceiptModal(receiptInput, {
          mode: 'admin',
          checkoutSettings: state.checkoutSettings,
          automationSettings: state.automationSettings,
          onAutoDispatched: (res, rec) => logAutoReceiptDispatch(res, rec),
          onToast: showToast,
        });
      });
    });

    bindCommonContentEvents(container);
  }

  // ===== VIEW: MATRÍCULAS ONLINE & PLANOS =====
  function renderEnrollmentsAndPlans(container) {
    const publicUrl = window.location.origin;
    const pendingCount = state.enrollments.filter((e) => e.approvalStatus === 'pendente').length;

    container.innerHTML = `
      <div class="panel" style="margin-bottom:20px; background:linear-gradient(135deg, #eef2ff 0%, #f0fdfa 100%); border-color:#c7d2fe;">
        <div class="panel-body" style="display:flex; align-items:center; justify-content:space-between; gap:14px; flex-wrap:wrap;">
          <div>
            <h2 class="panel-title">Link Único do Site SAlemanyReyes</h2>
            <p class="panel-subtitle" style="color:var(--text-secondary);">Um único endereço reúne <strong>Matrícula Online</strong>, <strong>Sugerir Horário de Aula</strong> e <strong>Área do Administrador</strong>:</p>
            <code style="display:inline-block; margin-top:6px; background:#fff; padding:5px 10px; border-radius:7px; border:1px solid #cbd5e1; font-size:0.84rem;">${escapeHtml(publicUrl)}</code>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="copyEnrollLinkBtn">Copiar Link do Site</button>
            <button type="button" class="btn btn-secondary btn-sm" id="previewUnifiedSiteBtn">Visualizar Site Público</button>
            <button type="button" class="btn btn-secondary btn-sm" id="previewPix1RealReceiptBtn">🧾 Comprovante (Exemplo PIX R$ 1,00)</button>
          </div>
        </div>
      </div>

      <div class="toolbar">
        <div class="segmented">
          <button class="${state.enrollTab === 'requests' ? 'active' : ''}" data-enroll-tab="requests">Solicitações Recebidas (${state.enrollments.length}${pendingCount ? ` · ${pendingCount} pendente(s)` : ''})</button>
          <button class="${state.enrollTab === 'plans' ? 'active' : ''}" data-enroll-tab="plans">Planos & Pagamento Seguro (${state.plans.length})</button>
        </div>
        ${state.enrollTab === 'plans' ? `<button class="btn btn-primary" id="newPlanBtn">+ Criar Novo Plano</button>` : ''}
      </div>

      <div id="enrollTabBody"></div>
    `;

    container.querySelector('#copyEnrollLinkBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(publicUrl);
        showToast('Link único do site SAlemanyReyes copiado!', 'success');
      } catch {
        showToast(publicUrl, 'info');
      }
    });

    container.querySelector('#previewUnifiedSiteBtn')?.addEventListener('click', () => {
      if (window.SAlemanyPortal) window.SAlemanyPortal.open('matricula', true);
    });

    container.querySelector('#previewPix1RealReceiptBtn')?.addEventListener('click', () => {
      if (!window.SAlemanyReceipt) return;
      const sample = window.SAlemanyReceipt.getPix1RealExample(state.enrollments, state.checkoutSettings);
      window.SAlemanyReceipt.openReceiptModal(sample, {
        mode: 'admin',
        checkoutSettings: state.checkoutSettings,
        automationSettings: state.automationSettings,
        onAutoDispatched: (res, rec) => logAutoReceiptDispatch(res, rec),
        onToast: showToast,
      });
    });

    container.querySelectorAll('[data-enroll-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.enrollTab = btn.dataset.enrollTab;
        render();
      });
    });

    const body = container.querySelector('#enrollTabBody');
    if (state.enrollTab === 'requests') {
      renderEnrollmentsList(body);
    } else {
      renderPlansAndPaymentSettings(body);
      const newPlanBtn = container.querySelector('#newPlanBtn');
      if (newPlanBtn) newPlanBtn.addEventListener('click', () => openPlanModal());
    }
  }

  function renderEnrollmentsList(container) {
    const list = [...state.enrollments].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    if (list.length === 0) {
      container.innerHTML = `
        <div class="panel">
          <div class="empty-state">
            <h3>Nenhuma auto-matrícula recebida ainda</h3>
            <p>Copie o link público acima e envie aos interessados. Assim que um aluno preencher o formulário, ele aparecerá aqui em tempo real.</p>
            <a href="/matricula" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Testar Página de Matrícula</a>
          </div>
        </div>
      `;
      return;
    }

    const payLabels = {
      aguardando_pagamento: ['Aguardando Pagamento', 'badge-status-agendada'],
      pago: ['Pago', 'badge-status-concluida'],
      cancelado: ['Cancelado', 'badge-status-cancelada'],
    };
    const appLabels = {
      pendente: ['Pendente', 'badge-level'],
      aprovada: ['Efetivado', 'badge-ativo'],
      recusada: ['Recusada', 'badge-status-cancelada'],
    };

    container.innerHTML = `
      <div class="lesson-stack">
        ${list.map((e) => {
          const [payText, payCls] = payLabels[e.paymentStatus] || [e.paymentStatus, 'badge-level'];
          const [appText, appCls] = appLabels[e.approvalStatus] || [e.approvalStatus, 'badge-level'];
          const durLabel = e.sessionDuration === 60 ? '1h' : `${e.sessionDuration}m`;
          return `
            <article class="lesson-card">
              <div class="lesson-main">
                <div class="lesson-top-row">
                  <span class="lesson-title">${escapeHtml(e.name)}</span>
                  <span class="badge badge-level">${escapeHtml(e.protocol)}</span>
                  <span class="badge badge-lang">${escapeHtml(e.language)} (${escapeHtml(e.level)})</span>
                  <span class="badge ${payCls}">${payText}</span>
                  <span class="badge ${appCls}">${appText}</span>
                </div>
                <div class="lesson-people">
                  <span><strong>Contato:</strong> ${escapeHtml(e.email)} • ${escapeHtml(e.phone)}</span>
                  <span><strong>Plano:</strong> ${escapeHtml(e.planName)} (${e.sessionsCount}x ${durLabel}) — <strong>${formatCurrency(e.planPrice)}</strong></span>
                  <span><strong>Horário preferido:</strong> ${escapeHtml(e.preferredSchedule || 'A combinar')}</span>
                </div>
                ${e.goal ? `<p class="lesson-notes-preview">🎯 Objetivo: ${escapeHtml(e.goal)}</p>` : ''}
              </div>
              <div class="lesson-actions">
                ${e.approvalStatus === 'pendente' ? `
                  <button class="btn btn-teal btn-sm" data-approve-enroll="${e.id}">✓ Confirmar Pagamento e Gerar Comprovante</button>
                ` : ''}
                ${e.paymentStatus === 'aguardando_pagamento' && e.approvalStatus !== 'pendente' ? `
                  <button class="btn btn-secondary btn-sm" data-mark-paid="${e.id}">Marcar Pago e Gerar Comprovante</button>
                ` : ''}
                <button class="btn btn-secondary btn-sm" data-open-enroll-receipt="${e.id}">🧾 Comprovante / Enviar Contato</button>
                ${e.approvalStatus === 'pendente' ? `
                  <button class="btn btn-ghost btn-sm" data-reject-enroll="${e.id}">Recusar</button>
                ` : ''}
                <button class="btn btn-danger-soft btn-sm" data-delete-enroll="${e.id}">Excluir</button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;

    container.querySelectorAll('[data-approve-enroll]').forEach((btn) => {
      btn.addEventListener('click', () => handleApproveEnrollment(btn.dataset.approveEnroll));
    });
    container.querySelectorAll('[data-open-enroll-receipt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!window.SAlemanyReceipt) return;
        const enroll = state.enrollments.find((x) => x.id === btn.dataset.openEnrollReceipt);
        if (!enroll) return;
        const plan = state.plans.find((p) => p.id === enroll.planId || p.name === enroll.planName);
        window.SAlemanyReceipt.openReceiptModal(
          {
            ...enroll,
            billingCycle: plan?.billingCycle,
          },
          {
            mode: 'admin',
            checkoutSettings: state.checkoutSettings,
            automationSettings: state.automationSettings,
            onAutoDispatched: (res, rec) => logAutoReceiptDispatch(res, rec),
            onToast: showToast,
          }
        );
      });
    });
    container.querySelectorAll('[data-mark-paid]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const updated = await window.LinguaAPI.updateEnrollment(btn.dataset.markPaid, { paymentStatus: 'pago' });
          const idx = state.enrollments.findIndex((x) => x.id === updated.id);
          if (idx !== -1) state.enrollments[idx] = updated;

          const plan = state.plans.find((p) => p.id === updated.planId || p.name === updated.planName);
          const receipt = window.SAlemanyReceipt
            ? window.SAlemanyReceipt.buildReceiptData(
                { ...updated, billingCycle: plan?.billingCycle, paymentStatus: 'pago', paidAt: new Date().toISOString() },
                state.checkoutSettings
              )
            : null;

          // Se já existir contato/aluno vinculado, anexa automaticamente o comprovante na ficha dele
          const linkedStudent = state.students.find(
            (s) =>
              (updated.studentId && s.id === updated.studentId) ||
              (updated.email && s.email && s.email.toLowerCase() === updated.email.toLowerCase())
          );
          if (linkedStudent && receipt && window.LinguaAPI.updateStudent) {
            const noteLine = window.SAlemanyReceipt.formatReceiptNoteSummary(receipt);
            const mergedNotes = [linkedStudent.notes || '', noteLine].filter(Boolean).join('\n').slice(0, 1980);
            try {
              const savedSt = await window.LinguaAPI.updateStudent(linkedStudent.id, { notes: mergedNotes });
              const stIdx = state.students.findIndex((x) => x.id === savedSt.id);
              if (stIdx !== -1) state.students[stIdx] = savedSt;
            } catch {}
          }

          if (window.LinguaAPI.recordAccessLog) {
            window.LinguaAPI.recordAccessLog({
              eventType: 'PAGAMENTO_CONFIRMADO',
              summary: `Pagamento confirmado e comprovante gerado: ${updated.name} (${updated.protocol})`,
              details: `Plano: ${updated.planName} | Valor: ${formatCurrency(updated.planPrice)}${receipt ? ` | Comprovante: ${receipt.receiptCode}` : ''}`,
            });
          }
          showToast('Pagamento confirmado e comprovante gerado no contato do aluno!', 'success');
          render();
          if (receipt && window.SAlemanyReceipt) {
            const autoReady = Boolean(state.automationSettings?.enabled && state.automationSettings?.webhookUrl);
            window.SAlemanyReceipt.openReceiptModal(receipt, {
              mode: 'admin',
              checkoutSettings: state.checkoutSettings,
              automationSettings: state.automationSettings,
              autoDispatchOnOpen: autoReady,
              autoDownload: autoReady ? null : 'pdf',
              onAutoDispatched: (res, rec) => logAutoReceiptDispatch(res, rec),
              onToast: showToast,
            });
          }
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
    container.querySelectorAll('[data-reject-enroll]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const updated = await window.LinguaAPI.updateEnrollment(btn.dataset.rejectEnroll, {
            approvalStatus: 'recusada',
            paymentStatus: 'cancelado',
          });
          const idx = state.enrollments.findIndex((x) => x.id === updated.id);
          if (idx !== -1) state.enrollments[idx] = updated;
          showToast('Solicitação recusada.', 'info');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
    container.querySelectorAll('[data-delete-enroll]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Deseja excluir permanentemente esta solicitação de matrícula?')) return;
        try {
          await window.LinguaAPI.deleteEnrollment(btn.dataset.deleteEnroll);
          state.enrollments = state.enrollments.filter((x) => x.id !== btn.dataset.deleteEnroll);
          showToast('Solicitação removida.', 'info');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  async function handleApproveEnrollment(id) {
    const enroll = state.enrollments.find((e) => e.id === id);
    if (!enroll) return;
    try {
      const matchedPlan = state.plans.find((p) => p.id === enroll.planId || p.name === enroll.planName);
      const receipt = window.SAlemanyReceipt
        ? window.SAlemanyReceipt.buildReceiptData(
            {
              ...enroll,
              billingCycle: matchedPlan?.billingCycle,
              paymentStatus: 'pago',
              paidAt: new Date().toISOString(),
            },
            state.checkoutSettings
          )
        : null;

      const receiptNote = receipt
        ? window.SAlemanyReceipt.formatReceiptNoteSummary(receipt)
        : `Matrícula online ${enroll.protocol} • ${enroll.sessionsCount} sessões de ${enroll.sessionDuration}min • Valor: ${formatCurrency(enroll.planPrice)}`;

      const studentNotes = `${receiptNote}\nPreferência de horário: ${enroll.preferredSchedule || 'A combinar'}`.slice(0, 1980);

      const student = await window.LinguaAPI.createStudent({
        name: enroll.name,
        email: enroll.email,
        phone: enroll.phone,
        language: enroll.language,
        level: enroll.level || 'A1',
        plan: String(enroll.planName || 'Mensal').slice(0, 60),
        goal: enroll.goal || '',
        notes: studentNotes,
        status: 'ativo',
      });
      if (!state.students.some((s) => s.id === student.id)) {
        state.students.unshift(student);
      }
      const updated = await window.LinguaAPI.updateEnrollment(id, {
        paymentStatus: 'pago',
        approvalStatus: 'aprovada',
        studentId: student.id,
      });
      const idx = state.enrollments.findIndex((e) => e.id === id);
      if (idx !== -1) state.enrollments[idx] = updated;

      if (window.LinguaAPI.recordAccessLog) {
        window.LinguaAPI.recordAccessLog({
          eventType: 'MATRICULA_APROVADA',
          summary: `Matrícula aprovada e comprovante gerado: ${student.name} (${enroll.protocol})`,
          details: `Plano: ${enroll.planName} | Valor: ${formatCurrency(enroll.planPrice)} | Idioma: ${enroll.language}${receipt ? ` | Comprovante: ${receipt.receiptCode}` : ''}`,
        });
      }

      showToast(`Pagamento confirmado! Comprovante gerado automaticamente no contato de ${student.name}.`, 'success');
      render();
      if (receipt && window.SAlemanyReceipt) {
        const autoReady = Boolean(state.automationSettings?.enabled && state.automationSettings?.webhookUrl);
        window.SAlemanyReceipt.openReceiptModal(receipt, {
          mode: 'admin',
          checkoutSettings: state.checkoutSettings,
          automationSettings: state.automationSettings,
          autoDispatchOnOpen: autoReady,
          autoDownload: autoReady ? null : 'pdf',
          onAutoDispatched: (res, rec) => logAutoReceiptDispatch(res, rec),
          onToast: showToast,
        });
      }
    } catch (err) {
      showToast(err.message || 'Erro ao efetivar matrícula.', 'error');
    }
  }

  function logAutoReceiptDispatch(res, receipt) {
    if (!window.LinguaAPI.recordAccessLog || !res || !res.ok) return;
    const channels = [];
    if (res.emailSent) channels.push(`E-mail (${res.emailTarget || receipt.studentEmail || ''})`);
    if (res.whatsappSent) channels.push(`WhatsApp (${res.whatsappTarget || receipt.studentPhone || ''})`);
    window.LinguaAPI.recordAccessLog({
      eventType: 'COMPROVANTE_ENVIADO_AUTO',
      summary: `Comprovante enviado automaticamente: ${receipt.studentName} (${receipt.receiptCode})`,
      details: `Canais: ${channels.join(' + ') || 'Webhook'} | Plano: ${receipt.planName} | Valor: ${receipt.amountFormatted} | Anexos: ${res.attachmentsCount || 1}`,
    });
  }

  function renderPlansAndPaymentSettings(container) {
    const cfg = state.checkoutSettings || {};
    const autoCfg = state.automationSettings || {
      enabled: false,
      webhookUrl: '',
      secret: '',
      sendEmail: true,
      sendWhatsapp: false,
      ccSchoolEmail: true,
      fileFormat: 'pdf_and_jpeg',
    };
    const isAutoActive = Boolean(autoCfg.enabled && autoCfg.webhookUrl);
    container.innerHTML = `
      <div class="cards-grid" style="margin-bottom:24px;">
        ${state.plans.map((p) => {
          const durLabel = p.sessionDuration === 60 ? '1 hora' : `${p.sessionDuration} min`;
          return `
            <article class="profile-card">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                <div>
                  <h3 class="profile-name">${escapeHtml(p.name)}</h3>
                  <p class="profile-sub">${p.sessionsCount} sessões de ${durLabel} • ${escapeHtml(p.billingCycle || 'Mensal')}</p>
                </div>
                <span class="badge ${p.active !== false ? 'badge-ativo' : 'badge-inativo'}">${p.active !== false ? 'Ativo' : 'Oculto'}</span>
              </div>
              <div style="font-family:var(--font-display); font-size:1.75rem; font-weight:800; color:var(--primary);">
                ${formatCurrency(p.price)} <span style="font-size:0.82rem; font-weight:600; color:var(--text-muted);">/ ${escapeHtml(p.billingCycle || 'Mensal')}</span>
              </div>
              <p class="profile-bio">${escapeHtml(p.description || `${p.sessionsCount} ${p.sessionsCount === 1 ? 'sessão individual' : 'sessões individuais'} de ${durLabel} cada (${(p.billingCycle || 'Mensal').toLowerCase()}), com foco prático no idioma escolhido.`)}</p>
              <div class="profile-meta-grid">
                <div style="grid-column:1 / -1;">
                  <span class="profile-meta-label">Link de Checkout Seguro (Stripe / Mercado Pago / PagBank)</span>
                  <span class="profile-meta-value" style="word-break:break-all; font-size:0.78rem;">
                    ${p.checkoutUrl ? escapeHtml(p.checkoutUrl) : 'Não configurado (usará PIX ou contato manual)'}
                  </span>
                </div>
              </div>
              <div class="profile-footer">
                <button class="btn btn-secondary btn-sm" data-edit-plan="${p.id}">Editar Plano & Link</button>
                <button class="btn btn-danger-soft btn-sm" data-delete-plan="${p.id}">Excluir</button>
              </div>
            </article>
          `;
        }).join('')}
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Dados Institucionais (CNPJ), PIX Automático & WhatsApp</h2>
            <p class="panel-subtitle">Preencha seu CNPJ (se possuir MEI/empresa), e-mail oficial e chave PIX. Os dados institucionais aparecem no rodapé do site público para aumentar a credibilidade.</p>
          </div>
        </div>
        <div class="panel-body">
          <form id="checkoutSettingsForm">
            <div id="pixCfgAlert" class="form-alert hidden"></div>
            <div class="form-grid">
              <div class="form-field">
                <label class="form-label" for="cfgLegalName">Nome Institucional / Razão Social</label>
                <input class="input" id="cfgLegalName" maxlength="120" value="${escapeHtml(cfg.legalName || 'SAlemanyReyes — Ensino de Idiomas Online')}" placeholder="Ex: SAlemanyReyes Ensino de Idiomas" />
              </div>
              <div class="form-field">
                <label class="form-label" for="cfgCnpj">CNPJ / MEI (exibido no rodapé)</label>
                <input class="input" id="cfgCnpj" maxlength="30" value="${escapeHtml(cfg.cnpj || '66.454.598/0001-05')}" placeholder="Ex: 66.454.598/0001-05" />
              </div>
              <div class="form-field">
                <label class="form-label" for="cfgSupportEmail">E-mail Oficial de Atendimento</label>
                <input class="input" type="email" id="cfgSupportEmail" maxlength="160" value="${escapeHtml(cfg.supportEmail || 'alemanyjrsamuel@gmail.com')}" placeholder="alemanyjrsamuel@gmail.com" />
              </div>
              <div class="form-field">
                <label class="form-label" for="cfgWhatsapp">WhatsApp da Escola (para comprovantes e contato)</label>
                <input class="input" id="cfgWhatsapp" value="${escapeHtml(cfg.whatsapp || '')}" placeholder="Ex: (21) 99999-0000" />
              </div>
              <div class="form-field">
                <label class="form-label" for="cfgPixType">Tipo da Chave PIX</label>
                <select class="select" id="cfgPixType">
                  <option value="telefone">Telefone / Celular (formato +55DDD...)</option>
                  <option value="cpf">CPF (11 dígitos)</option>
                  <option value="cnpj">CNPJ (14 dígitos)</option>
                  <option value="email">E-mail</option>
                  <option value="aleatoria">Chave Aleatória (EVP / UUID)</option>
                </select>
              </div>
              <div class="form-field">
                <label class="form-label" for="cfgPixKey">Chave PIX</label>
                <input class="input" id="cfgPixKey" value="${escapeHtml(cfg.pixKey || '')}" placeholder="Ex: (21) 99999-8888, CPF ou e-mail" />
                <span class="form-hint" id="cfgPixPreview"></span>
              </div>
              <div class="form-field">
                <label class="form-label" for="cfgPixName">Nome do Recebedor PIX (até 25 caracteres)</label>
                <input class="input" id="cfgPixName" maxlength="25" value="${escapeHtml(cfg.pixMerchantName || 'SAlemanyReyes')}" placeholder="SAlemanyReyes" />
              </div>
              <div class="form-field">
                <label class="form-label" for="cfgPixCity">Cidade do Recebedor PIX</label>
                <input class="input" id="cfgPixCity" maxlength="15" value="${escapeHtml(cfg.pixMerchantCity || 'Rio de Janeiro')}" placeholder="Rio de Janeiro" />
              </div>
              <div class="form-field full">
                <label class="form-label" for="cfgInstructions">Instruções exibidas ao aluno na tela de pagamento</label>
                <textarea class="textarea" id="cfgInstructions" rows="2">${escapeHtml(cfg.paymentInstructions || '')}</textarea>
              </div>
            </div>
            <div style="margin-top:16px; display:flex; justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">Salvar Dados Institucionais e Pagamento</button>
            </div>
          </form>
        </div>
      </div>

      <div class="panel" style="margin-top:20px; border-color:#00B8C5;">
        <div class="panel-header" style="background:linear-gradient(135deg, #ecfeff 0%, #f0fdfa 100%);">
          <div>
            <h2 class="panel-title">⚡ Automação: Envio Automático de Comprovante (PDF / JPEG)</h2>
            <p class="panel-subtitle">Assim que você confirmar um pagamento, o sistema gera o <strong>PDF e/ou JPEG</strong> e envia automaticamente por <strong>E-mail (Gmail gratuito)</strong> e/ou <strong>WhatsApp (via API)</strong> sem envio manual.</p>
          </div>
          <span class="badge ${isAutoActive ? 'badge-ativo' : 'badge-level'}">${isAutoActive ? '🟢 Automação Ativa' : '⚪ Aguardando URL'}</span>
        </div>
        <div class="panel-body">
          <form id="automationSettingsForm">
            <div id="autoCfgAlert" class="form-alert hidden"></div>
            <div class="form-grid">
              <div class="form-field full">
                <label style="display:flex; align-items:center; gap:9px; font-weight:700; color:#005662; cursor:pointer;">
                  <input type="checkbox" id="autoEnabled" ${autoCfg.enabled ? 'checked' : ''} />
                  <span>Ativar envio automático do comprovante (PDF / JPEG) ao confirmar pagamento</span>
                </label>
              </div>
              <div class="form-field full">
                <label class="form-label" for="autoWebhookUrl">URL do Webhook de Automação (Google Apps Script, Make, n8n ou Worker) *</label>
                <input class="input" type="url" id="autoWebhookUrl" maxlength="600" value="${escapeHtml(autoCfg.webhookUrl || '')}" placeholder="https://script.google.com/macros/s/SEU_ID_AQUI/exec" />
                <span class="form-hint">Armazenado com segurança privada no Firestore (apenas administradores podem ler).</span>
              </div>
              <div class="form-field">
                <label class="form-label" for="autoSecret">Chave Secreta de Segurança</label>
                <div style="display:flex; gap:8px;">
                  <input class="input" id="autoSecret" maxlength="120" value="${escapeHtml(autoCfg.secret || '')}" placeholder="Ex: SR-AUTO-..." />
                  <button type="button" class="btn btn-secondary btn-sm" id="autoGenSecretBtn" title="Gerar chave secreta aleatória">🎲 Gerar</button>
                </div>
              </div>
              <div class="form-field">
                <label class="form-label" for="autoFileFormat">Arquivo(s) enviados automaticamente</label>
                <select class="select" id="autoFileFormat">
                  <option value="pdf_and_jpeg" ${(autoCfg.fileFormat || 'pdf_and_jpeg') === 'pdf_and_jpeg' ? 'selected' : ''}>PDF + JPEG juntos (Recomendado)</option>
                  <option value="pdf" ${autoCfg.fileFormat === 'pdf' ? 'selected' : ''}>Somente PDF (.pdf)</option>
                  <option value="jpeg" ${autoCfg.fileFormat === 'jpeg' ? 'selected' : ''}>Somente Imagem JPEG (.jpg)</option>
                </select>
              </div>
              <div class="form-field full" style="display:flex; flex-wrap:wrap; gap:16px; padding-top:4px;">
                <label style="display:flex; align-items:center; gap:7px; font-size:0.84rem; cursor:pointer;">
                  <input type="checkbox" id="autoSendEmail" ${autoCfg.sendEmail !== false ? 'checked' : ''} />
                  <span>✉️ Enviar automaticamente por E-mail (com anexos)</span>
                </label>
                <label style="display:flex; align-items:center; gap:7px; font-size:0.84rem; cursor:pointer;">
                  <input type="checkbox" id="autoCcSchool" ${autoCfg.ccSchoolEmail !== false ? 'checked' : ''} />
                  <span>📩 Enviar cópia (CC) para ${escapeHtml(cfg.supportEmail || 'alemanyjrsamuel@gmail.com')}</span>
                </label>
                <label style="display:flex; align-items:center; gap:7px; font-size:0.84rem; cursor:pointer;">
                  <input type="checkbox" id="autoSendWhatsapp" ${autoCfg.sendWhatsapp ? 'checked' : ''} />
                  <span>💬 Enviar também no WhatsApp (via Evolution / Z-API / Meta Cloud API no webhook)</span>
                </label>
              </div>
            </div>

            <div style="margin-top:16px; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn btn-secondary btn-sm" id="autoCopyScriptBtn">📋 Copiar Script Google Apps Script (Gratuito)</button>
                <a href="https://script.google.com/home/start" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">🔗 Abrir script.google.com ↗</a>
              </div>
              <button type="submit" class="btn btn-primary">💾 Salvar Automação</button>
            </div>
          </form>

          <div class="sr-auto-test-box">
            <div style="font-weight:700; font-size:0.84rem; color:#005662; margin-bottom:8px;">🧪 Testar Envio Automático Agora (Exemplo PIX R$ 1,00 — Aulas Avulsas de 1 hora)</div>
            <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
              <input type="email" class="input" id="autoTestEmail" style="max-width:260px;" value="${escapeHtml(cfg.supportEmail || 'alemanyjrsamuel@gmail.com')}" placeholder="E-mail para teste" />
              <input type="tel" class="input" id="autoTestPhone" style="max-width:190px;" value="(21) 98720-4633" placeholder="WhatsApp para teste" />
              <button type="button" class="btn btn-teal btn-sm" id="autoRunTestBtn">⚡ Disparar Teste Real Agora</button>
            </div>
            <div id="autoTestOutput" class="sr-receipt-feedback hidden" style="margin-top:10px;"></div>
          </div>
        </div>
      </div>
    `;

    const pixTypeEl = container.querySelector('#cfgPixType');
    const pixKeyEl = container.querySelector('#cfgPixKey');
    const pixPreviewEl = container.querySelector('#cfgPixPreview');
    const pixAlertEl = container.querySelector('#pixCfgAlert');

    if (window.SAlemanyPix && cfg.pixKey) {
      pixTypeEl.value = window.SAlemanyPix.detectPixKeyType(cfg.pixKey);
    }

    function updatePixPreview() {
      if (!window.SAlemanyPix) return;
      const raw = pixKeyEl.value.trim();
      if (!raw) {
        pixPreviewEl.textContent = '';
        return;
      }
      const normalized = window.SAlemanyPix.normalizePixKey(raw, pixTypeEl.value);
      const check = window.SAlemanyPix.validateNormalizedPixKey(normalized, pixTypeEl.value);
      pixPreviewEl.textContent = check.valid
        ? `Padrão Banco Central (DICT): ${normalized}`
        : `⚠ ${check.message}`;
      pixPreviewEl.style.color = check.valid ? 'var(--success)' : 'var(--danger)';
    }

    pixTypeEl.addEventListener('change', updatePixPreview);
    pixKeyEl.addEventListener('input', updatePixPreview);
    updatePixPreview();

    container.querySelectorAll('[data-edit-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const plan = state.plans.find((p) => p.id === btn.dataset.editPlan);
        openPlanModal(plan);
      });
    });
    container.querySelectorAll('[data-delete-plan]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Deseja excluir este plano da página de matrícula?')) return;
        try {
          await window.LinguaAPI.deletePlan(btn.dataset.deletePlan);
          state.plans = state.plans.filter((p) => p.id !== btn.dataset.deletePlan);
          showToast('Plano removido.', 'info');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    container.querySelector('#checkoutSettingsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      pixAlertEl.classList.add('hidden');
      const rawKey = pixKeyEl.value.trim();
      let finalPixKey = rawKey;

      if (rawKey && window.SAlemanyPix) {
        finalPixKey = window.SAlemanyPix.normalizePixKey(rawKey, pixTypeEl.value);
        const check = window.SAlemanyPix.validateNormalizedPixKey(finalPixKey, pixTypeEl.value);
        if (!check.valid) {
          pixAlertEl.textContent = check.message;
          pixAlertEl.classList.remove('hidden');
          return;
        }
        pixKeyEl.value = finalPixKey;
        updatePixPreview();
      }

      try {
        const saved = await window.LinguaAPI.saveCheckoutSettings({
          pixKey: finalPixKey,
          pixMerchantName: document.getElementById('cfgPixName').value.trim() || 'SAlemanyReyes',
          pixMerchantCity: document.getElementById('cfgPixCity').value.trim() || 'Rio de Janeiro',
          whatsapp: document.getElementById('cfgWhatsapp').value.trim(),
          cnpj: document.getElementById('cfgCnpj').value.trim(),
          legalName: document.getElementById('cfgLegalName').value.trim() || 'SAlemanyReyes — Ensino de Idiomas Online',
          supportEmail: document.getElementById('cfgSupportEmail').value.trim().toLowerCase(),
          paymentInstructions: document.getElementById('cfgInstructions').value.trim(),
        });
        state.checkoutSettings = saved;
        showToast(
          finalPixKey
            ? `Dados institucionais e Chave PIX salvos (${finalPixKey})`
            : 'Dados institucionais e configurações salvas!',
          'success'
        );
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // --- Eventos da Automação de Envio de Comprovantes (PDF / JPEG) ---
    const autoAlertEl = container.querySelector('#autoCfgAlert');
    const autoTestOut = container.querySelector('#autoTestOutput');

    container.querySelector('#autoGenSecretBtn')?.addEventListener('click', () => {
      const rand = Array.from(crypto.getRandomValues(new Uint8Array(12)))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase();
      const el = container.querySelector('#autoSecret');
      if (el) el.value = `SR-AUTO-${rand}`;
      showToast('Chave secreta gerada! Lembre-se de salvar e copiar o Script atualizado.', 'info');
    });

    container.querySelector('#autoCopyScriptBtn')?.addEventListener('click', async () => {
      if (!window.SAlemanyReceipt || !window.SAlemanyReceipt.getAppsScriptTemplate) return;
      const sec = container.querySelector('#autoSecret')?.value.trim() || state.automationSettings?.secret || '';
      const mail = container.querySelector('#cfgSupportEmail')?.value.trim() || state.checkoutSettings?.supportEmail || 'alemanyjrsamuel@gmail.com';
      const code = window.SAlemanyReceipt.getAppsScriptTemplate(sec, mail);
      try {
        await navigator.clipboard.writeText(code);
        showToast('Script Google Apps Script copiado (já com sua chave secreta)! Cole em script.google.com e publique como App da Web.', 'success');
      } catch {
        showToast('Não foi possível copiar automaticamente. Abra automation/SAlemanyReyes_AutoReceipt_AppsScript.gs.', 'info');
      }
    });

    container.querySelector('#automationSettingsForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      autoAlertEl?.classList.add('hidden');
      const webhookUrl = (container.querySelector('#autoWebhookUrl')?.value || '').trim();
      const enabled = Boolean(container.querySelector('#autoEnabled')?.checked);

      if (webhookUrl && !webhookUrl.startsWith('https://')) {
        if (autoAlertEl) {
          autoAlertEl.textContent = 'A URL do Webhook deve começar com https://';
          autoAlertEl.classList.remove('hidden');
        }
        return;
      }
      if (enabled && !webhookUrl) {
        if (autoAlertEl) {
          autoAlertEl.textContent = 'Informe a URL do Webhook (https://...) antes de ativar o envio automático.';
          autoAlertEl.classList.remove('hidden');
        }
        return;
      }

      try {
        const saved = await window.LinguaAPI.saveAutomationSettings({
          enabled,
          webhookUrl,
          secret: (container.querySelector('#autoSecret')?.value || '').trim(),
          fileFormat: container.querySelector('#autoFileFormat')?.value || 'pdf_and_jpeg',
          sendEmail: Boolean(container.querySelector('#autoSendEmail')?.checked),
          ccSchoolEmail: Boolean(container.querySelector('#autoCcSchool')?.checked),
          sendWhatsapp: Boolean(container.querySelector('#autoSendWhatsapp')?.checked),
        });
        state.automationSettings = saved;
        showToast(
          saved.enabled
            ? '⚡ Automação ativada! Comprovantes em PDF/JPEG serão enviados automaticamente ao confirmar pagamentos.'
            : 'Configurações de automação salvas.',
          'success'
        );
        render();
      } catch (err) {
        if (autoAlertEl) {
          autoAlertEl.textContent = err.message || 'Erro ao salvar automação.';
          autoAlertEl.classList.remove('hidden');
        }
        showToast(err.message || 'Erro ao salvar automação.', 'error');
      }
    });

    container.querySelector('#autoRunTestBtn')?.addEventListener('click', async () => {
      if (!window.SAlemanyReceipt) return;
      const btn = container.querySelector('#autoRunTestBtn');
      const webhookUrl = (container.querySelector('#autoWebhookUrl')?.value || '').trim();
      if (!webhookUrl || !webhookUrl.startsWith('https://')) {
        showToast('Cole a URL do Webhook (https://...) e salve antes de testar o envio automático.', 'error');
        return;
      }
      const testCfg = {
        enabled: true,
        webhookUrl,
        secret: (container.querySelector('#autoSecret')?.value || '').trim(),
        fileFormat: container.querySelector('#autoFileFormat')?.value || 'pdf_and_jpeg',
        sendEmail: Boolean(container.querySelector('#autoSendEmail')?.checked),
        ccSchoolEmail: Boolean(container.querySelector('#autoCcSchool')?.checked),
        sendWhatsapp: Boolean(container.querySelector('#autoSendWhatsapp')?.checked),
      };
      const testEmail = (container.querySelector('#autoTestEmail')?.value || '').trim();
      const testPhone = (container.querySelector('#autoTestPhone')?.value || '').trim();

      const sampleReceipt = window.SAlemanyReceipt.buildReceiptData(
        {
          protocol: 'MAT-2026-1001',
          name: 'Teste Automático PIX R$ 1,00',
          email: testEmail,
          phone: testPhone,
          language: 'Inglês',
          level: 'A1',
          planName: 'Aulas Avulsas de 1 hora',
          billingCycle: 'Avulso',
          sessionsCount: 1,
          sessionDuration: 60,
          planPrice: 1.0,
          paymentMethod: 'pix',
          paymentStatus: 'pago',
          paidAt: new Date().toISOString(),
        },
        state.checkoutSettings
      );

      if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ Gerando e enviando...';
      }
      if (autoTestOut) {
        autoTestOut.classList.remove('hidden');
        autoTestOut.innerHTML = '⏳ Gerando PDF e JPEG do PIX de R$ 1,00 e disparando para o webhook...';
      }

      try {
        const res = await window.SAlemanyReceipt.dispatchReceiptAutomation(sampleReceipt, testCfg, state.checkoutSettings);
        if (res.ok) {
          const channels = [];
          if (res.emailSent) channels.push(`E-mail (${escapeHtml(res.emailTarget || testEmail)})`);
          if (res.whatsappSent) channels.push(`WhatsApp (${escapeHtml(res.whatsappTarget || testPhone)})`);
          const warn = Array.isArray(res.warnings) && res.warnings.length ? `<br/><small>Aviso: ${escapeHtml(res.warnings.join(' • '))}</small>` : '';
          if (autoTestOut) {
            autoTestOut.innerHTML = `✅ <strong>Sucesso!</strong> Comprovante PIX R$ 1,00 enviado automaticamente com ${res.attachmentsCount || 1} anexo(s) via: ${channels.join(' + ') || 'Webhook'}.${warn}`;
          }
          logAutoReceiptDispatch(res, sampleReceipt);
          showToast('Teste de envio automático concluído com sucesso!', 'success');
        } else {
          if (autoTestOut) {
            autoTestOut.innerHTML = `⚠️ <strong>Falha no teste:</strong> ${escapeHtml(res.error || 'Erro desconhecido no webhook.')}`;
          }
          showToast(res.error || 'Falha no teste de envio.', 'error');
        }
      } catch (err) {
        if (autoTestOut) {
          autoTestOut.innerHTML = `⚠️ <strong>Erro de conexão:</strong> ${escapeHtml(err.message || 'Verifique se o App da Web foi publicado para "Qualquer pessoa".')}`;
        }
        showToast(err.message || 'Erro de conexão com o webhook.', 'error');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = '⚡ Disparar Teste Real Agora';
        }
      }
    });
  }

  function openPlanModal(plan = null) {
    const isEdit = Boolean(plan);
    openModal(
      isEdit ? 'Editar Plano de Curso' : 'Criar Novo Plano de Curso',
      'Defina valor, sessões e o link de checkout seguro (Stripe, Mercado Pago, PagBank ou Asaas).',
      `
        <form id="planForm">
          <div id="planFormAlert" class="form-alert hidden"></div>
          <div class="form-grid">
            <div class="form-field full">
              <label class="form-label" for="pName">Nome do Plano *</label>
              <input class="input" id="pName" required value="${escapeHtml(plan?.name || '')}" placeholder="Ex: Plano Mensal — 4 Sessões" />
            </div>
            <div class="form-field">
              <label class="form-label" for="pPrice">Valor (R$) *</label>
              <input class="input" type="number" min="1" step="0.01" id="pPrice" required value="${plan?.price ?? 100}" />
            </div>
            <div class="form-field">
              <label class="form-label" for="pCycle">Periodicidade</label>
              <select class="select" id="pCycle">
                ${['Mensal', 'Trimestral', 'Semestral', 'Avulso'].map((c) => `<option value="${c}" ${(plan?.billingCycle || 'Mensal') === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="pSessions">Quantidade de sessões *</label>
              <input class="input" type="number" min="1" max="100" id="pSessions" required value="${plan?.sessionsCount ?? 4}" />
            </div>
            <div class="form-field">
              <label class="form-label" for="pDuration">Duração de cada sessão (min) *</label>
              <input class="input" type="number" min="15" max="240" step="15" id="pDuration" required value="${plan?.sessionDuration ?? 60}" />
            </div>
            <div class="form-field full">
              <label class="form-label" for="pCheckoutUrl">Link de Pagamento Seguro (opcional — Stripe, Mercado Pago, PagBank)</label>
              <input class="input" type="url" id="pCheckoutUrl" value="${escapeHtml(plan?.checkoutUrl || '')}" placeholder="https://buy.stripe.com/... ou https://mpago.la/..." />
              <span class="form-hint">Deve começar com https://. O cartão do aluno é processado diretamente no gateway seguro.</span>
            </div>
            <div class="form-field full">
              <label class="form-label" for="pDesc">Descrição curta</label>
              <textarea class="textarea" id="pDesc" rows="2" placeholder="Ex: Quatro sessões individuais de 1 hora cada por mês.">${escapeHtml(plan?.description || '')}</textarea>
            </div>
            <div class="form-field full">
              <label class="form-label" for="pFeatures">Benefícios inclusos (1 por linha)</label>
              <textarea class="textarea" id="pFeatures" rows="3" placeholder="4 videoaulas ao vivo de 1 hora cada&#10;Quadro de vocabulário salvo">${escapeHtml((plan?.features || []).join('\n'))}</textarea>
            </div>
            <div class="form-field">
              <label style="display:flex; align-items:center; gap:8px; font-size:0.84rem; cursor:pointer;">
                <input type="checkbox" id="pFeatured" ${plan?.featured ? 'checked' : ''} />
                Destacar como "Mais procurado"
              </label>
            </div>
            <div class="form-field">
              <label style="display:flex; align-items:center; gap:8px; font-size:0.84rem; cursor:pointer;">
                <input type="checkbox" id="pActive" ${plan?.active !== false ? 'checked' : ''} />
                Exibir na página pública de matrícula
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelModalBtn">Cancelar</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Salvar Plano' : 'Criar Plano'}</button>
          </div>
        </form>
      `
    );

    document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
    document.getElementById('planForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('planFormAlert');
      const checkoutUrl = document.getElementById('pCheckoutUrl').value.trim();
      if (checkoutUrl && !checkoutUrl.startsWith('https://')) {
        alertBox.textContent = 'O link de pagamento seguro deve começar com https://';
        alertBox.classList.remove('hidden');
        return;
      }

      const payload = {
        name: document.getElementById('pName').value.trim(),
        price: Number(document.getElementById('pPrice').value),
        billingCycle: document.getElementById('pCycle').value,
        sessionsCount: Number(document.getElementById('pSessions').value),
        sessionDuration: Number(document.getElementById('pDuration').value),
        checkoutUrl,
        description: document.getElementById('pDesc').value.trim(),
        features: document.getElementById('pFeatures').value.split('\n').map((s) => s.trim()).filter(Boolean),
        featured: document.getElementById('pFeatured').checked,
        active: document.getElementById('pActive').checked,
      };

      try {
        if (isEdit) {
          const updated = await window.LinguaAPI.updatePlan(plan.id, payload);
          const idx = state.plans.findIndex((p) => p.id === plan.id);
          if (idx !== -1) state.plans[idx] = updated;
          showToast('Plano atualizado com sucesso!', 'success');
        } else {
          const created = await window.LinguaAPI.createPlan(payload);
          if (!state.plans.some((p) => p.id === created.id)) state.plans.push(created);
          showToast('Plano criado com sucesso!', 'success');
        }
        closeModal();
        render();
      } catch (err) {
        alertBox.textContent = err.message;
        alertBox.classList.remove('hidden');
      }
    });
  }

  // ===== VIEW: LOG DE ACESSO & AUDITORIA =====
  function parseShortDevice(ua) {
    const s = String(ua || '');
    if (!s) return 'Desconhecido';
    const browser = s.includes('Edg/')
      ? 'Edge'
      : s.includes('Chrome/')
      ? 'Chrome'
      : s.includes('Firefox/')
      ? 'Firefox'
      : s.includes('Safari/')
      ? 'Safari'
      : 'Navegador';
    const os = s.includes('Windows')
      ? 'Windows'
      : s.includes('Android')
      ? 'Android'
      : s.includes('iPhone') || s.includes('iPad')
      ? 'iOS'
      : s.includes('Mac OS')
      ? 'macOS'
      : s.includes('Linux')
      ? 'Linux'
      : '';
    return os ? `${browser} · ${os}` : browser;
  }

  function formatDateTimeBR(iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return iso;
    }
  }

  function renderAccessLogs(container) {
    const EVENT_META = {
      LOGIN_ADMIN: { label: 'Login Admin', cls: 'badge-ativo', cat: 'auth' },
      LOGOUT_ADMIN: { label: 'Logout Admin', cls: 'badge-level', cat: 'auth' },
      LOGIN_NEGADO: { label: 'Acesso Negado', cls: 'badge-status-cancelada', cat: 'denied' },
      ALTERACAO_PIX_CHECKOUT: { label: 'PIX / Checkout', cls: 'badge-status-agendada', cat: 'finance' },
      CRIACAO_PLANO: { label: 'Plano Criado', cls: 'badge-lang', cat: 'finance' },
      ALTERACAO_PLANO: { label: 'Plano Alterado', cls: 'badge-status-agendada', cat: 'finance' },
      EXCLUSAO_PLANO: { label: 'Plano Excluído', cls: 'badge-status-cancelada', cat: 'finance' },
      PAGAMENTO_CONFIRMADO: { label: 'Pagamento Confirmado', cls: 'badge-status-concluida', cat: 'payments' },
      MATRICULA_APROVADA: { label: 'Matrícula Aprovada', cls: 'badge-status-concluida', cat: 'payments' },
      COMPROVANTE_ENVIADO_AUTO: { label: 'Comprovante Auto', cls: 'badge-ativo', cat: 'payments' },
      ALTERACAO_AUTOMACAO: { label: 'Automação', cls: 'badge-status-agendada', cat: 'finance' },
      ADMIN_ADICIONADO: { label: 'Admin Adicionado', cls: 'badge-lang', cat: 'admins' },
      ADMIN_EDITADO: { label: 'Admin Editado', cls: 'badge-level', cat: 'admins' },
      ADMIN_REMOVIDO: { label: 'Admin Removido', cls: 'badge-status-cancelada', cat: 'admins' },
    };

    const sorted = [...state.accessLogs].sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );

    const q = state.filters.logQuery.toLowerCase();
    const filtered = sorted.filter((log) => {
      const meta = EVENT_META[log.eventType] || { cat: 'other' };
      if (state.filters.logCategory && meta.cat !== state.filters.logCategory) return false;
      if (q) {
        const hay = `${log.actorEmail} ${log.actorName} ${log.summary} ${log.details} ${log.eventType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const loginCount = sorted.filter((l) => l.eventType === 'LOGIN_ADMIN').length;
    const deniedCount = sorted.filter((l) => l.eventType === 'LOGIN_NEGADO').length;
    const financeCount = sorted.filter((l) =>
      ['ALTERACAO_PIX_CHECKOUT', 'CRIACAO_PLANO', 'ALTERACAO_PLANO', 'EXCLUSAO_PLANO', 'PAGAMENTO_CONFIRMADO', 'MATRICULA_APROVADA'].includes(l.eventType)
    ).length;

    container.innerHTML = `
      <section class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Total de Eventos</span></div>
          <div class="kpi-value">${sorted.length}</div>
          <div class="kpi-foot">Registros imutáveis de auditoria</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Logins Autorizados</span></div>
          <div class="kpi-value">${loginCount}</div>
          <div class="kpi-foot">Entradas via Google verificadas</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Tentativas Bloqueadas</span></div>
          <div class="kpi-value" style="color:${deniedCount > 0 ? 'var(--danger)' : 'var(--text)'}">${deniedCount}</div>
          <div class="kpi-foot">Contas não autorizadas barradas</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Eventos Financeiros / PIX</span></div>
          <div class="kpi-value">${financeCount}</div>
          <div class="kpi-foot">Alterações de PIX, planos e aprovações</div>
        </div>
      </section>

      <div class="toolbar">
        <div class="toolbar-group">
          <div class="search-box">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="search" class="input" id="searchLogInput" placeholder="Buscar por e-mail, ação ou detalhe..." value="${escapeHtml(state.filters.logQuery)}" />
          </div>
          <select class="select select-inline" id="filterLogCategory">
            <option value="">Todos os eventos</option>
            <option value="auth" ${state.filters.logCategory === 'auth' ? 'selected' : ''}>Logins & Saídas</option>
            <option value="denied" ${state.filters.logCategory === 'denied' ? 'selected' : ''}>Acessos Negados</option>
            <option value="finance" ${state.filters.logCategory === 'finance' ? 'selected' : ''}>Alterações PIX & Planos</option>
            <option value="payments" ${state.filters.logCategory === 'payments' ? 'selected' : ''}>Pagamentos & Matrículas</option>
            <option value="admins" ${state.filters.logCategory === 'admins' ? 'selected' : ''}>Gestão de Administradores</option>
          </select>
        </div>
        <button type="button" class="btn btn-secondary" id="exportLogsCsvBtn">⬇ Exportar CSV (${filtered.length})</button>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Histórico Imutável de Acessos e Ações</h2>
            <p class="panel-subtitle">🔒 Protegido no servidor (append-only): nenhum usuário pode editar ou apagar registros deste log pela plataforma.</p>
          </div>
        </div>
        ${filtered.length === 0 ? `
          <div class="empty-state">
            <h3>Nenhum registro encontrado</h3>
            <p>Novos logins, alterações de PIX/planos e confirmações de pagamento aparecerão automaticamente aqui em tempo real.</p>
          </div>
        ` : `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Data / Hora</th>
                  <th>Evento</th>
                  <th>Usuário</th>
                  <th>Ação & Detalhes</th>
                  <th>Dispositivo</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map((log) => {
                  const meta = EVENT_META[log.eventType] || { label: log.eventType, cls: 'badge-level' };
                  return `
                    <tr>
                      <td data-label="Data / Hora" style="white-space:nowrap; font-variant-numeric:tabular-nums; font-size:0.82rem;">${escapeHtml(formatDateTimeBR(log.createdAt))}</td>
                      <td data-label="Evento"><span class="badge ${meta.cls}">${escapeHtml(meta.label)}</span></td>
                      <td data-label="Usuário">
                        <div class="cell-user-name">${escapeHtml(log.actorName || '—')}</div>
                        <div class="cell-user-sub">${escapeHtml(log.actorEmail || '—')}</div>
                      </td>
                      <td data-label="Ação" style="max-width:360px;">
                        <div style="font-weight:600; color:var(--text);">${escapeHtml(log.summary || '')}</div>
                        ${log.details ? `<div style="font-size:0.78rem; color:var(--text-muted); margin-top:2px; word-break:break-word;">${escapeHtml(log.details)}</div>` : ''}
                      </td>
                      <td data-label="Dispositivo" style="white-space:nowrap; font-size:0.8rem; color:var(--text-secondary);">${escapeHtml(parseShortDevice(log.userAgent))}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;

    const searchEl = container.querySelector('#searchLogInput');
    searchEl.addEventListener('input', (e) => {
      state.filters.logQuery = e.target.value;
      render();
      const el = document.getElementById('searchLogInput');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    container.querySelector('#filterLogCategory').addEventListener('change', (e) => {
      state.filters.logCategory = e.target.value;
      render();
    });
    container.querySelector('#exportLogsCsvBtn').addEventListener('click', () => {
      const headers = ['DataHora', 'Evento', 'Nome', 'Email', 'Resumo', 'Detalhes', 'Dispositivo'];
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = filtered.map((l) => [
        formatDateTimeBR(l.createdAt),
        l.eventType,
        l.actorName,
        l.actorEmail,
        l.summary,
        l.details,
        parseShortDevice(l.userAgent),
      ].map(esc).join(','));
      const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `salemanyreyes-log-acesso-${toDateInput(new Date())}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Log de acesso exportado em CSV!', 'success');
    });
  }

  // ===== VIEW: ADMINISTRADORES =====
  function renderAdmins(container) {
    const activeAdmins = state.admins.filter((a) => a.status === 'ativo').length;

    container.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-group">
          <span class="badge badge-lang">${state.admins.length} administrador(es) autorizado(s)</span>
          <span class="badge badge-ativo">${activeAdmins} ativo(s)</span>
        </div>
        <button class="btn btn-primary" data-action="new-admin">+ Convidar Administrador</button>
      </div>

      <div class="panel" style="margin-bottom:20px;">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Contas Administrativas Autorizadas</h2>
            <p class="panel-subtitle">Estes e-mails possuem permissão administrativa na plataforma SAlemanyReyes (e servirão como lista de acesso no login Google do Firebase).</p>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Administrador</th>
                <th>E-mail Google</th>
                <th>Perfil</th>
                <th>Status</th>
                <th style="text-align:right;">Ações</th>
              </tr>
            </thead>
            <tbody>
              ${state.admins.map((a) => `
                <tr>
                  <td>
                    <div class="cell-user">
                      <div class="avatar" style="background:${a.avatarColor || '#4f46e5'}">${getInitials(a.name)}</div>
                      <div class="cell-user-name">${escapeHtml(a.name)}</div>
                    </div>
                  </td>
                  <td data-label="E-mail"><strong>${escapeHtml(a.email)}</strong></td>
                  <td data-label="Perfil"><span class="badge badge-lang">${escapeHtml(a.role || 'Administrador')}</span></td>
                  <td data-label="Status"><span class="badge badge-${a.status}">${a.status === 'ativo' ? 'Ativo' : 'Inativo'}</span></td>
                  <td data-label="Ações">
                    <div style="display:flex; justify-content:flex-end; gap:6px;">
                      <button class="btn btn-secondary btn-sm" data-edit-admin="${a.id}">Editar</button>
                      ${a.role !== 'Proprietário' ? `<button class="btn btn-danger-soft btn-sm" data-delete-admin="${a.id}">Remover</button>` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Backup & Publicação em Nuvem</h2>
            <p class="panel-subtitle">Conta proprietária: renato.n2.trt@gmail.com • Acesso compartilhado: alemanyjrsamuel@gmail.com</p>
          </div>
        </div>
        <div class="panel-body" style="font-size:0.88rem; color:var(--text-secondary); line-height:1.6;">
          <p><strong>Google Drive:</strong> A cópia da pasta do projeto <strong>SAlemanyReyes</strong> fica armazenada no Google Drive de <code>renato.n2.trt@gmail.com</code> e compartilhada como Editor com <code>alemanyjrsamuel@gmail.com</code>.</p>
          <p style="margin-top:8px;"><strong>Publicação Online (Firebase):</strong> Consulte o arquivo <code>DEPLOY_FIREBASE.md</code> dentro da pasta do projeto para finalizar a publicação no Firebase Hosting + Firestore + Login Google em uma rede com acesso liberado ao <code>npmjs.org</code>.</p>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-action="new-admin"]').forEach((btn) => {
      btn.addEventListener('click', () => openAdminModal());
    });
    container.querySelectorAll('[data-edit-admin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const admin = state.admins.find((a) => a.id === btn.dataset.editAdmin);
        openAdminModal(admin);
      });
    });
    container.querySelectorAll('[data-delete-admin]').forEach((btn) => {
      btn.addEventListener('click', () => handleDeleteAdmin(btn.dataset.deleteAdmin));
    });
  }

  function openAdminModal(admin = null) {
    const isEdit = Boolean(admin);
    const isOwner = admin?.role === 'Proprietário';

    openModal(
      isEdit ? 'Editar Administrador' : 'Convidar Novo Administrador',
      'Informe o e-mail Google que terá permissão administrativa na plataforma.',
      `
        <form id="adminForm">
          <div id="adminFormAlert" class="form-alert hidden"></div>
          <div class="form-grid">
            <div class="form-field full">
              <label class="form-label" for="aName">Nome *</label>
              <input class="input" id="aName" required value="${escapeHtml(admin?.name || '')}" placeholder="Ex: Samuel Alemany Reyes" />
            </div>
            <div class="form-field full">
              <label class="form-label" for="aEmail">E-mail Google *</label>
              <input class="input" type="email" id="aEmail" required value="${escapeHtml(admin?.email || '')}" placeholder="admin@gmail.com" ${isOwner ? 'readonly' : ''} />
            </div>
            <div class="form-field">
              <label class="form-label" for="aRole">Perfil de Acesso</label>
              <select class="select" id="aRole" ${isOwner ? 'disabled' : ''}>
                ${isOwner ? `<option value="Proprietário" selected>Proprietário</option>` : ''}
                <option value="Administrador" ${(admin?.role || 'Administrador') === 'Administrador' ? 'selected' : ''}>Administrador</option>
                <option value="Coordenador" ${admin?.role === 'Coordenador' ? 'selected' : ''}>Coordenador</option>
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="aStatus">Status</label>
              <select class="select" id="aStatus" ${isOwner ? 'disabled' : ''}>
                <option value="ativo" ${(admin?.status || 'ativo') === 'ativo' ? 'selected' : ''}>Ativo</option>
                <option value="inativo" ${admin?.status === 'inativo' ? 'selected' : ''}>Inativo</option>
              </select>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelModalBtn">Cancelar</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Salvar Alterações' : 'Adicionar Administrador'}</button>
          </div>
        </form>
      `
    );

    document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
    document.getElementById('adminForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('adminFormAlert');
      const payload = {
        name: document.getElementById('aName').value.trim(),
        email: document.getElementById('aEmail').value.trim().toLowerCase(),
        role: isOwner ? 'Proprietário' : document.getElementById('aRole').value,
        status: isOwner ? 'ativo' : document.getElementById('aStatus').value,
      };

      try {
        if (isEdit) {
          const updated = await window.LinguaAPI.updateAdmin(admin.id, payload);
          const idx = state.admins.findIndex((a) => a.id === admin.id);
          state.admins[idx] = updated;
          showToast('Administrador atualizado com sucesso!', 'success');
        } else {
          const created = await window.LinguaAPI.createAdmin(payload);
          state.admins.push(created);
          showToast('Administrador adicionado com sucesso!', 'success');
        }
        closeModal();
        render();
      } catch (err) {
        alertBox.textContent = err.message;
        alertBox.classList.remove('hidden');
      }
    });
  }

  async function handleDeleteAdmin(id) {
    const a = state.admins.find((item) => item.id === id);
    if (!a) return;
    if (!confirm(`Deseja remover o acesso de administrador de ${a.email}?`)) return;
    try {
      await window.LinguaAPI.deleteAdmin(id);
      state.admins = state.admins.filter((item) => item.id !== id);
      showToast('Acesso de administrador removido.', 'info');
      render();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function bindCommonContentEvents(container) {
    container.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.dataset.goto));
    });
    container.querySelectorAll('[data-action="new-lesson"]').forEach((btn) => {
      btn.addEventListener('click', () => openLessonModal());
    });
    container.querySelectorAll('[data-action="new-teacher"]').forEach((btn) => {
      btn.addEventListener('click', () => openTeacherModal());
    });
    container.querySelectorAll('[data-action="new-student"]').forEach((btn) => {
      btn.addEventListener('click', () => openStudentModal());
    });
    container.querySelectorAll('[data-enter-room]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lesson = state.lessons.find((l) => l.id === btn.dataset.enterRoom);
        if (lesson) openVideoRoomForLesson(lesson);
      });
    });
    container.querySelectorAll('[data-edit-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lesson = state.lessons.find((l) => l.id === btn.dataset.editLesson);
        if (lesson) openLessonModal(lesson);
      });
    });
    container.querySelectorAll('[data-complete-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => handleQuickStatus(btn.dataset.completeLesson, 'concluida'));
    });
    container.querySelectorAll('[data-open-lesson-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!window.SAlemanyLessonPlans) return;
        const lesson = state.lessons.find((l) => l.id === btn.dataset.openLessonPlan);
        if (!lesson) return;
        const student = studentById(lesson.studentId);
        const lang = lesson.language === 'Espanhol' ? 'Espanhol' : 'Inglês';
        window.SAlemanyLessonPlans.openTeacherPlanModal(lang, {
          studentName: student?.name || '',
          topic: lesson.title || '',
        });
      });
    });
    container.querySelectorAll('[data-publish-preview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lesson = state.lessons.find((l) => l.id === btn.dataset.publishPreview);
        if (!lesson) return;
        const teacher = teacherById(lesson.teacherId);
        openPreviewLessonModal(null, {
          title: lesson.title,
          language: lesson.language,
          teacherName: teacher?.name ? `Prof. ${teacher.name}` : 'Prof. Samuel Alemany Reyes',
          recordedDate: lesson.date,
          description: lesson.notes || '',
          previewLimitSeconds: 120,
          active: true,
        });
      });
    });
    container.querySelectorAll('[data-cancel-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => handleQuickStatus(btn.dataset.cancelLesson, 'cancelada'));
    });
    container.querySelectorAll('[data-delete-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => handleDeleteLesson(btn.dataset.deleteLesson));
    });
  }

  // ===== Modais (Professor, Aluno, Videoaula) =====
  function openModal(title, subtitle, bodyHtml) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalSubtitle').textContent = subtitle;
    document.getElementById('modalBody').innerHTML = bodyHtml;
    document.getElementById('modalOverlay').classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modalOverlay').classList.add('hidden');
    document.getElementById('modalBody').innerHTML = '';
  }

  function openTeacherModal(teacher = null) {
    const isEdit = Boolean(teacher);
    const selectedLangs = teacher ? teacher.languages : ['Inglês'];
    const selectedDays = teacher ? teacher.availability : ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];

    openModal(
      isEdit ? 'Editar Professor' : 'Cadastrar Novo Professor',
      'Defina os dados do docente, idiomas lecionados e disponibilidade.',
      `
        <form id="teacherForm">
          <div id="teacherFormAlert" class="form-alert hidden"></div>
          <div class="form-grid">
            <div class="form-field full">
              <label class="form-label" for="tName">Nome completo *</label>
              <input class="input" id="tName" required value="${escapeHtml(teacher?.name || '')}" placeholder="Ex: Camila Andrade" />
            </div>
            <div class="form-field">
              <label class="form-label" for="tEmail">E-mail *</label>
              <input class="input" type="email" id="tEmail" required value="${escapeHtml(teacher?.email || '')}" placeholder="professor@escola.com" />
            </div>
            <div class="form-field">
              <label class="form-label" for="tPhone">Telefone / WhatsApp</label>
              <input class="input" id="tPhone" value="${escapeHtml(teacher?.phone || '')}" placeholder="(11) 99999-0000" />
            </div>
            <div class="form-field full">
              <label class="form-label">Idiomas que leciona *</label>
              <div class="checkbox-pills">
                ${LANGUAGES.map((lang) => `
                  <label class="checkbox-pill">
                    <input type="checkbox" name="tLanguages" value="${lang}" ${selectedLangs.includes(lang) ? 'checked' : ''} />
                    <span>${lang}</span>
                  </label>
                `).join('')}
              </div>
            </div>
            <div class="form-field">
              <label class="form-label" for="tSpecialty">Especialidade</label>
              <input class="input" id="tSpecialty" value="${escapeHtml(teacher?.specialty || '')}" placeholder="Ex: Conversação, Business, IELTS" />
            </div>
            <div class="form-field">
              <label class="form-label" for="tRate">Valor por hora (R$)</label>
              <input class="input" type="number" min="20" step="5" id="tRate" value="${teacher?.hourlyRate ?? 100}" />
            </div>
            <div class="form-field">
              <label class="form-label" for="tHours">Faixa de horário</label>
              <input class="input" id="tHours" value="${escapeHtml(teacher?.hoursRange || '08:00 - 19:00')}" placeholder="08:00 - 19:00" />
            </div>
            <div class="form-field">
              <label class="form-label" for="tStatus">Status</label>
              <select class="select" id="tStatus">
                <option value="ativo" ${(teacher?.status || 'ativo') === 'ativo' ? 'selected' : ''}>Ativo</option>
                <option value="inativo" ${teacher?.status === 'inativo' ? 'selected' : ''}>Inativo</option>
              </select>
            </div>
            <div class="form-field full">
              <label class="form-label">Dias disponíveis</label>
              <div class="checkbox-pills">
                ${WEEKDAYS.map((day) => `
                  <label class="checkbox-pill">
                    <input type="checkbox" name="tDays" value="${day}" ${selectedDays.includes(day) ? 'checked' : ''} />
                    <span>${day}</span>
                  </label>
                `).join('')}
              </div>
            </div>
            <div class="form-field full">
              <label class="form-label" for="tBio">Mini biografia / Experiência</label>
              <textarea class="textarea" id="tBio" rows="3" placeholder="Certificações, metodologia e foco das aulas...">${escapeHtml(teacher?.bio || '')}</textarea>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelModalBtn">Cancelar</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Salvar Alterações' : 'Cadastrar Professor'}</button>
          </div>
        </form>
      `
    );

    document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
    document.getElementById('teacherForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('teacherFormAlert');
      const languages = [...document.querySelectorAll('input[name="tLanguages"]:checked')].map((el) => el.value);
      const availability = [...document.querySelectorAll('input[name="tDays"]:checked')].map((el) => el.value);

      if (languages.length === 0) {
        alertBox.textContent = 'Selecione pelo menos um idioma que o professor leciona.';
        alertBox.classList.remove('hidden');
        return;
      }

      const payload = {
        name: document.getElementById('tName').value.trim(),
        email: document.getElementById('tEmail').value.trim(),
        phone: document.getElementById('tPhone').value.trim(),
        languages,
        specialty: document.getElementById('tSpecialty').value.trim(),
        hourlyRate: Number(document.getElementById('tRate').value) || 100,
        hoursRange: document.getElementById('tHours').value.trim(),
        status: document.getElementById('tStatus').value,
        availability,
        bio: document.getElementById('tBio').value.trim(),
      };

      try {
        if (isEdit) {
          const updated = await window.LinguaAPI.updateTeacher(teacher.id, payload);
          const idx = state.teachers.findIndex((t) => t.id === teacher.id);
          state.teachers[idx] = updated;
          showToast('Professor atualizado com sucesso!', 'success');
        } else {
          const created = await window.LinguaAPI.createTeacher(payload);
          state.teachers.unshift(created);
          showToast('Professor cadastrado com sucesso!', 'success');
        }
        closeModal();
        render();
      } catch (err) {
        alertBox.textContent = err.message;
        alertBox.classList.remove('hidden');
      }
    });
  }

  function openStudentModal(student = null) {
    const isEdit = Boolean(student);

    openModal(
      isEdit ? 'Editar Aluno' : 'Matricular Novo Aluno',
      'Informe dados de contato, idioma desejado, nível CEFR e plano.',
      `
        <form id="studentForm">
          <div id="studentFormAlert" class="form-alert hidden"></div>
          <div class="form-grid">
            <div class="form-field full">
              <label class="form-label" for="sName">Nome completo *</label>
              <input class="input" id="sName" required value="${escapeHtml(student?.name || '')}" placeholder="Ex: Mariana Costa" />
            </div>
            <div class="form-field">
              <label class="form-label" for="sEmail">E-mail *</label>
              <input class="input" type="email" id="sEmail" required value="${escapeHtml(student?.email || '')}" placeholder="aluno@email.com" />
            </div>
            <div class="form-field">
              <label class="form-label" for="sPhone">Telefone / WhatsApp</label>
              <input class="input" id="sPhone" value="${escapeHtml(student?.phone || '')}" placeholder="(11) 99999-0000" />
            </div>
            <div class="form-field">
              <label class="form-label" for="sLang">Idioma de interesse *</label>
              <select class="select" id="sLang" required>
                ${LANGUAGES.map((l) => `<option value="${l}" ${(student?.language || 'Inglês') === l ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="sLevel">Nível atual (CEFR)</label>
              <select class="select" id="sLevel">
                ${LEVELS.map((lv) => `<option value="${lv.code}" ${(student?.level || 'A1') === lv.code ? 'selected' : ''}>${lv.label}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="sPlan">Plano</label>
              <select class="select" id="sPlan">
                ${PLANS.map((p) => `<option value="${p}" ${(student?.plan || 'Mensal') === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="sStatus">Status</label>
              <select class="select" id="sStatus">
                <option value="ativo" ${(student?.status || 'ativo') === 'ativo' ? 'selected' : ''}>Ativo</option>
                <option value="inativo" ${student?.status === 'inativo' ? 'selected' : ''}>Inativo</option>
              </select>
            </div>
            <div class="form-field full">
              <label class="form-label" for="sGoal">Objetivo de aprendizado</label>
              <input class="input" id="sGoal" value="${escapeHtml(student?.goal || '')}" placeholder="Ex: Viagem internacional, carreira, exame TOEFL..." />
            </div>
            <div class="form-field full">
              <label class="form-label" for="sNotes">Observações pedagógicas</label>
              <textarea class="textarea" id="sNotes" rows="3" placeholder="Preferências de horário, dificuldades ou pontos fortes...">${escapeHtml(student?.notes || '')}</textarea>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelModalBtn">Cancelar</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Salvar Alterações' : 'Matricular Aluno'}</button>
          </div>
        </form>
      `
    );

    document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
    document.getElementById('studentForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('studentFormAlert');
      const payload = {
        name: document.getElementById('sName').value.trim(),
        email: document.getElementById('sEmail').value.trim(),
        phone: document.getElementById('sPhone').value.trim(),
        language: document.getElementById('sLang').value,
        level: document.getElementById('sLevel').value,
        plan: document.getElementById('sPlan').value,
        status: document.getElementById('sStatus').value,
        goal: document.getElementById('sGoal').value.trim(),
        notes: document.getElementById('sNotes').value.trim(),
      };

      try {
        if (isEdit) {
          const updated = await window.LinguaAPI.updateStudent(student.id, payload);
          const idx = state.students.findIndex((s) => s.id === student.id);
          state.students[idx] = updated;
          showToast('Aluno atualizado com sucesso!', 'success');
        } else {
          const created = await window.LinguaAPI.createStudent(payload);
          state.students.unshift(created);
          showToast('Aluno matriculado com sucesso!', 'success');
        }
        closeModal();
        render();
      } catch (err) {
        alertBox.textContent = err.message;
        alertBox.classList.remove('hidden');
      }
    });
  }

  function openLessonModal(lesson = null, defaults = {}) {
    if (state.teachers.length === 0 || state.students.length === 0) {
      showToast('Cadastre ao menos um professor e um aluno antes de agendar uma videoaula.', 'error');
      return;
    }

    const isEdit = Boolean(lesson);
    const defaultStudentId = lesson?.studentId || defaults.studentId || state.students[0]?.id;
    const defaultStudent = state.students.find((s) => s.id === defaultStudentId);
    const defaultTeacherId =
      lesson?.teacherId ||
      defaults.teacherId ||
      state.teachers.find((t) => defaultStudent && t.languages.includes(defaultStudent.language))?.id ||
      state.teachers[0]?.id;
    const defaultLang =
      lesson?.language ||
      defaults.language ||
      defaultStudent?.language ||
      state.teachers.find((t) => t.id === defaultTeacherId)?.languages[0] ||
      'Inglês';

    openModal(
      isEdit ? 'Editar / Reagendar Videoaula' : 'Agendar Nova Videoaula',
      'O sistema verifica automaticamente conflitos de horário para professor e aluno.',
      `
        <form id="lessonForm">
          <div id="lessonFormAlert" class="form-alert hidden"></div>
          <div class="form-grid">
            <div class="form-field full">
              <label class="form-label" for="lTitle">Tema / Título da Aula *</label>
              <input class="input" id="lTitle" required value="${escapeHtml(lesson?.title || '')}" placeholder="Ex: Conversação para Viagens, Revisão de Verbos..." />
            </div>

            <div class="form-field">
              <label class="form-label" for="lLanguage">Idioma *</label>
              <select class="select" id="lLanguage" required>
                ${LANGUAGES.map((l) => `<option value="${l}" ${l === defaultLang ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>

            <div class="form-field">
              <label class="form-label" for="lDuration">Duração</label>
              <select class="select" id="lDuration">
                ${[30, 45, 60, 90, 120].map((d) => `<option value="${d}" ${(lesson?.duration || 60) == d ? 'selected' : ''}>${d} minutos</option>`).join('')}
              </select>
            </div>

            <div class="form-field">
              <label class="form-label" for="lTeacher">Professor *</label>
              <select class="select" id="lTeacher" required>
                ${state.teachers.map((t) => `
                  <option value="${t.id}" ${t.id === defaultTeacherId ? 'selected' : ''}>
                    ${escapeHtml(t.name)} (${escapeHtml(t.languages.join(', '))})
                  </option>
                `).join('')}
              </select>
            </div>

            <div class="form-field">
              <label class="form-label" for="lStudent">Aluno *</label>
              <select class="select" id="lStudent" required>
                ${state.students.map((s) => `
                  <option value="${s.id}" ${s.id === defaultStudentId ? 'selected' : ''}>
                    ${escapeHtml(s.name)} — ${escapeHtml(s.language)} (${escapeHtml(s.level)})
                  </option>
                `).join('')}
              </select>
            </div>

            <div class="form-field">
              <label class="form-label" for="lDate">Data *</label>
              <input class="input" type="date" id="lDate" required value="${escapeHtml(lesson?.date || defaults.date || toDateInput(new Date()))}" />
            </div>

            <div class="form-field">
              <label class="form-label" for="lTime">Horário de início *</label>
              <input class="input" type="time" id="lTime" required value="${escapeHtml(lesson?.time || '16:00')}" />
            </div>

            <div class="form-field">
              <label class="form-label" for="lPlatform">Plataforma de Vídeo</label>
              <select class="select" id="lPlatform">
                ${PLATFORMS.map((p) => `<option value="${p}" ${(lesson?.platform || 'Sala Integrada') === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            </div>

            ${isEdit ? `
              <div class="form-field">
                <label class="form-label" for="lStatus">Status</label>
                <select class="select" id="lStatus">
                  <option value="agendada" ${lesson.status === 'agendada' ? 'selected' : ''}>Agendada</option>
                  <option value="em_andamento" ${lesson.status === 'em_andamento' ? 'selected' : ''}>Em Andamento</option>
                  <option value="concluida" ${lesson.status === 'concluida' ? 'selected' : ''}>Concluída</option>
                  <option value="cancelada" ${lesson.status === 'cancelada' ? 'selected' : ''}>Cancelada</option>
                </select>
              </div>
            ` : `
              <div class="form-field">
                <label class="form-label" for="lUrl">Link externo (opcional)</label>
                <input class="input" type="url" id="lUrl" placeholder="Gerado automaticamente se vazio" />
              </div>
            `}

            ${isEdit ? `
              <div class="form-field full">
                <label class="form-label" for="lUrl">Link da videochamada</label>
                <input class="input" type="url" id="lUrl" value="${escapeHtml(lesson.meetingUrl || '')}" placeholder="https://meet.jit.si/..." />
              </div>
            ` : ''}

            <div class="form-field full">
              <label class="form-label" for="lNotes">Plano de aula / Anotações</label>
              <textarea class="textarea" id="lNotes" rows="3" placeholder="Material de apoio, tópicos a praticar ou feedback...">${escapeHtml(lesson?.notes || '')}</textarea>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelModalBtn">Cancelar</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Salvar Alterações' : 'Confirmar Agendamento'}</button>
          </div>
        </form>
      `
    );

    // Quando mudar o idioma, sugere um professor que ensina aquele idioma se o atual não ensinar
    const langSelect = document.getElementById('lLanguage');
    const teacherSelect = document.getElementById('lTeacher');
    langSelect.addEventListener('change', () => {
      const chosenLang = langSelect.value;
      const currentT = state.teachers.find((t) => t.id === teacherSelect.value);
      if (!currentT || !currentT.languages.includes(chosenLang)) {
        const match = state.teachers.find((t) => t.languages.includes(chosenLang));
        if (match) teacherSelect.value = match.id;
      }
    });

    document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
    document.getElementById('lessonForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('lessonFormAlert');
      alertBox.classList.add('hidden');

      const payload = {
        title: document.getElementById('lTitle').value.trim(),
        language: document.getElementById('lLanguage').value,
        teacherId: document.getElementById('lTeacher').value,
        studentId: document.getElementById('lStudent').value,
        date: document.getElementById('lDate').value,
        time: document.getElementById('lTime').value,
        duration: Number(document.getElementById('lDuration').value) || 60,
        platform: document.getElementById('lPlatform').value,
        meetingUrl: document.getElementById('lUrl').value.trim(),
        notes: document.getElementById('lNotes').value.trim(),
      };
      if (isEdit) {
        payload.status = document.getElementById('lStatus').value;
      }

      try {
        if (isEdit) {
          const updated = await window.LinguaAPI.updateLesson(lesson.id, payload);
          const idx = state.lessons.findIndex((l) => l.id === lesson.id);
          state.lessons[idx] = updated;
          showToast('Videoaula atualizada com sucesso!', 'success');
        } else {
          const created = await window.LinguaAPI.createLesson(payload);
          state.lessons.unshift(created);
          state.selectedDate = created.date;
          showToast('Videoaula agendada com sucesso!', 'success');
        }
        closeModal();
        render();
      } catch (err) {
        alertBox.textContent = err.message;
        alertBox.classList.remove('hidden');
      }
    });
  }

  // ===== Ações de Exclusão / Status =====
  async function handleDeleteTeacher(id) {
    const t = teacherById(id);
    if (!confirm(`Deseja realmente excluir o professor ${t.name}?`)) return;
    try {
      await window.LinguaAPI.deleteTeacher(id);
      state.teachers = state.teachers.filter((item) => item.id !== id);
      showToast('Professor removido.', 'info');
      render();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDeleteStudent(id) {
    const s = studentById(id);
    if (!confirm(`Deseja realmente excluir o aluno ${s.name}?`)) return;
    try {
      await window.LinguaAPI.deleteStudent(id);
      state.students = state.students.filter((item) => item.id !== id);
      showToast('Aluno removido.', 'info');
      render();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDeleteLesson(id) {
    if (!confirm('Deseja excluir permanentemente esta videoaula?')) return;
    try {
      await window.LinguaAPI.deleteLesson(id);
      state.lessons = state.lessons.filter((item) => item.id !== id);
      showToast('Videoaula excluída.', 'info');
      render();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleQuickStatus(id, status) {
    try {
      const updated = await window.LinguaAPI.updateLesson(id, { status });
      const idx = state.lessons.findIndex((l) => l.id === id);
      if (idx !== -1) state.lessons[idx] = updated;
      showToast(`Status alterado para "${STATUS_LABELS[status]}".`, 'success');
      render();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ===== Integração com Sala de Videoaula =====
  async function openVideoRoomForLesson(lesson) {
    const teacher = teacherById(lesson.teacherId);
    const student = studentById(lesson.studentId);

    // Marca como em andamento automaticamente se estiver agendada
    if (lesson.status === 'agendada') {
      try {
        const updated = await window.LinguaAPI.updateLesson(lesson.id, { status: 'em_andamento' });
        const idx = state.lessons.findIndex((l) => l.id === lesson.id);
        if (idx !== -1) state.lessons[idx] = updated;
        lesson = updated;
        render();
      } catch {
        // segue abrindo a sala mesmo se falhar atualização
      }
    }

    window.LinguaVideoRoom.open({
      lesson,
      teacher,
      student,
      onSaveNotes: async (lessonId, notes, vocabulary) => {
        const updated = await window.LinguaAPI.updateLesson(lessonId, { notes, vocabulary });
        const idx = state.lessons.findIndex((l) => l.id === lessonId);
        if (idx !== -1) state.lessons[idx] = updated;
        showToast('Anotações e vocabulário salvos na aula!', 'success');
        render();
      },
      onFinishLesson: async (lessonId, notes, vocabulary) => {
        const updated = await window.LinguaAPI.updateLesson(lessonId, {
          status: 'concluida',
          notes,
          vocabulary,
        });
        const idx = state.lessons.findIndex((l) => l.id === lessonId);
        if (idx !== -1) state.lessons[idx] = updated;
        showToast('Videoaula concluída e registrada no histórico!', 'success');
        render();
      },
      onToast: showToast,
    });
  }

  // ===== Sidebar Mobile =====
  function openMobileSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebarBackdrop').classList.add('open');
  }

  function closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarBackdrop').classList.remove('open');
  }

  // ===== Inicialização =====
  function getActiveApi() {
    if (window.SAlemanyFirebase && window.SAlemanyFirebase.isEnabled()) {
      return window.SAlemanyFirebase;
    }
    return window.LinguaAPI;
  }

  async function waitForFirebaseModule() {
    if (window.SAlemanyFirebase) return;
    await new Promise((resolve) => {
      const done = () => resolve();
      window.addEventListener('salemany:firebase-ready', done, { once: true });
      setTimeout(done, 2500);
    });
  }

  function showAuthGate(errorMsg = '', allowSwitch = false, preferredTab = null) {
    const errBox = document.getElementById('authErrorBox');
    const switchBtn = document.getElementById('authSwitchAccountBtn');
    const signInBtn = document.getElementById('googleSignInBtn');

    if (window.SAlemanyPortal) {
      window.SAlemanyPortal.open(errorMsg ? 'admin' : preferredTab, false);
    } else {
      document.getElementById('publicPortal').classList.remove('hidden');
      document.getElementById('appShell').classList.add('hidden');
    }

    if (errorMsg) {
      errBox.textContent = errorMsg;
      errBox.classList.remove('hidden');
    } else {
      errBox.classList.add('hidden');
    }
    switchBtn.classList.toggle('hidden', !allowSwitch);
    signInBtn.classList.toggle('hidden', allowSwitch);
  }

  function hideAuthGate() {
    document.getElementById('publicPortal').classList.add('hidden');
    document.getElementById('appShell').classList.remove('hidden');
  }

  async function init() {
    // Controle de tamanho da fonte (acessibilidade A- / 100% / A+)
    let fontScale = Number(localStorage.getItem('sr_font_scale')) || 100;
    function applyFontScale(pct) {
      fontScale = Math.max(85, Math.min(130, pct));
      document.documentElement.style.fontSize = `${fontScale}%`;
      localStorage.setItem('sr_font_scale', String(fontScale));
      document.querySelectorAll('.font-size-reset').forEach((el) => {
        el.textContent = `${fontScale}%`;
      });
    }
    applyFontScale(fontScale);

    document.querySelectorAll('[data-font-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.fontAction;
        if (act === 'inc') applyFontScale(fontScale + 5);
        else if (act === 'dec') applyFontScale(fontScale - 5);
        else applyFontScale(100);
      });
    });

    // Alto Contraste (WCAG AAA) com persistência
    function applyHighContrast(enabled) {
      document.body.classList.toggle('high-contrast', enabled);
      localStorage.setItem('sr_high_contrast', enabled ? '1' : '0');
      document.querySelectorAll('[data-toggle-contrast]').forEach((btn) => {
        btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
        if (!btn.classList.contains('ed-contrast-compact') && !btn.classList.contains('uny-tool-btn')) {
          btn.textContent = enabled ? '◐ Contraste Normal' : '◐ Alto Contraste';
        }
      });
    }
    applyHighContrast(localStorage.getItem('sr_high_contrast') === '1');

    document.querySelectorAll('[data-toggle-contrast]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = !document.body.classList.contains('high-contrast');
        applyHighContrast(next);
        showToast(next ? 'Alto contraste ativado (WCAG AAA).' : 'Modo de cores padrão restaurado.', 'info');
      });
    });

    // Alternador manual Mobile / Desktop (por padrão segue automaticamente a tela)
    function applyDeviceMode(modeVal) {
      const isMob = modeVal === 'mobile';
      document.body.classList.toggle('mode-mobile', isMob);
      document.querySelectorAll('[data-toggle-device-mode]').forEach((btn) => {
        if (btn.classList.contains('uny-tool-btn')) {
          btn.textContent = isMob ? '💻' : '📱';
          btn.title = isMob ? 'Voltar para Versão Desktop' : 'Pré-visualizar Versão Mobile';
        } else {
          btn.textContent = isMob ? '💻 Versão Desktop' : '📱 Versão Mobile';
        }
      });
    }
    const savedMode = localStorage.getItem('sr_device_mode') || 'auto';
    applyDeviceMode(savedMode);

    document.querySelectorAll('[data-toggle-device-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = document.body.classList.contains('mode-mobile') ? 'desktop' : 'mobile';
        localStorage.setItem('sr_device_mode', next);
        applyDeviceMode(next);
        closeMobileSidebar();
      });
    });

    // Eventos fixos da shell
    document.querySelectorAll('.nav-item, .admin-bottom-nav .mob-nav-btn[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.dataset.view));
    });
    document.getElementById('mobMoreMenuBtn')?.addEventListener('click', openMobileSidebar);

    document.getElementById('sidebarQuickScheduleBtn').addEventListener('click', () => openLessonModal());
    document.getElementById('sidebarLessonPlanBtn')?.addEventListener('click', () => {
      closeMobileSidebar();
      if (window.SAlemanyLessonPlans) {
        window.SAlemanyLessonPlans.openTeacherPlanModal('Inglês');
      }
    });
    document.getElementById('openPublicPortalBtn')?.addEventListener('click', () => {
      if (window.SAlemanyPortal) window.SAlemanyPortal.open('home', true);
    });
    document.getElementById('topbarAddLessonBtn').addEventListener('click', () => openLessonModal());
    document.getElementById('topbarAddTeacherBtn').addEventListener('click', () => openTeacherModal());
    document.getElementById('topbarAddStudentBtn').addEventListener('click', () => openStudentModal());

    document.getElementById('openSidebarBtn').addEventListener('click', openMobileSidebar);
    document.getElementById('closeSidebarBtn').addEventListener('click', closeMobileSidebar);
    document.getElementById('sidebarBackdrop').addEventListener('click', closeMobileSidebar);

    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
    document.getElementById('modalOverlay').addEventListener('click', (e) => {
      if (e.target.id === 'modalOverlay') closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !document.getElementById('modalOverlay').classList.contains('hidden')) {
        closeModal();
      }
    });

    await waitForFirebaseModule();

    const pill = document.getElementById('connectionPill');
    const label = document.getElementById('connectionLabel');

    // Modo Nuvem Firebase (Hosting + Auth Google + Firestore tempo real)
    if (window.SAlemanyFirebase && window.SAlemanyFirebase.isEnabled()) {
      window.LinguaAPI = window.SAlemanyFirebase;
      const fb = window.SAlemanyFirebase;

      document.getElementById('googleSignInBtn').addEventListener('click', async () => {
        try {
          document.getElementById('authErrorBox').classList.add('hidden');
          await fb.signInWithGoogle();
        } catch (err) {
          showAuthGate(`Não foi possível entrar com o Google: ${err.message || err.code}`, false);
        }
      });

      const doSignOut = async () => {
        Object.keys(sessionStorage).forEach((k) => {
          if (k.startsWith('sr_logged_login_')) sessionStorage.removeItem(k);
        });
        await fb.signOutUser();
        document.getElementById('authUserPill').classList.add('hidden');
        showAuthGate('', false);
      };
      document.getElementById('authSwitchAccountBtn').addEventListener('click', doSignOut);
      document.getElementById('signOutBtn').addEventListener('click', doSignOut);

      showAuthGate('', false);

      fb.onAuthChange(async (user) => {
        if (!user) {
          fb.stopRealtime();
          document.getElementById('authUserPill').classList.add('hidden');
          showAuthGate('', false);
          return;
        }

        try {
          const { data } = await fb.loadState();
          state.teachers = data.teachers || [];
          state.students = data.students || [];
          state.lessons = data.lessons || [];
          state.admins = data.admins || [];
          state.plans = data.plans || [];
          state.enrollments = data.enrollments || [];
          state.scheduleRequests = data.scheduleRequests || [];
          state.previewLessons = data.previewLessons || [];
          state.accessLogs = data.accessLogs || [];
          state.checkoutSettings = data.checkoutSettings || state.checkoutSettings;
          if (data.automationSettings) state.automationSettings = data.automationSettings;

          // Registra login administrativo uma vez por sessão do navegador
          const sessionKey = `sr_logged_login_${user.uid}`;
          if (!sessionStorage.getItem(sessionKey)) {
            sessionStorage.setItem(sessionKey, '1');
            fb.recordAccessLog({
              eventType: 'LOGIN_ADMIN',
              summary: 'Login administrativo autorizado via Google',
              details: `Provedor: Google Sign-In | E-mail verificado: ${user.emailVerified ? 'Sim' : 'Não'}`,
            });
          }

          document.getElementById('authUserName').textContent = user.displayName || 'Administrador';
          document.getElementById('authUserEmail').textContent = user.email || '';
          document.getElementById('authUserPill').classList.remove('hidden');

          pill.classList.remove('local');
          label.textContent = 'Firebase Cloud em tempo real';

          // Se acessou explicitamente /aulas, /apoio, /gravadas, /matricula ou /agendar, abre o site público já com botão "Voltar ao Painel Admin"
          const pathLower = window.location.pathname.toLowerCase();
          if (pathLower.includes('aulas') || pathLower.includes('como-funciona')) {
            if (window.SAlemanyPortal) window.SAlemanyPortal.open('aulas', true);
          } else if (pathLower.includes('apoio') || pathLower.includes('duvida') || pathLower.includes('material')) {
            if (window.SAlemanyPortal) window.SAlemanyPortal.open('apoio', true);
          } else if (pathLower.includes('gravada') || pathLower.includes('previa')) {
            if (window.SAlemanyPortal) window.SAlemanyPortal.open('gravadas', true);
          } else if (pathLower.includes('matricula')) {
            if (window.SAlemanyPortal) window.SAlemanyPortal.open('matricula', true);
          } else if (pathLower.includes('aluno') || pathLower.includes('agendar')) {
            if (window.SAlemanyPortal) window.SAlemanyPortal.open('agendar', true);
          } else {
            hideAuthGate();
          }
          render();

          fb.subscribeRealtime((live) => {
            state.teachers = live.teachers || [];
            state.students = live.students || [];
            state.lessons = live.lessons || [];
            state.admins = live.admins || [];
            state.plans = live.plans || [];
            state.enrollments = live.enrollments || [];
            state.scheduleRequests = live.scheduleRequests || [];
            state.previewLessons = live.previewLessons || [];
            state.accessLogs = live.accessLogs || [];
            if (live.checkoutSettings) state.checkoutSettings = live.checkoutSettings;
            if (live.automationSettings) state.automationSettings = live.automationSettings;
            render();
          });
        } catch (err) {
          if (err?.code === 'permission-denied') {
            fb.recordAccessLog({
              eventType: 'LOGIN_NEGADO',
              summary: `Tentativa de acesso administrativo negada para ${user.email}`,
              details: 'Conta Google autenticada, porém não consta na lista de administradores ativos.',
            });
          }
          const msg =
            err?.code === 'permission-denied'
              ? `A conta "${user.email}" não possui permissão de administrador na SAlemanyReyes. Peça a um administrador para adicioná-la na aba Administradores.`
              : `Erro ao carregar dados no Firestore: ${err.message || err.code}`;
          showAuthGate(msg, true);
        }
      });
      return;
    }

    // Modo Servidor Local / Offline
    const api = getActiveApi();
    const { mode, data } = await api.loadState();
    state.teachers = data.teachers || [];
    state.students = data.students || [];
    state.lessons = data.lessons || [];
    state.admins = data.admins || [];
    state.plans = data.plans || [];
    state.enrollments = data.enrollments || [];
    state.scheduleRequests = data.scheduleRequests || [];
    state.previewLessons = data.previewLessons || [];
    state.accessLogs = data.accessLogs || [];
    state.checkoutSettings = data.checkoutSettings || state.checkoutSettings;
    if (data.automationSettings) state.automationSettings = data.automationSettings;

    if (mode === 'server') {
      pill.classList.remove('local');
      label.textContent = 'Servidor local conectado';
    } else {
      pill.classList.add('local');
      label.textContent = 'Modo offline (navegador)';
    }

    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
