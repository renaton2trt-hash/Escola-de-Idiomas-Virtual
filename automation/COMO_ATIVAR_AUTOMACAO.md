# Como Ativar o Envio 100% Automático de Comprovantes (PDF + JPEG) — SAlemanyReyes

A plataforma SAlemanyReyes já está preparada para **gerar o PDF e o JPEG automaticamente e enviá-los em segundo plano** para o e-mail (e opcionalmente WhatsApp) do aluno **no instante em que o pagamento for confirmado** no painel `/admin`.

## Ativação Gratuita por E-mail (Google Apps Script — 2 minutos, zero custo)

1. Acesse **https://script.google.com** logado na conta Google oficial (ex.: `alemanyjrsamuel@gmail.com`).
2. Clique em **Novo projeto**.
3. Apague o código inicial e cole o conteúdo completo de `SAlemanyReyes_AutoReceipt_AppsScript.gs` (você também pode copiar com 1 clique direto dentro de `/admin` → **Matrículas Online** → **Planos & Pagamento Seguro** → **Automação de Envio**).
4. Altere `AUTOMATION_SECRET` para uma senha forte (ou use a chave gerada no painel `/admin`).
5. Clique em **Implantar** → **Nova implantação** → ícone de engrenagem → **App da Web**:
   - **Executar como:** `Eu`
   - **Quem pode acessar:** `Qualquer pessoa`
6. Clique em **Implantar** e autorize o acesso ao Gmail quando o Google solicitar.
7. Copie a **URL do app da Web** (formato `https://script.google.com/macros/s/.../exec`).
8. Cole essa URL e a mesma **Chave Secreta** em **https://salemanyreyes-idiomas.web.app/admin** → **Matrículas Online** → **Planos & Pagamento Seguro** → **⚡ Automação de Envio de Comprovantes**, marque **Ativar envio automático** e clique em **Salvar Automação**.
9. Clique em **🧪 Testar Envio Automático (PIX R$ 1,00)** para confirmar o recebimento imediato do e-mail com o **PDF e JPEG anexados**!

## Ativação Opcional no WhatsApp Automático (com PDF/JPEG anexados)

No mesmo arquivo `SAlemanyReyes_AutoReceipt_AppsScript.gs`, basta alterar `WHATSAPP_PROVIDER` de `'none'` para um dos 3 provedores já integrados:
- `'meta_cloud'` (WhatsApp Business Cloud API oficial da Meta — informe `META_PHONE_NUMBER_ID` e `META_ACCESS_TOKEN`)
- `'evolution'` (Evolution API v2 — informe `EVOLUTION_BASE_URL`, `EVOLUTION_INSTANCE` e `EVOLUTION_API_KEY`)
- `'zapi'` (Z-API — informe `ZAPI_INSTANCE_ID`, `ZAPI_TOKEN` e `ZAPI_CLIENT_TOKEN`)

> **Alternativa No-Code:** a mesma URL de Webhook no `/admin` também aceita diretamente qualquer webhook do **Make.com**, **n8n** ou **Zapier** recebendo `receipt`, `pdfBase64`, `pdfFilename`, `jpegBase64`, `jpegFilename`, `whatsappText` e `plainText`.
