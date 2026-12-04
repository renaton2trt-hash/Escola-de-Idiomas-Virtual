/**
 * Integração Firebase (Auth com Google + Cloud Firestore em tempo real)
 * Projeto: SAlemanyReyes (salemanyreyes-idiomas)
 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';

const FIREBASE_CONFIG = {
  projectId: 'salemanyreyes-idiomas',
  appId: '1:914360392426:web:a28f8aa7e7bdebae739593',
  storageBucket: 'salemanyreyes-idiomas.firebasestorage.app',
  apiKey: 'AIzaSyA-IOrYgKJpxNFvqgT3khf8oPbWFL-d6yA',
  authDomain: 'salemanyreyes-idiomas.firebaseapp.com',
  messagingSenderId: '914360392426',
};

const AVATAR_COLORS = [
  '#4f46e5', '#0d9488', '#e11d48', '#d97706',
  '#7c3aed', '#2563eb', '#059669', '#db2777', '#0284c7',
];

function randomColor() {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

function uid(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function formatDateOffset(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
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

function timeToMinutes(t) {
  const [h, m] = String(t || '00:00').split(':').map(Number);
  return h * 60 + (m || 0);
}

function shouldUseFirebase() {
  const host = window.location.hostname;
  const params = new URLSearchParams(window.location.search);
  if (params.get('local') === '1') return false;
  if (params.get('cloud') === '1') return true;
  return (
    host.endsWith('.web.app') ||
    host.endsWith('.firebaseapp.com') ||
    (host !== 'localhost' && host !== '127.0.0.1' && window.location.protocol !== 'file:')
  );
}

function createInitialSeed() {
  const now = new Date().toISOString();
  return {
    admins: [
      {
        id: 'renato.n2.trt@gmail.com',
        name: 'Renato',
        email: 'renato.n2.trt@gmail.com',
        role: 'Proprietário',
        status: 'ativo',
        avatarColor: '#4f46e5',
        createdAt: now,
      },
      {
        id: 'alemanyjrsamuel@gmail.com',
        name: 'Samuel Alemany Reyes',
        email: 'alemanyjrsamuel@gmail.com',
        role: 'Administrador',
        status: 'ativo',
        avatarColor: '#0d9488',
        createdAt: now,
      },
    ],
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
        createdAt: now,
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
        bio: 'Nativo franco-brasileiro, especialista em fonética, cultura francófona e exames oficiais.',
        status: 'ativo',
        avatarColor: '#0d9488',
        createdAt: now,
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
        bio: 'Professora argentina apaixonada por ensino comunicativo, dinâmico e contextualizado.',
        status: 'ativo',
        avatarColor: '#e11d48',
        createdAt: now,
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
        goal: 'Entrevistas para vagas internacionais em tecnologia',
        notes: 'Boa compreensão de leitura, quer destravar a fala em reuniões.',
        status: 'ativo',
        avatarColor: '#2563eb',
        createdAt: now,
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
        createdAt: now,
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
        createdAt: now,
      },
    ],
    lessons: [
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
        ],
        createdAt: now,
      },
      {
        id: 'aula_2',
        title: 'Conversação: Vida Universitária na França',
        teacherId: 'prof_2',
        studentId: 'alu_2',
        language: 'Francês',
        date: formatDateOffset(1),
        time: '17:00',
        duration: 60,
        platform: 'Sala Integrada',
        roomCode: 'SR-FRA-7392',
        meetingUrl: 'https://meet.jit.si/SAlemanyReyes-SR-FRA-7392',
        status: 'agendada',
        notes: 'Revisão do passé composé vs imparfait com diálogos práticos.',
        vocabulary: ['S’inscrire à l’université — Matricular-se na universidade'],
        createdAt: now,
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
        createdAt: now,
      },
    ],
    checkoutSettings: {
      pixKey: '',
      pixMerchantName: 'SAlemanyReyes',
      pixMerchantCity: 'Rio de Janeiro',
      whatsapp: '',
      cnpj: '66.454.598/0001-05',
      legalName: 'SAlemanyReyes — Ensino de Idiomas Online',
      supportEmail: 'alemanyjrsamuel@gmail.com',
      paymentInstructions: 'Após realizar o pagamento seguro, envie o comprovante para confirmarmos sua matrícula e liberarmos o agendamento da sua primeira aula.',
      updatedAt: now,
    },
  };
}

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

let cache = {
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
};
let unsubscribers = [];
let onRealtimeUpdate = null;

function stopListeners() {
  unsubscribers.forEach((fn) => {
    try { fn(); } catch {}
  });
  unsubscribers = [];
}

function checkConflict(candidate, ignoreId = null) {
  if (candidate.status === 'cancelada') return null;
  const startA = timeToMinutes(candidate.time);
  const endA = startA + Number(candidate.duration || 60);
  for (const l of cache.lessons) {
    if (l.id === ignoreId || l.status === 'cancelada' || l.date !== candidate.date) continue;
    const startB = timeToMinutes(l.time);
    const endB = startB + Number(l.duration || 60);
    if (startA < endB && startB < endA) {
      if (l.teacherId === candidate.teacherId) {
        return `Conflito de horário: o professor já possui a aula "${l.title}" neste intervalo (${l.time}).`;
      }
      if (l.studentId === candidate.studentId) {
        return `Conflito de horário: o aluno já possui a aula "${l.title}" neste intervalo (${l.time}).`;
      }
    }
  }
  return null;
}

async function seedIfEmpty() {
  const seed = createInitialSeed();
  const [adminsSnap, plansSnap, settingsSnap] = await Promise.all([
    getDocs(collection(db, 'admins')),
    getDocs(collection(db, 'plans')),
    getDoc(doc(db, 'settings', 'checkout')),
  ]);

  if (adminsSnap.empty) {
    const batch = writeBatch(db);
    for (const a of seed.admins) {
      const { id, ...data } = a;
      batch.set(doc(db, 'admins', id), data);
    }
    for (const t of seed.teachers) {
      const { id, ...data } = t;
      batch.set(doc(db, 'teachers', id), data);
    }
    for (const s of seed.students) {
      const { id, ...data } = s;
      batch.set(doc(db, 'students', id), data);
    }
    for (const l of seed.lessons) {
      const { id, ...data } = l;
      batch.set(doc(db, 'lessons', id), data);
    }
    try {
      await batch.commit();
    } catch (err) {
      console.error('[SAlemanyReyes] Falha ao semear coleções iniciais:', err);
    }
  }

  if (plansSnap.empty) {
    for (const p of seed.plans) {
      const { id, ...data } = p;
      try {
        await setDoc(doc(db, 'plans', id), data);
      } catch (err) {
        console.error('[SAlemanyReyes] Falha ao semear plano inicial:', id, err);
      }
    }
  }

  if (!settingsSnap.exists()) {
    try {
      await setDoc(doc(db, 'settings', 'checkout'), seed.checkoutSettings);
    } catch (err) {
      console.error('[SAlemanyReyes] Falha ao semear settings/checkout:', err);
    }
  }
}

function startRealtimeListeners(callback) {
  stopListeners();
  onRealtimeUpdate = callback;

  const bindCol = (name) => {
    const unsub = onSnapshot(collection(db, name), (snap) => {
      cache[name] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (onRealtimeUpdate) onRealtimeUpdate({ ...cache });
    });
    unsubscribers.push(unsub);
  };

  bindCol('admins');
  bindCol('teachers');
  bindCol('students');
  bindCol('lessons');
  bindCol('plans');
  bindCol('enrollments');

  const unsubLogs = onSnapshot(collection(db, 'access_logs'), (snap) => {
    cache.accessLogs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (onRealtimeUpdate) onRealtimeUpdate({ ...cache });
  });
  unsubscribers.push(unsubLogs);

  const unsubReq = onSnapshot(collection(db, 'schedule_requests'), (snap) => {
    cache.scheduleRequests = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (onRealtimeUpdate) onRealtimeUpdate({ ...cache });
  });
  unsubscribers.push(unsubReq);

  const unsubPrev = onSnapshot(collection(db, 'preview_lessons'), (snap) => {
    cache.previewLessons = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (onRealtimeUpdate) onRealtimeUpdate({ ...cache });
  });
  unsubscribers.push(unsubPrev);

  const unsubSettings = onSnapshot(doc(db, 'settings', 'checkout'), (snap) => {
    if (snap.exists()) {
      cache.checkoutSettings = snap.data();
      if (onRealtimeUpdate) onRealtimeUpdate({ ...cache });
    }
  });
  unsubscribers.push(unsubSettings);

  const unsubAuto = onSnapshot(
    doc(db, 'settings', 'automation'),
    (snap) => {
      if (snap.exists()) {
        cache.automationSettings = { ...cache.automationSettings, ...snap.data() };
        if (onRealtimeUpdate) onRealtimeUpdate({ ...cache });
      }
    },
    () => {}
  );
  unsubscribers.push(unsubAuto);
}

async function syncPublicTeacherDoc(id, teacher) {
  try {
    await setDoc(doc(db, 'public_teachers', id), {
      name: String(teacher.name || '').trim(),
      languages: Array.isArray(teacher.languages) && teacher.languages.length ? teacher.languages : ['Inglês'],
      specialty: String(teacher.specialty || '').trim(),
      availability: Array.isArray(teacher.availability) ? teacher.availability : ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'],
      hoursRange: String(teacher.hoursRange || '08:00 - 18:00').trim(),
      avatarColor: String(teacher.avatarColor || '#4f46e5'),
      active: teacher.status !== 'inativo',
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('[SAlemanyReyes] Aviso sync public_teachers:', err);
  }
}

async function syncBusySlotDoc(id, lesson) {
  try {
    if (!lesson || lesson.status === 'cancelada') {
      await deleteDoc(doc(db, 'busy_slots', id));
      return;
    }
    await setDoc(doc(db, 'busy_slots', id), {
      teacherId: String(lesson.teacherId || ''),
      date: String(lesson.date || ''),
      time: String(lesson.time || ''),
      duration: Math.max(15, Math.min(360, Math.round(Number(lesson.duration) || 60))),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('[SAlemanyReyes] Aviso sync busy_slots:', err);
  }
}

async function ensurePublicScheduleSynced(teachers, lessons) {
  try {
    const [ptSnap, bsSnap] = await Promise.all([
      getDocs(collection(db, 'public_teachers')),
      getDocs(collection(db, 'busy_slots')),
    ]);
    if (ptSnap.size !== teachers.length) {
      await Promise.all(teachers.map((t) => syncPublicTeacherDoc(t.id, t)));
    }
    const activeLessons = lessons.filter((l) => l.status !== 'cancelada');
    if (bsSnap.size !== activeLessons.length) {
      await Promise.all(activeLessons.map((l) => syncBusySlotDoc(l.id, l)));
    }
  } catch (err) {
    console.warn('[SAlemanyReyes] Aviso sync inicial de disponibilidade:', err);
  }
}

async function fetchAllCollections() {
  // Garante token JWT atualizado antes das consultas autenticadas
  if (auth.currentUser) {
    try {
      await auth.currentUser.getIdToken(true);
    } catch (e) {
      console.warn('[SAlemanyReyes] Aviso ao atualizar token:', e);
    }
  }
  await seedIfEmpty();
  const [aSnap, tSnap, sSnap, lSnap, pSnap, eSnap, reqSnap, prevSnap, logSnap, cSnap, autoSnap] = await Promise.all([
    getDocs(collection(db, 'admins')),
    getDocs(collection(db, 'teachers')),
    getDocs(collection(db, 'students')),
    getDocs(collection(db, 'lessons')),
    getDocs(collection(db, 'plans')),
    getDocs(collection(db, 'enrollments')),
    getDocs(collection(db, 'schedule_requests')),
    getDocs(collection(db, 'preview_lessons')),
    getDocs(collection(db, 'access_logs')),
    getDoc(doc(db, 'settings', 'checkout')),
    getDoc(doc(db, 'settings', 'automation')).catch(() => null),
  ]);
  const seed = createInitialSeed();
  cache = {
    admins: aSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    teachers: tSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    students: sSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    lessons: lSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    plans: pSnap.empty ? seed.plans : pSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    enrollments: eSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    scheduleRequests: reqSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    previewLessons: prevSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    accessLogs: logSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    checkoutSettings: cSnap.exists() ? cSnap.data() : seed.checkoutSettings,
    automationSettings:
      autoSnap && autoSnap.exists()
        ? {
            enabled: false,
            webhookUrl: '',
            secret: '',
            sendEmail: true,
            sendWhatsapp: false,
            ccSchoolEmail: true,
            fileFormat: 'pdf_and_jpeg',
            ...autoSnap.data(),
          }
        : {
            enabled: false,
            webhookUrl: '',
            secret: '',
            sendEmail: true,
            sendWhatsapp: false,
            ccSchoolEmail: true,
            fileFormat: 'pdf_and_jpeg',
          },
  };
  ensurePublicScheduleSynced(cache.teachers, cache.lessons);
  return { ...cache };
}

const cloudAPI = {
  isEnabled: shouldUseFirebase,
  getMode: () => 'firebase',
  onAuthChange: (cb) => onAuthStateChanged(auth, cb),
  signInWithGoogle: () => signInWithPopup(auth, provider),
  signOutUser: async () => {
    try {
      await cloudAPI.recordAccessLog({
        eventType: 'LOGOUT_ADMIN',
        summary: 'Administrador encerrou a sessão',
        details: 'Saída manual pelo painel SAlemanyReyes',
      });
    } catch {}
    stopListeners();
    await signOut(auth);
  },
  async recordAccessLog({ eventType, summary, details = '' }) {
    const user = auth.currentUser;
    if (!user || !user.email) return null;
    const id = uid('log');
    const docData = {
      eventType: String(eventType || 'LOGIN_ADMIN'),
      actorEmail: String(user.email).trim().toLowerCase(),
      actorName: String(user.displayName || user.email.split('@')[0]).trim().slice(0, 120),
      summary: String(summary || 'Evento de acesso').trim().slice(0, 300),
      details: String(details || '').trim().slice(0, 600),
      userAgent: String(navigator.userAgent || '').slice(0, 260),
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'access_logs', id), docData);
      return { id, ...docData };
    } catch (err) {
      console.warn('[SAlemanyReyes] Não foi possível gravar access_log:', err);
      return null;
    }
  },
  loadState: async () => {
    const data = await fetchAllCollections();
    return { mode: 'firebase', data };
  },
  subscribeRealtime: startRealtimeListeners,
  stopRealtime: stopListeners,

  async createTeacher(payload) {
    const id = uid('prof');
    const docData = {
      name: String(payload.name || '').trim(),
      email: String(payload.email || '').trim(),
      phone: String(payload.phone || '').trim(),
      languages: Array.isArray(payload.languages) ? payload.languages.map((l) => String(l).trim()).filter(Boolean) : ['Inglês'],
      specialty: String(payload.specialty || 'Conversação & Gramática').trim(),
      hourlyRate: Number(payload.hourlyRate) || 100,
      availability: Array.isArray(payload.availability) ? payload.availability : ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'],
      hoursRange: String(payload.hoursRange || '08:00 - 18:00').trim(),
      bio: String(payload.bio || '').trim(),
      status: payload.status === 'inativo' ? 'inativo' : 'ativo',
      avatarColor: payload.avatarColor || randomColor(),
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'teachers', id), docData);
    await syncPublicTeacherDoc(id, docData);
    return { id, ...docData };
  },

  async updateTeacher(id, payload) {
    const existing = cache.teachers.find((t) => t.id === id) || {};
    const docData = {
      name: String(payload.name ?? existing.name ?? '').trim(),
      email: String(payload.email ?? existing.email ?? '').trim(),
      phone: String(payload.phone ?? existing.phone ?? '').trim(),
      languages: Array.isArray(payload.languages) ? payload.languages : (existing.languages || ['Inglês']),
      specialty: String(payload.specialty ?? existing.specialty ?? '').trim(),
      hourlyRate: Number(payload.hourlyRate ?? existing.hourlyRate ?? 100),
      availability: Array.isArray(payload.availability) ? payload.availability : (existing.availability || []),
      hoursRange: String(payload.hoursRange ?? existing.hoursRange ?? '08:00 - 18:00').trim(),
      bio: String(payload.bio ?? existing.bio ?? '').trim(),
      status: (payload.status ?? existing.status) === 'inativo' ? 'inativo' : 'ativo',
      avatarColor: existing.avatarColor || randomColor(),
      createdAt: existing.createdAt || new Date().toISOString(),
    };
    await setDoc(doc(db, 'teachers', id), docData);
    await syncPublicTeacherDoc(id, docData);
    return { id, ...docData };
  },

  async deleteTeacher(id) {
    const hasActive = cache.lessons.some((l) => l.teacherId === id && (l.status === 'agendada' || l.status === 'em_andamento'));
    if (hasActive) {
      throw new Error('Não é possível excluir este professor pois há videoaulas agendadas para ele.');
    }
    await deleteDoc(doc(db, 'teachers', id));
    try { await deleteDoc(doc(db, 'public_teachers', id)); } catch {}
    return { deleted: true, id };
  },

  async createStudent(payload) {
    const id = uid('alu');
    const docData = {
      name: String(payload.name || '').trim(),
      email: String(payload.email || '').trim(),
      phone: String(payload.phone || '').trim(),
      language: String(payload.language || 'Inglês').trim(),
      level: String(payload.level || 'A1').trim(),
      plan: String(payload.plan || 'Mensal').trim(),
      goal: String(payload.goal || '').trim(),
      notes: String(payload.notes || '').trim(),
      status: payload.status === 'inativo' ? 'inativo' : 'ativo',
      avatarColor: payload.avatarColor || randomColor(),
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'students', id), docData);
    return { id, ...docData };
  },

  async updateStudent(id, payload) {
    const existing = cache.students.find((s) => s.id === id) || {};
    const docData = {
      name: String(payload.name ?? existing.name ?? '').trim(),
      email: String(payload.email ?? existing.email ?? '').trim(),
      phone: String(payload.phone ?? existing.phone ?? '').trim(),
      language: String(payload.language ?? existing.language ?? 'Inglês').trim(),
      level: String(payload.level ?? existing.level ?? 'A1').trim(),
      plan: String(payload.plan ?? existing.plan ?? 'Mensal').trim(),
      goal: String(payload.goal ?? existing.goal ?? '').trim(),
      notes: String(payload.notes ?? existing.notes ?? '').trim(),
      status: (payload.status ?? existing.status) === 'inativo' ? 'inativo' : 'ativo',
      avatarColor: existing.avatarColor || randomColor(),
      createdAt: existing.createdAt || new Date().toISOString(),
    };
    await setDoc(doc(db, 'students', id), docData);
    return { id, ...docData };
  },

  async deleteStudent(id) {
    const hasActive = cache.lessons.some((l) => l.studentId === id && (l.status === 'agendada' || l.status === 'em_andamento'));
    if (hasActive) {
      throw new Error('Não é possível excluir este aluno pois há videoaulas agendadas para ele.');
    }
    await deleteDoc(doc(db, 'students', id));
    return { deleted: true, id };
  },

  async createLesson(payload) {
    const candidate = {
      teacherId: String(payload.teacherId || ''),
      studentId: String(payload.studentId || ''),
      date: String(payload.date || '').trim(),
      time: String(payload.time || '').trim(),
      duration: Math.round(Number(payload.duration) || 60),
      status: String(payload.status || 'agendada'),
    };
    const conflict = checkConflict(candidate);
    if (conflict) throw new Error(conflict);

    const id = uid('aula');
    const language = String(payload.language || 'Inglês').trim();
    const roomCode = generateRoomCode(language);
    const meetingUrl =
      payload.meetingUrl && String(payload.meetingUrl).trim()
        ? String(payload.meetingUrl).trim()
        : `https://meet.jit.si/SAlemanyReyes-${roomCode}`;

    const docData = {
      title: String(payload.title || '').trim(),
      teacherId: candidate.teacherId,
      studentId: candidate.studentId,
      language,
      date: candidate.date,
      time: candidate.time,
      duration: candidate.duration,
      platform: String(payload.platform || 'Sala Integrada').trim(),
      roomCode,
      meetingUrl,
      status: candidate.status,
      notes: String(payload.notes || '').trim(),
      vocabulary: Array.isArray(payload.vocabulary) ? payload.vocabulary : [],
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'lessons', id), docData);
    await syncBusySlotDoc(id, docData);
    return { id, ...docData };
  },

  async updateLesson(id, payload) {
    const existing = cache.lessons.find((l) => l.id === id) || {};
    const docData = {
      title: String(payload.title ?? existing.title ?? '').trim(),
      teacherId: String(payload.teacherId ?? existing.teacherId ?? ''),
      studentId: String(payload.studentId ?? existing.studentId ?? ''),
      language: String(payload.language ?? existing.language ?? 'Inglês').trim(),
      date: String(payload.date ?? existing.date ?? '').trim(),
      time: String(payload.time ?? existing.time ?? '').trim(),
      duration: Math.round(Number(payload.duration ?? existing.duration ?? 60)),
      platform: String(payload.platform ?? existing.platform ?? 'Sala Integrada').trim(),
      roomCode: String(existing.roomCode || generateRoomCode(payload.language || existing.language)),
      meetingUrl: String(payload.meetingUrl ?? existing.meetingUrl ?? '').trim(),
      status: String(payload.status ?? existing.status ?? 'agendada').trim(),
      notes: String(payload.notes ?? existing.notes ?? '').trim(),
      vocabulary: Array.isArray(payload.vocabulary) ? payload.vocabulary : (existing.vocabulary || []),
      createdAt: existing.createdAt || new Date().toISOString(),
    };

    const conflict = checkConflict(docData, id);
    if (conflict) throw new Error(conflict);

    await setDoc(doc(db, 'lessons', id), docData);
    await syncBusySlotDoc(id, docData);
    return { id, ...docData };
  },

  async deleteLesson(id) {
    await deleteDoc(doc(db, 'lessons', id));
    await syncBusySlotDoc(id, null);
    return { deleted: true, id };
  },

  async createAdmin(payload) {
    const email = String(payload.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      throw new Error('Informe um e-mail Google válido.');
    }
    if (cache.admins.some((a) => a.email.toLowerCase() === email)) {
      throw new Error('Este e-mail já está cadastrado como administrador.');
    }
    const docData = {
      name: String(payload.name || email.split('@')[0]).trim(),
      email,
      role: String(payload.role || 'Administrador').trim(),
      status: payload.status === 'inativo' ? 'inativo' : 'ativo',
      avatarColor: payload.avatarColor || randomColor(),
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'admins', email), docData);
    cloudAPI.recordAccessLog({
      eventType: 'ADMIN_ADICIONADO',
      summary: `Novo administrador autorizado: ${email}`,
      details: `Perfil: ${docData.role} | Nome: ${docData.name}`,
    });
    return { id: email, ...docData };
  },

  async updateAdmin(id, payload) {
    const existing = cache.admins.find((a) => a.id === id) || {};
    const email = String(existing.email || id).trim().toLowerCase();
    const isOwner = email === 'renato.n2.trt@gmail.com';
    const docData = {
      name: String(payload.name ?? existing.name ?? '').trim(),
      email,
      role: isOwner ? 'Proprietário' : String(payload.role ?? existing.role ?? 'Administrador').trim(),
      status: isOwner ? 'ativo' : ((payload.status ?? existing.status) === 'inativo' ? 'inativo' : 'ativo'),
      avatarColor: existing.avatarColor || randomColor(),
      createdAt: existing.createdAt || new Date().toISOString(),
    };
    await setDoc(doc(db, 'admins', email), docData);
    cloudAPI.recordAccessLog({
      eventType: 'ADMIN_EDITADO',
      summary: `Administrador atualizado: ${email}`,
      details: `Perfil: ${docData.role} | Status: ${docData.status}`,
    });
    return { id: email, ...docData };
  },

  async deleteAdmin(id) {
    if (id === 'renato.n2.trt@gmail.com') {
      throw new Error('Não é possível remover o Administrador Proprietário da conta.');
    }
    await deleteDoc(doc(db, 'admins', id));
    cloudAPI.recordAccessLog({
      eventType: 'ADMIN_REMOVIDO',
      summary: `Acesso administrativo removido: ${id}`,
      details: 'Conta removida da lista de administradores autorizados',
    });
    return { deleted: true, id };
  },

  // --- PLANOS & CHECKOUT ---
  async createPlan(payload) {
    const id = uid('plano');
    const docData = {
      name: String(payload.name || '').trim(),
      price: Number(payload.price) || 100,
      billingCycle: String(payload.billingCycle || 'Mensal').trim(),
      sessionsCount: Math.max(1, Math.round(Number(payload.sessionsCount) || 4)),
      sessionDuration: Math.max(15, Math.round(Number(payload.sessionDuration) || 60)),
      description: String(payload.description || '').trim(),
      features: Array.isArray(payload.features) ? payload.features.map((f) => String(f).trim()).filter(Boolean).slice(0, 12) : [],
      checkoutUrl: String(payload.checkoutUrl || '').trim(),
      featured: Boolean(payload.featured),
      active: payload.active !== false,
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'plans', id), docData);
    cloudAPI.recordAccessLog({
      eventType: 'CRIACAO_PLANO',
      summary: `Plano criado: ${docData.name} (R$ ${docData.price.toFixed(2)})`,
      details: `${docData.sessionsCount} sessões de ${docData.sessionDuration}min | Checkout: ${docData.checkoutUrl || 'PIX/Manual'}`,
    });
    return { id, ...docData };
  },

  async updatePlan(id, payload) {
    const existing = cache.plans.find((p) => p.id === id) || {};
    const docData = {
      name: String(payload.name ?? existing.name ?? '').trim(),
      price: Number(payload.price ?? existing.price ?? 100),
      billingCycle: String(payload.billingCycle ?? existing.billingCycle ?? 'Mensal').trim(),
      sessionsCount: Math.max(1, Math.round(Number(payload.sessionsCount ?? existing.sessionsCount ?? 4))),
      sessionDuration: Math.max(15, Math.round(Number(payload.sessionDuration ?? existing.sessionDuration ?? 60))),
      description: String(payload.description ?? existing.description ?? '').trim(),
      features: Array.isArray(payload.features)
        ? payload.features.map((f) => String(f).trim()).filter(Boolean).slice(0, 12)
        : (existing.features || []),
      checkoutUrl: String(payload.checkoutUrl ?? existing.checkoutUrl ?? '').trim(),
      featured: payload.featured !== undefined ? Boolean(payload.featured) : Boolean(existing.featured),
      active: payload.active !== undefined ? Boolean(payload.active) : existing.active !== false,
      createdAt: existing.createdAt || new Date().toISOString(),
    };
    await setDoc(doc(db, 'plans', id), docData);
    cloudAPI.recordAccessLog({
      eventType: 'ALTERACAO_PLANO',
      summary: `Plano alterado: ${docData.name} (R$ ${docData.price.toFixed(2)})`,
      details: `${docData.sessionsCount} sessões de ${docData.sessionDuration}min | Link: ${docData.checkoutUrl || 'Sem link externo'}`,
    });
    return { id, ...docData };
  },

  async deletePlan(id) {
    const existing = cache.plans.find((p) => p.id === id);
    await deleteDoc(doc(db, 'plans', id));
    cloudAPI.recordAccessLog({
      eventType: 'EXCLUSAO_PLANO',
      summary: `Plano excluído: ${existing?.name || id}`,
      details: `ID: ${id}`,
    });
    return { deleted: true, id };
  },

  async saveCheckoutSettings(payload) {
    const docData = {
      pixKey: String(payload.pixKey || '').trim(),
      pixMerchantName: String(payload.pixMerchantName || 'SAlemanyReyes').trim(),
      pixMerchantCity: String(payload.pixMerchantCity || 'Rio de Janeiro').trim(),
      whatsapp: String(payload.whatsapp || '').trim(),
      cnpj: String(payload.cnpj || '').trim(),
      legalName: String(payload.legalName || 'SAlemanyReyes — Ensino de Idiomas Online').trim(),
      supportEmail: String(payload.supportEmail || '').trim().toLowerCase(),
      paymentInstructions: String(payload.paymentInstructions || '').trim(),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'settings', 'checkout'), docData);
    cloudAPI.recordAccessLog({
      eventType: 'ALTERACAO_PIX_CHECKOUT',
      summary: 'Configurações de PIX / Dados Institucionais atualizadas',
      details: `Chave PIX: ${docData.pixKey || '(vazia)'} | CNPJ: ${docData.cnpj || '(não informado)'} | WhatsApp: ${docData.whatsapp || '(vazio)'}`,
    });
    return docData;
  },

  async saveAutomationSettings(payload) {
    const allowedFormats = ['pdf_and_jpeg', 'pdf', 'jpeg'];
    const fmt = allowedFormats.includes(payload.fileFormat) ? payload.fileFormat : 'pdf_and_jpeg';
    const docData = {
      enabled: Boolean(payload.enabled),
      webhookUrl: String(payload.webhookUrl || '').trim().slice(0, 600),
      secret: String(payload.secret || '').trim().slice(0, 120),
      sendEmail: payload.sendEmail !== false,
      sendWhatsapp: Boolean(payload.sendWhatsapp),
      ccSchoolEmail: payload.ccSchoolEmail !== false,
      fileFormat: fmt,
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'settings', 'automation'), docData);
    cache.automationSettings = docData;
    cloudAPI.recordAccessLog({
      eventType: 'ALTERACAO_AUTOMACAO',
      summary: `Automação de comprovantes ${docData.enabled ? 'ativada' : 'desativada'}`,
      details: `E-mail: ${docData.sendEmail ? 'Sim' : 'Não'} | WhatsApp: ${docData.sendWhatsapp ? 'Sim' : 'Não'} | Formato: ${docData.fileFormat}`,
    });
    return docData;
  },

  async updateEnrollment(id, payload) {
    const existing = cache.enrollments.find((e) => e.id === id) || {};
    const docData = {
      protocol: String(existing.protocol || 'MAT-0000'),
      name: String(existing.name || ''),
      email: String(existing.email || ''),
      phone: String(existing.phone || ''),
      language: String(existing.language || 'Inglês'),
      level: String(existing.level || 'A1'),
      preferredSchedule: String(existing.preferredSchedule || ''),
      goal: String(existing.goal || ''),
      planId: String(existing.planId || ''),
      planName: String(existing.planName || ''),
      planPrice: Number(existing.planPrice ?? 100),
      sessionsCount: Number(existing.sessionsCount ?? 4),
      sessionDuration: Number(existing.sessionDuration ?? 60),
      paymentMethod: String(existing.paymentMethod || 'a_definir'),
      paymentStatus: String(payload.paymentStatus ?? existing.paymentStatus ?? 'aguardando_pagamento'),
      approvalStatus: String(payload.approvalStatus ?? existing.approvalStatus ?? 'pendente'),
      studentId: String(payload.studentId ?? existing.studentId ?? ''),
      createdAt: existing.createdAt || new Date().toISOString(),
    };
    await setDoc(doc(db, 'enrollments', id), docData);
    return { id, ...docData };
  },

  async deleteEnrollment(id) {
    await deleteDoc(doc(db, 'enrollments', id));
    return { deleted: true, id };
  },

  // --- API PÚBLICA (PARA PÁGINA /matricula SEM LOGIN) ---
  async loadPublicCheckoutCatalog() {
    const [pSnap, cSnap, prevSnap] = await Promise.all([
      getDocs(collection(db, 'plans')),
      getDoc(doc(db, 'settings', 'checkout')),
      getDocs(collection(db, 'preview_lessons')),
    ]);
    const plans = pSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((p) => p.active !== false);
    const previewLessons = prevSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((v) => v.active !== false);
    const seed = createInitialSeed();
    return {
      plans: plans.length > 0 ? plans : seed.plans,
      previewLessons,
      checkoutSettings: cSnap.exists() ? cSnap.data() : seed.checkoutSettings,
    };
  },

  // --- PRÉVIAS DE AULAS GRAVADAS (DEGUSTAÇÃO 2 MIN) ---
  async createPreviewLesson(payload) {
    const id = uid('prev');
    const docData = {
      title: String(payload.title || '').trim(),
      language: String(payload.language || 'Inglês').trim(),
      level: String(payload.level || 'Todos').trim(),
      teacherName: String(payload.teacherName || 'Prof. Samuel Alemany Reyes').trim(),
      videoUrl: String(payload.videoUrl || '').trim(),
      description: String(payload.description || '').trim(),
      recordedDate: String(payload.recordedDate || '').trim(),
      previewLimitSeconds: Math.max(15, Math.min(600, Math.round(Number(payload.previewLimitSeconds) || 120))),
      active: payload.active !== false,
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'preview_lessons', id), docData);
    return { id, ...docData };
  },

  async updatePreviewLesson(id, payload) {
    const existing = cache.previewLessons.find((v) => v.id === id) || {};
    const docData = {
      title: String(payload.title ?? existing.title ?? '').trim(),
      language: String(payload.language ?? existing.language ?? 'Inglês').trim(),
      level: String(payload.level ?? existing.level ?? 'Todos').trim(),
      teacherName: String(payload.teacherName ?? existing.teacherName ?? 'Prof. Samuel Alemany Reyes').trim(),
      videoUrl: String(payload.videoUrl ?? existing.videoUrl ?? '').trim(),
      description: String(payload.description ?? existing.description ?? '').trim(),
      recordedDate: String(payload.recordedDate ?? existing.recordedDate ?? '').trim(),
      previewLimitSeconds: Math.max(15, Math.min(600, Math.round(Number(payload.previewLimitSeconds ?? existing.previewLimitSeconds ?? 120)))),
      active: payload.active !== undefined ? Boolean(payload.active) : existing.active !== false,
      createdAt: existing.createdAt || new Date().toISOString(),
    };
    await setDoc(doc(db, 'preview_lessons', id), docData);
    return { id, ...docData };
  },

  async deletePreviewLesson(id) {
    await deleteDoc(doc(db, 'preview_lessons', id));
    return { deleted: true, id };
  },

  async submitPublicEnrollment(payload) {
    const id = uid('mat');
    const now = new Date().toISOString();
    const todayYMD = now.slice(0, 10);
    const normalizedEmail = String(payload.email || '').trim().toLowerCase();
    const planId = String(payload.planId || 'plano_mensal_4h');
    const protocol = payload.protocol || `MAT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Trava contra pagamento duplicado no banco (chave determinística SHA-256 sem PII: email + plano + data)
    if (typeof crypto !== 'undefined' && crypto.subtle && normalizedEmail) {
      const rawKey = `${normalizedEmail}|${planId}|${todayYMD}`;
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawKey));
      const lockKey = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      try {
        await setDoc(doc(db, 'payment_locks', lockKey), {
          protocol,
          planId,
          createdDate: todayYMD,
          createdAt: now,
        });
      } catch (lockErr) {
        if (lockErr?.code === 'permission-denied') {
          const dupErr = new Error(
            'Pagamento duplicado bloqueado: já existe uma matrícula/cobrança registrada hoje para este e-mail e plano. Utilize o protocolo/PIX já gerado ou fale com a escola.'
          );
          dupErr.code = 'DUPLICATE_PAYMENT';
          throw dupErr;
        }
        throw lockErr;
      }
    }

    const docData = {
      protocol,
      name: String(payload.name || '').trim(),
      email: normalizedEmail,
      phone: String(payload.phone || '').trim(),
      language: String(payload.language || 'Inglês').trim(),
      level: String(payload.level || 'A1').trim(),
      preferredSchedule: String(payload.preferredSchedule || 'A combinar').trim(),
      goal: String(payload.goal || '').trim(),
      planId,
      planName: String(payload.planName || 'Plano Mensal — 4 Sessões').trim(),
      planPrice: Number(payload.planPrice ?? 100),
      sessionsCount: Math.max(1, Math.round(Number(payload.sessionsCount) || 4)),
      sessionDuration: Math.max(15, Math.round(Number(payload.sessionDuration) || 60)),
      paymentMethod: String(payload.paymentMethod || 'a_definir'),
      paymentStatus: 'aguardando_pagamento',
      approvalStatus: 'pendente',
      studentId: '',
      createdAt: now,
    };
    await setDoc(doc(db, 'enrollments', id), docData);
    return { id, ...docData };
  },

  // --- SUGESTÕES DE AGENDAMENTO DOS ALUNOS ---
  async updateScheduleRequest(id, payload) {
    const existing = cache.scheduleRequests.find((r) => r.id === id) || {};
    const docData = {
      protocol: String(existing.protocol || 'AGD-0000'),
      studentName: String(existing.studentName || ''),
      studentEmail: String(existing.studentEmail || ''),
      studentPhone: String(existing.studentPhone || ''),
      language: String(existing.language || 'Inglês'),
      level: String(existing.level || 'A1'),
      teacherId: String(existing.teacherId || ''),
      teacherName: String(existing.teacherName || ''),
      topic: String(existing.topic || ''),
      slots: Array.isArray(existing.slots) ? existing.slots : [],
      notes: String(existing.notes || ''),
      status: String(payload.status ?? existing.status ?? 'pendente'),
      lessonIds: Array.isArray(payload.lessonIds) ? payload.lessonIds : (existing.lessonIds || []),
      createdAt: existing.createdAt || new Date().toISOString(),
    };
    await setDoc(doc(db, 'schedule_requests', id), docData);
    return { id, ...docData };
  },

  async deleteScheduleRequest(id) {
    await deleteDoc(doc(db, 'schedule_requests', id));
    return { deleted: true, id };
  },

  // --- API PÚBLICA PARA PORTAL DO ALUNO (/aluno) ---
  async loadPublicScheduleContext() {
    const [ptSnap, bsSnap, cSnap] = await Promise.all([
      getDocs(collection(db, 'public_teachers')),
      getDocs(collection(db, 'busy_slots')),
      getDoc(doc(db, 'settings', 'checkout')),
    ]);
    const seed = createInitialSeed();
    const teachers = ptSnap.empty
      ? seed.teachers.map((t) => ({
          id: t.id,
          name: t.name,
          languages: t.languages,
          specialty: t.specialty,
          availability: t.availability,
          hoursRange: t.hoursRange,
          avatarColor: t.avatarColor,
          active: true,
        }))
      : ptSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((t) => t.active !== false);

    const busySlots = bsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return {
      teachers,
      busySlots,
      checkoutSettings: cSnap.exists() ? cSnap.data() : seed.checkoutSettings,
    };
  },

  async submitPublicScheduleRequest(payload) {
    const id = uid('agd');
    const protocol = payload.protocol || `AGD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const slots = Array.isArray(payload.slots)
      ? payload.slots.slice(0, 10).map((s) => ({
          date: String(s.date || '').trim(),
          time: String(s.time || '').trim(),
          duration: Math.max(15, Math.min(240, Math.round(Number(s.duration) || 60))),
          teacherId: String(s.teacherId || payload.teacherId || ''),
          teacherName: String(s.teacherName || payload.teacherName || ''),
        }))
      : [];
    const docData = {
      protocol,
      studentName: String(payload.studentName || '').trim(),
      studentEmail: String(payload.studentEmail || '').trim().toLowerCase(),
      studentPhone: String(payload.studentPhone || '').trim(),
      language: String(payload.language || 'Inglês').trim(),
      level: String(payload.level || 'A1').trim(),
      teacherId: String(payload.teacherId || slots[0]?.teacherId || ''),
      teacherName: String(payload.teacherName || slots[0]?.teacherName || ''),
      topic: String(payload.topic || '').trim(),
      slots,
      notes: String(payload.notes || '').trim(),
      status: 'pendente',
      lessonIds: [],
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'schedule_requests', id), docData);
    return { id, ...docData };
  },
};

window.SAlemanyFirebase = cloudAPI;
window.dispatchEvent(new CustomEvent('salemany:firebase-ready'));
