const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3456;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function uid(prefix) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

function formatDateOffset(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createSeedData() {
  const teachers = [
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
      createdAt: new Date().toISOString(),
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
      bio: 'Nativo franco-brasileiro, especialista em fonética, cultura francófona e exames oficiais de proficiência.',
      status: 'ativo',
      avatarColor: '#0d9488',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'prof_3',
      name: 'Sofía Mendoza',
      email: 'sofia.mendoza@salemanyreyes.com.br',
      phone: '(31) 99652-1180',
      languages: ['Espanhol', 'Italiano'],
      specialty: 'Espanhol para Viagens & DELE',
      hourlyRate: 95,
      availability: ['Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
      hoursRange: '10:00 - 21:00',
      bio: 'Professora argentina apaixonada por ensino comunicativo, dinâmico e contextualizado no dia a dia.',
      status: 'ativo',
      avatarColor: '#e11d48',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'prof_4',
      name: 'Henrique Weber',
      email: 'henrique.weber@salemanyreyes.com.br',
      phone: '(41) 98733-5402',
      languages: ['Alemão', 'Inglês'],
      specialty: 'Alemão Técnico & Goethe-Zertifikat',
      hourlyRate: 135,
      availability: ['Seg', 'Ter', 'Qui', 'Sex'],
      hoursRange: '07:30 - 18:00',
      bio: 'Mestre em Letras Germânicas com vivência em Munique. Foco em gramática descomplicada e carreira na Europa.',
      status: 'ativo',
      avatarColor: '#d97706',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'prof_5',
      name: 'Aiko Takahashi',
      email: 'aiko.takahashi@salemanyreyes.com.br',
      phone: '(11) 97210-6645',
      languages: ['Japonês'],
      specialty: 'JLPT N5–N2 & Conversação',
      hourlyRate: 120,
      availability: ['Seg', 'Qua', 'Sex', 'Sáb'],
      hoursRange: '13:00 - 21:30',
      bio: 'Ensina hiragana, katakana, kanji e conversação natural com metodologia estruturada para iniciantes e avançados.',
      status: 'ativo',
      avatarColor: '#7c3aed',
      createdAt: new Date().toISOString(),
    },
  ];

  const students = [
    {
      id: 'alu_1',
      name: 'Mariana Costa',
      email: 'mariana.costa@email.com',
      phone: '(11) 99234-5511',
      language: 'Inglês',
      level: 'B1',
      plan: 'Intensivo',
      goal: 'Entrevistas para vagas internacionais em tecnologia',
      notes: 'Boa compreensão de leitura, quer destravar a fala em reuniões.',
      status: 'ativo',
      avatarColor: '#2563eb',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'alu_2',
      name: 'Rafael Oliveira',
      email: 'rafael.oliveira@email.com',
      phone: '(21) 98812-4098',
      language: 'Francês',
      level: 'A2',
      plan: 'Trimestral',
      goal: 'Mestrado em Lyon no próximo ano',
      notes: 'Precisa atingir nível B2 no DELF em 10 meses.',
      status: 'ativo',
      avatarColor: '#059669',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'alu_3',
      name: 'Beatriz Nogueira',
      email: 'beatriz.nogueira@email.com',
      phone: '(31) 99741-2230',
      language: 'Espanhol',
      level: 'B2',
      plan: 'Mensal',
      goal: 'Apresentações comerciais para clientes na América Latina',
      notes: 'Foco em vocabulário corporativo e redução de portunhol.',
      status: 'ativo',
      avatarColor: '#db2777',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'alu_4',
      name: 'Gabriel Ferreira',
      email: 'gabriel.ferreira@email.com',
      phone: '(41) 99118-9023',
      language: 'Alemão',
      level: 'A1',
      plan: 'Trimestral',
      goal: 'Mudança profissional para Berlim',
      notes: 'Começando do zero, prefere aulas no início da manhã ou final da tarde.',
      status: 'ativo',
      avatarColor: '#ea580c',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'alu_5',
      name: 'Juliana Sato',
      email: 'juliana.sato@email.com',
      phone: '(11) 98301-7412',
      language: 'Japonês',
      level: 'A2',
      plan: 'VIP',
      goal: 'Viagem de 3 meses ao Japão e prova JLPT N4',
      notes: 'Já domina hiragana e katakana, praticando leitura de diálogos.',
      status: 'ativo',
      avatarColor: '#9333ea',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'alu_6',
      name: 'Pedro Henrique Lima',
      email: 'pedro.lima@email.com',
      phone: '(51) 99445-6120',
      language: 'Inglês',
      level: 'C1',
      plan: 'Mensal',
      goal: 'Manutenção de fluência e preparação para IELTS Academic',
      notes: 'Excelente fluência; foco em escrita acadêmica e pronúncia refinada.',
      status: 'ativo',
      avatarColor: '#0284c7',
      createdAt: new Date().toISOString(),
    },
  ];

  const lessons = [
    {
      id: 'aula_1',
      title: 'Simulação de Entrevista Técnica em Inglês',
      teacherId: 'prof_1',
      studentId: 'alu_1',
      language: 'Inglês',
      date: formatDateOffset(0),
      time: '15:00',
      duration: 60,
      platform: 'Sala Integrada',
      roomCode: 'SR-ING-4821',
      meetingUrl: 'https://meet.jit.si/SAlemanyReyes-SR-ING-4821',
      status: 'agendada',
      notes: 'Praticar método STAR para responder perguntas comportamentais.',
      vocabulary: [
        'Stakeholder alignment — Alinhamento com partes interessadas',
        'Trade-off — Escolha de compromisso entre alternativas',
        'Walk me through... — Me explique passo a passo...',
      ],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'aula_2',
      title: 'Conversação: Vida Universitária na França',
      teacherId: 'prof_2',
      studentId: 'alu_2',
      language: 'Francês',
      date: formatDateOffset(0),
      time: '17:00',
      duration: 60,
      platform: 'Sala Integrada',
      roomCode: 'SR-FRA-7392',
      meetingUrl: 'https://meet.jit.si/SAlemanyReyes-SR-FRA-7392',
      status: 'agendada',
      notes: 'Revisão do passé composé vs imparfait com diálogos práticos.',
      vocabulary: [
        'S’inscrire à l’université — Matricular-se na universidade',
        'Un logement étudiant — Moradia estudantil',
      ],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'aula_3',
      title: 'Negociação e Falsos Cognatos no Espanhol',
      teacherId: 'prof_3',
      studentId: 'alu_3',
      language: 'Espanhol',
      date: formatDateOffset(1),
      time: '10:30',
      duration: 45,
      platform: 'Jitsi Meet',
      roomCode: 'SR-ESP-1950',
      meetingUrl: 'https://meet.jit.si/SAlemanyReyes-SR-ESP-1950',
      status: 'agendada',
      notes: 'Revisar slides da apresentação trimestral da aluna.',
      vocabulary: ['Acordar — Combinar / Entrar em acordo', 'Presupuesto — Orçamento'],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'aula_4',
      title: 'Estruturas Básicas e Apresentação Pessoal',
      teacherId: 'prof_4',
      studentId: 'alu_4',
      language: 'Alemão',
      date: formatDateOffset(1),
      time: '18:00',
      duration: 60,
      platform: 'Sala Integrada',
      roomCode: 'SR-ALE-6044',
      meetingUrl: 'https://meet.jit.si/SAlemanyReyes-SR-ALE-6044',
      status: 'agendada',
      notes: 'Artigos definidos (der, die, das) e conjugação no presente.',
      vocabulary: ['Ich komme aus Brasilien — Eu venho do Brasil'],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'aula_5',
      title: 'Diálogos em Restaurantes e Transporte (JLPT N4)',
      teacherId: 'prof_5',
      studentId: 'alu_5',
      language: 'Japonês',
      date: formatDateOffset(2),
      time: '19:00',
      duration: 60,
      platform: 'Sala Integrada',
      roomCode: 'SR-JAP-8812',
      meetingUrl: 'https://meet.jit.si/SAlemanyReyes-SR-JAP-8812',
      status: 'agendada',
      notes: 'Forma polida (desu/masu) e expressões de pedido.',
      vocabulary: ['Osusume wa nan desu ka? — Qual é a recomendação?'],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'aula_6',
      title: 'IELTS Writing Task 2: Coesão e Argumentação',
      teacherId: 'prof_1',
      studentId: 'alu_6',
      language: 'Inglês',
      date: formatDateOffset(3),
      time: '11:00',
      duration: 90,
      platform: 'Google Meet',
      roomCode: 'SR-ING-3120',
      meetingUrl: 'https://meet.google.com/lvv-ielts-class',
      status: 'agendada',
      notes: 'Correção comentada de dois ensaios enviados previamente.',
      vocabulary: ['Nevertheless — No entanto', 'Compelling evidence — Evidência convincente'],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'aula_7',
      title: 'Pronúncia de Vogais Nasais e Entonação',
      teacherId: 'prof_2',
      studentId: 'alu_2',
      language: 'Francês',
      date: formatDateOffset(-2),
      time: '16:00',
      duration: 60,
      platform: 'Sala Integrada',
      roomCode: 'SR-FRA-5109',
      meetingUrl: 'https://meet.jit.si/SAlemanyReyes-SR-FRA-5109',
      status: 'concluida',
      notes: 'Ótimo avanço na distinção entre "on", "an" e "in". Tarefa: gravar áudio de 2 minutos.',
      vocabulary: ['Bon / Banc / Bain — Contraste nasal', 'En fait — Na verdade'],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'aula_8',
      title: 'Small Talk em Reuniões Remotas',
      teacherId: 'prof_1',
      studentId: 'alu_1',
      language: 'Inglês',
      date: formatDateOffset(-1),
      time: '14:00',
      duration: 45,
      platform: 'Sala Integrada',
      roomCode: 'SR-ING-2298',
      meetingUrl: 'https://meet.jit.si/SAlemanyReyes-SR-ING-2298',
      status: 'concluida',
      notes: 'Aluna participou com ótima confiança. Revisar preposições de tempo na próxima aula.',
      vocabulary: ['Catch up — Colocar o papo em dia', 'Touch base — Fazer um breve alinhamento'],
      createdAt: new Date().toISOString(),
    },
  ];

  const admins = [
    {
      id: 'adm_1',
      name: 'Renato',
      email: 'renato.n2.trt@gmail.com',
      role: 'Proprietário',
      status: 'ativo',
      avatarColor: '#4f46e5',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'adm_2',
      name: 'Samuel Alemany Reyes',
      email: 'alemanyjrsamuel@gmail.com',
      role: 'Administrador',
      status: 'ativo',
      avatarColor: '#0d9488',
      createdAt: new Date().toISOString(),
    },
  ];

  const plans = [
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
      createdAt: new Date().toISOString(),
    },
  ];

  const checkoutSettings = {
    pixKey: '',
    pixMerchantName: 'SAlemanyReyes',
    pixMerchantCity: 'Rio de Janeiro',
    whatsapp: '',
    paymentInstructions: 'Após realizar o pagamento seguro, envie o comprovante para confirmarmos sua matrícula e liberarmos o agendamento da sua primeira aula.',
    updatedAt: new Date().toISOString(),
  };

  return { teachers, students, lessons, admins, plans, checkoutSettings, enrollments: [], scheduleRequests: [], previewLessons: [], accessLogs: [] };
}

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf-8');
  }
}

