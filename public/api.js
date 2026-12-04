/**
 * Camada de acesso a dados do LinguaViva.
 * Conecta à API REST do servidor Node.js (/api/*) e oferece fallback automático
 * para localStorage caso a página seja aberta diretamente via file://.
 */
(function () {
  const STORAGE_KEY = 'linguaviva_local_db_v1';
  let mode = 'server'; // 'server' | 'local'

  function todayOffset(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function localSeed() {
    return {
      teachers: [
        {
          id: 'prof_1',
          name: 'Camila Andrade',
          email: 'camila.andrade@salemanyreyes.com.br',
          phone: '(11) 98421-3309',
          languages: ['Inglês', 'Espanhol'],
          specialty: 'Conversação & Business English',
          hourlyRate: 110,
          availability: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'],
          hoursRange: '08:00 - 19:00',
          bio: 'Certificada CELTA com 9 anos de experiência preparando executivos e intercambistas para fluência real.',
          status: 'ativo',
          avatarColor: '#4f46e5',
        },
        {
          id: 'prof_2',
          name: 'Lucas Beaumont',
          email: 'lucas.beaumont@salemanyreyes.com.br',
          phone: '(21) 99104-7721',
          languages: ['Francês', 'Inglês'],
          specialty: 'Preparatório DELF/DALF & Pronúncia',
          hourlyRate: 125,
          availability: ['Seg', 'Qua', 'Qui', 'Sáb'],
          hoursRange: '09:00 - 20:00',
          bio: 'Nativo franco-brasileiro, especialista em fonética e exames oficiais de proficiência.',
          status: 'ativo',
          avatarColor: '#0d9488',
        },
      ],
      students: [
        {
          id: 'alu_1',
          name: 'Mariana Costa',
          email: 'mariana.costa@email.com',
          phone: '(11) 99234-5511',
          language: 'Inglês',
          level: 'B1',
          plan: 'Intensivo',
          goal: 'Entrevistas para vagas internacionais',
          notes: 'Boa leitura, foco em conversação.',
          status: 'ativo',
          avatarColor: '#2563eb',
        },
      ],
      lessons: [
        {
          id: 'aula_1',
          title: 'Simulação de Entrevista Técnica em Inglês',
          teacherId: 'prof_1',
          studentId: 'alu_1',
          language: 'Inglês',
          date: todayOffset(0),
          time: '15:00',
          duration: 60,
          platform: 'Sala Integrada',
          roomCode: 'SR-ING-4821',
          meetingUrl: 'https://meet.jit.si/SAlemanyReyes-SR-ING-4821',
          status: 'agendada',
          notes: 'Praticar método STAR.',
          vocabulary: ['Stakeholder alignment — Alinhamento com partes interessadas'],
        },
      ],
      admins: [
        {
          id: 'adm_1',
          name: 'Renato',
          email: 'renato.n2.trt@gmail.com',
          role: 'Proprietário',
          status: 'ativo',
          avatarColor: '#4f46e5',
        },
        {
          id: 'adm_2',
          name: 'Samuel Alemany Reyes',
          email: 'alemanyjrsamuel@gmail.com',
          role: 'Administrador',
          status: 'ativo',
          avatarColor: '#0d9488',
        },
      ],
      plans: [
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
      ],
      checkoutSettings: {
        pixKey: '',
        pixMerchantName: 'SAlemanyReyes',
        pixMerchantCity: 'Rio de Janeiro',
        whatsapp: '',
        paymentInstructions: 'Após realizar o pagamento seguro, envie o comprovante para confirmarmos sua matrícula e liberarmos o agendamento da sua primeira aula.',
      },
      enrollments: [],
    };
  }

  function readLocalDb() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = localSeed();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw);
  }

  function writeLocalDb(db) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  function uid(prefix) {
    return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function timeToMin(t) {
    const [h, m] = String(t || '00:00').split(':').map(Number);
    return h * 60 + (m || 0);
  }

  function checkLocalConflict(lessons, candidate, ignoreId) {
    if (candidate.status === 'cancelada') return null;
    const startA = timeToMin(candidate.time);
    const endA = startA + Number(candidate.duration || 60);
    for (const l of lessons) {
      if (l.id === ignoreId || l.status === 'cancelada' || l.date !== candidate.date) continue;
      const startB = timeToMin(l.time);
      const endB = startB + Number(l.duration || 60);
      if (startA < endB && startB < endA) {
        if (l.teacherId === candidate.teacherId) {
          return `Conflito de horário: o professor já possui a aula "${l.title}" neste horário (${l.time}).`;
        }
        if (l.studentId === candidate.studentId) {
          return `Conflito de horário: o aluno já possui a aula "${l.title}" neste horário (${l.time}).`;
        }
      }
    }
    return null;
  }

  async function request(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Erro ao comunicar com o servidor.');
    }
    return data;
  }

  async function loadState() {
    if (window.location.protocol === 'file:') {
      mode = 'local';
      return { mode, data: readLocalDb() };
    }
    try {
      const data = await request('/api/state');
      mode = 'server';
      return { mode, data };
    } catch {
      mode = 'local';
      return { mode, data: readLocalDb() };
    }
  }

  async function createTeacher(payload) {
    if (mode === 'server') {
      return request('/api/teachers', { method: 'POST', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    const item = { id: uid('prof'), avatarColor: '#4f46e5', status: 'ativo', ...payload };
    db.teachers.unshift(item);
    writeLocalDb(db);
    return item;
  }

  async function updateTeacher(id, payload) {
    if (mode === 'server') {
      return request(`/api/teachers/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    const idx = db.teachers.findIndex((t) => t.id === id);
    db.teachers[idx] = { ...db.teachers[idx], ...payload };
    writeLocalDb(db);
    return db.teachers[idx];
  }

  async function deleteTeacher(id) {
    if (mode === 'server') {
      return request(`/api/teachers/${id}`, { method: 'DELETE' });
    }
    const db = readLocalDb();
    if (db.lessons.some((l) => l.teacherId === id && l.status === 'agendada')) {
      throw new Error('Há videoaulas agendadas para este professor.');
    }
    db.teachers = db.teachers.filter((t) => t.id !== id);
    writeLocalDb(db);
    return { deleted: true };
  }

  async function createStudent(payload) {
    if (mode === 'server') {
      return request('/api/students', { method: 'POST', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    const item = { id: uid('alu'), avatarColor: '#2563eb', status: 'ativo', ...payload };
    db.students.unshift(item);
    writeLocalDb(db);
    return item;
  }

  async function updateStudent(id, payload) {
    if (mode === 'server') {
      return request(`/api/students/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    const idx = db.students.findIndex((s) => s.id === id);
    db.students[idx] = { ...db.students[idx], ...payload };
    writeLocalDb(db);
    return db.students[idx];
  }

  async function deleteStudent(id) {
    if (mode === 'server') {
      return request(`/api/students/${id}`, { method: 'DELETE' });
    }
    const db = readLocalDb();
    if (db.lessons.some((l) => l.studentId === id && l.status === 'agendada')) {
      throw new Error('Há videoaulas agendadas para este aluno.');
    }
    db.students = db.students.filter((s) => s.id !== id);
    writeLocalDb(db);
    return { deleted: true };
  }

  async function createLesson(payload) {
    if (mode === 'server') {
      return request('/api/lessons', { method: 'POST', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    const conflict = checkLocalConflict(db.lessons, payload);
    if (conflict) throw new Error(conflict);
    const code = `LV-${Math.floor(1000 + Math.random() * 9000)}`;
    const item = {
      id: uid('aula'),
      roomCode: code,
      meetingUrl: payload.meetingUrl || `https://meet.jit.si/SAlemanyReyes-${code}`,
      status: 'agendada',
      vocabulary: [],
      ...payload,
    };
    db.lessons.unshift(item);
    writeLocalDb(db);
    return item;
  }

  async function updateLesson(id, payload) {
    if (mode === 'server') {
      return request(`/api/lessons/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    const idx = db.lessons.findIndex((l) => l.id === id);
    const merged = { ...db.lessons[idx], ...payload };
    const conflict = checkLocalConflict(db.lessons, merged, id);
    if (conflict) throw new Error(conflict);
    db.lessons[idx] = merged;
    writeLocalDb(db);
    return merged;
  }

  async function deleteLesson(id) {
    if (mode === 'server') {
      return request(`/api/lessons/${id}`, { method: 'DELETE' });
    }
    const db = readLocalDb();
    db.lessons = db.lessons.filter((l) => l.id !== id);
    writeLocalDb(db);
    return { deleted: true };
  }

  async function createAdmin(payload) {
    if (mode === 'server') {
      return request('/api/admins', { method: 'POST', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    db.admins = db.admins || [];
    const email = String(payload.email || '').trim().toLowerCase();
    if (db.admins.some((a) => a.email.toLowerCase() === email)) {
      throw new Error('Este e-mail já está cadastrado como administrador.');
    }
    const item = { id: uid('adm'), avatarColor: '#0d9488', status: 'ativo', ...payload, email };
    db.admins.push(item);
    writeLocalDb(db);
    return item;
  }

  async function updateAdmin(id, payload) {
    if (mode === 'server') {
      return request(`/api/admins/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    db.admins = db.admins || [];
    const idx = db.admins.findIndex((a) => a.id === id);
    db.admins[idx] = { ...db.admins[idx], ...payload };
    writeLocalDb(db);
    return db.admins[idx];
  }

  async function deleteAdmin(id) {
    if (mode === 'server') {
      return request(`/api/admins/${id}`, { method: 'DELETE' });
    }
    const db = readLocalDb();
    db.admins = (db.admins || []).filter((a) => a.id !== id);
    writeLocalDb(db);
    return { deleted: true };
  }

  async function createPlan(payload) {
    if (mode === 'server') {
      return request('/api/plans', { method: 'POST', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    db.plans = db.plans || [];
    const item = { id: uid('plano'), active: true, ...payload };
    db.plans.push(item);
    writeLocalDb(db);
    return item;
  }

  async function updatePlan(id, payload) {
    if (mode === 'server') {
      return request(`/api/plans/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    db.plans = db.plans || [];
    const idx = db.plans.findIndex((p) => p.id === id);
    db.plans[idx] = { ...db.plans[idx], ...payload };
    writeLocalDb(db);
    return db.plans[idx];
  }

  async function deletePlan(id) {
    if (mode === 'server') {
      return request(`/api/plans/${id}`, { method: 'DELETE' });
    }
    const db = readLocalDb();
    db.plans = (db.plans || []).filter((p) => p.id !== id);
    writeLocalDb(db);
    return { deleted: true };
  }

  async function saveCheckoutSettings(payload) {
    if (mode === 'server') {
      return request('/api/settings/checkout', { method: 'PUT', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    db.checkoutSettings = { ...payload, updatedAt: new Date().toISOString() };
    writeLocalDb(db);
    return db.checkoutSettings;
  }

  async function updateEnrollment(id, payload) {
    if (mode === 'server') {
      return request(`/api/enrollments/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    db.enrollments = db.enrollments || [];
    const idx = db.enrollments.findIndex((e) => e.id === id);
    db.enrollments[idx] = { ...db.enrollments[idx], ...payload };
    writeLocalDb(db);
    return db.enrollments[idx];
  }

  async function deleteEnrollment(id) {
    if (mode === 'server') {
      return request(`/api/enrollments/${id}`, { method: 'DELETE' });
    }
    const db = readLocalDb();
    db.enrollments = (db.enrollments || []).filter((e) => e.id !== id);
    writeLocalDb(db);
    return { deleted: true };
  }

  async function recordAccessLog({ eventType, summary, details = '' }) {
    const payload = {
      eventType,
      actorEmail: 'renato.n2.trt@gmail.com',
      actorName: 'Administrador Local',
      summary,
      details,
      userAgent: navigator.userAgent || '',
    };
    if (mode === 'server') {
      try {
        return await request('/api/access-logs', { method: 'POST', body: JSON.stringify(payload) });
      } catch {
        return null;
      }
    }
    const db = readLocalDb();
    db.accessLogs = db.accessLogs || [];
    const entry = { id: uid('log'), createdAt: new Date().toISOString(), ...payload };
    db.accessLogs.unshift(entry);
    writeLocalDb(db);
    return entry;
  }

  async function updateScheduleRequest(id, payload) {
    if (mode === 'server') {
      return request(`/api/schedule-requests/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    db.scheduleRequests = db.scheduleRequests || [];
    const idx = db.scheduleRequests.findIndex((r) => r.id === id);
    db.scheduleRequests[idx] = { ...db.scheduleRequests[idx], ...payload };
    writeLocalDb(db);
    return db.scheduleRequests[idx];
  }

  async function deleteScheduleRequest(id) {
    if (mode === 'server') {
      return request(`/api/schedule-requests/${id}`, { method: 'DELETE' });
    }
    const db = readLocalDb();
    db.scheduleRequests = (db.scheduleRequests || []).filter((r) => r.id !== id);
    writeLocalDb(db);
    return { deleted: true };
  }

  async function createPreviewLesson(payload) {
    if (mode === 'server') {
      return request('/api/preview-lessons', { method: 'POST', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    db.previewLessons = db.previewLessons || [];
    const item = { id: uid('prev'), previewLimitSeconds: 120, active: true, createdAt: new Date().toISOString(), ...payload };
    db.previewLessons.unshift(item);
    writeLocalDb(db);
    return item;
  }

  async function updatePreviewLesson(id, payload) {
    if (mode === 'server') {
      return request(`/api/preview-lessons/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    }
    const db = readLocalDb();
    db.previewLessons = db.previewLessons || [];
    const idx = db.previewLessons.findIndex((v) => v.id === id);
    db.previewLessons[idx] = { ...db.previewLessons[idx], ...payload };
    writeLocalDb(db);
    return db.previewLessons[idx];
  }

  async function deletePreviewLesson(id) {
    if (mode === 'server') {
      return request(`/api/preview-lessons/${id}`, { method: 'DELETE' });
    }
    const db = readLocalDb();
    db.previewLessons = (db.previewLessons || []).filter((v) => v.id !== id);
    writeLocalDb(db);
    return { deleted: true };
  }

  async function saveAutomationSettings(payload) {
    const db = readLocalDb();
    db.automationSettings = {
      enabled: Boolean(payload.enabled),
      webhookUrl: String(payload.webhookUrl || '').trim(),
      secret: String(payload.secret || '').trim(),
      sendEmail: payload.sendEmail !== false,
      sendWhatsapp: Boolean(payload.sendWhatsapp),
      ccSchoolEmail: payload.ccSchoolEmail !== false,
      fileFormat: payload.fileFormat || 'pdf_and_jpeg',
      updatedAt: new Date().toISOString(),
    };
    writeLocalDb(db);
    return db.automationSettings;
  }

  window.LinguaAPI = {
    getMode: () => mode,
    loadState,
    createTeacher,
    updateTeacher,
    deleteTeacher,
    createStudent,
    updateStudent,
    deleteStudent,
    createLesson,
    updateLesson,
    deleteLesson,
    createAdmin,
    updateAdmin,
    deleteAdmin,
    createPlan,
    updatePlan,
    deletePlan,
    saveCheckoutSettings,
    saveAutomationSettings,
    updateEnrollment,
    deleteEnrollment,
    updateScheduleRequest,
    deleteScheduleRequest,
    createPreviewLesson,
    updatePreviewLesson,
    deletePreviewLesson,
    recordAccessLog,
  };
})();
