/**
 * Portal Público Unificado — SAlemanyReyes Escola de Idiomas
 * Reúne em um único site:
 *  1) Matrícula Online (planos + checkout seguro + PIX DICT)
 *  2) Agendamento Interativo do Aluno (sugestão de dias/horários com detecção
 *     automática de conflitos e recomendação de alternativas livres)
 *  3) Acesso à Área do Administrador (Login Google)
 */
(function () {
  const WEEKDAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const LANGUAGES = [
    'Inglês', 'Espanhol', 'Francês', 'Alemão',
    'Italiano', 'Japonês', 'Mandarim', 'Português para Estrangeiros',
  ];

  let activeTab = 'home'; // 'home' | 'gravadas' | 'matricula' | 'agendar' | 'admin'
  let plans = [];
  let previewLessons = [];
  let checkoutSettings = {};
  let selectedPlanId = null;

  let activePreviewTimer = null;
  let activePreviewId = null;
  let activeYtPlayer = null;
  let ytApiPromise = null;
  let isSubmittingEnrollment = false;
  let lastCheckoutContext = null;
  let homePlanQuery = '';
  let preferredHomeLang = 'Inglês';

  let publicTeachers = [];
  let busySlots = [];
  let draftSlots = [];
  let catalogLoaded = false;

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCurrency(val) {
    return Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function toDateInput(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatDateBR(iso) {
    if (!iso) return '—';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  function getWeekdayPt(isoDate) {
    const [y, m, d] = String(isoDate).split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return WEEKDAY_NAMES[dt.getDay()];
  }

  function timeToMin(t) {
    const [h, m] = String(t || '00:00').split(':').map(Number);
    return h * 60 + (m || 0);
  }

  function minToTime(mins) {
    const h = String(Math.floor(mins / 60)).padStart(2, '0');
    const m = String(mins % 60).padStart(2, '0');
    return `${h}:${m}`;
  }

  function parseHoursRange(rangeStr) {
    const match = String(rangeStr || '08:00 - 19:00').match(/(\d{1,2}:\d{2})\s*[-aà]\s*(\d{1,2}:\d{2})/);
    if (!match) return { start: 8 * 60, end: 19 * 60 };
    return { start: timeToMin(match[1]), end: timeToMin(match[2]) };
  }

  function showToast(msg, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  async function loadAllPublicData(force = false) {
    if (catalogLoaded && !force) return;
    try {
      if (window.SAlemanyFirebase && window.SAlemanyFirebase.isEnabled()) {
        const [cat, sched] = await Promise.all([
          window.SAlemanyFirebase.loadPublicCheckoutCatalog(),
          window.SAlemanyFirebase.loadPublicScheduleContext(),
        ]);
        plans = cat.plans || [];
        previewLessons = (cat.previewLessons || []).filter((p) => p.active !== false);
        checkoutSettings = cat.checkoutSettings || sched.checkoutSettings || {};
        publicTeachers = sched.teachers || [];
        busySlots = sched.busySlots || [];
      } else {
        const [catRes, schedRes] = await Promise.all([
          fetch('/api/public/checkout-catalog').then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetch('/api/public/schedule-context').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        ]);
        plans = catRes?.plans || [
          {
            id: 'plano_mensal_4h',
            name: 'Plano Mensal — 4 Sessões',
            price: 100,
            billingCycle: 'Mensal',
            sessionsCount: 4,
            sessionDuration: 60,
            description: 'Quatro sessões individuais de 1 hora cada por mês, com foco prático no idioma escolhido.',
            features: [
              '4 videoaulas ao vivo de 1 hora cada',
              'Acesso à Sala de Vídeo com quadro de vocabulário salvo',
              'Flexibilidade para agendar horários com o professor',
              'Acompanhamento de evolução por nível (CEFR)',
            ],
            checkoutUrl: '',
            featured: true,
            active: true,
          },
        ];
        previewLessons = (catRes?.previewLessons || []).filter((p) => p.active !== false);
        checkoutSettings = catRes?.checkoutSettings || schedRes?.checkoutSettings || {};
        publicTeachers = schedRes?.teachers || [];
        busySlots = schedRes?.busySlots || [];
      }
      if (!selectedPlanId && plans.length > 0) {
        selectedPlanId = (plans.find((p) => p.featured) || plans[0]).id;
      }
      catalogLoaded = true;
    } catch (err) {
      console.warn('[SAlemanyReyes] Aviso ao carregar catálogo público:', err);
    }
  }

  // ===== MOTOR DE CONFLITO & SUGESTÃO DE ALTERNATIVAS =====
  function checkSlotAvailability(teacher, date, time, duration) {
    if (!teacher) {
      return { ok: false, reason: 'Nenhum professor ativo encontrado para este idioma.' };
    }
    const todayStr = toDateInput(new Date());
    if (date < todayStr) {
      return { ok: false, reason: 'Escolha uma data de hoje em diante.' };
    }

    const weekday = getWeekdayPt(date);
    const availDays = Array.isArray(teacher.availability) && teacher.availability.length > 0
      ? teacher.availability
      : ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];

    if (!availDays.includes(weekday)) {
      return {
        ok: false,
        reason: `Prof. ${teacher.name} não atende às ${weekday}. Dias disponíveis: ${availDays.join(', ')}.`,
      };
    }

    const startMin = timeToMin(time);
    const endMin = startMin + Number(duration || 60);
    const range = parseHoursRange(teacher.hoursRange);

    if (startMin < range.start || endMin > range.end) {
      return {
        ok: false,
        reason: `Horário fora do expediente de Prof. ${teacher.name} (${teacher.hoursRange || '08:00 - 19:00'}).`,
      };
    }

    // Conflito com aulas já agendadas no banco (busy_slots)
    for (const busy of busySlots) {
      if (busy.teacherId !== teacher.id || busy.date !== date) continue;
      const bStart = timeToMin(busy.time);
      const bEnd = bStart + Number(busy.duration || 60);
      if (startMin < bEnd && bStart < endMin) {
        return {
          ok: false,
          reason: `Conflito de horário: Prof. ${teacher.name} já possui uma aula ocupada às ${busy.time} (${busy.duration} min) neste dia.`,
        };
      }
    }

    // Conflito com horários que o próprio aluno já adicionou no carrinho
    for (const draft of draftSlots) {
      if (draft.date !== date) continue;
      const dStart = timeToMin(draft.time);
      const dEnd = dStart + Number(draft.duration || 60);
      if (startMin < dEnd && dStart < endMin) {
        return {
          ok: false,
          reason: `Você já incluiu outra aula sugerida neste mesmo intervalo (${formatDateBR(draft.date)} às ${draft.time}).`,
        };
      }
    }

    return { ok: true, reason: '' };
  }

  function findAlternativeSuggestions({ language, preferredTeacherId, date, time, duration }) {
    const suggestions = [];
    const seen = new Set();
    const dur = Number(duration || 60);
    const requestedMin = timeToMin(time);
    const langTeachers = publicTeachers.filter((t) => Array.isArray(t.languages) && t.languages.includes(language));
    const primaryTeacher = langTeachers.find((t) => t.id === preferredTeacherId) || langTeachers[0];

    function pushSuggestion(t, d, tm, tag) {
      const key = `${t.id}|${d}|${tm}`;
      if (seen.has(key) || suggestions.length >= 8) return;
      seen.add(key);
      suggestions.push({
        teacherId: t.id,
        teacherName: t.name,
        date: d,
        weekday: getWeekdayPt(d),
        time: tm,
        duration: dur,
        tag,
      });
    }

    // 1) Outro professor do mesmo idioma livre no EXATO dia e horário pedido
    for (const other of langTeachers) {
      if (primaryTeacher && other.id === primaryTeacher.id) continue;
      if (checkSlotAvailability(other, date, time, dur).ok) {
        pushSuggestion(other, date, time, 'Outro professor no mesmo horário');
      }
    }

    if (!primaryTeacher) return suggestions;

    // 2) Outros horários livres no MESMO dia com o mesmo professor (mais próximos primeiro)
    const range = parseHoursRange(primaryTeacher.hoursRange);
    const candidateMinutes = [];
    for (let m = range.start; m + dur <= range.end; m += 60) {
      candidateMinutes.push(m);
    }
    candidateMinutes.sort((a, b) => Math.abs(a - requestedMin) - Math.abs(b - requestedMin));

    let sameDayCount = 0;
    for (const m of candidateMinutes) {
      const tm = minToTime(m);
      if (tm === time) continue;
      if (checkSlotAvailability(primaryTeacher, date, tm, dur).ok) {
        pushSuggestion(primaryTeacher, date, tm, 'Mesmo dia · horário livre');
        sameDayCount++;
        if (sameDayCount >= 3) break;
      }
    }

    // 3) Próximos dias disponíveis (até 14 dias à frente) no mesmo horário ou horário mais próximo
    const [yy, mm, dd] = String(date).split('-').map(Number);
    const baseDate = new Date(yy, (mm || 1) - 1, dd || 1);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startSearch = baseDate < today ? today : baseDate;

    for (let offset = 1; offset <= 14 && suggestions.length < 8; offset++) {
      const nextDate = new Date(startSearch.getFullYear(), startSearch.getMonth(), startSearch.getDate() + offset);
      const iso = toDateInput(nextDate);
      if (checkSlotAvailability(primaryTeacher, iso, time, dur).ok) {
        pushSuggestion(primaryTeacher, iso, time, 'Próximo dia no mesmo horário');
      } else {
        for (const m of candidateMinutes) {
          const tm = minToTime(m);
          if (checkSlotAvailability(primaryTeacher, iso, tm, dur).ok) {
            pushSuggestion(primaryTeacher, iso, tm, 'Próximo horário disponível');
            break;
          }
        }
      }
    }

    return suggestions;
  }

  // ===== RENDERIZAÇÃO DO PORTAL UNIFICADO =====
  function openPortalSidebar() {
    document.getElementById('portalSidebar')?.classList.add('open');
    document.getElementById('portalSidebarBackdrop')?.classList.add('open');
  }

  function closePortalSidebar() {
    document.getElementById('portalSidebar')?.classList.remove('open');
    document.getElementById('portalSidebarBackdrop')?.classList.remove('open');
  }

  const TAB_PATHS = {
    home: '/',
    aulas: '/aulas',
    apoio: '/apoio',
    gravadas: '/gravadas',
    matricula: '/matricula',
    agendar: '/agendar',
    admin: '/admin',
  };

  function getTabFromPath(pathname) {
    const p = String(pathname || '/').toLowerCase();
    if (p.includes('aulas') || p.includes('como-funciona')) return 'aulas';
    if (p.includes('apoio') || p.includes('duvida') || p.includes('material') || p.includes('plano')) return 'apoio';
    if (p.includes('gravada') || p.includes('previa')) return 'gravadas';
    if (p.includes('matricula')) return 'matricula';
    if (p.includes('aluno') || p.includes('agendar')) return 'agendar';
    if (p.includes('admin') || p.includes('login')) return 'admin';
    return 'home';
  }

  function switchTab(tab, clickedBtn = null, updateUrl = true) {
    const validTab = TAB_PATHS[tab] ? tab : 'home';
    activeTab = validTab;

    if (updateUrl && window.history && typeof window.history.pushState === 'function') {
      const targetPath = TAB_PATHS[validTab];
      if (window.location.pathname !== targetPath) {
        try {
          window.history.pushState({ portalTab: validTab }, '', targetPath);
        } catch {}
      }
    }

    document.querySelectorAll('.portal-bottom-nav [data-portal-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.portalTab === validTab);
    });
    document.querySelectorAll('.ed-side-item').forEach((btn) => {
      if (clickedBtn && btn.classList.contains('ed-side-item')) {
        btn.classList.toggle('active', btn === clickedBtn);
      } else if (!clickedBtn) {
        const isTarget =
          validTab === 'home'
            ? btn.dataset.portalTab === 'home' && btn.dataset.scrollTo === 'inicio'
            : btn.dataset.portalTab === validTab;
        btn.classList.toggle('active', isTarget);
      }
    });

    document.getElementById('portalTabHome')?.classList.toggle('hidden', validTab !== 'home');
    document.getElementById('portalTabAulas')?.classList.toggle('hidden', validTab !== 'aulas');
    document.getElementById('portalTabApoio')?.classList.toggle('hidden', validTab !== 'apoio');
    document.getElementById('portalTabGravadas')?.classList.toggle('hidden', validTab !== 'gravadas');
    document.getElementById('portalTabMatricula')?.classList.toggle('hidden', validTab !== 'matricula');
    document.getElementById('portalTabAgendar')?.classList.toggle('hidden', validTab !== 'agendar');
    document.getElementById('portalTabAdmin')?.classList.toggle('hidden', validTab !== 'admin');
    closePortalSidebar();

    if (validTab === 'home') {
      renderMatriculaPlans();
    } else if (validTab === 'gravadas') {
      renderPreviews();
    } else if (validTab === 'matricula') {
      renderMatriculaPlans();
      updateDuplicatePayBanner();
    } else if (validTab === 'agendar') {
      populateScheduleTeacherOptions();
      evaluateCurrentScheduleChoice();
    }
  }

  // --- PRÉVIAS DE AULAS GRAVADAS (DEGUSTAÇÃO DE 2 MINUTOS) ---
  function formatCountdownMMSS(totalSeconds) {
    const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function getPreviewWatchedSeconds(previewId) {
    try {
      const raw = localStorage.getItem(`sr_preview_sec_${previewId}`);
      const n = Number(raw);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    } catch {
      return 0;
    }
  }

  function setPreviewWatchedSeconds(previewId, sec) {
    try {
      localStorage.setItem(`sr_preview_sec_${previewId}`, String(Math.max(0, Math.floor(sec))));
    } catch {}
  }

  function extractYouTubeId(rawUrl) {
    const url = String(rawUrl || '').trim();
    const match = url.match(
      /(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?[^#]*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
    );
    return match ? match[1] : null;
  }

  function loadYouTubeIframeAPI() {
    if (window.YT && typeof window.YT.Player === 'function') {
      return Promise.resolve(window.YT);
    }
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise((resolve) => {
      const timeout = setTimeout(() => resolve(null), 5000);
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timeout);
        if (typeof prevReady === 'function') {
          try { prevReady(); } catch {}
        }
        resolve(window.YT || null);
      };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        clearTimeout(timeout);
        resolve(null);
      };
      document.head.appendChild(tag);
    });
    return ytApiPromise;
  }

  function parseEmbeddableVideo(rawUrl) {
    const url = String(rawUrl || '').trim();
    if (!url.startsWith('https://')) return null;

    // YouTube (todos os formatos — reproduz 100% embutido sem sair da plataforma)
    const ytId = extractYouTubeId(url);
    if (ytId) {
      return {
        type: 'youtube',
        videoId: ytId,
        thumb: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
        src: `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&controls=0&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&fs=0&playsinline=1`,
      };
    }

    // Vimeo
    const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeoMatch) {
      return {
        type: 'iframe',
        src: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`,
      };
    }

    // Google Drive (/file/d/ID/...)
    const driveMatch = url.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/);
    if (driveMatch) {
      return {
        type: 'iframe',
        src: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
      };
    }

    // Vídeo direto (MP4 / WebM / OGG)
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
      return { type: 'video', src: url };
    }

    // Fallback seguro para iframe HTTPS
    return { type: 'iframe', src: url };
  }

  function destroyActiveYtPlayer() {
    if (activeYtPlayer) {
      try { activeYtPlayer.stopVideo(); } catch {}
      try { activeYtPlayer.destroy(); } catch {}
      activeYtPlayer = null;
    }
    document.getElementById('previewYtShield')?.classList.add('hidden');
    document.getElementById('previewCustomControls')?.classList.add('hidden');
  }

  function stopPreviewTimer() {
    if (activePreviewTimer) {
      clearInterval(activePreviewTimer);
      activePreviewTimer = null;
    }
  }

  function closePreviewPlayer() {
    stopPreviewTimer();
    destroyActiveYtPlayer();
    activePreviewId = null;
    const mount = document.getElementById('previewVideoMount');
    if (mount) mount.innerHTML = '';
    const overlay = document.getElementById('previewPlayerOverlay');
    if (overlay) overlay.classList.add('hidden');
    renderPreviews();
  }

  function lockPreviewPlayer(limitSec) {
    stopPreviewTimer();
    destroyActiveYtPlayer();
    const mount = document.getElementById('previewVideoMount');
    if (mount) mount.innerHTML = ''; // Remove vídeo/iframe imediatamente (corta som e imagem)

    const pill = document.getElementById('previewCountdownPill');
    if (pill) {
      pill.textContent = '🔒 Tempo encerrado (00:00)';
      pill.classList.remove('warning');
      pill.classList.add('locked');
    }

    const wall = document.getElementById('previewLockedWall');
    if (wall) {
      const minsLabel = limitSec % 60 === 0 ? `${limitSec / 60} minuto${limitSec === 60 ? '' : 's'}` : `${limitSec} segundos`;
      const heading = wall.querySelector('h3');
      if (heading) heading.textContent = `Seus ${minsLabel} de degustação gratuita terminaram`;
      wall.classList.remove('hidden');
    }
    renderPreviews();
  }

  function updateYtControlUI(currentSec, limitSec, isPlaying, isMuted) {
    const playBtn = document.getElementById('previewYtPlayPauseBtn');
    const muteBtn = document.getElementById('previewYtMuteBtn');
    const fill = document.getElementById('previewYtProgressFill');
    const timeLbl = document.getElementById('previewYtTimeLabel');
    if (playBtn) playBtn.textContent = isPlaying ? '⏸ Pausar' : '▶ Reproduzir';
    if (muteBtn) muteBtn.textContent = isMuted ? '🔇 Mudo' : '🔊 Som';
    const pct = Math.min(100, Math.max(0, (currentSec / Math.max(1, limitSec)) * 100));
    if (fill) fill.style.width = `${pct.toFixed(1)}%`;
    if (timeLbl) timeLbl.textContent = `${formatCountdownMMSS(currentSec)} / ${formatCountdownMMSS(limitSec)}`;
  }

  function toggleYtPlayPause() {
    if (!activeYtPlayer || typeof activeYtPlayer.getPlayerState !== 'function') return;
    try {
      const st = activeYtPlayer.getPlayerState();
      if (st === 1) {
        activeYtPlayer.pauseVideo();
        updateYtControlUI(activeYtPlayer.getCurrentTime() || 0, activeYtPlayer.__limitSec || 120, false, activeYtPlayer.isMuted());
      } else {
        activeYtPlayer.playVideo();
        updateYtControlUI(activeYtPlayer.getCurrentTime() || 0, activeYtPlayer.__limitSec || 120, true, activeYtPlayer.isMuted());
      }
    } catch {}
  }

  function toggleYtMute() {
    if (!activeYtPlayer || typeof activeYtPlayer.isMuted !== 'function') return;
    try {
      if (activeYtPlayer.isMuted()) {
        activeYtPlayer.unMute();
        updateYtControlUI(activeYtPlayer.getCurrentTime() || 0, activeYtPlayer.__limitSec || 120, activeYtPlayer.getPlayerState() === 1, false);
      } else {
        activeYtPlayer.mute();
        updateYtControlUI(activeYtPlayer.getCurrentTime() || 0, activeYtPlayer.__limitSec || 120, activeYtPlayer.getPlayerState() === 1, true);
      }
    } catch {}
  }

  async function openPreviewPlayer(preview) {
    if (!preview) return;
    stopPreviewTimer();
    destroyActiveYtPlayer();
    activePreviewId = preview.id;

    const limit = Math.max(15, Number(preview.previewLimitSeconds) || 120);
    let watched = getPreviewWatchedSeconds(preview.id);

    const overlay = document.getElementById('previewPlayerOverlay');
    const titleEl = document.getElementById('previewPlayerTitle');
    const metaEl = document.getElementById('previewPlayerMeta');
    const descEl = document.getElementById('previewPlayerDesc');
    const pill = document.getElementById('previewCountdownPill');
    const mount = document.getElementById('previewVideoMount');
    const wall = document.getElementById('previewLockedWall');
    const shield = document.getElementById('previewYtShield');
    const controlsBar = document.getElementById('previewCustomControls');

    if (!overlay || !mount || !wall) return;

    const minsTxt = limit % 60 === 0 ? `${limit / 60} min` : `${limit}s`;
    titleEl.textContent = preview.title || 'Prévia de Aula';
    metaEl.textContent = `${preview.language || 'Idioma'}${preview.level ? ` · Nível ${preview.level}` : ''}${preview.teacherName ? ` · ${preview.teacherName}` : ''} · Player interno (degustação ${minsTxt})`;
    descEl.textContent = preview.description || 'Assista à degustação desta aula gravada diretamente dentro da plataforma SAlemanyReyes. Ao fim dos 2 minutos, o acesso é bloqueado automaticamente.';

    overlay.classList.remove('hidden');

    if (watched >= limit) {
      lockPreviewPlayer(limit);
      return;
    }

    wall.classList.add('hidden');
    const remainingInitial = Math.max(0, limit - watched);
    pill.textContent = `⏱ ${formatCountdownMMSS(remainingInitial)} restantes`;
    pill.classList.remove('locked');
    pill.classList.toggle('warning', remainingInitial <= 30);

    const parsed = parseEmbeddableVideo(preview.videoUrl);
    if (!parsed) {
      mount.innerHTML = '<div style="color:#fff; padding:24px; text-align:center;">Link de vídeo inválido. Use um endereço HTTPS válido do YouTube.</div>';
      return;
    }

    // --- MODO YOUTUBE EMBUTIDO (100% DENTRO DA PLATAFORMA, SEM LINKS EXTERNOS) ---
    if (parsed.type === 'youtube') {
      mount.innerHTML = '<div id="previewYtTarget" style="width:100%; height:100%;"></div>';
      const YT = await loadYouTubeIframeAPI();
      if (activePreviewId !== preview.id) return;

      if (YT && typeof YT.Player === 'function') {
        shield?.classList.remove('hidden');
        controlsBar?.classList.remove('hidden');
        updateYtControlUI(watched, limit, true, false);

        activeYtPlayer = new YT.Player('previewYtTarget', {
          host: 'https://www.youtube-nocookie.com',
          videoId: parsed.videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            controls: 0,
            rel: 0,
            modestbranding: 1,
            iv_load_policy: 3,
            disablekb: 1,
            fs: 0,
            playsinline: 1,
            start: watched,
            end: limit,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              ev.target.__limitSec = limit;
              try { ev.target.playVideo(); } catch {}
            },
            onStateChange: (ev) => {
              const isPlaying = ev.data === YT.PlayerState.PLAYING;
              const cur = Math.floor(ev.target.getCurrentTime ? ev.target.getCurrentTime() : watched);
              updateYtControlUI(Math.max(watched, cur), limit, isPlaying, ev.target.isMuted ? ev.target.isMuted() : false);
              if (ev.data === YT.PlayerState.ENDED && Math.max(watched, cur) >= limit - 2) {
                setPreviewWatchedSeconds(preview.id, limit);
                lockPreviewPlayer(limit);
              }
            },
          },
        });
        activeYtPlayer.__limitSec = limit;

        activePreviewTimer = setInterval(() => {
          if (activePreviewId !== preview.id || !activeYtPlayer) {
            stopPreviewTimer();
            return;
          }
          try {
            const st = typeof activeYtPlayer.getPlayerState === 'function' ? activeYtPlayer.getPlayerState() : -1;
            const curTime = typeof activeYtPlayer.getCurrentTime === 'function' ? activeYtPlayer.getCurrentTime() : watched;
            if (st === 1) {
              watched = Math.max(watched + 0.5, curTime);
              setPreviewWatchedSeconds(preview.id, Math.floor(watched));
            }
            const shownSec = Math.min(limit, Math.max(watched, curTime));
            const remaining = Math.max(0, Math.ceil(limit - shownSec));
            pill.textContent = `⏱ ${formatCountdownMMSS(remaining)} restantes`;
            pill.classList.toggle('warning', remaining <= 30 && remaining > 0);
            updateYtControlUI(shownSec, limit, st === 1, activeYtPlayer.isMuted ? activeYtPlayer.isMuted() : false);
            if (shownSec >= limit || remaining <= 0) {
              setPreviewWatchedSeconds(preview.id, limit);
              lockPreviewPlayer(limit);
            }
          } catch {}
        }, 500);
        return;
      }

      // Fallback YouTube sem API (mantém escudo transparente + end=limit + cronômetro 1s)
      shield?.classList.remove('hidden');
      mount.innerHTML = `<iframe src="${escapeHtml(parsed.src)}&start=${watched}&end=${limit}" title="${escapeHtml(preview.title || 'Prévia de aula')}" allow="autoplay; encrypted-media; picture-in-picture"></iframe>`;
    } else if (parsed.type === 'video') {
      mount.innerHTML = `<video id="previewHtml5Video" controls autoplay playsinline controlsList="nodownload" src="${escapeHtml(parsed.src)}"></video>`;
      const videoEl = document.getElementById('previewHtml5Video');
      if (videoEl) {
        if (watched > 0 && watched < limit) {
          videoEl.addEventListener('loadedmetadata', () => {
            try {
              if (videoEl.duration > watched) videoEl.currentTime = watched;
            } catch {}
          }, { once: true });
        }
        videoEl.addEventListener('timeupdate', () => {
          if (videoEl.currentTime >= limit) {
            videoEl.pause();
            setPreviewWatchedSeconds(preview.id, limit);
            lockPreviewPlayer(limit);
          }
        });
      }
    } else {
      mount.innerHTML = `<iframe src="${escapeHtml(parsed.src)}" title="${escapeHtml(preview.title || 'Prévia de aula')}" allow="autoplay; encrypted-media; picture-in-picture"></iframe>`;
    }

    // Cronômetro de degustação de 1 em 1 segundo (para fallback / vídeos diretos / outros iframes)
    activePreviewTimer = setInterval(() => {
      if (activePreviewId !== preview.id) {
        stopPreviewTimer();
        return;
      }
      watched += 1;
      setPreviewWatchedSeconds(preview.id, watched);
      const remaining = Math.max(0, limit - watched);
      pill.textContent = `⏱ ${formatCountdownMMSS(remaining)} restantes`;
      pill.classList.toggle('warning', remaining <= 30 && remaining > 0);
      if (remaining <= 0) {
        lockPreviewPlayer(limit);
      }
    }, 1000);
  }

  function renderPreviews() {
    const grid = document.getElementById('portalPreviewsGrid');
    if (!grid) return;

    const activeList = (previewLessons || []).filter((p) => p.active !== false);
    if (activeList.length === 0) {
      grid.innerHTML = `
        <div class="ed-preview-empty">
          <div style="font-size:1.8rem; margin-bottom:8px;">🎬</div>
          <h3 class="ed-h3" style="margin-bottom:6px;">Prévias em preparação</h3>
          <p class="ed-section-desc" style="max-width:520px; margin:0 auto;">
            À medida que novas aulas forem gravadas e publicadas pelo Prof. Samuel Alemany Reyes, você poderá assisti-las <strong>diretamente aqui na plataforma (via YouTube embutido)</strong> com <strong>2 minutos gratuitos de degustação</strong>.
          </p>
        </div>
      `;
      return;
    }

    grid.innerHTML = activeList
      .map((p) => {
        const limit = Math.max(15, Number(p.previewLimitSeconds) || 120);
        const watched = getPreviewWatchedSeconds(p.id);
        const isLocked = watched >= limit;
        const remaining = Math.max(0, limit - watched);
        const minsLabel = limit % 60 === 0 ? `${limit / 60} min grátis` : `${limit}s grátis`;
        const ytId = extractYouTubeId(p.videoUrl);
        const thumbImgHtml = ytId
          ? `<img class="ed-preview-thumb-img" src="https://i.ytimg.com/vi/${escapeHtml(ytId)}/hqdefault.jpg" alt="${escapeHtml(p.title)}" loading="lazy" />`
          : '';
        const statusPill = isLocked
          ? '<span class="ed-preview-limit-tag locked">🔒 Tempo encerrado</span>'
          : watched > 0
          ? `<span class="ed-preview-limit-tag">⏱ ${formatCountdownMMSS(remaining)} restantes</span>`
          : `<span class="ed-preview-limit-tag">▶ ${minsLabel}</span>`;

        return `
          <article class="ed-preview-card">
            <div class="ed-preview-thumb ${isLocked ? 'locked' : ''} ${ytId ? 'has-thumb' : ''}" data-open-preview="${escapeHtml(p.id)}" role="button" tabindex="0" aria-label="Assistir prévia: ${escapeHtml(p.title)}">
              ${thumbImgHtml}
              <div class="ed-preview-play-circle">${isLocked ? '🔒' : '▶'}</div>
              ${statusPill}
            </div>
            <div class="ed-preview-body">
              <span class="ed-item-kicker">${escapeHtml(p.language || 'Idioma')}${p.level ? ` · ${escapeHtml(p.level)}` : ''}${p.recordedDate ? ` · ${formatDateBR(p.recordedDate)}` : ''}</span>
              <h3>${escapeHtml(p.title)}</h3>
              <p>${escapeHtml(p.description || 'Trecho real de aula online ministrada pelo Prof. Samuel Alemany Reyes — assista sem sair da plataforma.')}</p>
              <div class="ed-preview-foot">
                <button type="button" class="${isLocked ? 'ed-btn-outline' : 'ed-btn-solid'} btn-full" data-open-preview="${escapeHtml(p.id)}">
                  ${isLocked ? '🔒 Degustação encerrada — Ver planos' : '▶ Assistir aqui na plataforma (2 min grátis)'}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-open-preview]').forEach((el) => {
      const handler = () => {
        const preview = activeList.find((item) => item.id === el.dataset.openPreview);
        if (preview) openPreviewPlayer(preview);
      };
      el.addEventListener('click', handler);
      if (el.getAttribute('role') === 'button') {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handler();
          }
        });
      }
    });
  }

  // --- PROTEÇÃO CONTRA PAGAMENTO DUPLICADO ---
  function getPaymentLockStorageKey(email, planId) {
    const todayYMD = new Date().toISOString().slice(0, 10);
    const normEmail = String(email || '').trim().toLowerCase();
    return `sr_pay_lock_${todayYMD}_${normEmail}_${String(planId || '')}`;
  }

  function getLocalPaymentLock(email, planId) {
    const normEmail = String(email || '').trim().toLowerCase();
    if (!normEmail || !planId) return null;
    try {
      const raw = localStorage.getItem(getPaymentLockStorageKey(normEmail, planId));
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveLocalPaymentLock(email, planId, enrollment, plan) {
    const normEmail = String(email || '').trim().toLowerCase();
    if (!normEmail || !planId) return;
    try {
      localStorage.setItem(
        getPaymentLockStorageKey(normEmail, planId),
        JSON.stringify({
          enrollment,
          plan,
          savedAt: new Date().toISOString(),
        })
      );
    } catch {}
  }

  function updateDuplicatePayBanner() {
    const banner = document.getElementById('portalDupPayBanner');
    const textEl = document.getElementById('portalDupPayText');
    const submitBtn = document.getElementById('portalEnrollSubmitBtn');
    const emailEl = document.getElementById('peEmail');
    if (!banner || !textEl) return;

    const plan = getSelectedPlan();
    const email = emailEl ? emailEl.value.trim().toLowerCase() : '';
    const lock = plan && email ? getLocalPaymentLock(email, plan.id) : null;

    if (lock && lock.enrollment) {
      textEl.textContent = `Já existe uma matrícula registrada hoje para ${email} no plano "${plan.name}" (Protocolo ${lock.enrollment.protocol}). O envio de novo pagamento está bloqueado para evitar cobrança duplicada.`;
      banner.classList.remove('hidden');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = '🔒 Pagamento já gerado hoje para este plano';
      }
    } else {
      banner.classList.add('hidden');
      if (submitBtn && !isSubmittingEnrollment) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Confirmar matrícula e ir para pagamento';
      }
    }
  }

  // --- MATRÍCULA ONLINE & PLANOS ---
  function getSelectedPlan() {
    return plans.find((p) => p.id === selectedPlanId) || plans[0];
  }

  function buildPlansCardsHtml() {
    if (plans.length === 0) {
      return '<p class="page-subtitle">Nenhum plano disponível no momento.</p>';
    }
    return plans
      .map((p) => {
        const isSel = p.id === selectedPlanId;
        const durLabel = p.sessionDuration === 60 ? '1 hora' : `${p.sessionDuration} min`;
        const cycleLabel = (p.billingCycle || 'Mensal').toLowerCase();
        const descText =
          (p.description && String(p.description).trim()) ||
          `${p.sessionsCount} ${p.sessionsCount === 1 ? 'sessão individual' : 'sessões individuais'} de ${durLabel} cada (${cycleLabel}).`;
        const feats =
          Array.isArray(p.features) && p.features.length > 0
            ? p.features.slice(0, 4)
            : [
                `${p.sessionsCount} ${p.sessionsCount === 1 ? 'aula ao vivo' : 'aulas ao vivo'} de ${durLabel}`,
                'Material e vocabulário salvos',
                'Agendamento flexível sem conflitos',
              ];
        return `
          <button type="button" class="ed-plan-card ${p.featured ? 'featured' : ''} ${isSel ? 'selected' : ''}" data-p-plan-id="${escapeHtml(p.id)}" aria-pressed="${isSel ? 'true' : 'false'}">
            <span class="ed-plan-kicker">${p.sessionsCount} ${p.sessionsCount === 1 ? 'SESSÃO' : 'SESSÕES'} · ${escapeHtml(durLabel).toUpperCase()}${p.featured ? ' · ★ RECOMENDADO' : ''}</span>
            <div class="ed-plan-title">${escapeHtml(p.name)}</div>
            <div class="ed-plan-price-line">
              <span class="ed-plan-price">${formatCurrency(p.price)}</span>
              <span class="ed-plan-cycle">/ ${escapeHtml(p.billingCycle || 'Mensal')}</span>
            </div>
            <p class="ed-plan-desc">${escapeHtml(descText)}</p>
            <ul class="ed-plan-feats">
              ${feats.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
            </ul>
            <span class="ed-plan-cta-label">${isSel ? '✓ Plano selecionado' : 'Escolher este plano →'}</span>
          </button>
        `;
      })
      .join('');
  }

  function normalizeSearchText(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function buildHomeHorizontalPlanCardsHtml() {
    if (plans.length === 0) {
      return '<p class="page-subtitle">Nenhum plano disponível no momento.</p>';
    }
    const q = normalizeSearchText(homePlanQuery);
    const filtered = q
      ? plans.filter((p) => {
          const hay = normalizeSearchText(
            `${p.name} ${p.description || ''} ${p.billingCycle || ''} ${p.sessionsCount} sessoes sessao hora aulas aula curso plano ingles espanhol online pix cartao valor preco ${preferredHomeLang}`
          );
          const terms = q.split(/\s+/).filter(Boolean);
          return terms.every((t) => hay.includes(t));
        })
      : plans;

    if (filtered.length === 0) {
      return `<div class="uny-empty-filter">Nenhum plano encontrado para "<strong>${escapeHtml(homePlanQuery)}</strong>". <button type="button" class="uny-clear-filter-btn" id="unyClearHomePlanFilterBtn">Limpar filtro</button></div>`;
    }

    return filtered
      .map((p) => {
        const isSel = p.id === selectedPlanId;
        const durLabel = p.sessionDuration === 60 ? '1 hora' : `${p.sessionDuration} min`;
        const cycleLabel = p.billingCycle || 'Mensal';
        const descText =
          (p.description && String(p.description).trim()) ||
          `${p.sessionsCount} ${p.sessionsCount === 1 ? 'sessão individual' : 'sessões individuais'} de ${durLabel} cada (${cycleLabel.toLowerCase()}).`;
        return `
          <div class="uny-course-card ${isSel ? 'selected' : ''}" data-home-plan-card="${escapeHtml(p.id)}" role="button" tabindex="0">
            <div class="uny-course-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
            </div>
            <div class="uny-course-info">
              <div class="uny-course-title">${escapeHtml(p.name)}</div>
              <div class="uny-course-sub">${escapeHtml(descText)}</div>
            </div>
            <div class="uny-course-meta">
              <span class="uny-meta-chip">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>
                <span>${p.sessionsCount} ${p.sessionsCount === 1 ? 'sessão' : 'sessões'} · ${escapeHtml(durLabel)}</span>
              </span>
              <span class="uny-meta-chip uny-meta-price">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                <strong>${formatCurrency(p.price)}</strong> / ${escapeHtml(cycleLabel)}
              </span>
            </div>
            <button type="button" class="uny-course-cta" data-home-plan-go="${escapeHtml(p.id)}">
              <span class="uny-cta-desktop">MATRICULAR</span>
              <span class="uny-cta-mobile">VER MAIS</span>
            </button>
          </div>
        `;
      })
      .join('');
  }

  function renderMatriculaPlans() {
    const html = buildPlansCardsHtml();
    const homeGrid = document.getElementById('portalHomePlansGrid');
    const enrollGrid = document.getElementById('portalPlansGrid');

    if (homeGrid) {
      homeGrid.innerHTML = buildHomeHorizontalPlanCardsHtml();
      homeGrid.querySelectorAll('[data-home-plan-card]').forEach((card) => {
        card.addEventListener('click', (e) => {
          if (e.target.closest('[data-home-plan-go]')) return;
          selectedPlanId = card.dataset.homePlanCard;
          renderMatriculaPlans();
        });
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectedPlanId = card.dataset.homePlanCard;
            renderMatriculaPlans();
          }
        });
      });
      homeGrid.querySelectorAll('[data-home-plan-go]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedPlanId = btn.dataset.homePlanGo;
          renderMatriculaPlans();
          switchTab('matricula');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });
      homeGrid.querySelector('#unyClearHomePlanFilterBtn')?.addEventListener('click', () => {
        homePlanQuery = '';
        const areaFilterEl = document.getElementById('unyAreaFilterInput');
        const headerSearchInput = document.getElementById('unyHeaderSearchInput');
        const clearBtn = document.getElementById('unyHeaderSearchClear');
        if (areaFilterEl) areaFilterEl.value = '';
        if (headerSearchInput) headerSearchInput.value = '';
        clearBtn?.classList.add('hidden');
        renderMatriculaPlans();
      });
    }

    if (enrollGrid) {
      enrollGrid.innerHTML = html;
      enrollGrid.querySelectorAll('[data-p-plan-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedPlanId = btn.dataset.pPlanId;
          renderMatriculaPlans();
          updateDuplicatePayBanner();
          document.getElementById('edEnrollDrawer')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      });
    }

    const plan = getSelectedPlan();
    if (plan) {
      const durLabel = plan.sessionDuration === 60 ? '1 hora' : `${plan.sessionDuration} min`;
      const sumName = document.getElementById('pSumPlanName');
      const sumSess = document.getElementById('pSumPlanSessions');
      const sumCycle = document.getElementById('pSumPlanCycle');
      const sumPrice = document.getElementById('pSumPlanPrice');
      if (sumName) sumName.textContent = plan.name;
      if (sumSess) sumSess.textContent = `${plan.sessionsCount} sessões de ${durLabel}`;
      if (sumCycle) sumCycle.textContent = plan.billingCycle || 'Mensal';
      if (sumPrice) sumPrice.textContent = formatCurrency(plan.price);

      const stTitle = document.getElementById('unyStickyPlanTitle');
      const stMeta = document.getElementById('unyStickyPlanMeta');
      const stPrice = document.getElementById('unyStickyPlanPrice');
      if (stTitle) stTitle.textContent = plan.name;
      if (stMeta) stMeta.textContent = `${preferredHomeLang} · ${plan.sessionsCount} ${plan.sessionsCount === 1 ? 'sessão' : 'sessões'} de ${durLabel}`;
      if (stPrice) stPrice.textContent = `${formatCurrency(plan.price)} / ${plan.billingCycle || 'Mensal'}`;
    }
    updateDuplicatePayBanner();
  }

  function renderPixQrCode(payload) {
    const box = document.getElementById('pPixQrBox');
    box.innerHTML = '';
    if (typeof window.qrcode === 'function') {
      try {
        const qr = window.qrcode(0, 'M');
        qr.addData(payload);
        qr.make();
        box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
        const svg = box.querySelector('svg');
        if (svg) {
          svg.style.width = '156px';
          svg.style.height = '156px';
        }
        return;
      } catch {}
    }
    box.innerHTML = '<div style="font-size:0.78rem; color:var(--text-muted); text-align:center;">Copie o código PIX Copia e Cola ao lado.</div>';
  }

  function showMatriculaCheckout(enrollment, plan) {
    lastCheckoutContext = { enrollment, plan };
    document.getElementById('portalEnrollFormWrap').classList.add('hidden');
    document.getElementById('portalCheckoutWrap').classList.remove('hidden');
    const inlineReceiptWrap = document.getElementById('pStudentReceiptInlineWrap');
    if (inlineReceiptWrap) {
      inlineReceiptWrap.classList.add('hidden');
      inlineReceiptWrap.innerHTML = '';
    }

    const durLabel = plan.sessionDuration === 60 ? '1 hora' : `${plan.sessionDuration} min`;
    document.getElementById('pOutProtocol').textContent = `Protocolo: ${enrollment.protocol}`;
    document.getElementById('pOutSummaryLine').textContent =
      `${enrollment.name} • ${enrollment.language} (${enrollment.level}) • ${plan.name} (${plan.sessionsCount} sessões de ${durLabel}) — ${formatCurrency(plan.price)}`;

    let hasAny = false;
    const linkBox = document.getElementById('pCheckoutLinkBox');
    if (plan.checkoutUrl && plan.checkoutUrl.startsWith('https://')) {
      hasAny = true;
      linkBox.classList.remove('hidden');
      document.getElementById('pCheckoutExternalLink').href = plan.checkoutUrl;
    } else {
      linkBox.classList.add('hidden');
    }

    const pixBox = document.getElementById('pPixBox');
    if (checkoutSettings.pixKey && window.SAlemanyPix) {
      hasAny = true;
      const normalizedKey = window.SAlemanyPix.normalizePixKey(checkoutSettings.pixKey, 'auto');
      const pixCode = window.SAlemanyPix.generatePixPayload({
        pixKey: normalizedKey,
        keyType: 'auto',
        merchantName: checkoutSettings.pixMerchantName || 'SAlemanyReyes',
        merchantCity: checkoutSettings.pixMerchantCity || 'Rio de Janeiro',
        amount: plan.price,
        txid: '***',
      });
      pixBox.classList.remove('hidden');
      document.getElementById('pPixMerchantLabel').textContent = checkoutSettings.pixMerchantName || 'SAlemanyReyes';
      document.getElementById('pPixKeyDisplay').textContent = normalizedKey;
      document.getElementById('pPixAmountLabel').textContent = formatCurrency(plan.price);
      document.getElementById('pPixPayloadOutput').value = pixCode;
      renderPixQrCode(pixCode);
    } else {
      pixBox.classList.add('hidden');
    }

    document.getElementById('pManualPaymentBox').classList.toggle('hidden', hasAny);
    document.getElementById('pInstructionsBox').textContent = checkoutSettings.paymentInstructions || '';

    const waBtn = document.getElementById('pWhatsappReceiptBtn');
    const cleanPhone = String(checkoutSettings.whatsapp || '').replace(/\D/g, '');
    if (cleanPhone.length >= 10) {
      const fullPhone = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
      const receiptForWa = window.SAlemanyReceipt
        ? window.SAlemanyReceipt.buildReceiptData(
            {
              ...enrollment,
              planName: plan.name,
              billingCycle: plan.billingCycle,
              sessionsCount: plan.sessionsCount,
              sessionDuration: plan.sessionDuration,
              planPrice: plan.price,
              paymentMethod: checkoutSettings.pixKey ? 'pix' : enrollment.paymentMethod,
              paymentStatus: enrollment.paymentStatus || 'aguardando_pagamento',
            },
            checkoutSettings
          )
        : null;
      waBtn.href = receiptForWa
        ? window.SAlemanyReceipt.getSchoolWhatsAppUrl(receiptForWa, checkoutSettings)
        : `https://wa.me/${fullPhone}?text=${encodeURIComponent(
            `Olá, SAlemanyReyes! Realizei minha matrícula online (Protocolo ${enrollment.protocol}).\nNome: ${enrollment.name}\nIdioma: ${enrollment.language} (${enrollment.level})\nPlano: ${plan.name} (${formatCurrency(plan.price)})\nSegue meu comprovante:`
          )}`;
      waBtn.classList.remove('hidden');
    } else {
      waBtn.classList.add('hidden');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --- ABA 2: AGENDAR AULA (SUGESTÃO INTERATIVA DO ALUNO) ---
  function populateScheduleTeacherOptions() {
    const langSel = document.getElementById('agLanguage');
    const teacherSel = document.getElementById('agTeacher');
    const infoEl = document.getElementById('agTeacherInfo');
    if (!langSel || !teacherSel) return;

    const chosenLang = langSel.value;
    const matching = publicTeachers.filter((t) => Array.isArray(t.languages) && t.languages.includes(chosenLang));
    const previous = teacherSel.value;

    if (matching.length === 0) {
      teacherSel.innerHTML = `<option value="">Nenhum professor ativo para ${escapeHtml(chosenLang)}</option>`;
      infoEl.textContent = 'Selecione outro idioma ou entre em contato com a coordenação.';
      return;
    }

    teacherSel.innerHTML = matching
      .map((t) => `<option value="${escapeHtml(t.id)}">Prof. ${escapeHtml(t.name)} — ${escapeHtml((t.availability || []).join(', '))} (${escapeHtml(t.hoursRange || '08:00 - 19:00')})</option>`)
      .join('');

    if (matching.some((t) => t.id === previous)) {
      teacherSel.value = previous;
    }

    const current = matching.find((t) => t.id === teacherSel.value) || matching[0];
    infoEl.textContent = current
      ? `Atendimento de Prof. ${current.name}: ${(current.availability || []).join(', ')} • ${current.hoursRange || '08:00 - 19:00'}${current.specialty ? ` • ${current.specialty}` : ''}`
      : '';
  }

  function evaluateCurrentScheduleChoice() {
    const lang = document.getElementById('agLanguage')?.value;
    const teacherId = document.getElementById('agTeacher')?.value;
    const date = document.getElementById('agDate')?.value;
    const time = document.getElementById('agTime')?.value;
    const duration = Number(document.getElementById('agDuration')?.value || 60);

    const statusBox = document.getElementById('agAvailabilityBox');
    const altWrap = document.getElementById('agAlternativesWrap');
    const altList = document.getElementById('agAlternativesList');
    const addBtn = document.getElementById('agAddSlotBtn');

    if (!date || !time || !teacherId) {
      statusBox.className = 'avail-box neutral';
      statusBox.textContent = 'Escolha o idioma, professor, data e horário para verificar disponibilidade em tempo real.';
      altWrap.classList.add('hidden');
      addBtn.disabled = true;
      return;
    }

    const teacher = publicTeachers.find((t) => t.id === teacherId);
    const check = checkSlotAvailability(teacher, date, time, duration);

    if (check.ok) {
      statusBox.className = 'avail-box ok';
      statusBox.innerHTML = `<strong>✓ Horário disponível!</strong> Prof. ${escapeHtml(teacher.name)} está livre em <strong>${formatDateBR(date)} (${getWeekdayPt(date)}) às ${escapeHtml(time)}</strong> (${duration} min).`;
      altWrap.classList.add('hidden');
      addBtn.disabled = false;
    } else {
      statusBox.className = 'avail-box conflict';
      statusBox.innerHTML = `<strong>⚠ Conflito ou indisponibilidade:</strong> ${escapeHtml(check.reason)}`;
      addBtn.disabled = true;

      const alts = findAlternativeSuggestions({
        language: lang,
        preferredTeacherId: teacherId,
        date,
        time,
        duration,
      });

      if (alts.length > 0) {
        altWrap.classList.remove('hidden');
        altList.innerHTML = alts
          .map(
            (a, idx) => `
            <button type="button" class="alt-slot-chip" data-alt-idx="${idx}">
              <span class="alt-slot-main">${formatDateBR(a.date)} (${a.weekday}) às <strong>${a.time}</strong></span>
              <span class="alt-slot-sub">Prof. ${escapeHtml(a.teacherName)} • ${escapeHtml(a.tag)}</span>
            </button>
          `
          )
          .join('');

        altList.querySelectorAll('[data-alt-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const chosen = alts[Number(btn.dataset.altIdx)];
            document.getElementById('agTeacher').value = chosen.teacherId;
            document.getElementById('agDate').value = chosen.date;
            document.getElementById('agTime').value = chosen.time;
            populateScheduleTeacherOptions();
            document.getElementById('agTeacher').value = chosen.teacherId;
            evaluateCurrentScheduleChoice();
            showToast(`Horário alternativo selecionado: ${formatDateBR(chosen.date)} às ${chosen.time}`, 'success');
          });
        });
      } else {
        altWrap.classList.remove('hidden');
        altList.innerHTML = '<p class="page-subtitle">Nenhum horário livre encontrado nos próximos 14 dias. Tente outro professor ou duração.</p>';
      }
    }
  }

  function renderDraftSlots() {
    const listEl = document.getElementById('agDraftSlotsList');
    const countEl = document.getElementById('agDraftCount');
    const sendBtn = document.getElementById('agSubmitRequestBtn');
    if (!listEl) return;

    countEl.textContent = `${draftSlots.length} horário(s) selecionado(s)`;
    sendBtn.disabled = draftSlots.length === 0;

    if (draftSlots.length === 0) {
      listEl.innerHTML = '<p class="page-subtitle">Adicione 1 ou mais horários livres (ex.: suas 4 sessões do mês) para enviar à escola.</p>';
      return;
    }

    listEl.innerHTML = draftSlots
      .map(
        (s, idx) => `
        <div class="draft-slot-row">
          <div>
            <strong>${formatDateBR(s.date)} (${getWeekdayPt(s.date)}) às ${escapeHtml(s.time)}</strong>
            <span style="color:var(--text-muted); font-size:0.82rem;"> • ${s.duration} min • Prof. ${escapeHtml(s.teacherName)}</span>
          </div>
          <button type="button" class="btn btn-danger-soft btn-sm" data-remove-draft="${idx}">Remover</button>
        </div>
      `
      )
      .join('');

    listEl.querySelectorAll('[data-remove-draft]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draftSlots.splice(Number(btn.dataset.removeDraft), 1);
        renderDraftSlots();
        evaluateCurrentScheduleChoice();
      });
    });
  }

  function updateFooterInstitutionalInfo() {
    const legalEl = document.getElementById('footerLegalName');
    const cnpjEl = document.getElementById('footerCnpjLine');
    const contactCnpjEl = document.getElementById('footerContactCnpj');
    const emailEl = document.getElementById('footerEmailLink');
    const waWrap = document.getElementById('footerWhatsappWrap');
    const waLink = document.getElementById('footerWhatsappLink');
    if (!legalEl) return;

    const legalName = checkoutSettings.legalName || 'SAlemanyReyes — Ensino de Idiomas Online';
    const cnpj = String(checkoutSettings.cnpj || '66.454.598/0001-05').trim();
    const supportEmail = String(checkoutSettings.supportEmail || 'alemanyjrsamuel@gmail.com').trim() || 'alemanyjrsamuel@gmail.com';
    const whatsapp = String(checkoutSettings.whatsapp || '').trim();

    legalEl.textContent = legalName;
    cnpjEl.textContent = 'Prof. Samuel Alemany Reyes • Nativo Americano residente no Brasil • Inglês e Espanhol 100% Online';
    if (contactCnpjEl) contactCnpjEl.textContent = cnpj;

    if (emailEl) {
      emailEl.textContent = `E-mail: ${supportEmail}`;
      emailEl.href = `mailto:${supportEmail}`;
    }
    const bottomEmailEl = document.getElementById('footerBottomEmailLink');
    if (bottomEmailEl) {
      bottomEmailEl.textContent = supportEmail;
      bottomEmailEl.href = `mailto:${supportEmail}`;
    }

    const cleanWa = String(whatsapp || '5521969311592').replace(/\D/g, '');
    const footerWaNumEl = document.getElementById('footerWhatsappNumber');
    if (cleanWa.length >= 10) {
      const fullWa = cleanWa.startsWith('55') ? cleanWa : `55${cleanWa}`;
      const waHref = `https://wa.me/${fullWa}?text=${encodeURIComponent('Olá, Prof. Samuel! Gostaria de saber mais sobre as aulas online de Inglês e Espanhol.')}`;
      document.querySelectorAll('[data-whatsapp-cta]').forEach((el) => {
        el.href = waHref;
        el.classList.remove('hidden');
      });
      if (footerWaNumEl) {
        footerWaNumEl.textContent = `WhatsApp: ${whatsapp || '(21) 96931-1592'}`;
      }
      if (waWrap) waWrap.classList.remove('hidden');
    } else {
      if (waWrap) waWrap.classList.add('hidden');
    }
  }

  function openLegalModal(docKey) {
    const legalName = checkoutSettings.legalName || 'SAlemanyReyes — Ensino de Idiomas Online';
    const cnpjVal = String(checkoutSettings.cnpj || '66.454.598/0001-05').trim();
    const cnpjText = cnpjVal ? ` (CNPJ: ${cnpjVal})` : '';
    const supportEmail = checkoutSettings.supportEmail || 'alemanyjrsamuel@gmail.com';

    const docs = {
      privacy: {
        title: 'Política de Privacidade (LGPD)',
        sub: `${legalName}${cnpjText}`,
        html: `
          <div style="display:flex; flex-direction:column; gap:12px; font-size:0.88rem; color:var(--text-secondary); line-height:1.6;">
            <p><strong>1. Dados coletados:</strong> Coletamos apenas os dados estritamente necessários para a matrícula e o agendamento de aulas de idiomas (nome, e-mail, WhatsApp, idioma, nível e preferências de horário).</p>
            <p><strong>2. Dados financeiros:</strong> Esta plataforma <strong>nunca solicita nem armazena números de cartão de crédito, senhas bancárias ou CVV</strong>. Pagamentos via PIX ocorrem exclusivamente no aplicativo bancário do aluno, e pagamentos por cartão (quando ativos) ocorrem em ambiente criptografado PCI-DSS do gateway oficial.</p>
            <p><strong>3. Proteção e acesso restrito:</strong> Seus dados são armazenados no Google Cloud Firestore sob regras estritas de segurança — somente os administradores autorizados da SAlemanyReyes possuem acesso às matrículas. Nenhum visitante ou outro aluno consegue visualizar seus dados pessoais.</p>
            <p><strong>4. Seus direitos (Lei nº 13.709/2018 — LGPD):</strong> Você pode solicitar a visualização, correção ou exclusão definitiva dos seus dados a qualquer momento pelo e-mail oficial <a href="mailto:${escapeHtml(supportEmail)}">${escapeHtml(supportEmail)}</a>.</p>
          </div>
        `,
      },
      terms: {
        title: 'Termos de Uso',
        sub: `${legalName}${cnpjText}`,
        html: `
          <div style="display:flex; flex-direction:column; gap:12px; font-size:0.88rem; color:var(--text-secondary); line-height:1.6;">
            <p><strong>1. Objeto:</strong> A SAlemanyReyes oferece aulas particulares 100% online ao vivo de Inglês e Espanhol ministradas pelo Prof. Samuel Alemany Reyes (nativo americano residente no Brasil) e professores credenciados.</p>
            <p><strong>2. Agendamento e reagendamento:</strong> Os alunos podem sugerir dias e horários conforme disponibilidade da grade. Reagendamentos podem ser solicitados com aviso prévio para preservação da sessão.</p>
            <p><strong>3. Confirmação de matrícula:</strong> A matrícula é efetivada após a confirmação do pagamento do plano selecionado. O protocolo emitido no site garante o acompanhamento da inscrição.</p>
            <p><strong>4. Canal oficial:</strong> Dúvidas e suporte oficial exclusivamente pelo e-mail <a href="mailto:${escapeHtml(supportEmail)}">${escapeHtml(supportEmail)}</a> ou WhatsApp informado no rodapé.</p>
          </div>
        `,
      },
      refund: {
        title: 'Política de Cancelamento e Reembolso',
        sub: 'Conformidade com o Código de Defesa do Consumidor (Art. 49)',
        html: `
          <div style="display:flex; flex-direction:column; gap:12px; font-size:0.88rem; color:var(--text-secondary); line-height:1.6;">
            <p><strong>1. Garantia legal de 7 dias:</strong> Em conformidade com o art. 49 do Código de Defesa do Consumidor, o aluno contratante online tem direito ao cancelamento e reembolso integral em até 7 (sete) dias corridos após a contratação, caso não tenha utilizado o pacote de aulas.</p>
            <p><strong>2. Cancelamento de planos mensais:</strong> Não há fidelidade obrigatória em planos mensais — basta avisar a coordenação antes da renovação do ciclo seguinte.</p>
            <p><strong>3. Como solicitar:</strong> Envie seu nome completo e protocolo de matrícula para <a href="mailto:${escapeHtml(supportEmail)}">${escapeHtml(supportEmail)}</a>. O retorno e estorno seguem o mesmo meio de pagamento utilizado.</p>
          </div>
        `,
      },
    };

    const item = docs[docKey];
    if (!item) return;
    document.getElementById('modalTitle').textContent = item.title;
    document.getElementById('modalSubtitle').textContent = item.sub;
    document.getElementById('modalBody').innerHTML = `
      ${item.html}
      <div class="modal-footer">
        <button type="button" class="btn btn-primary" id="closeLegalModalBtn">Entendi</button>
      </div>
    `;
    document.getElementById('modalOverlay').classList.remove('hidden');
    document.getElementById('closeLegalModalBtn').addEventListener('click', () => {
      document.getElementById('modalOverlay').classList.add('hidden');
    });
  }

  function bindPortalEvents() {
    if (document.body.dataset.portalBound === '1') return;
    document.body.dataset.portalBound = '1';

    document.querySelectorAll('[data-legal-doc]').forEach((btn) => {
      btn.addEventListener('click', () => openLegalModal(btn.dataset.legalDoc));
    });

    // --- Material de Apoio (Planos de Aula do Aluno e do Professor) ---
    document.querySelectorAll('[data-open-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!window.SAlemanyLessonPlans) return;
        if (btn.dataset.openPlan === 'teacher') {
          window.SAlemanyLessonPlans.openTeacherPlanModal('Inglês');
        } else {
          window.SAlemanyLessonPlans.openStudentPlanModal('Inglês');
        }
      });
    });

    document.querySelectorAll('[data-print-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!window.SAlemanyLessonPlans) return;
        if (btn.dataset.printPlan === 'teacher') {
          window.SAlemanyLessonPlans.printTeacherPlan('Inglês');
        } else {
          window.SAlemanyLessonPlans.printStudentPlan('Inglês');
        }
      });
    });

    document.getElementById('openPortalSidebarBtn')?.addEventListener('click', openPortalSidebar);
    document.getElementById('closePortalSidebarBtn')?.addEventListener('click', closePortalSidebar);
    document.getElementById('portalSidebarBackdrop')?.addEventListener('click', closePortalSidebar);

    // --- Seletor de idioma em pílula no Card Sticky (Inglês / Espanhol) ---
    document.querySelectorAll('[data-uny-lang-pill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        preferredHomeLang = btn.dataset.unyLangPill || 'Inglês';
        document.querySelectorAll('[data-uny-lang-pill]').forEach((b) => {
          const isMatch = b.dataset.unyLangPill === preferredHomeLang;
          b.classList.toggle('active', isMatch);
          b.setAttribute('aria-selected', isMatch ? 'true' : 'false');
        });
        const peLang = document.getElementById('peLanguage');
        const agLang = document.getElementById('agLanguage');
        if (peLang) peLang.value = preferredHomeLang;
        if (agLang) agLang.value = preferredHomeLang;
        renderMatriculaPlans();
      });
    });

    // --- Busca Inteligente no Header + Filtro da Faixa Turquesa ---
    const areaFilterEl = document.getElementById('unyAreaFilterInput');
    const headerSearchWrap = document.getElementById('unySearchWrap');
    const headerSearchInput = document.getElementById('unyHeaderSearchInput');
    const headerSearchForm = document.getElementById('unyHeaderSearchForm');
    const headerSearchClear = document.getElementById('unyHeaderSearchClear');
    const searchDropdown = document.getElementById('unySearchDropdown');

    let currentSearchItems = [];
    let activeSearchIndex = -1;

    function selectPreferredLanguage(lang) {
      preferredHomeLang = lang;
      document.querySelectorAll('[data-uny-lang-pill]').forEach((b) => {
        const isMatch = b.dataset.unyLangPill === preferredHomeLang;
        b.classList.toggle('active', isMatch);
        b.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      });
      const peLang = document.getElementById('peLanguage');
      const agLang = document.getElementById('agLanguage');
      if (peLang) peLang.value = preferredHomeLang;
      if (agLang) agLang.value = preferredHomeLang;
      renderMatriculaPlans();
    }

    function buildSiteSearchCatalog() {
      const items = [];

      // 1. Planos dinâmicos do Firestore
      plans.forEach((p) => {
        const durLabel = p.sessionDuration === 60 ? '1 hora' : `${p.sessionDuration} min`;
        items.push({
          id: `plan:${p.id}`,
          category: 'Plano',
          title: p.name,
          subtitle: `${formatCurrency(p.price)} / ${p.billingCycle || 'Mensal'} · ${p.sessionsCount} ${p.sessionsCount === 1 ? 'sessão' : 'sessões'} de ${durLabel}`,
          keywords: `${p.name} ${p.description || ''} ${p.billingCycle || ''} plano planos preco valor mensalidade pacote aula aulas sessao sessoes ingles espanhol avulso avulsa mensal pix cartao`,
          popular: true,
          action: () => {
            selectedPlanId = p.id;
            homePlanQuery = '';
            if (areaFilterEl) areaFilterEl.value = '';
            renderMatriculaPlans();
            switchTab('home');
            setTimeout(() => {
              document.getElementById('edPlanos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 80);
          },
        });
      });

      // 2. Cursos & Idiomas
      items.push(
        {
          id: 'course:ingles',
          category: 'Curso',
          title: 'Inglês Online com Professor Nativo',
          subtitle: 'Conversação real, pronúncia americana e foco em reuniões ou viagens',
          keywords: 'ingles english curso cursos idioma idiomas aula aulas online nativo americano conversacao pronuncia gramatica trabalho entrevistas viagens',
          popular: true,
          action: () => {
            selectPreferredLanguage('Inglês');
            switchTab('aulas');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          },
        },
        {
          id: 'course:espanhol',
          category: 'Curso',
          title: 'Espanhol Online ao Vivo',
          subtitle: 'Fluência sem portunhol para negócios, viagens e rotina diária',
          keywords: 'espanhol spanish curso cursos idioma idiomas aula aulas online conversacao fluencia negocios viagens trabalho',
          popular: true,
          action: () => {
            selectPreferredLanguage('Espanhol');
            switchTab('aulas');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          },
        },
        {
          id: 'page:gravadas',
          category: 'Vídeo',
          title: 'Aulas Gravadas (Degustação 2 min grátis)',
          subtitle: 'Assista prévias reais no YouTube direto na plataforma antes de se matricular',
          keywords: 'gravadas aula gravada video videos youtube assistir degustacao previa previas gratis gratuito amostra demonstracao',
          popular: true,
          action: () => {
            switchTab('gravadas');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          },
        }
      );

      // 3. Vídeos específicos de prévia cadastrados
      (previewLessons || [])
        .filter((p) => p.active !== false)
        .forEach((p) => {
          items.push({
            id: `preview:${p.id}`,
            category: 'Vídeo',
            title: p.title,
            subtitle: `Aula gravada · ${p.language || 'Idioma'}${p.level ? ` · ${p.level}` : ''} (2 min grátis)`,
            keywords: `${p.title} ${p.language || ''} ${p.level || ''} ${p.description || ''} gravada video youtube previa assistir`,
            popular: false,
            action: () => {
              switchTab('gravadas');
              setTimeout(() => openPreviewPlayer(p), 120);
            },
          });
        });

      // 4. Páginas, Ações, Planos de Aula e Dúvidas
      items.push(
        {
          id: 'page:matricula',
          category: 'Matrícula',
          title: 'Fazer Matrícula Online (PIX ou Cartão)',
          subtitle: 'Escolha seu plano, idioma e gere seu protocolo de matrícula seguro',
          keywords: 'matricula matricular inscricao inscrever pagar pagamento pix cartao comprar assinar protocolo',
          popular: true,
          action: () => {
            switchTab('matricula');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          },
        },
        {
          id: 'page:agendar',
          category: 'Agenda',
          title: 'Sugerir Horário / Agendar Aula',
          subtitle: 'Escolha seus dias e horários preferidos sem conflito de agenda',
          keywords: 'agendar agenda agendamento horario horarios marcar dia semana calendario disponibilidade',
          popular: true,
          action: () => {
            switchTab('agendar');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          },
        },
        {
          id: 'plan:aluno',
          category: 'Material',
          title: 'Plano de Aula do Aluno (Ver / PDF)',
          subtitle: 'Roteiro de 60 minutos, checklist pré-aula e trilha CEFR (A1 ao C2)',
          keywords: 'plano de aula aluno material apoio pdf baixar cronograma roteiro cefr estudo',
          popular: false,
          action: () => {
            switchTab('apoio');
            setTimeout(() => {
              if (window.SAlemanyLessonPlans) {
                window.SAlemanyLessonPlans.openStudentPlanModal(preferredHomeLang || 'Inglês');
              } else {
                document.getElementById('edMaterial')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }, 100);
          },
        },
        {
          id: 'plan:professor',
          category: 'Material',
          title: 'Plano de Aula do Professor (Ver / PDF)',
          subtitle: 'Guia pedagógico minuto a minuto, banco de temas e ficha personalizada',
          keywords: 'plano de aula professor docente roteiro pedagogico material apoio pdf',
          popular: false,
          action: () => {
            switchTab('apoio');
            setTimeout(() => {
              if (window.SAlemanyLessonPlans) {
                window.SAlemanyLessonPlans.openTeacherPlanModal(preferredHomeLang || 'Inglês');
              } else {
                document.getElementById('edMaterial')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }, 100);
          },
        },
        {
          id: 'page:faq',
          category: 'Ajuda',
          title: 'Dúvidas Frequentes (FAQ)',
          subtitle: 'Como funcionam as aulas, pagamento seguro, horários e remarcação',
          keywords: 'duvidas duvida faq perguntas frequentes ajuda como funciona nivel iniciante reagendar remarcar certificado',
          popular: false,
          action: () => {
            switchTab('apoio');
            setTimeout(() => {
              document.getElementById('edDuvidas')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 100);
          },
        },
        {
          id: 'section:sobre',
          category: 'Sobre',
          title: 'Sobre o Prof. Samuel Alemany Reyes',
          subtitle: 'Professor nativo americano morando no Brasil · Metodologia e diferenciais',
          keywords: 'samuel alemany reyes professor nativo quem somos sobre biografia diferenciais contato cnpj email whatsapp',
          popular: false,
          action: () => {
            switchTab('home');
            setTimeout(() => {
              document.getElementById('edSobre')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 80);
          },
        },
        {
          id: 'legal:refund',
          category: 'Política',
          title: 'Cancelamento e Reembolso',
          subtitle: 'Regras claras de desistência, remarcação e reembolso',
          keywords: 'cancelamento cancelar reembolso estorno devolucao desistencia garantia',
          popular: false,
          action: () => openLegalModal('refund'),
        },
        {
          id: 'legal:privacy',
          category: 'Política',
          title: 'Política de Privacidade (LGPD) e Termos',
          subtitle: 'Segurança de dados, CNPJ oficial e termos de uso da plataforma',
          keywords: 'privacidade lgpd dados termos uso contrato seguranca cnpj',
          popular: false,
          action: () => openLegalModal('privacy'),
        }
      );

      return items;
    }

    function closeHeaderSearchDropdown() {
      if (!searchDropdown) return;
      searchDropdown.classList.add('hidden');
      headerSearchWrap?.closest('.uny-header')?.classList.remove('search-open');
      headerSearchInput?.setAttribute('aria-expanded', 'false');
      activeSearchIndex = -1;
    }

    function executeSearchItem(item) {
      if (!item) return;
      closeHeaderSearchDropdown();
      headerSearchInput?.blur();
      item.action();
    }

    function updateClearBtnVisibility() {
      if (!headerSearchClear || !headerSearchInput) return;
      headerSearchClear.classList.toggle('hidden', !headerSearchInput.value.trim());
    }

    function renderHeaderSearchDropdown(rawQuery) {
      if (!searchDropdown) return;
      const query = String(rawQuery || '').trim();
      const normQ = normalizeSearchText(query);
      const catalog = buildSiteSearchCatalog();

      let matches;
      let headingText;

      if (!normQ) {
        matches = catalog.filter((it) => it.popular);
        headingText = 'Acesso rápido · O que você procura?';
      } else {
        const terms = normQ.split(/\s+/).filter(Boolean);
        matches = catalog.filter((it) => {
          const hay = normalizeSearchText(`${it.title} ${it.subtitle} ${it.category} ${it.keywords}`);
          return terms.every((t) => hay.includes(t));
        });
        headingText =
          matches.length > 0
            ? `${matches.length} ${matches.length === 1 ? 'resultado' : 'resultados'} para "${query}"`
            : `Nenhum resultado para "${query}"`;
      }

      currentSearchItems = matches;
      activeSearchIndex = matches.length > 0 ? 0 : -1;

      const listHtml =
        matches.length > 0
          ? matches
              .map(
                (item, idx) => `
                  <button type="button" class="uny-search-item ${idx === activeSearchIndex ? 'active' : ''}" data-search-idx="${idx}" role="option" aria-selected="${idx === activeSearchIndex ? 'true' : 'false'}">
                    <span class="uny-search-badge">${escapeHtml(item.category)}</span>
                    <span class="uny-search-item-body">
                      <strong>${escapeHtml(item.title)}</strong>
                      <span>${escapeHtml(item.subtitle)}</span>
                    </span>
                    <span class="uny-search-arrow" aria-hidden="true">→</span>
                  </button>
                `
              )
              .join('')
          : `
              <div class="uny-search-empty">
                <p>Não encontramos "<strong>${escapeHtml(query)}</strong>".</p>
                <p class="uny-search-empty-tip">Tente buscar por: <strong>Inglês</strong>, <strong>Espanhol</strong>, <strong>Mensal</strong>, <strong>Avulsa</strong>, <strong>Gravadas</strong>, <strong>Matrícula</strong>, <strong>Horário</strong> ou <strong>Dúvidas</strong>.</p>
                <button type="button" class="uny-search-reset-btn" id="unySearchDropdownReset">Ver todas as opções</button>
              </div>
            `;

      searchDropdown.innerHTML = `
        <div class="uny-search-drop-head">
          <span>${escapeHtml(headingText)}</span>
          ${query ? '<button type="button" class="uny-search-drop-clear" id="unySearchDropClearBtn">Limpar</button>' : ''}
        </div>
        <div class="uny-search-drop-list">${listHtml}</div>
      `;

      searchDropdown.classList.remove('hidden');
      headerSearchWrap?.closest('.uny-header')?.classList.add('search-open');
      headerSearchInput?.setAttribute('aria-expanded', 'true');

      searchDropdown.querySelectorAll('[data-search-idx]').forEach((btn) => {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const idx = Number(btn.dataset.searchIdx);
          executeSearchItem(currentSearchItems[idx]);
        });
      });

      const resetSearch = (ev) => {
        ev?.stopPropagation();
        homePlanQuery = '';
        if (headerSearchInput) headerSearchInput.value = '';
        if (areaFilterEl) areaFilterEl.value = '';
        updateClearBtnVisibility();
        renderMatriculaPlans();
        renderHeaderSearchDropdown('');
        headerSearchInput?.focus();
      };

      searchDropdown.querySelector('#unySearchDropClearBtn')?.addEventListener('click', resetSearch);
      searchDropdown.querySelector('#unySearchDropdownReset')?.addEventListener('click', resetSearch);
    }

    function highlightSearchItem(nextIdx) {
      if (!searchDropdown || currentSearchItems.length === 0) return;
      const len = currentSearchItems.length;
      activeSearchIndex = ((nextIdx % len) + len) % len;
      searchDropdown.querySelectorAll('[data-search-idx]').forEach((el) => {
        const isAct = Number(el.dataset.searchIdx) === activeSearchIndex;
        el.classList.toggle('active', isAct);
        el.setAttribute('aria-selected', isAct ? 'true' : 'false');
        if (isAct) el.scrollIntoView({ block: 'nearest' });
      });
    }

    areaFilterEl?.addEventListener('input', (e) => {
      homePlanQuery = e.target.value;
      if (headerSearchInput && headerSearchInput.value !== homePlanQuery) {
        headerSearchInput.value = homePlanQuery;
      }
      updateClearBtnVisibility();
      renderMatriculaPlans();
    });

    headerSearchInput?.addEventListener('focus', () => {
      renderHeaderSearchDropdown(headerSearchInput.value);
    });

    headerSearchInput?.addEventListener('input', (e) => {
      homePlanQuery = e.target.value;
      if (areaFilterEl && areaFilterEl.value !== homePlanQuery) {
        areaFilterEl.value = homePlanQuery;
      }
      updateClearBtnVisibility();
      renderMatriculaPlans();
      renderHeaderSearchDropdown(homePlanQuery);
    });

    headerSearchInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeHeaderSearchDropdown();
        return;
      }
      if (searchDropdown?.classList.contains('hidden')) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        highlightSearchItem(activeSearchIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        highlightSearchItem(activeSearchIndex - 1);
      }
    });

    headerSearchClear?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      homePlanQuery = '';
      if (headerSearchInput) headerSearchInput.value = '';
      if (areaFilterEl) areaFilterEl.value = '';
      updateClearBtnVisibility();
      renderMatriculaPlans();
      renderHeaderSearchDropdown('');
      headerSearchInput?.focus();
    });

    headerSearchForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = (headerSearchInput?.value || '').trim();
      homePlanQuery = q;
      if (areaFilterEl) areaFilterEl.value = q;
      updateClearBtnVisibility();
      renderMatriculaPlans();

      if (!q) {
        headerSearchInput?.focus();
        renderHeaderSearchDropdown('');
        return;
      }

      const wasOpen = searchDropdown && !searchDropdown.classList.contains('hidden');
      renderHeaderSearchDropdown(q);

      if (currentSearchItems.length === 1) {
        executeSearchItem(currentSearchItems[0]);
      } else if (wasOpen && activeSearchIndex >= 0 && currentSearchItems[activeSearchIndex]) {
        executeSearchItem(currentSearchItems[activeSearchIndex]);
      }
    });

    document.addEventListener('click', (e) => {
      if (headerSearchWrap && !headerSearchWrap.contains(e.target)) {
        closeHeaderSearchDropdown();
      }
    });

    // --- Eventos Player de Prévia de Aula (YouTube Embutido — Degustação 2 min) ---
    document.getElementById('closePreviewPlayerBtn')?.addEventListener('click', closePreviewPlayer);
    document.getElementById('previewYtPlayPauseBtn')?.addEventListener('click', toggleYtPlayPause);
    document.getElementById('previewYtMuteBtn')?.addEventListener('click', toggleYtMute);
    const ytShieldEl = document.getElementById('previewYtShield');
    ytShieldEl?.addEventListener('click', toggleYtPlayPause);
    ytShieldEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleYtPlayPause();
      }
    });
    document.getElementById('previewPlayerOverlay')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'previewPlayerOverlay') closePreviewPlayer();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !document.getElementById('previewPlayerOverlay')?.classList.contains('hidden')) {
        closePreviewPlayer();
      }
    });
    document.getElementById('previewUnlockEnrollBtn')?.addEventListener('click', () => {
      closePreviewPlayer();
      switchTab('matricula');
      setTimeout(() => {
        document.getElementById('edPlanos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    });
    document.getElementById('previewUnlockScheduleBtn')?.addEventListener('click', () => {
      closePreviewPlayer();
      switchTab('agendar');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.querySelectorAll('[data-portal-tab]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (btn.tagName === 'A') e.preventDefault();
        switchTab(btn.dataset.portalTab, btn.classList.contains('ed-side-item') ? btn : null);
        const targetId = btn.dataset.scrollTo;
        if (targetId) {
          setTimeout(() => {
            document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 60);
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    });

    document.querySelectorAll('[data-scroll-to]:not([data-portal-tab])').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.scrollTo;
        if (targetId) {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    // --- Eventos Matrícula ---
    document.getElementById('pCopyPixBtn')?.addEventListener('click', async () => {
      const code = document.getElementById('pPixPayloadOutput').value;
      try {
        await navigator.clipboard.writeText(code);
        showToast('Código PIX copiado! Cole no app do seu banco.', 'success');
      } catch {
        document.getElementById('pPixPayloadOutput').select();
        document.execCommand('copy');
        showToast('Código PIX copiado!', 'success');
      }
    });

    document.getElementById('pCopyPixKeyBtn')?.addEventListener('click', async () => {
      const key = document.getElementById('pPixKeyDisplay').textContent;
      try {
        await navigator.clipboard.writeText(key);
        showToast('Chave PIX copiada!', 'success');
      } catch {
        showToast(key, 'info');
      }
    });

    document.getElementById('pViewSampleReceiptBtn')?.addEventListener('click', () => {
      if (!window.SAlemanyReceipt) return;
      const sample = window.SAlemanyReceipt.getPix1RealExample([], checkoutSettings);
      window.SAlemanyReceipt.openReceiptModal(sample, {
        mode: 'student',
        checkoutSettings,
        onToast: showToast,
      });
    });

    document.getElementById('pGenerateStudentReceiptBtn')?.addEventListener('click', () => {
      if (!window.SAlemanyReceipt || !lastCheckoutContext) return;
      const { enrollment, plan } = lastCheckoutContext;
      const receipt = window.SAlemanyReceipt.buildReceiptData(
        {
          ...enrollment,
          planName: plan.name,
          billingCycle: plan.billingCycle,
          sessionsCount: plan.sessionsCount,
          sessionDuration: plan.sessionDuration,
          planPrice: plan.price,
          paymentMethod: checkoutSettings.pixKey ? 'pix' : enrollment.paymentMethod,
          paymentStatus: 'pago',
          paidAt: new Date().toISOString(),
        },
        checkoutSettings
      );

      const inlineWrap = document.getElementById('pStudentReceiptInlineWrap');
      if (inlineWrap) {
        inlineWrap.innerHTML = window.SAlemanyReceipt.buildReceiptCardHtml(receipt);
        inlineWrap.classList.remove('hidden');
      }

      window.SAlemanyReceipt.openReceiptModal(receipt, {
        mode: 'student',
        checkoutSettings,
        autoDownload: 'pdf',
        onToast: showToast,
      });
      showToast(`Comprovante ${receipt.receiptCode} gerado com plano "${receipt.planName}" (${receipt.amountFormatted})!`, 'success');
    });

    document.getElementById('pNewEnrollBtn')?.addEventListener('click', () => {
      document.getElementById('portalCheckoutWrap').classList.add('hidden');
      document.getElementById('portalEnrollFormWrap').classList.remove('hidden');
      updateDuplicatePayBanner();
    });

    document.getElementById('peEmail')?.addEventListener('input', updateDuplicatePayBanner);
    document.getElementById('peEmail')?.addEventListener('blur', updateDuplicatePayBanner);

    document.getElementById('portalRestoreExistingCheckoutBtn')?.addEventListener('click', () => {
      const plan = getSelectedPlan();
      const email = document.getElementById('peEmail')?.value.trim().toLowerCase() || '';
      const lock = plan && email ? getLocalPaymentLock(email, plan.id) : null;
      if (lock && lock.enrollment) {
        showMatriculaCheckout(lock.enrollment, lock.plan || plan);
      }
    });

    window.addEventListener('popstate', () => {
      const portalEl = document.getElementById('publicPortal');
      if (portalEl && !portalEl.classList.contains('hidden')) {
        switchTab(getTabFromPath(window.location.pathname), null, false);
      }
    });

    document.getElementById('pGoToScheduleAfterEnrollBtn')?.addEventListener('click', () => {
      switchTab('agendar');
    });

    document.getElementById('portalEnrollForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isSubmittingEnrollment) return;

      const alertBox = document.getElementById('portalEnrollAlert');
      alertBox.classList.add('hidden');

      const plan = getSelectedPlan();
      if (!plan) {
        alertBox.textContent = 'Selecione um plano para continuar.';
        alertBox.classList.remove('hidden');
        return;
      }

      const emailNorm = document.getElementById('peEmail').value.trim().toLowerCase();
      const existingLock = getLocalPaymentLock(emailNorm, plan.id);
      if (existingLock && existingLock.enrollment) {
        updateDuplicatePayBanner();
        alertBox.textContent = `Pagamento duplicado bloqueado: já existe uma cobrança registrada hoje para este e-mail e plano (Protocolo ${existingLock.enrollment.protocol}). Clique em "Ver meu protocolo e PIX já gerado" acima.`;
        alertBox.classList.remove('hidden');
        showToast('Pagamento duplicado bloqueado!', 'error');
        return;
      }

      isSubmittingEnrollment = true;
      const btn = document.getElementById('portalEnrollSubmitBtn');
      btn.disabled = true;
      btn.textContent = 'Verificando e registrando matrícula...';

      const paymentMethod =
        plan.checkoutUrl && plan.checkoutUrl.startsWith('https://')
          ? 'checkout_link'
          : checkoutSettings.pixKey
          ? 'pix'
          : 'a_definir';

      const payload = {
        name: document.getElementById('peName').value.trim(),
        email: emailNorm,
        phone: document.getElementById('pePhone').value.trim(),
        language: document.getElementById('peLanguage').value,
        level: document.getElementById('peLevel').value,
        preferredSchedule: document.getElementById('peSchedule').value,
        goal: document.getElementById('peGoal').value.trim(),
        planId: plan.id,
        planName: plan.name,
        planPrice: Number(plan.price),
        sessionsCount: Number(plan.sessionsCount),
        sessionDuration: Number(plan.sessionDuration),
        paymentMethod,
      };

      try {
        let created;
        if (window.SAlemanyFirebase && window.SAlemanyFirebase.isEnabled()) {
          created = await window.SAlemanyFirebase.submitPublicEnrollment(payload);
        } else {
          const res = await fetch('/api/enrollments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          created = await res.json();
          if (!res.ok) throw new Error(created.error || 'Erro ao registrar matrícula.');
        }

        // Salva trava local de pagamento duplicado para este e-mail + plano hoje
        saveLocalPaymentLock(emailNorm, plan.id, created, plan);

        // Pré-preenche dados na página de Agendar Aula para facilitar a jornada do aluno!
        document.getElementById('agName').value = payload.name;
        document.getElementById('agEmail').value = payload.email;
        document.getElementById('agPhone').value = payload.phone;
        document.getElementById('agLanguage').value = payload.language;
        document.getElementById('agLevel').value = payload.level;

        showToast('Matrícula registrada com sucesso!', 'success');
        showMatriculaCheckout(created, plan);
      } catch (err) {
        alertBox.textContent = err.message || 'Erro ao enviar matrícula.';
        alertBox.classList.remove('hidden');
      } finally {
        isSubmittingEnrollment = false;
        btn.disabled = false;
        btn.textContent = 'Confirmar matrícula e ir para pagamento';
        updateDuplicatePayBanner();
      }
    });

    // --- Eventos Agendamento Interativo do Aluno ---
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const agDateEl = document.getElementById('agDate');
    if (agDateEl) {
      agDateEl.min = toDateInput(new Date());
      agDateEl.value = toDateInput(tomorrow);
    }

    document.getElementById('agLanguage')?.addEventListener('change', () => {
      populateScheduleTeacherOptions();
      evaluateCurrentScheduleChoice();
    });
    document.getElementById('agTeacher')?.addEventListener('change', () => {
      populateScheduleTeacherOptions();
      evaluateCurrentScheduleChoice();
    });
    document.getElementById('agDate')?.addEventListener('change', evaluateCurrentScheduleChoice);
    document.getElementById('agTime')?.addEventListener('change', evaluateCurrentScheduleChoice);
    document.getElementById('agDuration')?.addEventListener('change', evaluateCurrentScheduleChoice);

    document.getElementById('agAddSlotBtn')?.addEventListener('click', () => {
      if (draftSlots.length >= 10) {
        showToast('Limite de 10 horários por solicitação.', 'error');
        return;
      }
      const teacherId = document.getElementById('agTeacher').value;
      const teacher = publicTeachers.find((t) => t.id === teacherId);
      const date = document.getElementById('agDate').value;
      const time = document.getElementById('agTime').value;
      const duration = Number(document.getElementById('agDuration').value || 60);

      const check = checkSlotAvailability(teacher, date, time, duration);
      if (!check.ok) {
        evaluateCurrentScheduleChoice();
        return;
      }
      draftSlots.push({
        date,
        time,
        duration,
        teacherId: teacher.id,
        teacherName: teacher.name,
      });
      draftSlots.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
      renderDraftSlots();
      evaluateCurrentScheduleChoice();
      showToast(`Horário adicionado: ${formatDateBR(date)} às ${time}`, 'success');
    });

    document.getElementById('agNewRequestBtn')?.addEventListener('click', () => {
      draftSlots = [];
      renderDraftSlots();
      document.getElementById('portalScheduleSuccess').classList.add('hidden');
      document.getElementById('portalScheduleFormWrap').classList.remove('hidden');
      evaluateCurrentScheduleChoice();
    });

    document.getElementById('portalScheduleForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('portalScheduleAlert');
      alertBox.classList.add('hidden');

      if (draftSlots.length === 0) {
        alertBox.textContent = 'Adicione pelo menos um horário disponível antes de enviar.';
        alertBox.classList.remove('hidden');
        return;
      }

      const btn = document.getElementById('agSubmitRequestBtn');
      btn.disabled = true;
      btn.textContent = 'Enviando sugestão...';

      const payload = {
        studentName: document.getElementById('agName').value.trim(),
        studentEmail: document.getElementById('agEmail').value.trim(),
        studentPhone: document.getElementById('agPhone').value.trim(),
        language: document.getElementById('agLanguage').value,
        level: document.getElementById('agLevel').value,
        teacherId: draftSlots[0].teacherId,
        teacherName: draftSlots[0].teacherName,
        topic: document.getElementById('agTopic').value.trim() || `Aula de ${document.getElementById('agLanguage').value}`,
        slots: [...draftSlots],
        notes: document.getElementById('agNotes').value.trim(),
      };

      try {
        let created;
        if (window.SAlemanyFirebase && window.SAlemanyFirebase.isEnabled()) {
          created = await window.SAlemanyFirebase.submitPublicScheduleRequest(payload);
        } else {
          const res = await fetch('/api/schedule-requests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          created = await res.json();
          if (!res.ok) throw new Error(created.error || 'Erro ao enviar sugestão.');
        }

        document.getElementById('agOutProtocol').textContent = `Protocolo: ${created.protocol}`;
        document.getElementById('agOutSummary').innerHTML = `
          <p><strong>Aluno:</strong> ${escapeHtml(created.studentName)} (${escapeHtml(created.language)} · ${escapeHtml(created.level)})</p>
          <ul style="margin:10px 0 0 18px; line-height:1.7;">
            ${created.slots.map((s) => `<li><strong>${formatDateBR(s.date)} (${getWeekdayPt(s.date)}) às ${escapeHtml(s.time)}</strong> — ${s.duration} min · Prof. ${escapeHtml(s.teacherName)}</li>`).join('')}
          </ul>
        `;

        const waBtn = document.getElementById('agWhatsappBtn');
        const cleanPhone = String(checkoutSettings.whatsapp || '').replace(/\D/g, '');
        if (cleanPhone.length >= 10) {
          const fullPhone = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
          const slotsTxt = created.slots.map((s) => `- ${formatDateBR(s.date)} às ${s.time} (Prof. ${s.teacherName})`).join('\n');
          const msg = encodeURIComponent(
            `Olá, SAlemanyReyes! Enviei uma sugestão de horários (${created.protocol}):\nAluno: ${created.studentName}\nIdioma: ${created.language}\nHorários sugeridos:\n${slotsTxt}`
          );
          waBtn.href = `https://wa.me/${fullPhone}?text=${msg}`;
          waBtn.classList.remove('hidden');
        } else {
          waBtn.classList.add('hidden');
        }

        document.getElementById('portalScheduleFormWrap').classList.add('hidden');
        document.getElementById('portalScheduleSuccess').classList.remove('hidden');
        showToast('Sugestão de horários enviada para a escola!', 'success');
      } catch (err) {
        alertBox.textContent = err.message || 'Não foi possível enviar a sugestão.';
        alertBox.classList.remove('hidden');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Enviar Sugestão de Horários';
      }
    });
  }

  async function openPortal(initialTab = null) {
    bindPortalEvents();
    document.getElementById('publicPortal').classList.remove('hidden');
    document.getElementById('appShell').classList.add('hidden');

    await loadAllPublicData(true);
    updateFooterInstitutionalInfo();

    let tab = initialTab;
    if (!tab) {
      tab = getTabFromPath(window.location.pathname);
    }
    switchTab(tab, null, false);
    renderDraftSlots();
  }

  window.SAlemanyPortal = {
    open: openPortal,
    switchTab,
    reloadPublicData: () => loadAllPublicData(true),
  };
})();