function readDb() {
  ensureDb();
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  const parsed = JSON.parse(raw);
  let changed = false;
  if (!Array.isArray(parsed.admins) || parsed.admins.length === 0) {
    parsed.admins = [
      {
        id: 'adm_1',
        name: 'Renato',
        email: 'renato.n2.trt@gmail.com',
        role: 'Proprietário',
        status: 'ativo',
        avatarColor: '#4f46e5',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'adm_2',
        name: 'Samuel Alemany Reyes',
        email: 'alemanyjrsamuel@gmail.com',
        role: 'Administrador',
        status: 'ativo',
        avatarColor: '#0d9488',
        createdAt: new Date().toISOString(),
      },
    ];
    changed = true;
  }
  if (!Array.isArray(parsed.plans) || parsed.plans.length === 0) {
    parsed.plans = [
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
        createdAt: new Date().toISOString(),
      },
    ];
    changed = true;
  }
  if (!parsed.checkoutSettings) {
    parsed.checkoutSettings = {
      pixKey: '',
      pixMerchantName: 'SAlemanyReyes',
      pixMerchantCity: 'Rio de Janeiro',
      whatsapp: '',
      paymentInstructions: 'Após realizar o pagamento seguro, envie o comprovante para confirmarmos sua matrícula e liberarmos o agendamento da sua primeira aula.',
      updatedAt: new Date().toISOString(),
    };
    changed = true;
  }
  if (!Array.isArray(parsed.enrollments)) {
    parsed.enrollments = [];
    changed = true;
  }
  if (!Array.isArray(parsed.scheduleRequests)) {
    parsed.scheduleRequests = [];
    changed = true;
  }
  if (!Array.isArray(parsed.previewLessons)) {
    parsed.previewLessons = [];
    changed = true;
  }
  if (!Array.isArray(parsed.accessLogs)) {
    parsed.accessLogs = [];
    changed = true;
  }
  if (changed) writeDb(parsed);
  return parsed;
}

