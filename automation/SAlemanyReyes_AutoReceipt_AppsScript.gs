/**
 * ============================================================================
 * SAlemanyReyes — Automação de Envio Automático de Comprovantes (PDF + JPEG)
 * ============================================================================
 * 100% GRATUITO via Google Apps Script (Gmail) + Suporte opcional a WhatsApp API
 *
 * COMO ATIVAR (2 minutos):
 * 1. Acesse https://script.google.com com a conta Google da escola (ex.: alemanyjrsamuel@gmail.com)
 * 2. Clique em "Novo projeto", apague o conteúdo e cole TODO este código.
 * 3. Defina abaixo o valor de AUTOMATION_SECRET (a mesma chave que você vai colar no /admin).
 * 4. (Opcional) Se quiser envio 100% automático também no WhatsApp com PDF/JPEG anexado,
 *    preencha as configurações de WhatsApp abaixo (Evolution API, Z-API ou Meta Cloud API).
 * 5. Clique em "Implantar" → "Nova implantação" → Tipo: "App da Web":
 *      - Executar como: "Eu"
 *      - Quem pode acessar: "Qualquer pessoa"
 * 6. Autorize as permissões do Gmail quando o Google pedir.
 * 7. Copie a "URL do app da Web" (termina com /exec) e cole em:
 *      https://salemanyreyes-idiomas.web.app/admin → Matrículas Online → Planos & Pagamento Seguro → Automação de Envio
 * ============================================================================
 */

const CONFIG = {
  // Chave secreta compartilhada com o painel /admin da SAlemanyReyes
  AUTOMATION_SECRET: 'TROQUE_ESTA_CHAVE_SECRETA_AQUI',

  // E-mail oficial da escola para receber cópia (CC) quando ativado
  SCHOOL_EMAIL: 'alemanyjrsamuel@gmail.com',
  SCHOOL_NAME: 'SAlemanyReyes — Ensino de Idiomas Online',

  // --- WHATSAPP AUTOMÁTICO OPCIONAL (Escolha 1 provedor se quiser enviar mídia no WhatsApp sem clicar) ---
  // Opções: 'none' | 'evolution' | 'zapi' | 'meta_cloud'
  WHATSAPP_PROVIDER: 'none',

  // Se WHATSAPP_PROVIDER = 'evolution' (Evolution API v2)
  EVOLUTION_BASE_URL: '',      // ex: 'https://sua-evolution.seudominio.com'
  EVOLUTION_INSTANCE: '',      // ex: 'salemanyreyes'
  EVOLUTION_API_KEY: '',       // sua apikey global ou da instância

  // Se WHATSAPP_PROVIDER = 'zapi' (Z-API)
  ZAPI_INSTANCE_ID: '',        // ex: '3C...'
  ZAPI_TOKEN: '',              // ex: '9F...'
  ZAPI_CLIENT_TOKEN: '',       // Client-Token da conta Z-API

  // Se WHATSAPP_PROVIDER = 'meta_cloud' (WhatsApp Business Cloud API oficial da Meta)
  META_PHONE_NUMBER_ID: '',    // Phone Number ID no Meta Developers
  META_ACCESS_TOKEN: '',       // Token permanente do sistema na Meta
};

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'SAlemanyReyes AutoReceipt',
    status: 'online',
    whatsappProvider: CONFIG.WHATSAPP_PROVIDER,
  });
}

