/**
 * Sala de Videoaula Integrada do LinguaViva.
 * Suporta câmera/microfone reais via WebRTC (getUserMedia), compartilhamento de tela,
 * chat da aula, cronômetro e quadro de vocabulário/anotações salvo no servidor.
 */
(function () {
  let currentContext = null;
  let localStream = null;
  let screenStream = null;
  let micEnabled = false;
  let camEnabled = false;
  let handRaised = false;
  let timerInterval = null;
  let elapsedSeconds = 0;
  let currentVocab = [];

  const els = {};

  function cacheElements() {
    els.overlay = document.getElementById('videoRoomOverlay');
    els.title = document.getElementById('vrTitle');
    els.meta = document.getElementById('vrMeta');
    els.timer = document.getElementById('vrTimer');
    els.roomCode = document.getElementById('vrRoomCode');
    els.jitsiLink = document.getElementById('vrJitsiLink');

    els.remotePlaceholder = document.getElementById('vrRemotePlaceholder');
    els.remoteAvatar = document.getElementById('vrRemoteAvatar');
    els.remoteName = document.getElementById('vrRemoteName');
    els.remoteStatus = document.getElementById('vrRemoteStatus');
    els.screenVideo = document.getElementById('vrScreenVideo');
    els.handBanner = document.getElementById('vrHandBanner');

    els.localVideo = document.getElementById('vrLocalVideo');
    els.pipPlaceholder = document.getElementById('vrPipPlaceholder');
    els.selfAvatar = document.getElementById('vrSelfAvatar');
    els.selfLabel = document.getElementById('vrSelfLabel');

    els.micBtn = document.getElementById('vrToggleMicBtn');
    els.camBtn = document.getElementById('vrToggleCamBtn');
    els.screenBtn = document.getElementById('vrShareScreenBtn');
    els.handBtn = document.getElementById('vrHandBtn');
    els.finishBtn = document.getElementById('vrFinishLessonBtn');
    els.leaveBtn = document.getElementById('vrLeaveBtn');

    els.tabs = document.querySelectorAll('[data-vr-tab]');
    els.panelVocab = document.getElementById('vrPanelVocab');
    els.panelChat = document.getElementById('vrPanelChat');

    els.notesInput = document.getElementById('vrNotesInput');
    els.vocabForm = document.getElementById('vrVocabForm');
    els.vocabInput = document.getElementById('vrVocabInput');
    els.vocabList = document.getElementById('vrVocabList');
    els.saveNotesBtn = document.getElementById('vrSaveNotesBtn');

    els.chatMessages = document.getElementById('vrChatMessages');
    els.chatForm = document.getElementById('vrChatForm');
    els.chatInput = document.getElementById('vrChatInput');
  }

  function initials(name) {
    const parts = String(name || 'LV').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function formatTimer(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function nowTime() {
    return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  function notify(msg, type = 'info') {
    if (currentContext?.onToast) currentContext.onToast(msg, type);
  }

  function renderVocab() {
    els.vocabList.innerHTML = '';
    if (currentVocab.length === 0) {
      const empty = document.createElement('li');
      empty.style.color = '#94a3b8';
      empty.style.fontSize = '0.8rem';
      empty.textContent = 'Nenhuma expressão adicionada ainda.';
      els.vocabList.appendChild(empty);
      return;
    }

    currentVocab.forEach((item, index) => {
      const li = document.createElement('li');
      li.className = 'vr-vocab-item';
      const span = document.createElement('span');
      span.textContent = item;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vr-vocab-remove';
      btn.setAttribute('aria-label', 'Remover termo');
      btn.textContent = '×';
      btn.addEventListener('click', () => {
        currentVocab.splice(index, 1);
        renderVocab();
      });
      li.appendChild(span);
      li.appendChild(btn);
      els.vocabList.appendChild(li);
    });
  }

  function appendChatMessage(author, text, isSelf = false) {
    const div = document.createElement('div');
    div.className = `vr-chat-msg ${isSelf ? 'self' : ''}`;
    const head = document.createElement('div');
    head.className = 'vr-chat-author';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = author;
    const timeSpan = document.createElement('span');
    timeSpan.className = 'vr-chat-time';
    timeSpan.textContent = nowTime();
    head.appendChild(nameSpan);
    head.appendChild(timeSpan);

    const body = document.createElement('div');
    body.textContent = text;
    div.appendChild(head);
    div.appendChild(body);
    els.chatMessages.appendChild(div);
    els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
  }

  function updateMediaButtons() {
    els.micBtn.classList.toggle('active', micEnabled);
    els.micBtn.classList.toggle('muted', !micEnabled);
    els.micBtn.querySelector('span').textContent = micEnabled ? 'Mic Ativo' : 'Mic Mudo';

    els.camBtn.classList.toggle('active', camEnabled);
    els.camBtn.querySelector('span').textContent = camEnabled ? 'Câmera On' : 'Câmera Off';

    els.screenBtn.classList.toggle('active', Boolean(screenStream));
    els.screenBtn.querySelector('span').textContent = screenStream ? 'Parar Tela' : 'Tela';

    els.handBtn.classList.toggle('active', handRaised);
    els.handBanner.classList.toggle('hidden', !handRaised);
  }

  async function toggleCamera() {
    if (camEnabled && localStream) {
      localStream.getVideoTracks().forEach((t) => {
        t.stop();
        localStream.removeTrack(t);
      });
      camEnabled = false;
      els.localVideo.srcObject = null;
      els.localVideo.classList.add('hidden');
      els.pipPlaceholder.classList.remove('hidden');
      updateMediaButtons();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      notify('Seu navegador não suporta acesso à câmera neste contexto.', 'error');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: micEnabled });
      if (localStream) {
        localStream.getTracks().forEach((t) => t.stop());
      }
      localStream = stream;
      camEnabled = true;
      els.localVideo.srcObject = localStream;
      els.localVideo.classList.remove('hidden');
      els.pipPlaceholder.classList.add('hidden');
      updateMediaButtons();
      notify('Câmera ativada na sala!', 'success');
    } catch {
      notify('Não foi possível acessar a câmera (verifique permissões do navegador).', 'error');
    }
  }

  async function toggleMic() {
    if (micEnabled) {
      micEnabled = false;
      if (localStream) {
        localStream.getAudioTracks().forEach((t) => (t.enabled = false));
      }
      updateMediaButtons();
      return;
    }

    if (localStream && localStream.getAudioTracks().length > 0) {
      localStream.getAudioTracks().forEach((t) => (t.enabled = true));
      micEnabled = true;
      updateMediaButtons();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      micEnabled = true;
      updateMediaButtons();
      return;
    }

    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!localStream) {
        localStream = audioStream;
      } else {
        audioStream.getAudioTracks().forEach((t) => localStream.addTrack(t));
      }
      micEnabled = true;
      updateMediaButtons();
      notify('Microfone ativado.', 'success');
    } catch {
      notify('Permissão de microfone negada ou dispositivo não encontrado.', 'error');
    }
  }

  async function toggleScreenShare() {
    if (screenStream) {
      stopScreenShare();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      notify('Compartilhamento de tela não suportado neste navegador.', 'error');
      return;
    }

    try {
      screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      els.screenVideo.srcObject = screenStream;
      els.screenVideo.classList.remove('hidden');
      els.remotePlaceholder.classList.add('hidden');
      screenStream.getVideoTracks()[0].addEventListener('ended', stopScreenShare);
      updateMediaButtons();
      notify('Compartilhamento de tela iniciado.', 'info');
    } catch {
      // usuário cancelou seletor
    }
  }

  function stopScreenShare() {
    if (screenStream) {
      screenStream.getTracks().forEach((t) => t.stop());
      screenStream = null;
    }
    els.screenVideo.srcObject = null;
    els.screenVideo.classList.add('hidden');
    els.remotePlaceholder.classList.remove('hidden');
    updateMediaButtons();
  }

  function stopAllMedia() {
    stopScreenShare();
    if (localStream) {
      localStream.getTracks().forEach((t) => t.stop());
      localStream = null;
    }
    els.localVideo.srcObject = null;
    els.localVideo.classList.add('hidden');
    els.pipPlaceholder.classList.remove('hidden');
    micEnabled = false;
    camEnabled = false;
    handRaised = false;
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function close() {
    stopAllMedia();
    els.overlay.classList.add('hidden');
    currentContext = null;
  }

  function bindEventsOnce() {
    if (els.overlay.dataset.bound === '1') return;
    els.overlay.dataset.bound = '1';

    els.micBtn.addEventListener('click', toggleMic);
    els.camBtn.addEventListener('click', toggleCamera);
    els.screenBtn.addEventListener('click', toggleScreenShare);
    els.handBtn.addEventListener('click', () => {
      handRaised = !handRaised;
      updateMediaButtons();
    });
    els.leaveBtn.addEventListener('click', close);

    els.finishBtn.addEventListener('click', async () => {
      if (!currentContext) return;
      try {
        await currentContext.onFinishLesson(
          currentContext.lesson.id,
          els.notesInput.value.trim(),
          [...currentVocab]
        );
        close();
      } catch (err) {
        notify(err.message || 'Erro ao concluir a aula.', 'error');
      }
    });

    els.saveNotesBtn.addEventListener('click', async () => {
      if (!currentContext) return;
      try {
        await currentContext.onSaveNotes(
          currentContext.lesson.id,
          els.notesInput.value.trim(),
          [...currentVocab]
        );
      } catch (err) {
        notify(err.message || 'Erro ao salvar anotações.', 'error');
      }
    });

    els.vocabForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = els.vocabInput.value.trim();
      if (!val) return;
      currentVocab.push(val);
      els.vocabInput.value = '';
      renderVocab();
    });

    els.chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = els.chatInput.value.trim();
      if (!text) return;
      appendChatMessage('Você', text, true);
      els.chatInput.value = '';
    });

    els.tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.vrTab;
        els.tabs.forEach((t) => t.classList.toggle('active', t === tab));
        els.panelVocab.classList.toggle('hidden', target !== 'vocab');
        els.panelChat.classList.toggle('hidden', target !== 'chat');
      });
    });
  }

  function open(ctx) {
    cacheElements();
    bindEventsOnce();
    currentContext = ctx;

    const { lesson, teacher, student } = ctx;
    els.title.textContent = lesson.title;
    els.meta.textContent = `Prof. ${teacher.name} • Aluno: ${student.name} • ${lesson.language} (${lesson.duration} min)`;
    els.roomCode.textContent = lesson.roomCode || 'SALA-SR';
    els.jitsiLink.href = lesson.meetingUrl || `https://meet.jit.si/SAlemanyReyes-${lesson.roomCode || lesson.id}`;

    els.remoteAvatar.textContent = initials(teacher.name);
    els.remoteAvatar.style.background = teacher.avatarColor || '#4f46e5';
    els.remoteName.textContent = `Prof. ${teacher.name}`;
    els.remoteStatus.textContent = `Aula de ${lesson.language} • Sala pronta para conversação`;

    els.selfAvatar.textContent = initials(student.name);
    els.selfLabel.textContent = student.name;

    els.notesInput.value = lesson.notes || '';
    currentVocab = Array.isArray(lesson.vocabulary) ? [...lesson.vocabulary] : [];
    renderVocab();

    els.chatMessages.innerHTML = '';
    appendChatMessage(
      `Prof. ${teacher.name}`,
      `Olá, ${student.name}! Seja bem-vindo(a) à nossa aula de ${lesson.language}: "${lesson.title}". Quando quiser, ative seu microfone e câmera ou abra o link externo da videochamada.`,
      false
    );

    elapsedSeconds = 0;
    els.timer.textContent = '00:00';
    timerInterval = setInterval(() => {
      elapsedSeconds += 1;
      els.timer.textContent = formatTimer(elapsedSeconds);
    }, 1000);

    micEnabled = false;
    camEnabled = false;
    handRaised = false;
    updateMediaButtons();

    els.overlay.classList.remove('hidden');
  }

  window.LinguaVideoRoom = { open, close };
})();
