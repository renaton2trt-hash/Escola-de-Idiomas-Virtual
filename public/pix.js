/**
 * Gerador de Payload PIX (BR Code padrão EMVCo / Banco Central do Brasil)
 * com normalização oficial DICT por tipo de chave e cálculo CRC16-CCITT (0x1021).
 * 100% client-side — nenhum dado sensível sai do navegador.
 */
(function () {
  function sanitizeAscii(str, maxLen) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9 .\-]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLen);
  }

  function isValidCpf(digits) {
    if (!/^\d{11}$/.test(digits)) return false;
    if (/^(\d)\1{10}$/.test(digits)) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
    let d1 = (sum * 10) % 11;
    if (d1 === 10) d1 = 0;
    if (d1 !== Number(digits[9])) return false;

    sum = 0;
    for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
    let d2 = (sum * 10) % 11;
    if (d2 === 10) d2 = 0;
    return d2 === Number(digits[10]);
  }

  function isUuid(str) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
  }

  function detectPixKeyType(rawKey) {
    const raw = String(rawKey || '').trim();
    if (!raw) return 'email';
    if (raw.includes('@')) return 'email';
    if (isUuid(raw)) return 'aleatoria';
    if (raw.startsWith('+')) return 'telefone';

    const digits = raw.replace(/\D/g, '');
    if (raw.includes('/') || digits.length === 14) return 'cnpj';
    if (/[()]/.test(raw)) return 'telefone';
    if (digits.length === 12 || digits.length === 13) {
      if (digits.startsWith('55')) return 'telefone';
    }
    if (digits.length === 10) return 'telefone';
    if (digits.length === 11) {
      // Se tiver formatação de CPF (pontos e hífen) ou passar na validação de CPF
      if (/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(raw)) return 'cpf';
      if (isValidCpf(digits)) return 'cpf';
      // Celular brasileiro tem DDD (11..99) + 9º dígito = 9
      if (digits[2] === '9') return 'telefone';
      return 'cpf';
    }
    return 'aleatoria';
  }

  function normalizePixKey(rawKey, forcedType = 'auto') {
    const raw = String(rawKey || '').trim();
    if (!raw) return '';

    const type = forcedType === 'auto' || !forcedType ? detectPixKeyType(raw) : forcedType;
    const digits = raw.replace(/\D/g, '');

    if (type === 'email') {
      return raw.replace(/\s+/g, '').toLowerCase();
    }
    if (type === 'aleatoria') {
      return raw.replace(/\s+/g, '').toLowerCase();
    }
    if (type === 'cpf') {
      return digits;
    }
    if (type === 'cnpj') {
      return digits;
    }
    if (type === 'telefone') {
      if (!digits) return '';
      if (raw.startsWith('+')) return `+${digits}`;
      if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
        return `+${digits}`;
      }
      if (digits.length === 10 || digits.length === 11) {
        return `+55${digits}`;
      }
      return `+${digits}`;
    }
    return raw;
  }

  function validateNormalizedPixKey(normalizedKey, type) {
    if (!normalizedKey) return { valid: true, message: '' };
    if (type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedKey)) {
      return { valid: false, message: 'Informe um e-mail válido cadastrado como chave PIX.' };
    }
    if (type === 'cpf' && !/^\d{11}$/.test(normalizedKey)) {
      return { valid: false, message: 'CPF deve conter exatamente 11 dígitos.' };
    }
    if (type === 'cnpj' && !/^\d{14}$/.test(normalizedKey)) {
      return { valid: false, message: 'CNPJ deve conter exatamente 14 dígitos.' };
    }
    if (type === 'telefone' && !/^\+55\d{10,11}$/.test(normalizedKey)) {
      return { valid: false, message: 'Telefone PIX deve ter DDD + número (ex.: (21) 99999-8888 → +5521999998888).' };
    }
    if (type === 'aleatoria' && !isUuid(normalizedKey)) {
      return { valid: false, message: 'Chave aleatória deve estar no formato UUID (xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx).' };
    }
    return { valid: true, message: '' };
  }

  function emvField(id, value) {
    const val = String(value);
    const len = String(val.length).padStart(2, '0');
    return `${id}${len}${val}`;
  }

  function crc16ccitt(payload) {
    let crc = 0xffff;
    for (let i = 0; i < payload.length; i++) {
      crc ^= payload.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        if ((crc & 0x8000) !== 0) {
          crc = ((crc << 1) ^ 0x1021) & 0xffff;
        } else {
          crc = (crc << 1) & 0xffff;
        }
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  function generatePixPayload({ pixKey, keyType = 'auto', merchantName, merchantCity, amount, txid }) {
    const cleanKey = normalizePixKey(pixKey, keyType);
    if (!cleanKey) return '';

    const name = sanitizeAscii(merchantName || 'SALEMANYREYES', 25).toUpperCase() || 'SALEMANYREYES';
    const city = sanitizeAscii(merchantCity || 'RIO DE JANEIRO', 15).toUpperCase() || 'BRASIL';
    // Em QR Code estático, '***' garante aceitação em 100% dos bancos brasileiros
    const cleanTxid = txid && txid !== '***'
      ? String(txid).replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || '***'
      : '***';

    const gui = emvField('00', 'br.gov.bcb.pix');
    const key = emvField('01', cleanKey);
    const merchantAccountInfo = emvField('26', `${gui}${key}`);

    let payload = '';
    payload += emvField('00', '01'); // Payload Format Indicator
    payload += merchantAccountInfo;
    payload += emvField('52', '0000'); // Merchant Category Code
    payload += emvField('53', '986'); // Currency BRL
    if (amount && Number(amount) > 0) {
      payload += emvField('54', Number(amount).toFixed(2));
    }
    payload += emvField('58', 'BR'); // Country Code
    payload += emvField('59', name);
    payload += emvField('60', city);
    payload += emvField('62', emvField('05', cleanTxid));
    payload += '6304'; // CRC16 header

    return payload + crc16ccitt(payload);
  }

  window.SAlemanyPix = {
    generatePixPayload,
    normalizePixKey,
    detectPixKeyType,
    validateNormalizedPixKey,
    isValidCpf,
  };
})();