function doPost(e) {
  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const body = JSON.parse(rawBody);

    // 1. Validação da chave secreta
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
      const pdfBytes = Utilities.base64Decode(body.pdfBase64);
      attachments.push(
        Utilities.newBlob(pdfBytes, 'application/pdf', body.pdfFilename || 'Comprovante_SAlemanyReyes.pdf')
      );
    }
    if ((fileFormat === 'pdf_and_jpeg' || fileFormat === 'jpeg') && body.jpegBase64) {
      const jpgBytes = Utilities.base64Decode(body.jpegBase64);
      attachments.push(
        Utilities.newBlob(jpgBytes, 'image/jpeg', body.jpegFilename || 'Comprovante_SAlemanyReyes.jpg')
      );
    }

    const result = {
      ok: true,
      emailSent: false,
      emailTarget: '',
      whatsappSent: false,
      whatsappTarget: '',
      attachmentsCount: attachments.length,
      warnings: [],
    };

    // 2. Envio Automático por E-mail (GmailApp — 100% gratuito, com PDF e/ou JPEG anexados!)
    const studentEmail = String(receipt.studentEmail || '').trim();
    if (sendEmail) {
      if (!studentEmail || studentEmail.indexOf('@') === -1) {
        result.warnings.push('Aluno sem e-mail válido cadastrado.');
      } else {
        const subject =
          'Comprovante de Matrícula e Pagamento — ' +
          (receipt.planName || 'Plano') +
          ' (' +
          (receipt.amountFormatted || '') +
          ') — SAlemanyReyes';

        const htmlBody = buildReceiptEmailHtml_(receipt);
        const plainBody = String(body.plainText || 'Segue em anexo seu comprovante de matrícula e pagamento.');

        const mailOpts = {
          name: CONFIG.SCHOOL_NAME,
          htmlBody: htmlBody,
          attachments: attachments,
        };
        if (ccSchoolEmail && CONFIG.SCHOOL_EMAIL && CONFIG.SCHOOL_EMAIL.toLowerCase() !== studentEmail.toLowerCase()) {
          mailOpts.cc = CONFIG.SCHOOL_EMAIL;
        }

        GmailApp.sendEmail(studentEmail, subject, plainBody, mailOpts);
        result.emailSent = true;
        result.emailTarget = studentEmail;
      }
    }

    // 3. Envio Automático por WhatsApp (opcional, se um provedor WhatsApp API estiver configurado acima)
    const cleanPhone = normalizePhoneBR_(receipt.studentPhone);
    if (sendWhatsapp) {
      if (CONFIG.WHATSAPP_PROVIDER === 'none') {
        result.warnings.push(
          'WhatsApp automático não configurado no Apps Script (defina WHATSAPP_PROVIDER = evolution, zapi ou meta_cloud).'
        );
      } else if (!cleanPhone) {
        result.warnings.push('Aluno sem número de WhatsApp válido com DDD.');
      } else {
        try {
          const waCaption = String(body.whatsappText || body.plainText || 'Comprovante SAlemanyReyes');
          sendViaWhatsappProvider_(cleanPhone, waCaption, body, fileFormat);
          result.whatsappSent = true;
          result.whatsappTarget = cleanPhone;
        } catch (waErr) {
          result.warnings.push('Erro no envio WhatsApp: ' + String(waErr && waErr.message ? waErr.message : waErr));
        }
      }
    }

    if (!result.emailSent && !result.whatsappSent) {
      result.ok = false;
      result.error = result.warnings.join(' | ') || 'Nenhum canal de envio conseguiu concluir a entrega.';
    }

    return jsonResponse(result);
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: String(err && err.message ? err.message : err),
    });
  }
}

function normalizePhoneBR_(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 10) return '';
  return digits.indexOf('55') === 0 ? digits : '55' + digits;
}

