/**
 * Comprovante Oficial de Matrícula & Pagamento — SAlemanyReyes (v35)
 * Corrige bloqueio de pop-up ao abrir WhatsApp (pré-geração síncrona de JPEG/PDF ao abrir modal),
 * permite informar/ajustar o WhatsApp de destino na hora e envia arquivo via Web Share API no mobile
 * ou download + Ctrl+V + abertura imediata do WhatsApp do contato no desktop.
 */
(function () {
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

  function formatDateTimeBR(isoOrDate) {
    const d = isoOrDate ? new Date(isoOrDate) : new Date();
    if (Number.isNaN(d.getTime())) return new Date().toLocaleString('pt-BR');
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function normalizePhoneBR(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length < 10) return '';
    return digits.startsWith('55') ? digits : `55${digits}`;
  }

  function formatPhoneDisplayBR(phone) {
    const raw = String(phone || '').replace(/\D/g, '');
    const d = raw.startsWith('55') && raw.length >= 12 ? raw.slice(2) : raw;
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return String(phone || '').trim();
  }

  function isMobileDevice() {
    if (typeof navigator === 'undefined') return false;
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  }

  function computeAuthCode(protocol, email, amount, planName) {
    const src = `${protocol}|${String(email || '').toLowerCase()}|${Number(amount || 0).toFixed(2)}|${planName}|SALEMANY`;
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < src.length; i++) {
      const c = src.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (c + i);
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    const p1 = h1.toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
    const p2 = h2.toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
    const p3 = ((h1 ^ h2) >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
    return `SR-${p1}-${p2}-${p3}`;
  }

  function inferBillingCycle(planName, rawCycle, sessionsCount) {
    if (rawCycle && String(rawCycle).trim()) return String(rawCycle).trim();
    const n = String(planName || '').toLowerCase();
    if (n.includes('avuls')) return 'Avulso';
    if (n.includes('trimest')) return 'Trimestral';
    if (n.includes('semest')) return 'Semestral';
    if (n.includes('anual')) return 'Anual';
    if (Number(sessionsCount) === 1) return 'Avulso';
    return 'Mensal';
  }

  function buildReceiptData(input = {}, checkoutSettings = {}) {
    const protocol = String(input.protocol || `MAT-${new Date().getFullYear()}-0001`).trim();
    const receiptCode = String(input.receiptCode || `COMP-${protocol}`).trim();
    const studentName = String(input.studentName || input.name || 'Aluno(a)').trim();
    const studentEmail = String(input.studentEmail || input.email || '').trim();
    const studentPhone = formatPhoneDisplayBR(input.studentPhone || input.phone || '');
    const language = String(input.language || 'Inglês').trim();
    const level = String(input.level || 'A1').trim();
    const planName = String(input.planName || input.plan || 'Aulas Avulsas de 1 hora').trim();
    const sessionsCount = Math.max(1, Number(input.sessionsCount || (planName.toLowerCase().includes('avuls') ? 1 : 4)));
    const sessionDuration = Math.max(15, Number(input.sessionDuration || 60));
    const billingCycle = inferBillingCycle(planName, input.billingCycle, sessionsCount);
    const amountPaid = Number(input.amountPaid ?? input.planPrice ?? input.price ?? 0);
    const paymentStatus = String(input.paymentStatus || 'pago').trim();
    const isPaid = paymentStatus === 'pago';
    const methodRaw = String(input.paymentMethod || 'pix').trim().toLowerCase();
    const paymentMethodLabel =
      methodRaw === 'pix'
        ? 'PIX (Banco Central)'
        : methodRaw === 'checkout_link' || methodRaw === 'cartao'
        ? 'Cartão de Crédito (Checkout Seguro)'
        : 'PIX / Pagamento Direto';

    const issuedAt = input.paidAt || input.issuedAt || input.createdAt || new Date().toISOString();
    const durLabel = sessionDuration === 60 ? '1 hora' : `${sessionDuration} min`;
    const sessionsLabel = `${sessionsCount} ${sessionsCount === 1 ? 'sessão' : 'sessões'} de ${durLabel}`;

    const legalName = String(checkoutSettings.legalName || 'SAlemanyReyes — Ensino de Idiomas Online').trim();
    const cnpj = String(checkoutSettings.cnpj || '66.454.598/0001-05').trim();
    const supportEmail = String(checkoutSettings.supportEmail || 'alemanyjrsamuel@gmail.com').trim();
    const schoolWhatsapp = String(checkoutSettings.whatsapp || '(21) 96931-1592').trim();
    const pixMerchantName = String(checkoutSettings.pixMerchantName || 'SAlemanyReyes').trim();

    const authCode = computeAuthCode(protocol, studentEmail, amountPaid, planName);

    return {
      receiptCode,
      protocol,
      studentName,
      studentEmail,
      studentPhone,
      language,
      level,
      planName,
      billingCycle,
      sessionsCount,
      sessionDuration,
      sessionsLabel,
      amountPaid,
      amountFormatted: formatCurrency(amountPaid),
      paymentMethod: methodRaw,
      paymentMethodLabel,
      paymentStatus,
      isPaid,
      statusLabel: isPaid ? 'PAGAMENTO CONFIRMADO' : 'COMPROVANTE DE MATRÍCULA (AGUARDANDO CONFIRMAÇÃO)',
      issuedAt,
      issuedAtFormatted: formatDateTimeBR(issuedAt),
      preferredSchedule: String(input.preferredSchedule || 'A combinar').trim(),
      legalName,
      cnpj,
      supportEmail,
      schoolWhatsapp,
      pixMerchantName,
      authCode,
      isExample: Boolean(input.isExample),
    };
  }

  function getPix1RealExample(enrollments = [], checkoutSettings = {}) {
    const realTest = Array.isArray(enrollments)
      ? enrollments.find((e) => Math.abs(Number(e.planPrice) - 1) < 0.001)
      : null;

    if (realTest) {
      return buildReceiptData(
        {
          ...realTest,
          paymentMethod: realTest.paymentMethod === 'a_definir' ? 'pix' : realTest.paymentMethod,
          paymentStatus: 'pago',
          isExample: false,
        },
        checkoutSettings
      );
    }

    return buildReceiptData(
      {
        protocol: 'MAT-2026-1001',
        name: 'Aluno(a) Teste PIX',
        email: 'aluno.teste@email.com',
        phone: '(21) 98720-4633',
        language: 'Inglês',
        level: 'A1',
        planName: 'Aulas Avulsas de 1 hora',
        billingCycle: 'Avulso',
        sessionsCount: 1,
        sessionDuration: 60,
        planPrice: 1.0,
        paymentMethod: 'pix',
        paymentStatus: 'pago',
        preferredSchedule: 'Noite (18h às 21h30)',
        paidAt: new Date().toISOString(),
        isExample: true,
      },
      checkoutSettings
    );
  }

  function formatReceiptWhatsAppText(receipt) {
    const r = receipt.receiptCode ? receipt : buildReceiptData(receipt);
    const lines = [
      `*COMPROVANTE DE MATRÍCULA E PAGAMENTO — SAlemanyReyes*`,
      r.isPaid ? `✅ Status: *PAGAMENTO CONFIRMADO*` : `⏳ Status: *MATRÍCULA REGISTRADA (PIX ENVIADO)*`,
      `────────────────────────`,
      `📄 *Comprovante:* ${r.receiptCode}`,
      `🔖 *Protocolo:* ${r.protocol}`,
      `👤 *Aluno(a):* ${r.studentName}`,
      r.studentEmail ? `✉️ *E-mail:* ${r.studentEmail}` : null,
      r.studentPhone ? `📱 *WhatsApp:* ${r.studentPhone}` : null,
      `🌎 *Idioma:* ${r.language} (Nível ${r.level})`,
      `📦 *Tipo de Plano:* ${r.planName} (${r.billingCycle})`,
      `🕒 *Carga Horária:* ${r.sessionsLabel}`,
      `💰 *Valor Pago:* ${r.amountFormatted}`,
      `🏦 *Forma de Pagamento:* ${r.paymentMethodLabel}`,
      `📅 *Data/Hora:* ${r.issuedAtFormatted}`,
      `🔐 *Autenticação:* ${r.authCode}`,
      `────────────────────────`,
      `*${r.legalName}*`,
      `CNPJ: ${r.cnpj} • Prof. Samuel Alemany Reyes`,
      `E-mail: ${r.supportEmail}`,
      `Agende suas aulas: https://salemanyreyes-idiomas.web.app/agendar`,
    ];
    return lines.filter(Boolean).join('\n');
  }

  function formatReceiptPlainText(receipt) {
    return formatReceiptWhatsAppText(receipt).replace(/\*/g, '');
  }

  function formatReceiptNoteSummary(receipt) {
    const r = receipt.receiptCode ? receipt : buildReceiptData(receipt);
    return [
      `[COMPROVANTE ${r.receiptCode}]`,
      `Protocolo: ${r.protocol}`,
      `Plano: ${r.planName} (${r.billingCycle} · ${r.sessionsLabel})`,
      `Valor Pago: ${r.amountFormatted}`,
      `Forma: ${r.paymentMethodLabel}`,
      `Status: ${r.isPaid ? 'Pago' : 'Aguardando confirmação'}`,
      `Emitido em: ${r.issuedAtFormatted}`,
      `Autenticação: ${r.authCode}`,
    ].join(' • ');
  }

  function getStudentWhatsAppUrl(receipt, overridePhone) {
    const r = receipt.receiptCode ? receipt : buildReceiptData(receipt);
    const fullPhone = normalizePhoneBR(overridePhone || r.studentPhone);
    if (!fullPhone) return '';
    return `https://wa.me/${fullPhone}?text=${encodeURIComponent(formatReceiptWhatsAppText(r))}`;
  }

  function getSchoolWhatsAppUrl(receipt, checkoutSettings = {}) {
    const r = receipt.receiptCode ? receipt : buildReceiptData(receipt, checkoutSettings);
    const fullPhone = normalizePhoneBR(checkoutSettings.whatsapp || r.schoolWhatsapp || '5521969311592');
    if (!fullPhone) return '';
    return `https://wa.me/${fullPhone}?text=${encodeURIComponent(formatReceiptWhatsAppText(r))}`;
  }

  function getStudentEmailUrl(receipt) {
    const r = receipt.receiptCode ? receipt : buildReceiptData(receipt);
    if (!r.studentEmail) return '';
    const subject = `Comprovante de Matrícula e Pagamento — ${r.planName} (${r.amountFormatted}) — SAlemanyReyes`;
    const body = formatReceiptPlainText(r);
    return `mailto:${encodeURIComponent(r.studentEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  // ===== GERADOR DE CANVAS EM ALTA RESOLUÇÃO (JPEG & PDF REAL) =====
  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function wrapCanvasText(ctx, text, maxWidth, maxLines = 2) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    if (words.length === 0) return ['—'];
    const lines = [];
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
        if (lines.length >= maxLines - 1) {
          const rest = [current, ...words.slice(i + 1)].join(' ');
          let trimmed = rest;
          while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
            trimmed = trimmed.slice(0, -1);
          }
          lines.push(trimmed === rest ? trimmed : `${trimmed}…`);
          return lines;
        }
      }
    }
    lines.push(current);
    return lines;
  }

  function renderReceiptToCanvas(receipt) {
    const r = receipt.receiptCode ? receipt : buildReceiptData(receipt);
    const W = 1200;
    const H = 1480;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#F3F8F9';
    ctx.fillRect(0, 0, W, H);

    const cardX = 52;
    const cardY = 48;
    const cardW = W - 104;
    const cardH = H - 96;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 63, 71, 0.16)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
    ctx.clip();

    const headH = 265;
    const headGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + headH);
    headGrad.addColorStop(0, '#005662');
    headGrad.addColorStop(0.55, '#007C89');
    headGrad.addColorStop(1, '#00B4C6');
    ctx.fillStyle = headGrad;
    ctx.fillRect(cardX, cardY, cardW, headH);

    drawRoundedRect(ctx, cardX + 48, cardY + 42, 74, 74, 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 32px Montserrat, Segoe UI, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SR', cardX + 85, cardY + 80);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#CFFAFE';
    ctx.font = '800 18px Montserrat, Segoe UI, Arial, sans-serif';
    ctx.fillText('COMPROVANTE OFICIAL DE MATRÍCULA E PAGAMENTO', cardX + 144, cardY + 68);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 34px Montserrat, Segoe UI, Arial, sans-serif';
    ctx.fillText('SAlemanyReyes — Idiomas Online', cardX + 144, cardY + 114);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.font = '600 20px Montserrat, Segoe UI, Arial, sans-serif';
    ctx.fillText(`CNPJ: ${r.cnpj}  •  Prof. Samuel Alemany Reyes`, cardX + 48, cardY + 174);
    ctx.fillText(`${r.supportEmail}  •  WhatsApp ${r.schoolWhatsapp}`, cardX + 48, cardY + 208);

    const statusText = r.isPaid ? '✓ PAGAMENTO CONFIRMADO' : '⏳ AGUARDANDO CONFIRMAÇÃO';
    ctx.font = '800 20px Montserrat, Segoe UI, Arial, sans-serif';
    const badgeW = Math.min(430, ctx.measureText(statusText).width + 48);
    const badgeX = cardX + cardW - 48 - badgeW;
    const badgeY = cardY + 176;
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, 50, 25);
    ctx.fillStyle = r.isPaid ? '#DCFCE7' : '#FEF3C7';
    ctx.fill();
    ctx.fillStyle = r.isPaid ? '#166534' : '#92400E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(statusText, badgeX + badgeW / 2, badgeY + 26);

    const hlY = cardY + headH + 40;
    const hlH = 196;
    const gap = 24;
    const leftW = Math.round((cardW - 96 - gap) * 0.58);
    const rightW = cardW - 96 - gap - leftW;
    const leftX = cardX + 48;
    const rightX = leftX + leftW + gap;

    drawRoundedRect(ctx, leftX, hlY, leftW, hlH, 22);
    ctx.fillStyle = '#ECFEFF';
    ctx.fill();
    ctx.strokeStyle = '#67E8F9';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#005F6B';
    ctx.font = '800 17px Montserrat, Segoe UI, Arial, sans-serif';
    ctx.fillText('TIPO DE PLANO SELECIONADO', leftX + 28, hlY + 42);

    ctx.fillStyle = '#111827';
    ctx.font = '800 30px Montserrat, Segoe UI, Arial, sans-serif';
    const planLines = wrapCanvasText(ctx, r.planName, leftW - 56, 2);
    planLines.forEach((line, i) => {
      ctx.fillText(line, leftX + 28, hlY + 88 + i * 38);
    });

    ctx.fillStyle = '#475569';
    ctx.font = '600 20px Montserrat, Segoe UI, Arial, sans-serif';
    ctx.fillText(`${r.billingCycle}  •  ${r.sessionsLabel}`, leftX + 28, hlY + hlH - 26);

    drawRoundedRect(ctx, rightX, hlY, rightW, hlH, 22);
    ctx.fillStyle = '#FFF7ED';
    ctx.fill();
    ctx.strokeStyle = '#FDBA74';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#C2410C';
    ctx.font = '800 17px Montserrat, Segoe UI, Arial, sans-serif';
    ctx.fillText('VALOR PAGO', rightX + 28, hlY + 42);

    ctx.fillStyle = '#EA580C';
    ctx.font = '800 50px Montserrat, Segoe UI, Arial, sans-serif';
    ctx.fillText(r.amountFormatted, rightX + 28, hlY + 114);

    ctx.fillStyle = '#7C2D12';
    ctx.font = '600 20px Montserrat, Segoe UI, Arial, sans-serif';
    ctx.fillText(r.paymentMethodLabel, rightX + 28, hlY + hlH - 26);

    const fields = [
      { label: 'Nº DO COMPROVANTE', value: r.receiptCode },
      { label: 'PROTOCOLO DE MATRÍCULA', value: r.protocol },
      { label: 'ALUNO(A) / TITULAR', value: r.studentName },
      { label: 'IDIOMA & NÍVEL', value: `${r.language} (Nível ${r.level})` },
      { label: 'WHATSAPP DO CONTATO', value: r.studentPhone || 'Não informado' },
      { label: 'E-MAIL DO CONTATO', value: r.studentEmail || 'Não informado' },
      { label: 'HORÁRIO PREFERIDO', value: r.preferredSchedule || 'A combinar' },
      { label: 'DATA E HORA DA EMISSÃO', value: r.issuedAtFormatted },
    ];

    const gridTop = hlY + hlH + 34;
    const colW = (cardW - 96 - gap) / 2;
    const rowH = 114;
    const rowGap = 18;

    fields.forEach((f, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const fx = cardX + 48 + col * (colW + gap);
      const fy = gridTop + row * (rowH + rowGap);

      drawRoundedRect(ctx, fx, fy, colW, rowH, 16);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#64748B';
      ctx.font = '700 15px Montserrat, Segoe UI, Arial, sans-serif';
      ctx.fillText(f.label, fx + 22, fy + 36);

      ctx.fillStyle = '#0F172A';
      ctx.font = '700 22px Montserrat, Segoe UI, Arial, sans-serif';
      const valLines = wrapCanvasText(ctx, f.value, colW - 44, 2);
      valLines.forEach((line, li) => {
        ctx.fillText(line, fx + 22, fy + 72 + li * 26);
      });
    });

    const footY = gridTop + 4 * (rowH + rowGap) + 26;
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(cardX + 48, footY);
    ctx.lineTo(cardX + cardW - 48, footY);
    ctx.stroke();
    ctx.setLineDash([]);

    drawRoundedRect(ctx, cardX + 48, footY + 26, cardW - 96, 86, 18);
    ctx.fillStyle = '#F0FDFA';
    ctx.fill();
    ctx.strokeStyle = '#99F6E4';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#005F6B';
    ctx.font = '800 16px Montserrat, Segoe UI, Arial, sans-serif';
    ctx.fillText('CÓDIGO DE AUTENTICAÇÃO DIGITAL', cardX + 74, footY + 58);

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 24px Consolas, Courier New, monospace';
    ctx.fillText(r.authCode, cardX + 74, footY + 92);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#007C89';
    ctx.font = '700 18px Montserrat, Segoe UI, Arial, sans-serif';
    ctx.fillText('salemanyreyes-idiomas.web.app', cardX + cardW - 74, footY + 76);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = '500 16px Montserrat, Segoe UI, Arial, sans-serif';
    ctx.fillText(
      'Documento emitido eletronicamente pela plataforma SAlemanyReyes. Garantia legal de 7 dias conforme Art. 49 do CDC.',
      cardX + 48,
      footY + 148
    );

    ctx.restore();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
    ctx.strokeStyle = '#007C89';
    ctx.lineWidth = 4;
    ctx.stroke();

    return canvas;
  }

  function canvasToBlob(canvas, mimeType, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Falha ao gerar arquivo do comprovante.'));
        },
        mimeType,
        quality
      );
    });
  }

  function buildPdfBlobFromJpegBytes(jpegBytes, imgW, imgH) {
    const pageW = 595.28;
    const pageH = 841.89;
    const margin = 24;
    const maxW = pageW - margin * 2;
    const maxH = pageH - margin * 2;
    const scale = Math.min(maxW / imgW, maxH / imgH);
    const drawW = (imgW * scale).toFixed(2);
    const drawH = (imgH * scale).toFixed(2);
    const drawX = ((pageW - Number(drawW)) / 2).toFixed(2);
    const drawY = ((pageH - Number(drawH)) / 2).toFixed(2);

    const enc = new TextEncoder();
    const parts = [];
    const offsets = [0];
    let byteLen = 0;

    const pushStr = (s) => {
      const b = enc.encode(s);
      parts.push(b);
      byteLen += b.length;
    };
    const pushBytes = (b) => {
      parts.push(b);
      byteLen += b.length;
    };

    pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

    offsets.push(byteLen);
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    offsets.push(byteLen);
    pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

    offsets.push(byteLen);
    pushStr(
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
    );

    offsets.push(byteLen);
    pushStr(
      `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');

    const contentStream = `q\n${drawW} 0 0 ${drawH} ${drawX} ${drawY} cm\n/Im0 Do\nQ\n`;
    offsets.push(byteLen);
    pushStr(`5 0 obj\n<< /Length ${enc.encode(contentStream).length} >>\nstream\n${contentStream}endstream\nendobj\n`);

    const xrefOffset = byteLen;
    pushStr(`xref\n0 ${offsets.length}\n`);
    pushStr('0000000000 65535 f \n');
    for (let i = 1; i < offsets.length; i++) {
      pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

    return new Blob(parts, { type: 'application/pdf' });
  }

  async function generateReceiptJpegBlob(receipt) {
    const canvas = renderReceiptToCanvas(receipt);
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.93);
    return { blob, canvas, width: canvas.width, height: canvas.height };
  }

  async function generateReceiptPdfBlob(receipt) {
    const { blob: jpegBlob, width: imgW, height: imgH } = await generateReceiptJpegBlob(receipt);
    const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
    return buildPdfBlobFromJpegBytes(jpegBytes, imgW, imgH);
  }

  // Pré-gera JPEG, PNG (para Ctrl+V) e PDF em memória para uso síncrono no clique (zero bloqueio de pop-up!)
  async function prebuildReceiptFiles(receipt) {
    const canvas = renderReceiptToCanvas(receipt);
    const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', 0.93);
    const pngBlob = await canvasToBlob(canvas, 'image/png', 1);
    const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
    const pdfBlob = buildPdfBlobFromJpegBytes(jpegBytes, canvas.width, canvas.height);
    const jpegName = buildReceiptFilename(receipt, 'jpg');
    const pdfName = buildReceiptFilename(receipt, 'pdf');
    return {
      jpegBlob,
      pngBlob,
      pdfBlob,
      jpegName,
      pdfName,
      jpegFile: new File([jpegBlob], jpegName, { type: 'image/jpeg' }),
      pdfFile: new File([pdfBlob], pdfName, { type: 'application/pdf' }),
    };
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = String(reader.result || '');
        const idx = res.indexOf(',');
        resolve(idx !== -1 ? res.slice(idx + 1) : res);
      };
      reader.onerror = () => reject(new Error('Falha ao converter arquivo para Base64.'));
      reader.readAsDataURL(blob);
    });
  }

  async function dispatchReceiptAutomation(receipt, automationSettings = {}, checkoutSettings = {}, cachedFiles = null) {
    const r = receipt && receipt.receiptCode ? receipt : buildReceiptData(receipt, checkoutSettings);
    const webhookUrl = String(automationSettings.webhookUrl || '').trim();
    if (!webhookUrl || !webhookUrl.startsWith('https://')) {
      return {
        ok: false,
        skipped: true,
        error: 'URL do Webhook de Automação não configurada (configure em Planos & Pagamento Seguro).',
      };
    }

    const fileFormat = ['pdf_and_jpeg', 'pdf', 'jpeg'].includes(automationSettings.fileFormat)
      ? automationSettings.fileFormat
      : 'pdf_and_jpeg';

    const files = cachedFiles || (await prebuildReceiptFiles(r));
    const needPdf = fileFormat === 'pdf_and_jpeg' || fileFormat === 'pdf';
    const needJpeg = fileFormat === 'pdf_and_jpeg' || fileFormat === 'jpeg';

    const [pdfBase64, jpegBase64] = await Promise.all([
      needPdf ? blobToBase64(files.pdfBlob) : Promise.resolve(''),
      needJpeg ? blobToBase64(files.jpegBlob) : Promise.resolve(''),
    ]);

    const payload = {
      secret: String(automationSettings.secret || '').trim(),
      source: 'SAlemanyReyes',
      sendEmail: automationSettings.sendEmail !== false,
      sendWhatsapp: Boolean(automationSettings.sendWhatsapp),
      ccSchoolEmail: automationSettings.ccSchoolEmail !== false,
      fileFormat,
      receipt: r,
      pdfFilename: files.pdfName,
      pdfBase64,
      jpegFilename: files.jpegName,
      jpegBase64,
      whatsappText: formatReceiptWhatsAppText(r),
      plainText: formatReceiptPlainText(r),
    };

    const isAppsScript = webhookUrl.includes('script.google.com') || webhookUrl.includes('script.googleusercontent.com');
    const resp = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        // text/plain evita preflight CORS OPTIONS no Google Apps Script enquanto mantém JSON válido no body
        'Content-Type': isAppsScript ? 'text/plain;charset=utf-8' : 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const rawText = await resp.text().catch(() => '');
    let parsed = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {}

    if (!resp.ok) {
      return {
        ok: false,
        error: (parsed && parsed.error) || `Erro HTTP ${resp.status} no servidor de automação.`,
      };
    }

    if (parsed && typeof parsed.ok === 'boolean') {
      return parsed;
    }

    return {
      ok: true,
      emailSent: payload.sendEmail,
      emailTarget: r.studentEmail || '',
      whatsappSent: payload.sendWhatsapp,
      whatsappTarget: r.studentPhone || '',
      attachmentsCount: (needPdf ? 1 : 0) + (needJpeg ? 1 : 0),
      warnings: [],
    };
  }

  function getAppsScriptTemplate(secret = '', schoolEmail = 'alemanyjrsamuel@gmail.com') {
    const safeSecret = String(secret || 'TROQUE_ESTA_CHAVE_SECRETA_AQUI').replace(/'/g, "\\'");
    const safeEmail = String(schoolEmail || 'alemanyjrsamuel@gmail.com').replace(/'/g, "\\'");
    return `/**
 * SAlemanyReyes — Automação de Envio de Comprovantes (PDF + JPEG)
 * 100% Gratuito via Google Apps Script (Gmail) + Suporte Opcional WhatsApp API
 */
const CONFIG = {
  AUTOMATION_SECRET: '${safeSecret}',
  SCHOOL_EMAIL: '${safeEmail}',
  SCHOOL_NAME: 'SAlemanyReyes — Ensino de Idiomas Online',
  // WhatsApp automático opcional: 'none' | 'evolution' | 'zapi' | 'meta_cloud'
  WHATSAPP_PROVIDER: 'none',
  EVOLUTION_BASE_URL: '',
  EVOLUTION_INSTANCE: '',
  EVOLUTION_API_KEY: '',
  ZAPI_INSTANCE_ID: '',
  ZAPI_TOKEN: '',
  ZAPI_CLIENT_TOKEN: '',
  META_PHONE_NUMBER_ID: '',
  META_ACCESS_TOKEN: '',
};

function doGet() {
  return jsonResponse({ ok: true, service: 'SAlemanyReyes AutoReceipt', status: 'online' });
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const expectedSecret = String(CONFIG.AUTOMATION_SECRET || '').trim();
    if (expectedSecret && expectedSecret !== 'TROQUE_ESTA_CHAVE_SECRETA_AQUI') {
      if (String(body.secret || '').trim() !== expectedSecret) {
        return jsonResponse({ ok: false, error: 'Chave secreta inválida.' });
      }
    }

    const receipt = body.receipt || {};
    const sendEmail = body.sendEmail !== false;
    const sendWhatsapp = Boolean(body.sendWhatsapp);
    const ccSchoolEmail = Boolean(body.ccSchoolEmail);
    const fileFormat = String(body.fileFormat || 'pdf_and_jpeg');

    const attachments = [];
    if ((fileFormat === 'pdf_and_jpeg' || fileFormat === 'pdf') && body.pdfBase64) {
      attachments.push(Utilities.newBlob(Utilities.base64Decode(body.pdfBase64), 'application/pdf', body.pdfFilename || 'Comprovante_SAlemanyReyes.pdf'));
    }
    if ((fileFormat === 'pdf_and_jpeg' || fileFormat === 'jpeg') && body.jpegBase64) {
      attachments.push(Utilities.newBlob(Utilities.base64Decode(body.jpegBase64), 'image/jpeg', body.jpegFilename || 'Comprovante_SAlemanyReyes.jpg'));
    }

    const result = { ok: true, emailSent: false, emailTarget: '', whatsappSent: false, whatsappTarget: '', attachmentsCount: attachments.length, warnings: [] };

    const studentEmail = String(receipt.studentEmail || '').trim();
    if (sendEmail) {
      if (!studentEmail || studentEmail.indexOf('@') === -1) {
        result.warnings.push('Aluno sem e-mail válido.');
      } else {
        const subject = 'Comprovante de Matrícula e Pagamento — ' + (receipt.planName || 'Plano') + ' (' + (receipt.amountFormatted || '') + ') — SAlemanyReyes';
        const mailOpts = { name: CONFIG.SCHOOL_NAME, htmlBody: buildReceiptEmailHtml_(receipt), attachments: attachments };
        if (ccSchoolEmail && CONFIG.SCHOOL_EMAIL && CONFIG.SCHOOL_EMAIL.toLowerCase() !== studentEmail.toLowerCase()) {
          mailOpts.cc = CONFIG.SCHOOL_EMAIL;
        }
        GmailApp.sendEmail(studentEmail, subject, String(body.plainText || 'Segue seu comprovante em anexo.'), mailOpts);
        result.emailSent = true;
        result.emailTarget = studentEmail;
      }
    }

    const cleanPhone = normalizePhoneBR_(receipt.studentPhone);
    if (sendWhatsapp) {
      if (CONFIG.WHATSAPP_PROVIDER === 'none') {
        result.warnings.push('Defina WHATSAPP_PROVIDER (evolution, zapi ou meta_cloud) no Apps Script para enviar via WhatsApp API.');
      } else if (!cleanPhone) {
        result.warnings.push('Aluno sem WhatsApp válido com DDD.');
      } else {
        try {
          sendViaWhatsappProvider_(cleanPhone, String(body.whatsappText || body.plainText || ''), body, fileFormat);
          result.whatsappSent = true;
          result.whatsappTarget = cleanPhone;
        } catch (waErr) {
          result.warnings.push('Erro WhatsApp: ' + String(waErr && waErr.message ? waErr.message : waErr));
        }
      }
    }

    if (!result.emailSent && !result.whatsappSent) {
      result.ok = false;
      result.error = result.warnings.join(' | ') || 'Nenhum canal conseguiu enviar.';
    }
    return jsonResponse(result);
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function normalizePhoneBR_(phone) {
  const digits = String(phone || '').replace(/\\D/g, '');
  if (digits.length < 10) return '';
  return digits.indexOf('55') === 0 ? digits : '55' + digits;
}

function sendViaWhatsappProvider_(phoneE164, caption, body, fileFormat) {
  const preferPdf = fileFormat === 'pdf';
  const useBase64 = preferPdf ? body.pdfBase64 : (body.jpegBase64 || body.pdfBase64);
  const useMime = preferPdf ? 'application/pdf' : (body.jpegBase64 ? 'image/jpeg' : 'application/pdf');
  const useFileName = preferPdf ? (body.pdfFilename || 'Comprovante.pdf') : (body.jpegFilename || 'Comprovante.jpg');

  if (CONFIG.WHATSAPP_PROVIDER === 'evolution') {
    const url = CONFIG.EVOLUTION_BASE_URL.replace(/\\/$/, '') + '/message/sendMedia/' + encodeURIComponent(CONFIG.EVOLUTION_INSTANCE);
    const resp = UrlFetchApp.fetch(url, {
      method: 'post', contentType: 'application/json', headers: { apikey: CONFIG.EVOLUTION_API_KEY },
      payload: JSON.stringify({ number: phoneE164, mediatype: useMime === 'application/pdf' ? 'document' : 'image', mimetype: useMime, caption: caption, media: useBase64, fileName: useFileName }),
      muteHttpExceptions: true,
    });
    if (resp.getResponseCode() >= 300) throw new Error('Evolution HTTP ' + resp.getResponseCode());
  } else if (CONFIG.WHATSAPP_PROVIDER === 'zapi') {
    const base = 'https://api.z-api.io/instances/' + encodeURIComponent(CONFIG.ZAPI_INSTANCE_ID) + '/token/' + encodeURIComponent(CONFIG.ZAPI_TOKEN);
    const isPdf = useMime === 'application/pdf';
    const dataUri = 'data:' + useMime + ';base64,' + useBase64;
    const headers = CONFIG.ZAPI_CLIENT_TOKEN ? { 'Client-Token': CONFIG.ZAPI_CLIENT_TOKEN } : {};
    const resp = UrlFetchApp.fetch(isPdf ? base + '/send-document/pdf' : base + '/send-image', {
      method: 'post', contentType: 'application/json', headers: headers,
      payload: JSON.stringify(isPdf ? { phone: phoneE164, document: dataUri, fileName: useFileName, caption: caption } : { phone: phoneE164, image: dataUri, caption: caption }),
      muteHttpExceptions: true,
    });
    if (resp.getResponseCode() >= 300) throw new Error('Z-API HTTP ' + resp.getResponseCode());
  } else if (CONFIG.WHATSAPP_PROVIDER === 'meta_cloud') {
    const mediaBlob = Utilities.newBlob(Utilities.base64Decode(useBase64), useMime, useFileName);
    const up = UrlFetchApp.fetch('https://graph.facebook.com/v21.0/' + encodeURIComponent(CONFIG.META_PHONE_NUMBER_ID) + '/media', {
      method: 'post', headers: { Authorization: 'Bearer ' + CONFIG.META_ACCESS_TOKEN },
      payload: { messaging_product: 'whatsapp', type: useMime, file: mediaBlob }, muteHttpExceptions: true,
    });
    const upJson = JSON.parse(up.getContentText() || '{}');
    if (up.getResponseCode() >= 300 || !upJson.id) throw new Error('Meta Upload falhou');
    const isPdf = useMime === 'application/pdf';
    const msg = { messaging_product: 'whatsapp', to: phoneE164, type: isPdf ? 'document' : 'image' };
    msg[isPdf ? 'document' : 'image'] = isPdf ? { id: upJson.id, filename: useFileName, caption: caption } : { id: upJson.id, caption: caption };
    const send = UrlFetchApp.fetch('https://graph.facebook.com/v21.0/' + encodeURIComponent(CONFIG.META_PHONE_NUMBER_ID) + '/messages', {
      method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + CONFIG.META_ACCESS_TOKEN },
      payload: JSON.stringify(msg), muteHttpExceptions: true,
    });
    if (send.getResponseCode() >= 300) throw new Error('Meta Send falhou');
  }
}

function buildReceiptEmailHtml_(r) {
  function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  return '<div style="font-family:Segoe UI,Arial,sans-serif;background:#f3f8f9;padding:24px;"><div style="max-width:620px;margin:0 auto;background:#fff;border:2px solid #007C89;border-radius:16px;overflow:hidden;"><div style="background:linear-gradient(120deg,#005662,#007C89,#00B4C6);color:#fff;padding:22px 24px;"><div style="font-size:11px;letter-spacing:0.14em;color:#cffafe;font-weight:700;">COMPROVANTE OFICIAL DE MATRÍCULA E PAGAMENTO</div><h2 style="margin:6px 0 4px;font-size:20px;">' + esc(r.legalName || 'SAlemanyReyes — Ensino de Idiomas Online') + '</h2><div style="font-size:12px;">CNPJ: ' + esc(r.cnpj || '66.454.598/0001-05') + ' • Prof. Samuel Alemany Reyes</div></div><div style="padding:22px 24px;color:#111827;"><p style="margin:0 0 14px;font-size:14px;">Olá, <strong>' + esc(r.studentName) + '</strong>! Seu pagamento foi confirmado. Seu comprovante segue <strong>anexado neste e-mail</strong>.</p><p><strong>Plano:</strong> ' + esc(r.planName) + ' (' + esc(r.billingCycle) + ' · ' + esc(r.sessionsLabel) + ')<br/><strong>Valor Pago:</strong> <span style="color:#ea580c;font-weight:800;">' + esc(r.amountFormatted) + '</span> (' + esc(r.paymentMethodLabel) + ')<br/><strong>Protocolo:</strong> ' + esc(r.protocol) + ' | <strong>Comprovante:</strong> ' + esc(r.receiptCode) + '<br/><strong>Autenticação:</strong> <code>' + esc(r.authCode) + '</code></p><p style="margin-top:18px;text-align:center;"><a href="https://salemanyreyes-idiomas.web.app/agendar" style="display:inline-block;padding:12px 22px;background:#F95F00;color:#fff;text-decoration:none;border-radius:999px;font-weight:800;">AGENDAR MINHAS AULAS →</a></p></div></div></div>';
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function buildReceiptFilename(receipt, ext) {
    const safeCode = String(receipt.receiptCode || 'COMPROVANTE').replace(/[^a-zA-Z0-9_-]/g, '');
    const digits = String(receipt.studentPhone || '').replace(/\D/g, '').slice(-9);
    return `Comprovante_SAlemanyReyes_${safeCode}${digits ? `_${digits}` : ''}.${ext}`;
  }

  async function downloadReceiptJpeg(receipt, onToast, cached) {
    const r = receipt.receiptCode ? receipt : buildReceiptData(receipt);
    const blob = cached?.jpegBlob || (await generateReceiptJpegBlob(r)).blob;
    const filename = cached?.jpegName || buildReceiptFilename(r, 'jpg');
    triggerBlobDownload(blob, filename);
    if (onToast) onToast(`Imagem JPEG salva: ${filename}`, 'success');
    return { blob, filename };
  }

  async function downloadReceiptPdf(receipt, onToast, cached) {
    const r = receipt.receiptCode ? receipt : buildReceiptData(receipt);
    const blob = cached?.pdfBlob || (await generateReceiptPdfBlob(r));
    const filename = cached?.pdfName || buildReceiptFilename(r, 'pdf');
    triggerBlobDownload(blob, filename);
    if (onToast) onToast(`Arquivo PDF salvo: ${filename}`, 'success');
    return { blob, filename };
  }

  function buildReceiptCardHtml(receipt) {
    const r = receipt.receiptCode ? receipt : buildReceiptData(receipt);
    const badgeClass = r.isPaid ? 'paid' : 'pending';
    const badgeText = r.isPaid ? '✓ PAGAMENTO CONFIRMADO' : '⏳ MATRÍCULA REGISTRADA · AGUARDANDO CONFIRMAÇÃO BANCÁRIA';
    return `
      <div class="sr-receipt-card">
        <div class="sr-receipt-top">
          <div>
            <span class="sr-receipt-kicker">COMPROVANTE OFICIAL DE MATRÍCULA E PAGAMENTO</span>
            <h3 class="sr-receipt-brand">${escapeHtml(r.legalName)}</h3>
            <p class="sr-receipt-cnpj">CNPJ: ${escapeHtml(r.cnpj)} • Prof. Samuel Alemany Reyes</p>
          </div>
          <span class="sr-receipt-status ${badgeClass}">${badgeText}</span>
        </div>

        ${r.isExample ? `
          <div class="sr-receipt-example-banner">
            💡 <strong>Exemplo demonstrativo baseado no PIX de teste de R$ 1,00</strong> — você pode alterar o WhatsApp de destino abaixo para testar o envio do PDF/JPEG para qualquer número.
          </div>
        ` : ''}

        <div class="sr-receipt-highlight-row">
          <div class="sr-receipt-highlight-box">
            <span>TIPO DE PLANO SELECIONADO</span>
            <strong>${escapeHtml(r.planName)}</strong>
            <small>${escapeHtml(r.billingCycle)} · ${escapeHtml(r.sessionsLabel)}</small>
          </div>
          <div class="sr-receipt-highlight-box amount">
            <span>VALOR PAGO</span>
            <strong>${escapeHtml(r.amountFormatted)}</strong>
            <small>${escapeHtml(r.paymentMethodLabel)}</small>
          </div>
        </div>

        <div class="sr-receipt-grid">
          <div class="sr-receipt-field">
            <span>Nº DO COMPROVANTE</span>
            <strong>${escapeHtml(r.receiptCode)}</strong>
          </div>
          <div class="sr-receipt-field">
            <span>PROTOCOLO DE MATRÍCULA</span>
            <strong>${escapeHtml(r.protocol)}</strong>
          </div>
          <div class="sr-receipt-field">
            <span>ALUNO(A) / TITULAR</span>
            <strong>${escapeHtml(r.studentName)}</strong>
          </div>
          <div class="sr-receipt-field">
            <span>IDIOMA & NÍVEL</span>
            <strong>${escapeHtml(r.language)} (${escapeHtml(r.level)})</strong>
          </div>
          <div class="sr-receipt-field">
            <span>WHATSAPP DO CONTATO</span>
            <strong id="srCardPhoneDisplay">${escapeHtml(r.studentPhone || 'Não informado')}</strong>
          </div>
          <div class="sr-receipt-field">
            <span>E-MAIL DO CONTATO</span>
            <strong>${escapeHtml(r.studentEmail || 'Não informado')}</strong>
          </div>
          <div class="sr-receipt-field">
            <span>DATA E HORA</span>
            <strong>${escapeHtml(r.issuedAtFormatted)}</strong>
          </div>
          <div class="sr-receipt-field">
            <span>AUTENTICAÇÃO DIGITAL</span>
            <code>${escapeHtml(r.authCode)}</code>
          </div>
        </div>
      </div>
    `;
  }

  function printReceiptPdf(receipt) {
    const r = receipt.receiptCode ? receipt : buildReceiptData(receipt);
    downloadReceiptPdf(r);
  }

  function ensureReceiptModal() {
    let overlay = document.getElementById('srReceiptModalOverlay');
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = 'srReceiptModalOverlay';
    overlay.className = 'modal-overlay hidden';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'srReceiptModalTitle');
    overlay.innerHTML = `
      <div class="modal modal-lg sr-receipt-modal">
        <div class="modal-header sr-receipt-modal-head">
          <div>
            <h2 class="modal-title" id="srReceiptModalTitle">Comprovante de Matrícula e Pagamento</h2>
            <p class="modal-subtitle" id="srReceiptModalSub">Gerado automaticamente em PDF e JPEG para o contato do aluno</p>
          </div>
          <button type="button" class="icon-btn" id="srCloseReceiptModalBtn" aria-label="Fechar comprovante">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body" id="srReceiptModalBody"></div>
      </div>
    `;
    document.body.appendChild(overlay);

    const close = () => overlay.classList.add('hidden');
    overlay.querySelector('#srCloseReceiptModalBtn').addEventListener('click', close);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !overlay.classList.contains('hidden')) close();
    });

    return overlay;
  }

  function openReceiptModal(input, options = {}) {
    const checkoutSettings = options.checkoutSettings || {};
    const automationSettings = options.automationSettings || null;
    const onAutoDispatched = typeof options.onAutoDispatched === 'function' ? options.onAutoDispatched : null;
    const hasAutoWebhook = Boolean(automationSettings && automationSettings.webhookUrl && automationSettings.webhookUrl.startsWith('https://'));
    let receipt = input && input.receiptCode ? { ...input } : buildReceiptData(input, checkoutSettings);
    const mode = options.mode || 'admin';
    const onToast = typeof options.onToast === 'function' ? options.onToast : null;

    const overlay = ensureReceiptModal();
    const titleEl = overlay.querySelector('#srReceiptModalTitle');
    const subEl = overlay.querySelector('#srReceiptModalSub');
    const bodyEl = overlay.querySelector('#srReceiptModalBody');

    titleEl.textContent = receipt.isExample
      ? 'Comprovante Oficial (PDF / JPEG) — Exemplo PIX R$ 1,00'
      : `Comprovante de Matrícula — ${receipt.studentName}`;
    subEl.textContent =
      mode === 'admin'
        ? `Pronto em PDF e JPEG para enviar ao contato (${receipt.studentPhone || receipt.studentEmail || 'informe o WhatsApp abaixo'})`
        : `Protocolo ${receipt.protocol} • ${receipt.planName} • ${receipt.amountFormatted}`;

    const studentEmailUrl = getStudentEmailUrl(receipt);
    const initialWaHref =
      mode === 'student'
        ? getStudentWhatsAppUrl(receipt) || getSchoolWhatsAppUrl(receipt, checkoutSettings)
        : getStudentWhatsAppUrl(receipt) || '#';

    bodyEl.innerHTML = `
      ${buildReceiptCardHtml(receipt)}

      <div class="sr-receipt-delivery-box">
        ${mode === 'admin' ? `
          <div class="sr-auto-dispatch-bar ${hasAutoWebhook ? 'configured' : 'unconfigured'}" id="srAutoDispatchBar">
            <div id="srAutoDispatchStatus">
              ${hasAutoWebhook
                ? (options.autoDispatchOnOpen
                    ? '⏳ <strong>Enviando automaticamente em segundo plano...</strong> Gerando PDF/JPEG e disparando para o contato.'
                    : '⚡ <strong>Automação conectada!</strong> Clique ao lado para disparar o PDF/JPEG automaticamente sem abrir WhatsApp/E-mail.')
                : '⚡ <strong>Envio 100% automático disponível:</strong> ative em <em>Matrículas Online → Planos & Pagamento Seguro → Automação de Envio</em> (2 min, gratuito via Gmail/WhatsApp API).'}
            </div>
            ${hasAutoWebhook ? `
              <button type="button" class="sr-receipt-btn sr-receipt-btn-orange" id="srTriggerAutoSendBtn">
                ⚡ Enviar Automaticamente Agora
              </button>
            ` : ''}
          </div>
        ` : ''}

        <div class="sr-receipt-delivery-title">
          ${mode === 'admin' ? '📲 Opções rápidas de envio/download (PDF e JPEG):' : '📲 Salvar ou enviar seu comprovante em JPEG ou PDF:'}
        </div>

        <div class="sr-receipt-phone-row">
          <label for="srTargetWhatsappInput">WhatsApp de destino:</label>
          <input type="tel" id="srTargetWhatsappInput" class="input sr-receipt-phone-input" value="${escapeHtml(receipt.studentPhone || '')}" placeholder="Ex: (21) 98720-4633" />
          <span class="sr-receipt-ready-pill" id="srFilesReadyPill">⏳ Preparando PDF e JPEG...</span>
        </div>

        <div class="sr-receipt-actions">
          <a href="${escapeHtml(initialWaHref)}" target="_blank" rel="noopener noreferrer" class="sr-receipt-btn sr-receipt-btn-wa" id="srSendJpegWaBtn">
            🖼️ Enviar JPEG no WhatsApp
          </a>
          <a href="${escapeHtml(initialWaHref)}" target="_blank" rel="noopener noreferrer" class="sr-receipt-btn sr-receipt-btn-wa-outline" id="srSendPdfWaBtn">
            📄 Enviar PDF no WhatsApp
          </a>
          <button type="button" class="sr-receipt-btn sr-receipt-btn-orange" id="srDownloadPdfDirectBtn">
            📄 Baixar PDF (.pdf)
          </button>
          <button type="button" class="sr-receipt-btn sr-receipt-btn-orange" id="srDownloadJpegDirectBtn">
            🖼️ Baixar JPEG (.jpg)
          </button>
          ${studentEmailUrl ? `
            <a href="${escapeHtml(studentEmailUrl)}" class="sr-receipt-btn sr-receipt-btn-outline">
              ✉️ E-mail (${escapeHtml(receipt.studentEmail)})
            </a>
          ` : ''}
          <button type="button" class="sr-receipt-btn sr-receipt-btn-outline" id="srCopyReceiptTextBtn">
            📋 Copiar Texto
          </button>
        </div>

        <div class="sr-receipt-feedback hidden" id="srReceiptFeedbackBox"></div>

        <p class="sr-receipt-tip-note">
          💡 <strong>No celular:</strong> anexa o arquivo JPEG ou PDF direto no compartilhamento do WhatsApp. <strong>No computador:</strong> baixa o arquivo automaticamente (no JPEG também copia para <code>Ctrl+V</code>) e abre a conversa do WhatsApp do contato — basta colar (<code>Ctrl+V</code>) ou anexar o arquivo baixado e clicar em Enviar.
        </p>
        <details class="sr-receipt-preview-details">
          <summary>Visualizar mensagem formatada que vai para o contato</summary>
          <pre class="sr-receipt-text-preview" id="srReceiptTextPre">${escapeHtml(formatReceiptWhatsAppText(receipt))}</pre>
        </details>
      </div>
    `;

    const phoneInput = bodyEl.querySelector('#srTargetWhatsappInput');
    const cardPhoneDisplay = bodyEl.querySelector('#srCardPhoneDisplay');
    const readyPill = bodyEl.querySelector('#srFilesReadyPill');
    const jpegWaLink = bodyEl.querySelector('#srSendJpegWaBtn');
    const pdfWaLink = bodyEl.querySelector('#srSendPdfWaBtn');
    const feedbackBox = bodyEl.querySelector('#srReceiptFeedbackBox');
    const textPre = bodyEl.querySelector('#srReceiptTextPre');
    const autoStatusEl = bodyEl.querySelector('#srAutoDispatchStatus');
    const autoTriggerBtn = bodyEl.querySelector('#srTriggerAutoSendBtn');

    async function runAutoDispatch() {
      if (!hasAutoWebhook) return;
      if (autoTriggerBtn) {
        autoTriggerBtn.disabled = true;
        autoTriggerBtn.textContent = '⏳ Enviando...';
      }
      if (autoStatusEl) {
        autoStatusEl.innerHTML = '⏳ <strong>Enviando automaticamente...</strong> Anexando PDF/JPEG e disparando para o contato.';
      }
      try {
        const res = await dispatchReceiptAutomation(receipt, automationSettings, checkoutSettings, cachedFiles);
        if (res.ok) {
          const channels = [];
          if (res.emailSent) channels.push(`E-mail (${escapeHtml(res.emailTarget || receipt.studentEmail)})`);
          if (res.whatsappSent) channels.push(`WhatsApp (${escapeHtml(res.whatsappTarget || receipt.studentPhone)})`);
          const warnTxt = Array.isArray(res.warnings) && res.warnings.length ? `<br/><small>Aviso: ${escapeHtml(res.warnings.join(' • '))}</small>` : '';
          if (autoStatusEl) {
            autoStatusEl.innerHTML = `✅ <strong>Enviado automaticamente com ${res.attachmentsCount || 1} anexo(s)!</strong> Entregue via: ${channels.join(' + ') || 'Webhook'}.${warnTxt}`;
          }
          if (onToast) onToast(`Comprovante enviado automaticamente via ${channels.join(' + ') || 'automação'}!`, 'success');
          if (onAutoDispatched) onAutoDispatched(res, receipt);
        } else {
          if (autoStatusEl) {
            autoStatusEl.innerHTML = `⚠️ <strong>Falha no envio automático:</strong> ${escapeHtml(res.error || 'Verifique a URL e a chave secreta da automação.')}`;
          }
          if (onToast) onToast(res.error || 'Falha no envio automático.', 'error');
        }
      } catch (err) {
        const msg = err?.message || 'Não foi possível conectar ao webhook de automação.';
        if (autoStatusEl) {
          autoStatusEl.innerHTML = `⚠️ <strong>Erro de conexão com a automação:</strong> ${escapeHtml(msg)}`;
        }
        if (onToast) onToast(msg, 'error');
      } finally {
        if (autoTriggerBtn) {
          autoTriggerBtn.disabled = false;
          autoTriggerBtn.textContent = '⚡ Reenviar Automaticamente';
        }
      }
    }

    autoTriggerBtn?.addEventListener('click', runAutoDispatch);

    let cachedFiles = null;
    let buildToken = 0;

    function getCurrentTargetUrl() {
      const typedPhone = phoneInput ? phoneInput.value.trim() : receipt.studentPhone;
      if (mode === 'student') {
        return getStudentWhatsAppUrl(receipt, typedPhone) || getSchoolWhatsAppUrl(receipt, checkoutSettings);
      }
      return getStudentWhatsAppUrl(receipt, typedPhone);
    }

    function syncWhatsAppLinks() {
      const url = getCurrentTargetUrl();
      if (jpegWaLink) jpegWaLink.href = url || '#';
      if (pdfWaLink) pdfWaLink.href = url || '#';
      if (textPre) textPre.textContent = formatReceiptWhatsAppText(receipt);
    }

    async function rebuildCache() {
      const token = ++buildToken;
      if (readyPill) readyPill.textContent = '⏳ Gerando PDF e JPEG...';
      try {
        const built = await prebuildReceiptFiles(receipt);
        if (token !== buildToken) return;
        cachedFiles = built;
        if (readyPill) readyPill.textContent = '✓ PDF e JPEG prontos';
      } catch {
        if (readyPill) readyPill.textContent = '✓ Pronto';
      }
    }

    let phoneDebounce = null;
    phoneInput?.addEventListener('input', () => {
      receipt = {
        ...receipt,
        studentPhone: formatPhoneDisplayBR(phoneInput.value) || phoneInput.value.trim(),
      };
      if (cardPhoneDisplay) cardPhoneDisplay.textContent = receipt.studentPhone || 'Não informado';
      syncWhatsAppLinks();
      clearTimeout(phoneDebounce);
      phoneDebounce = setTimeout(rebuildCache, 250);
    });

    function showFeedback(html) {
      if (!feedbackBox) return;
      feedbackBox.innerHTML = html;
      feedbackBox.classList.remove('hidden');
    }

    function handleSendLinkClick(ev, format) {
      const targetUrl = getCurrentTargetUrl();
      if (!targetUrl) {
        ev.preventDefault();
        phoneInput?.focus();
        showFeedback('⚠ Informe um número de WhatsApp válido com DDD (ex.: <strong>21 98720-4633</strong>) para abrir o WhatsApp do contato.');
        if (onToast) onToast('Informe um WhatsApp com DDD (ex: 21 98720-4633).', 'error');
        return;
      }

      const isPdf = format === 'pdf';
      const file = cachedFiles ? (isPdf ? cachedFiles.pdfFile : cachedFiles.jpegFile) : null;
      const blob = cachedFiles ? (isPdf ? cachedFiles.pdfBlob : cachedFiles.jpegBlob) : null;
      const filename = cachedFiles ? (isPdf ? cachedFiles.pdfName : cachedFiles.jpegName) : buildReceiptFilename(receipt, isPdf ? 'pdf' : 'jpg');

      // No celular real com Web Share API de arquivos pronta, usa compartilhamento nativo com arquivo anexado!
      if (isMobileDevice() && file && typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        ev.preventDefault();
        navigator
          .share({
            title: `Comprovante ${receipt.receiptCode} — SAlemanyReyes`,
            text: formatReceiptWhatsAppText(receipt),
            files: [file],
          })
          .then(() => {
            showFeedback(`✅ <strong>${isPdf ? 'PDF' : 'JPEG'} compartilhado!</strong> Escolha o contato no WhatsApp para concluir o envio.`);
          })
          .catch((err) => {
            if (err && err.name === 'AbortError') return;
            window.open(targetUrl, '_blank', 'noopener,noreferrer');
          });
        return;
      }

      // No Desktop: NÃO dá preventDefault() — o próprio <a href="https://wa.me/..." target="_blank"> abre o WhatsApp
      // 100% imune a bloqueador de pop-up! Ao mesmo tempo, baixa o arquivo e (no JPEG) copia a imagem para Ctrl+V!
      if (blob) {
        triggerBlobDownload(blob, filename);
      } else {
        (isPdf ? downloadReceiptPdf(receipt) : downloadReceiptJpeg(receipt));
      }

      if (!isPdf && cachedFiles?.pngBlob && navigator.clipboard && typeof window.ClipboardItem === 'function') {
        navigator.clipboard
          .write([new ClipboardItem({ 'image/png': cachedFiles.pngBlob })])
          .then(() => {
            showFeedback(
              `✅ <strong>JPEG baixado (${escapeHtml(filename)}) e copiado!</strong> A conversa de <strong>${escapeHtml(receipt.studentPhone)}</strong> abriu no WhatsApp — aperte <strong>Ctrl+V</strong> para colar a imagem do comprovante e clique em Enviar.`
            );
          })
          .catch(() => {
            showFeedback(
              `✅ <strong>JPEG baixado (${escapeHtml(filename)})!</strong> A conversa de <strong>${escapeHtml(receipt.studentPhone)}</strong> abriu no WhatsApp — anexe o arquivo baixado e clique em Enviar.`
            );
          });
      } else {
        showFeedback(
          `✅ <strong>${isPdf ? 'PDF' : 'JPEG'} baixado (${escapeHtml(filename)})!</strong> A conversa de <strong>${escapeHtml(receipt.studentPhone)}</strong> abriu no WhatsApp — arraste ou anexe o arquivo baixado na conversa e clique em Enviar.`
        );
      }

      if (onToast) {
        onToast(
          isPdf
            ? `PDF salvo (${filename}) e WhatsApp aberto para ${receipt.studentPhone}!`
            : `JPEG salvo/copiado e WhatsApp aberto para ${receipt.studentPhone}! Use Ctrl+V no WhatsApp.`,
          'success'
        );
      }
    }

    jpegWaLink?.addEventListener('click', (ev) => handleSendLinkClick(ev, 'jpeg'));
    pdfWaLink?.addEventListener('click', (ev) => handleSendLinkClick(ev, 'pdf'));

    bodyEl.querySelector('#srDownloadPdfDirectBtn')?.addEventListener('click', () => {
      downloadReceiptPdf(receipt, onToast, cachedFiles);
    });
    bodyEl.querySelector('#srDownloadJpegDirectBtn')?.addEventListener('click', () => {
      downloadReceiptJpeg(receipt, onToast, cachedFiles);
    });
    bodyEl.querySelector('#srCopyReceiptTextBtn')?.addEventListener('click', async () => {
      const txt = formatReceiptPlainText(receipt);
      try {
        await navigator.clipboard.writeText(txt);
        if (onToast) onToast('Comprovante completo copiado!', 'success');
      } catch {
        if (onToast) onToast('Selecione e copie o texto abaixo.', 'info');
      }
    });

    syncWhatsAppLinks();
    overlay.classList.remove('hidden');

    // Pré-gera os arquivos imediatamente; se a automação estiver ativa e pedida na abertura, dispara automaticamente!
    rebuildCache().then(() => {
      if (options.autoDispatchOnOpen && hasAutoWebhook) {
        runAutoDispatch();
      } else if (options.autoDownload === 'pdf' && cachedFiles) {
        downloadReceiptPdf(receipt, onToast, cachedFiles);
      } else if (options.autoDownload === 'jpeg' && cachedFiles) {
        downloadReceiptJpeg(receipt, onToast, cachedFiles);
      }
    });

    return receipt;
  }

  window.SAlemanyReceipt = {
    buildReceiptData,
    getPix1RealExample,
    formatReceiptWhatsAppText,
    formatReceiptPlainText,
    formatReceiptNoteSummary,
    getStudentWhatsAppUrl,
    getSchoolWhatsAppUrl,
    getStudentEmailUrl,
    buildReceiptCardHtml,
    renderReceiptToCanvas,
    generateReceiptJpegBlob,
    generateReceiptPdfBlob,
    prebuildReceiptFiles,
    dispatchReceiptAutomation,
    getAppsScriptTemplate,
    downloadReceiptJpeg,
    downloadReceiptPdf,
    printReceiptPdf,
    openReceiptModal,
  };
})();