function writeDb(data) {
  ensureDb();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString('utf-8');
      if (body.length > 1e6) {
        reject(new Error('Payload muito grande'));
      }
    });
    req.on('end', () => {
      if (!body.trim()) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function timeToMinutes(timeStr) {
  const [h, m] = String(timeStr || '00:00').split(':').map(Number);
  return h * 60 + (m || 0);
}

function checkLessonConflict(lessons, candidate, ignoreId = null) {
  if (candidate.status === 'cancelada') return null;
  const startA = timeToMinutes(candidate.time);
  const endA = startA + Number(candidate.duration || 60);

  for (const lesson of lessons) {
    if (lesson.id === ignoreId) continue;
    if (lesson.status === 'cancelada') continue;
    if (lesson.date !== candidate.date) continue;

    const startB = timeToMinutes(lesson.time);
    const endB = startB + Number(lesson.duration || 60);
    const overlaps = startA < endB && startB < endA;
    if (!overlaps) continue;

    if (lesson.teacherId === candidate.teacherId) {
      return {
        type: 'teacher',
        message: `Conflito de horário: o professor já possui a aula "${lesson.title}" neste intervalo (${lesson.time}).`,
        conflictLesson: lesson,
      };
    }
    if (lesson.studentId === candidate.studentId) {
      return {
        type: 'student',
        message: `Conflito de horário: o aluno já possui a aula "${lesson.title}" neste intervalo (${lesson.time}).`,
        conflictLesson: lesson,
      };
    }
  }
  return null;
}

function generateRoomCode(language) {
  const prefix = String(language || 'IDM')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .slice(0, 3)
    .toUpperCase() || 'IDM';
  const num = Math.floor(1000 + Math.random() * 9000);
  return `SR-${prefix}-${num}`;
}

const AVATAR_COLORS = [
  '#4f46e5', '#0d9488', '#e11d48', '#d97706',
  '#7c3aed', '#2563eb', '#059669', '#db2777', '#0284c7',
];

function randomColor() {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

async function handleApi(req, res, pathname) {
  const method = req.method;
  const db = readDb();

  if (pathname === '/api/health' && method === 'GET') {
    return sendJson(res, 200, { status: 'ok', timestamp: new Date().toISOString() });
  }

  // Estado completo (carregamento inicial rápido)
  if (pathname === '/api/state' && method === 'GET') {
    return sendJson(res, 200, db);
  }

  // --- PROFESSORES ---
  if (pathname === '/api/teachers' && method === 'GET') {
    return sendJson(res, 200, db.teachers);
  }

  if (pathname === '/api/teachers' && method === 'POST') {
    const body = await readBody(req);
    if (!body.name || !body.email || !Array.isArray(body.languages) || body.languages.length === 0) {
      return sendJson(res, 400, { error: 'Informe nome, e-mail e pelo menos um idioma.' });
    }
    const teacher = {
      id: uid('prof'),
      name: String(body.name).trim(),
      email: String(body.email).trim(),
      phone: String(body.phone || '').trim(),
      languages: body.languages.map((l) => String(l).trim()).filter(Boolean),
      specialty: String(body.specialty || 'Conversação & Gramática').trim(),
      hourlyRate: Number(body.hourlyRate) || 100,
      availability: Array.isArray(body.availability) ? body.availability : ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'],
      hoursRange: String(body.hoursRange || '08:00 - 18:00').trim(),
      bio: String(body.bio || '').trim(),
      status: body.status === 'inativo' ? 'inativo' : 'ativo',
      avatarColor: body.avatarColor || randomColor(),
      createdAt: new Date().toISOString(),
    };
    db.teachers.unshift(teacher);
    writeDb(db);
    return sendJson(res, 201, teacher);
  }

  const teacherMatch = pathname.match(/^\/api\/teachers\/([^/]+)$/);
  if (teacherMatch) {
    const id = teacherMatch[1];
    const idx = db.teachers.findIndex((t) => t.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Professor não encontrado.' });

    if (method === 'PUT') {
      const body = await readBody(req);
      const updated = {
        ...db.teachers[idx],
        name: body.name !== undefined ? String(body.name).trim() : db.teachers[idx].name,
        email: body.email !== undefined ? String(body.email).trim() : db.teachers[idx].email,
        phone: body.phone !== undefined ? String(body.phone).trim() : db.teachers[idx].phone,
        languages: Array.isArray(body.languages) && body.languages.length > 0 ? body.languages : db.teachers[idx].languages,
        specialty: body.specialty !== undefined ? String(body.specialty).trim() : db.teachers[idx].specialty,
        hourlyRate: body.hourlyRate !== undefined ? Number(body.hourlyRate) : db.teachers[idx].hourlyRate,
        availability: Array.isArray(body.availability) ? body.availability : db.teachers[idx].availability,
        hoursRange: body.hoursRange !== undefined ? String(body.hoursRange).trim() : db.teachers[idx].hoursRange,
        bio: body.bio !== undefined ? String(body.bio).trim() : db.teachers[idx].bio,
        status: body.status === 'inativo' ? 'inativo' : 'ativo',
      };
      db.teachers[idx] = updated;
      writeDb(db);
      return sendJson(res, 200, updated);
    }

    if (method === 'DELETE') {
      const hasActiveLessons = db.lessons.some((l) => l.teacherId === id && (l.status === 'agendada' || l.status === 'em_andamento'));
      if (hasActiveLessons) {
        return sendJson(res, 409, {
          error: 'Não é possível excluir este professor pois há videoaulas agendadas para ele. Cancele ou reatribua as aulas primeiro.',
        });
      }
      db.teachers.splice(idx, 1);
      writeDb(db);
      return sendJson(res, 200, { deleted: true, id });
    }
  }

  // --- ALUNOS ---
  if (pathname === '/api/students' && method === 'GET') {
    return sendJson(res, 200, db.students);
  }

  if (pathname === '/api/students' && method === 'POST') {
    const body = await readBody(req);
    if (!body.name || !body.email || !body.language) {
      return sendJson(res, 400, { error: 'Informe nome, e-mail e idioma de interesse.' });
    }
    const student = {
      id: uid('alu'),
      name: String(body.name).trim(),
      email: String(body.email).trim(),
      phone: String(body.phone || '').trim(),
      language: String(body.language).trim(),
      level: String(body.level || 'A1').trim(),
      plan: String(body.plan || 'Mensal').trim(),
      goal: String(body.goal || '').trim(),
      notes: String(body.notes || '').trim(),
      status: body.status === 'inativo' ? 'inativo' : 'ativo',
      avatarColor: body.avatarColor || randomColor(),
      createdAt: new Date().toISOString(),
    };
    db.students.unshift(student);
    writeDb(db);
    return sendJson(res, 201, student);
  }

  const studentMatch = pathname.match(/^\/api\/students\/([^/]+)$/);
  if (studentMatch) {
    const id = studentMatch[1];
    const idx = db.students.findIndex((s) => s.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Aluno não encontrado.' });

    if (method === 'PUT') {
      const body = await readBody(req);
      const updated = {
        ...db.students[idx],
        name: body.name !== undefined ? String(body.name).trim() : db.students[idx].name,
        email: body.email !== undefined ? String(body.email).trim() : db.students[idx].email,
        phone: body.phone !== undefined ? String(body.phone).trim() : db.students[idx].phone,
        language: body.language !== undefined ? String(body.language).trim() : db.students[idx].language,
        level: body.level !== undefined ? String(body.level).trim() : db.students[idx].level,
        plan: body.plan !== undefined ? String(body.plan).trim() : db.students[idx].plan,
        goal: body.goal !== undefined ? String(body.goal).trim() : db.students[idx].goal,
        notes: body.notes !== undefined ? String(body.notes).trim() : db.students[idx].notes,
        status: body.status === 'inativo' ? 'inativo' : 'ativo',
      };
      db.students[idx] = updated;
      writeDb(db);
      return sendJson(res, 200, updated);
    }

    if (method === 'DELETE') {
      const hasActiveLessons = db.lessons.some((l) => l.studentId === id && (l.status === 'agendada' || l.status === 'em_andamento'));
      if (hasActiveLessons) {
        return sendJson(res, 409, {
          error: 'Não é possível excluir este aluno pois há videoaulas agendadas para ele. Cancele as aulas primeiro.',
        });
      }
      db.students.splice(idx, 1);
      writeDb(db);
      return sendJson(res, 200, { deleted: true, id });
    }
  }

  // --- VIDEOAULAS ---
  if (pathname === '/api/lessons' && method === 'GET') {
    return sendJson(res, 200, db.lessons);
  }

  if (pathname === '/api/lessons' && method === 'POST') {
    const body = await readBody(req);
    if (!body.title || !body.teacherId || !body.studentId || !body.date || !body.time) {
      return sendJson(res, 400, { error: 'Preencha tema, professor, aluno, data e horário.' });
    }
    const teacher = db.teachers.find((t) => t.id === body.teacherId);
    const student = db.students.find((s) => s.id === body.studentId);
    if (!teacher || !student) {
      return sendJson(res, 400, { error: 'Professor ou aluno selecionado não existe.' });
    }

    const candidate = {
      teacherId: body.teacherId,
      studentId: body.studentId,
      date: String(body.date).trim(),
      time: String(body.time).trim(),
      duration: Number(body.duration) || 60,
      status: body.status || 'agendada',
    };
    const conflict = checkLessonConflict(db.lessons, candidate);
    if (conflict) {
      return sendJson(res, 409, { error: conflict.message });
    }

    const language = String(body.language || student.language || teacher.languages[0] || 'Inglês').trim();
    const roomCode = generateRoomCode(language);
    const platform = String(body.platform || 'Sala Integrada').trim();
    const meetingUrl =
      body.meetingUrl && String(body.meetingUrl).trim()
        ? String(body.meetingUrl).trim()
        : `https://meet.jit.si/SAlemanyReyes-${roomCode}`;

    const lesson = {
      id: uid('aula'),
      title: String(body.title).trim(),
      teacherId: body.teacherId,
      studentId: body.studentId,
      language,
      date: candidate.date,
      time: candidate.time,
      duration: candidate.duration,
      platform,
      roomCode,
      meetingUrl,
      status: candidate.status,
      notes: String(body.notes || '').trim(),
      vocabulary: Array.isArray(body.vocabulary) ? body.vocabulary : [],
      createdAt: new Date().toISOString(),
    };

    db.lessons.unshift(lesson);
    writeDb(db);
    return sendJson(res, 201, lesson);
  }

  const lessonMatch = pathname.match(/^\/api\/lessons\/([^/]+)$/);
  if (lessonMatch) {
    const id = lessonMatch[1];
    const idx = db.lessons.findIndex((l) => l.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Videoaula não encontrada.' });

    if (method === 'PUT') {
      const body = await readBody(req);
      const current = db.lessons[idx];
      const next = {
        ...current,
        title: body.title !== undefined ? String(body.title).trim() : current.title,
        teacherId: body.teacherId !== undefined ? body.teacherId : current.teacherId,
        studentId: body.studentId !== undefined ? body.studentId : current.studentId,
        language: body.language !== undefined ? String(body.language).trim() : current.language,
        date: body.date !== undefined ? String(body.date).trim() : current.date,
        time: body.time !== undefined ? String(body.time).trim() : current.time,
        duration: body.duration !== undefined ? Number(body.duration) : current.duration,
        platform: body.platform !== undefined ? String(body.platform).trim() : current.platform,
        meetingUrl: body.meetingUrl !== undefined ? String(body.meetingUrl).trim() : current.meetingUrl,
        status: body.status !== undefined ? String(body.status).trim() : current.status,
        notes: body.notes !== undefined ? String(body.notes).trim() : current.notes,
        vocabulary: Array.isArray(body.vocabulary) ? body.vocabulary : current.vocabulary,
      };

      const conflict = checkLessonConflict(db.lessons, next, id);
      if (conflict) {
        return sendJson(res, 409, { error: conflict.message });
      }

      db.lessons[idx] = next;
      writeDb(db);
      return sendJson(res, 200, next);
    }

    if (method === 'DELETE') {
      db.lessons.splice(idx, 1);
      writeDb(db);
      return sendJson(res, 200, { deleted: true, id });
    }
  }

  // --- ADMINISTRADORES ---
  if (pathname === '/api/admins' && method === 'GET') {
    return sendJson(res, 200, db.admins || []);
  }

  if (pathname === '/api/admins' && method === 'POST') {
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    if (!email || !email.includes('@')) {
      return sendJson(res, 400, { error: 'Informe um e-mail válido para o administrador.' });
    }
    if ((db.admins || []).some((a) => a.email.toLowerCase() === email)) {
      return sendJson(res, 409, { error: 'Este e-mail já está cadastrado como administrador.' });
    }
    const admin = {
      id: uid('adm'),
      name: name || email.split('@')[0],
      email,
      role: String(body.role || 'Administrador').trim(),
      status: body.status === 'inativo' ? 'inativo' : 'ativo',
      avatarColor: body.avatarColor || randomColor(),
      createdAt: new Date().toISOString(),
    };
    db.admins = db.admins || [];
    db.admins.push(admin);
    writeDb(db);
    return sendJson(res, 201, admin);
  }

  const adminMatch = pathname.match(/^\/api\/admins\/([^/]+)$/);
  if (adminMatch) {
    const id = adminMatch[1];
    db.admins = db.admins || [];
    const idx = db.admins.findIndex((a) => a.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Administrador não encontrado.' });

    if (method === 'PUT') {
      const body = await readBody(req);
      const updated = {
        ...db.admins[idx],
        name: body.name !== undefined ? String(body.name).trim() : db.admins[idx].name,
        email: body.email !== undefined ? String(body.email).trim().toLowerCase() : db.admins[idx].email,
        role: body.role !== undefined ? String(body.role).trim() : db.admins[idx].role,
        status: body.status === 'inativo' ? 'inativo' : 'ativo',
      };
      db.admins[idx] = updated;
      writeDb(db);
      return sendJson(res, 200, updated);
    }

    if (method === 'DELETE') {
      if (db.admins[idx].role === 'Proprietário') {
        return sendJson(res, 403, { error: 'Não é possível remover o Administrador Proprietário da conta.' });
      }
      db.admins.splice(idx, 1);
      writeDb(db);
      return sendJson(res, 200, { deleted: true, id });
    }
  }

  // --- PLANOS & CONFIGURAÇÕES DE CHECKOUT ---
  if (pathname === '/api/public/checkout-catalog' && method === 'GET') {
    return sendJson(res, 200, {
      plans: (db.plans || []).filter((p) => p.active !== false),
      previewLessons: (db.previewLessons || []).filter((v) => v.active !== false),
      checkoutSettings: db.checkoutSettings || {},
    });
  }

  if (pathname === '/api/plans' && method === 'GET') {
    return sendJson(res, 200, db.plans || []);
  }

  if (pathname === '/api/plans' && method === 'POST') {
    const body = await readBody(req);
    if (!body.name || !(Number(body.price) > 0)) {
      return sendJson(res, 400, { error: 'Informe o nome e um valor válido para o plano.' });
    }
    const plan = {
      id: uid('plano'),
      name: String(body.name).trim(),
      price: Number(body.price),
      billingCycle: String(body.billingCycle || 'Mensal').trim(),
      sessionsCount: Math.max(1, Number(body.sessionsCount) || 4),
      sessionDuration: Math.max(15, Number(body.sessionDuration) || 60),
      description: String(body.description || '').trim(),
      features: Array.isArray(body.features) ? body.features.map((f) => String(f).trim()).filter(Boolean) : [],
      checkoutUrl: String(body.checkoutUrl || '').trim(),
      featured: Boolean(body.featured),
      active: body.active !== false,
      createdAt: new Date().toISOString(),
    };
    db.plans = db.plans || [];
    db.plans.push(plan);
    writeDb(db);
    return sendJson(res, 201, plan);
  }

  const planMatch = pathname.match(/^\/api\/plans\/([^/]+)$/);
  if (planMatch) {
    const id = planMatch[1];
    db.plans = db.plans || [];
    const idx = db.plans.findIndex((p) => p.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Plano não encontrado.' });

    if (method === 'PUT') {
      const body = await readBody(req);
      const updated = {
        ...db.plans[idx],
        name: body.name !== undefined ? String(body.name).trim() : db.plans[idx].name,
        price: body.price !== undefined ? Number(body.price) : db.plans[idx].price,
        billingCycle: body.billingCycle !== undefined ? String(body.billingCycle).trim() : db.plans[idx].billingCycle,
        sessionsCount: body.sessionsCount !== undefined ? Number(body.sessionsCount) : db.plans[idx].sessionsCount,
        sessionDuration: body.sessionDuration !== undefined ? Number(body.sessionDuration) : db.plans[idx].sessionDuration,
        description: body.description !== undefined ? String(body.description).trim() : db.plans[idx].description,
        features: Array.isArray(body.features) ? body.features.map((f) => String(f).trim()).filter(Boolean) : db.plans[idx].features,
        checkoutUrl: body.checkoutUrl !== undefined ? String(body.checkoutUrl).trim() : db.plans[idx].checkoutUrl,
        featured: body.featured !== undefined ? Boolean(body.featured) : db.plans[idx].featured,
        active: body.active !== undefined ? Boolean(body.active) : db.plans[idx].active,
      };
      db.plans[idx] = updated;
      writeDb(db);
      return sendJson(res, 200, updated);
    }

    if (method === 'DELETE') {
      db.plans.splice(idx, 1);
      writeDb(db);
      return sendJson(res, 200, { deleted: true, id });
    }
  }

  if (pathname === '/api/settings/checkout' && method === 'PUT') {
    const body = await readBody(req);
    db.checkoutSettings = {
      pixKey: String(body.pixKey || '').trim(),
      pixMerchantName: String(body.pixMerchantName || 'SAlemanyReyes').trim(),
      pixMerchantCity: String(body.pixMerchantCity || 'Rio de Janeiro').trim(),
      whatsapp: String(body.whatsapp || '').trim(),
      cnpj: String(body.cnpj || '').trim(),
      legalName: String(body.legalName || 'SAlemanyReyes — Ensino de Idiomas Online').trim(),
      supportEmail: String(body.supportEmail || '').trim().toLowerCase(),
      paymentInstructions: String(body.paymentInstructions || '').trim(),
      updatedAt: new Date().toISOString(),
    };
    writeDb(db);
    return sendJson(res, 200, db.checkoutSettings);
  }

  // --- MATRÍCULAS ONLINE (ENROLLMENTS) ---
  if (pathname === '/api/enrollments' && method === 'GET') {
    return sendJson(res, 200, db.enrollments || []);
  }

  if (pathname === '/api/enrollments' && method === 'POST') {
    const body = await readBody(req);
    if (!body.name || !body.email || !body.phone || !body.language || !body.planId) {
      return sendJson(res, 400, { error: 'Preencha nome, e-mail, WhatsApp, idioma e plano.' });
    }
    db.enrollments = db.enrollments || [];
    const normalizedEmail = String(body.email).trim().toLowerCase();
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const duplicate = db.enrollments.find(
      (e) =>
        String(e.email || '').trim().toLowerCase() === normalizedEmail &&
        String(e.planId) === String(body.planId) &&
        e.approvalStatus !== 'recusada' &&
        String(e.createdAt || '').startsWith(todayPrefix)
    );
    if (duplicate) {
      return sendJson(res, 409, {
        error: `Pagamento duplicado bloqueado: já existe uma matrícula registrada hoje para este e-mail e plano (Protocolo ${duplicate.protocol}).`,
        existingProtocol: duplicate.protocol,
      });
    }
    const plan = (db.plans || []).find((p) => p.id === body.planId);
    const protocol = body.protocol || `MAT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const enrollment = {
      id: uid('mat'),
      protocol,
      name: String(body.name).trim(),
      email: normalizedEmail,
      phone: String(body.phone).trim(),
      language: String(body.language).trim(),
      level: String(body.level || 'A1').trim(),
      preferredSchedule: String(body.preferredSchedule || 'A combinar').trim(),
      goal: String(body.goal || '').trim(),
      planId: plan ? plan.id : String(body.planId),
      planName: plan ? plan.name : String(body.planName || 'Plano Mensal'),
      planPrice: plan ? Number(plan.price) : Number(body.planPrice || 100),
      sessionsCount: plan ? Number(plan.sessionsCount) : Number(body.sessionsCount || 4),
      sessionDuration: plan ? Number(plan.sessionDuration) : Number(body.sessionDuration || 60),
      paymentMethod: String(body.paymentMethod || 'a_definir'),
      paymentStatus: 'aguardando_pagamento',
      approvalStatus: 'pendente',
      studentId: '',
      createdAt: new Date().toISOString(),
    };
    db.enrollments = db.enrollments || [];
    db.enrollments.unshift(enrollment);
    writeDb(db);
    return sendJson(res, 201, enrollment);
  }

  const enrollMatch = pathname.match(/^\/api\/enrollments\/([^/]+)$/);
  if (enrollMatch) {
    const id = enrollMatch[1];
    db.enrollments = db.enrollments || [];
    const idx = db.enrollments.findIndex((e) => e.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Matrícula não encontrada.' });

    if (method === 'PUT') {
      const body = await readBody(req);
      const updated = {
        ...db.enrollments[idx],
        paymentStatus: body.paymentStatus !== undefined ? String(body.paymentStatus) : db.enrollments[idx].paymentStatus,
        approvalStatus: body.approvalStatus !== undefined ? String(body.approvalStatus) : db.enrollments[idx].approvalStatus,
        studentId: body.studentId !== undefined ? String(body.studentId) : db.enrollments[idx].studentId,
      };
      db.enrollments[idx] = updated;
      writeDb(db);
      return sendJson(res, 200, updated);
    }

    if (method === 'DELETE') {
      db.enrollments.splice(idx, 1);
      writeDb(db);
      return sendJson(res, 200, { deleted: true, id });
    }
  }

  // --- AGENDA PÚBLICA ANÔNIMA & SUGESTÕES DOS ALUNOS ---
  if (pathname === '/api/public/schedule-context' && method === 'GET') {
    const teachers = (db.teachers || [])
      .filter((t) => t.status !== 'inativo')
      .map((t) => ({
        id: t.id,
        name: t.name,
        languages: t.languages,
        specialty: t.specialty,
        availability: t.availability,
        hoursRange: t.hoursRange,
        avatarColor: t.avatarColor,
        active: true,
      }));
    const busySlots = (db.lessons || [])
      .filter((l) => l.status !== 'cancelada')
      .map((l) => ({ id: l.id, teacherId: l.teacherId, date: l.date, time: l.time, duration: l.duration }));
    return sendJson(res, 200, { teachers, busySlots, checkoutSettings: db.checkoutSettings || {} });
  }

  if (pathname === '/api/schedule-requests' && method === 'POST') {
    const body = await readBody(req);
    if (!body.studentName || !body.studentEmail || !Array.isArray(body.slots) || body.slots.length === 0) {
      return sendJson(res, 400, { error: 'Informe nome, e-mail e ao menos um horário sugerido.' });
    }
    const protocol = `AGD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const item = {
      id: uid('agd'),
      protocol,
      studentName: String(body.studentName).trim(),
      studentEmail: String(body.studentEmail).trim().toLowerCase(),
      studentPhone: String(body.studentPhone || '').trim(),
      language: String(body.language || 'Inglês').trim(),
      level: String(body.level || 'A1').trim(),
      teacherId: String(body.teacherId || body.slots[0]?.teacherId || ''),
      teacherName: String(body.teacherName || body.slots[0]?.teacherName || ''),
      topic: String(body.topic || '').trim(),
      slots: body.slots.slice(0, 10),
      notes: String(body.notes || '').trim(),
      status: 'pendente',
      lessonIds: [],
      createdAt: new Date().toISOString(),
    };
    db.scheduleRequests = db.scheduleRequests || [];
    db.scheduleRequests.unshift(item);
    writeDb(db);
    return sendJson(res, 201, item);
  }

  const reqMatch = pathname.match(/^\/api\/schedule-requests\/([^/]+)$/);
  if (reqMatch) {
    const id = reqMatch[1];
    db.scheduleRequests = db.scheduleRequests || [];
    const idx = db.scheduleRequests.findIndex((r) => r.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Sugestão não encontrada.' });

    if (method === 'PUT') {
      const body = await readBody(req);
      db.scheduleRequests[idx] = {
        ...db.scheduleRequests[idx],
        status: body.status !== undefined ? String(body.status) : db.scheduleRequests[idx].status,
        lessonIds: Array.isArray(body.lessonIds) ? body.lessonIds : db.scheduleRequests[idx].lessonIds,
      };
      writeDb(db);
      return sendJson(res, 200, db.scheduleRequests[idx]);
    }

    if (method === 'DELETE') {
      db.scheduleRequests.splice(idx, 1);
      writeDb(db);
      return sendJson(res, 200, { deleted: true, id });
    }
  }

  // --- PRÉVIAS DE AULAS GRAVADAS ---
  if (pathname === '/api/preview-lessons' && method === 'POST') {
    const body = await readBody(req);
    if (!body.title || !body.videoUrl) {
      return sendJson(res, 400, { error: 'Informe o título e o link HTTPS da gravação.' });
    }
    const item = {
      id: uid('prev'),
      title: String(body.title).trim(),
      language: String(body.language || 'Inglês').trim(),
      level: String(body.level || 'Todos').trim(),
      teacherName: String(body.teacherName || 'Prof. Samuel Alemany Reyes').trim(),
      videoUrl: String(body.videoUrl).trim(),
      description: String(body.description || '').trim(),
      recordedDate: String(body.recordedDate || '').trim(),
      previewLimitSeconds: Math.max(15, Math.min(600, Math.round(Number(body.previewLimitSeconds) || 120))),
      active: body.active !== false,
      createdAt: new Date().toISOString(),
    };
    db.previewLessons = db.previewLessons || [];
    db.previewLessons.unshift(item);
    writeDb(db);
    return sendJson(res, 201, item);
  }

  const prevMatch = pathname.match(/^\/api\/preview-lessons\/([^/]+)$/);
  if (prevMatch) {
    const id = prevMatch[1];
    db.previewLessons = db.previewLessons || [];
    const idx = db.previewLessons.findIndex((v) => v.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Prévia não encontrada.' });
    if (method === 'PUT') {
      const body = await readBody(req);
      db.previewLessons[idx] = { ...db.previewLessons[idx], ...body };
      writeDb(db);
      return sendJson(res, 200, db.previewLessons[idx]);
    }
    if (method === 'DELETE') {
      db.previewLessons.splice(idx, 1);
      writeDb(db);
      return sendJson(res, 200, { deleted: true, id });
    }
  }

  // --- LOG DE ACESSO IMUTÁVEL (APPEND-ONLY) ---
  if (pathname === '/api/access-logs' && method === 'GET') {
    return sendJson(res, 200, db.accessLogs || []);
  }

  if (pathname === '/api/access-logs' && method === 'POST') {
    const body = await readBody(req);
    const entry = {
      id: uid('log'),
      eventType: String(body.eventType || 'LOGIN_ADMIN'),
      actorEmail: String(body.actorEmail || 'renato.n2.trt@gmail.com').trim().toLowerCase(),
      actorName: String(body.actorName || 'Administrador Local').trim().slice(0, 120),
      summary: String(body.summary || 'Evento de acesso').trim().slice(0, 300),
      details: String(body.details || '').trim().slice(0, 600),
      userAgent: String(body.userAgent || req.headers['user-agent'] || '').slice(0, 260),
      createdAt: new Date().toISOString(),
    };
    db.accessLogs = db.accessLogs || [];
    db.accessLogs.unshift(entry);
    writeDb(db);
    return sendJson(res, 201, entry);
  }

  return sendJson(res, 404, { error: 'Rota da API não encontrada.' });
}

function serveStatic(req, res, pathname) {
  let reqPath = pathname === '/' ? '/index.html' : pathname;
  if (reqPath === '/matricula' || reqPath === '/matricula/' || reqPath === '/aluno' || reqPath === '/aluno/' || reqPath === '/admin' || reqPath === '/admin/') {
    reqPath = '/index.html';
  }
  reqPath = decodeURIComponent(reqPath);
  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Acesso negado');
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      return res.end('Erro interno ao carregar arquivo');
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  try {
    if (pathname.startsWith('/api/')) {
      return await handleApi(req, res, pathname);
    }
    return serveStatic(req, res, pathname);
  } catch (err) {
    console.error('Erro no servidor:', err);
    return sendJson(res, 500, { error: err.message || 'Erro interno no servidor.' });
  }
});

ensureDb();

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n  SAlemanyReyes - Plataforma de Curso de Idiomas`);
  console.log(`  Servidor rodando em: http://localhost:${PORT}\n`);
});