function sendViaWhatsappProvider_(phoneE164, caption, body, fileFormat) {
  const preferPdf = fileFormat === 'pdf';
  const useBase64 = preferPdf ? body.pdfBase64 : (body.jpegBase64 || body.pdfBase64);
  const useMime = preferPdf ? 'application/pdf' : (body.jpegBase64 ? 'image/jpeg' : 'application/pdf');
  const useFileName = preferPdf
    ? (body.pdfFilename || 'Comprovante_SAlemanyReyes.pdf')
    : (body.jpegBase64 ? (body.jpegFilename || 'Comprovante_SAlemanyReyes.jpg') : (body.pdfFilename || 'Comprovante_SAlemanyReyes.pdf'));

  if (CONFIG.WHATSAPP_PROVIDER === 'evolution') {
    const url =
      CONFIG.EVOLUTION_BASE_URL.replace(/\/$/, '') +
      '/message/sendMedia/' +
      encodeURIComponent(CONFIG.EVOLUTION_INSTANCE);
    const payload = {
      number: phoneE164,
      mediatype: useMime === 'application/pdf' ? 'document' : 'image',
      mimetype: useMime,
      caption: caption,
      media: useBase64,
      fileName: useFileName,
    };
    const resp = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { apikey: CONFIG.EVOLUTION_API_KEY },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true,
    });
    if (resp.getResponseCode() >= 300) {
      throw new Error('Evolution API HTTP ' + resp.getResponseCode() + ': ' + resp.getContentText());
    }
    return;
  }

  if (CONFIG.WHATSAPP_PROVIDER === 'zapi') {
    const base =
      'https://api.z-api.io/instances/' +
      encodeURIComponent(CONFIG.ZAPI_INSTANCE_ID) +
      '/token/' +
      encodeURIComponent(CONFIG.ZAPI_TOKEN);
    const isPdf = useMime === 'application/pdf';
    const endpoint = isPdf ? base + '/send-document/pdf' : base + '/send-image';
    const dataUri = 'data:' + useMime + ';base64,' + useBase64;
    const payload = isPdf
      ? { phone: phoneE164, document: dataUri, fileName: useFileName, caption: caption }
      : { phone: phoneE164, image: dataUri, caption: caption };
    const headers = {};
    if (CONFIG.ZAPI_CLIENT_TOKEN) headers['Client-Token'] = CONFIG.ZAPI_CLIENT_TOKEN;
    const resp = UrlFetchApp.fetch(endpoint, {
      method: 'post',
      contentType: 'application/json',
      headers: headers,
      payload: JSON.stringify(payload),
      muteHttpExceptions: true,
    });
    if (resp.getResponseCode() >= 300) {
      throw new Error('Z-API HTTP ' + resp.getResponseCode() + ': ' + resp.getContentText());
    }
    return;
  }

  if (CONFIG.WHATSAPP_PROVIDER === 'meta_cloud') {
    // 1. Faz upload da mídia (PDF ou JPEG) para a Graph API da Meta
    const mediaBlob = Utilities.newBlob(Utilities.base64Decode(useBase64), useMime, useFileName);
    const uploadResp = UrlFetchApp.fetch(
      'https://graph.facebook.com/v21.0/' + encodeURIComponent(CONFIG.META_PHONE_NUMBER_ID) + '/media',
      {
        method: 'post',
        headers: { Authorization: 'Bearer ' + CONFIG.META_ACCESS_TOKEN },
        payload: {
          messaging_product: 'whatsapp',
          type: useMime,
          file: mediaBlob,
        },
        muteHttpExceptions: true,
      }
    );
    const uploadJson = JSON.parse(uploadResp.getContentText() || '{}');
    if (uploadResp.getResponseCode() >= 300 || !uploadJson.id) {
      throw new Error('Meta Media Upload falhou: ' + uploadResp.getContentText());
    }

    // 2. Envia a mensagem com a mídia anexada ao contato
    const isPdf = useMime === 'application/pdf';
    const msgPayload = {
      messaging_product: 'whatsapp',
      to: phoneE164,
      type: isPdf ? 'document' : 'image',
    };
    if (isPdf) {
      msgPayload.document = { id: uploadJson.id, filename: useFileName, caption: caption };
    } else {
      msgPayload.image = { id: uploadJson.id, caption: caption };
    }

    const sendResp = UrlFetchApp.fetch(
      'https://graph.facebook.com/v21.0/' + encodeURIComponent(CONFIG.META_PHONE_NUMBER_ID) + '/messages',
      {
        method: 'post',
        contentType: 'application/json',
        headers: { Authorization: 'Bearer ' + CONFIG.META_ACCESS_TOKEN },
        payload: JSON.stringify(msgPayload),
        muteHttpExceptions: true,
      }
    );
    if (sendResp.getResponseCode() >= 300) {
      throw new Error('Meta WhatsApp Send falhou: ' + sendResp.getContentText());
    }
  }
}

