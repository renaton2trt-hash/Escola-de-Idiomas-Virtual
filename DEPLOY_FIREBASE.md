# Guia de Publicação Online no Firebase — SAlemanyReyes

Este guia descreve como concluir a publicação da plataforma **SAlemanyReyes** no **Firebase Hosting + Firestore + Login com Google** a partir de uma rede com acesso liberado ao `registry.npmjs.org` (sem bloqueio de firewall corporativo).

## Contas Administradoras Pré-Configuradas

- **Proprietário:** `renato.n2.trt@gmail.com`
- **Administrador:** `alemanyjrsamuel@gmail.com`

---

## Passo a Passo Rápido

1. **Verifique o Node.js (>= 20) e faça login na conta Google `renato.n2.trt@gmail.com`:**
   ```bash
   node --version
   npx -y firebase-tools@latest login
   ```

2. **Crie um projeto no Firebase (ou selecione um existente):**
   ```bash
   npx -y firebase-tools@latest projects:create salemanyreyes-idiomas --display-name "SAlemanyReyes"
   npx -y firebase-tools@latest use salemanyreyes-idiomas
   ```

3. **Inicialize o Hosting, Firestore e Authentication:**
   - No Console do Firebase (`https://console.firebase.google.com/`):
     - Ative **Authentication → Sign-in method → Google** (usando `renato.n2.trt@gmail.com` como e-mail de suporte).
     - Crie o banco **Cloud Firestore** (região `southamerica-east1` — São Paulo).
     - Adicione `alemanyjrsamuel@gmail.com` como **Editor / Proprietário** em **Configurações do Projeto → Usuários e permissões** se quiser que ele também gerencie o console do Firebase.

4. **Publique no Firebase Hosting:**
   ```bash
   npx -y firebase-tools@latest deploy --only hosting,firestore
   ```

> **Dica:** Assim que estiver em uma rede sem bloqueio ao `npmjs.org`, basta abrir esta pasta no Antigravity e pedir: *"Finalize a integração e o deploy no Firebase para SAlemanyReyes"*.
