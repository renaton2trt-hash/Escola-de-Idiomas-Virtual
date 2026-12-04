/**
 * Publicador automático para GitHub (zero dependências externas, funciona sem Git instalado)
 * Uso:
 *   $env:GITHUB_TOKEN = "github_pat_..."
 *   node publicar_github.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const OWNER = process.env.GITHUB_OWNER || 'renaton2trt-hash';
const REPO = process.env.GITHUB_REPO || 'salemanyreyes-idiomas';
const TOKEN = (process.env.GITHUB_TOKEN || '').trim();
const ROOT = process.cwd();

const IGNORE_DIRS = new Set(['.git', '.firebase', 'data', 'node_modules', '.vscode', '.idea']);
const IGNORE_FILES = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini', 'SAlemanyReyes_GitHub_Portfolio.zip']);

if (!TOKEN) {
  console.error('Erro: defina a variável GITHUB_TOKEN antes de executar.');
  console.error('Exemplo PowerShell:');
  console.error('  $env:GITHUB_TOKEN = "seu_token_github"');
  console.error('  node publicar_github.mjs');
  process.exit(1);
}

async function gh(endpoint, options = {}) {
  const res = await fetch(`https://api.github.com${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'SAlemanyReyes-Portfolio-Publisher',
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { ok: res.ok, status: res.status, json, text };
}

function walk(dir, base = '') {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    if (e.isDirectory()) {
      if (IGNORE_DIRS.has(e.name)) continue;
      files.push(...walk(path.join(dir, e.name), base ? `${base}/${e.name}` : e.name));
    } else if (e.isFile()) {
      if (IGNORE_FILES.has(e.name) || e.name.endsWith('.log')) continue;
      files.push({
        rel: base ? `${base}/${e.name}` : e.name,
        abs: path.join(dir, e.name),
      });
    }
  }
  return files;
}

async function main() {
  console.log(`1) Verificando/criando repositório ${OWNER}/${REPO}...`);
  const check = await gh(`/repos/${OWNER}/${REPO}`);
  if (check.status === 404) {
    const created = await gh('/user/repos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: REPO,
        description: 'Plataforma full-stack de ensino de idiomas online (Inglês & Espanhol) — Firebase, PIX EMVCo, PDF/JPEG nativo, WebRTC e Automação.',
        homepage: 'https://salemanyreyes-idiomas.web.app',
        private: false,
        auto_init: true,
      }),
    });
    if (!created.ok) {
      throw new Error(`Falha ao criar repositório (${created.status}): ${created.text}`);
    }
    console.log('   Repositório criado com sucesso!');
    await new Promise((r) => setTimeout(r, 1500));
  } else if (!check.ok) {
    throw new Error(`Erro ao acessar GitHub (${check.status}): ${check.text}`);
  } else {
    console.log('   Repositório já existe — atualizando arquivos...');
  }

  const files = walk(ROOT);
  console.log(`2) Publicando ${files.length} arquivos no branch main...`);

  for (const f of files) {
    const contentB64 = fs.readFileSync(f.abs).toString('base64');
    const existing = await gh(`/repos/${OWNER}/${REPO}/contents/${encodeURIComponent(f.rel).replace(/%2F/g, '/')}`);
    const sha = existing.ok && existing.json?.sha ? existing.json.sha : undefined;
    const put = await gh(`/repos/${OWNER}/${REPO}/contents/${encodeURIComponent(f.rel).replace(/%2F/g, '/')}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: `chore(portfolio): publicar ${f.rel} (v1.37.0)`,
        content: contentB64,
        branch: 'main',
        ...(sha ? { sha } : {}),
      }),
    });
    if (!put.ok) {
      throw new Error(`Falha ao enviar ${f.rel} (${put.status}): ${put.text}`);
    }
    console.log(`   ✓ ${f.rel}`);
  }

  console.log('3) Configurando tópicos e ativando GitHub Pages (/docs)...');
  await gh(`/repos/${OWNER}/${REPO}/topics`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      names: ['portfolio', 'edtech', 'firebase', 'firestore', 'javascript', 'nodejs', 'pix', 'webrtc', 'wcag-aaa', 'lgpd'],
    }),
  });

  const pagesRes = await gh(`/repos/${OWNER}/${REPO}/pages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source: { branch: 'main', path: '/docs' } }),
  });
  if (pagesRes.ok || pagesRes.status === 409) {
    console.log(`   ✓ GitHub Pages ativo em https://${OWNER}.github.io/${REPO}/`);
  } else {
    console.log(`   ℹ Ative GitHub Pages manualmente em Settings → Pages → main /docs (HTTP ${pagesRes.status}).`);
  }

  console.log('\n🎉 Publicação concluída!');
  console.log(`Repositório: https://github.com/${OWNER}/${REPO}`);
  console.log(`Portfólio Pages: https://${OWNER}.github.io/${REPO}/`);
}

main().catch((err) => {
  console.error('❌ Erro:', err.message);
  process.exit(1);
});