function buildReceiptEmailHtml_(r) {
  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
  return (
    '<div style="font-family:Segoe UI,Arial,sans-serif;background:#f3f8f9;padding:24px;">' +
    '<div style="max-width:620px;margin:0 auto;background:#ffffff;border:2px solid #007C89;border-radius:16px;overflow:hidden;">' +
    '<div style="background:linear-gradient(120deg,#005662,#007C89,#00B4C6);color:#ffffff;padding:22px 24px;">' +
    '<div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#cffafe;font-weight:700;">COMPROVANTE OFICIAL DE MATRÍCULA E PAGAMENTO</div>' +
    '<h2 style="margin:6px 0 4px;font-size:20px;">' + esc(r.legalName || 'SAlemanyReyes — Ensino de Idiomas Online') + '</h2>' +
    '<div style="font-size:12px;opacity:0.92;">CNPJ: ' + esc(r.cnpj || '66.454.598/0001-05') + ' • Prof. Samuel Alemany Reyes</div>' +
    '</div>' +
    '<div style="padding:22px 24px;color:#111827;">' +
    '<p style="margin:0 0 14px;font-size:14px;">Olá, <strong>' + esc(r.studentName) + '</strong>! Seu pagamento foi confirmado e sua matrícula está ativa. Os arquivos oficiais do comprovante seguem <strong>anexados neste e-mail</strong>.</p>' +
    '<table style="width:100%;border-collapse:collapse;margin-bottom:16px;">' +
    '<tr><td style="padding:12px;background:#ecfeff;border:1px solid #a5f3fc;border-radius:8px;width:58%;">' +
    '<div style="font-size:10px;font-weight:800;color:#005F6B;letter-spacing:0.08em;">TIPO DE PLANO SELECIONADO</div>' +
    '<div style="font-size:16px;font-weight:800;margin-top:3px;">' + esc(r.planName) + '</div>' +
    '<div style="font-size:12px;color:#475569;margin-top:2px;">' + esc(r.billingCycle) + ' • ' + esc(r.sessionsLabel) + '</div>' +
    '</td><td style="width:10px;"></td>' +
    '<td style="padding:12px;background:#fff7ed;border:1px solid #fdba74;border-radius:8px;">' +
    '<div style="font-size:10px;font-weight:800;color:#c2410c;letter-spacing:0.08em;">VALOR PAGO</div>' +
    '<div style="font-size:22px;font-weight:800;color:#ea580c;margin-top:3px;">' + esc(r.amountFormatted) + '</div>' +
    '<div style="font-size:12px;color:#7c2d12;margin-top:2px;">' + esc(r.paymentMethodLabel) + '</div>' +
    '</td></tr></table>' +
    '<div style="font-size:13px;line-height:1.7;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;">' +
    '<strong>Nº do Comprovante:</strong> ' + esc(r.receiptCode) + '<br/>' +
    '<strong>Protocolo:</strong> ' + esc(r.protocol) + '<br/>' +
    '<strong>Idioma &amp; Nível:</strong> ' + esc(r.language) + ' (' + esc(r.level) + ')<br/>' +
    '<strong>WhatsApp:</strong> ' + esc(r.studentPhone || 'Não informado') + '<br/>' +
    '<strong>Data/Hora:</strong> ' + esc(r.issuedAtFormatted) + '<br/>' +
    '<strong>Autenticação Digital:</strong> <code>' + esc(r.authCode) + '</code>' +
    '</div>' +
    '<p style="margin:18px 0 0;text-align:center;">' +
    '<a href="https://salemanyreyes-idiomas.web.app/agendar" style="display:inline-block;padding:12px 22px;background:#F95F00;color:#ffffff;text-decoration:none;border-radius:999px;font-weight:800;font-size:13px;">AGENDAR MINHAS AULAS AGORA →</a>' +
    '</p>' +
    '</div></div></div>'
  );
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
