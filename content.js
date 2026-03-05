// ══════════════════════════════════════════════════════════════
//  Floating in-page button for Melhor Envio AI AutoFill
// ══════════════════════════════════════════════════════════════

(function () {
    if (document.getElementById('me-ai-float')) return; // evitar duplicação

    // ── Print CSS Helper ──────────────────────────────────────────
    const style = document.createElement('style');
    style.innerHTML = `@media print { #me-ai-float, #me-ai-panel { display: none !important; } }`;
    document.head.appendChild(style);

    // ── Floating Trigger Button ──────────────────────────────────
    const fab = document.createElement('div');
    fab.id = 'me-ai-float';
    fab.innerHTML = '🤖';
    fab.title = 'Melhor Envio AI - Preencher Endereço';
    Object.assign(fab.style, {
        position: 'fixed',
        bottom: '100px',
        right: '24px',
        width: '52px',
        height: '52px',
        borderRadius: '50%',
        background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
        boxShadow: '0 4px 15px rgba(59,130,246,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '24px',
        cursor: 'pointer',
        zIndex: '999999',
        transition: 'transform 0.2s, box-shadow 0.2s',
        userSelect: 'none',
    });
    fab.addEventListener('mouseenter', () => {
        fab.style.transform = 'scale(1.12)';
        fab.style.boxShadow = '0 6px 20px rgba(59,130,246,0.7)';
    });
    fab.addEventListener('mouseleave', () => {
        fab.style.transform = 'scale(1)';
        fab.style.boxShadow = '0 4px 15px rgba(59,130,246,0.5)';
    });

    // ── Floating Panel ───────────────────────────────────────────
    const panel = document.createElement('div');
    panel.id = 'me-ai-panel';
    Object.assign(panel.style, {
        position: 'fixed',
        bottom: '162px',
        right: '24px',
        width: '320px',
        background: 'linear-gradient(135deg, #0f172a, #1e1b4b)',
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: '14px',
        padding: '16px',
        zIndex: '999998',
        display: 'none',
        flexDirection: 'column',
        gap: '10px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
        fontFamily: 'Inter, sans-serif',
        color: '#f1f5f9',
        backdropFilter: 'blur(12px)',
    });

    panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span style="font-size:14px;font-weight:600;background:linear-gradient(90deg,#60a5fa,#a78bfa);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">🚀 Melhor Envio AI</span>
      <span id="me-ai-close" style="cursor:pointer;color:#94a3b8;font-size:18px;line-height:1;">&times;</span>
    </div>
    <textarea id="me-ai-input" placeholder="Cole o endereço bruto aqui..."
      style="width:100%;height:90px;background:rgba(30,41,59,0.8);border:1px solid rgba(255,255,255,0.1);
             border-radius:8px;color:#f1f5f9;padding:8px;font-family:inherit;font-size:12px;resize:none;outline:none;"></textarea>
    <div style="display:flex;gap:8px;">
      <button id="me-ai-paste-btn" style="flex:1;padding:8px;background:rgba(59,130,246,0.2);border:1px solid rgba(59,130,246,0.4);
        border-radius:8px;color:#93c5fd;font-size:12px;cursor:pointer;font-family:inherit;">📋 Colar</button>
      <button id="me-ai-parse-btn" style="flex:2;padding:8px;background:#3b82f6;border:none;
        border-radius:8px;color:white;font-size:12px;cursor:pointer;font-weight:600;font-family:inherit;">Organizar com IA</button>
    </div>
    <div id="me-ai-status" style="font-size:11px;color:#94a3b8;text-align:center;min-height:16px;"></div>
  `;

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    // Toggle panel
    fab.addEventListener('click', () => {
        const open = panel.style.display === 'flex';
        panel.style.display = open ? 'none' : 'flex';
    });

    panel.querySelector('#me-ai-close').addEventListener('click', () => {
        panel.style.display = 'none';
    });

    // Paste button on panel
    panel.querySelector('#me-ai-paste-btn').addEventListener('click', async () => {
        try {
            const text = await navigator.clipboard.readText();
            panel.querySelector('#me-ai-input').value = text;
        } catch {
            setInlineStatus('Permissão de clipboard negada.');
        }
    });

    // Parse + Fill from panel
    panel.querySelector('#me-ai-parse-btn').addEventListener('click', async () => {
        const text = panel.querySelector('#me-ai-input').value.trim();
        if (!text) { setInlineStatus('Insira o endereço.'); return; }

        // Get API key and model from extension storage
        setInlineStatus('Aguardando resposta da IA...');
        chrome.storage.local.get(['mistralApiKey', 'selectedModel'], async (res) => {
            const apiKey = res.mistralApiKey;
            const model = res.selectedModel || 'mistral-small';

            if (!apiKey) { setInlineStatus('Configure a API Key na extensão.'); return; }

            try {
                const data = await callMistral(text, apiKey, model);

                // CPF fallback
                if (!data.cpf || !data.cpf.trim()) {
                    data.cpf = generateCPF();
                }

                // Fill form fields
                const map = {
                    'recipient-name-input-1-0': data.nome,
                    'recipient-street-input-1-0': data.logradouro,
                    'recipient-district-input-1-0': data.bairro,
                    'recipient-document-input-1-0': data.cpf,
                    'recipient-number-input-1-0': data.numero,
                    'recipient-complement-input-1-0': data.complemento,
                };
                const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
                let count = 0;
                for (const [id, val] of Object.entries(map)) {
                    const el = document.getElementById(id);
                    if (el && val) {
                        setter.call(el, val);
                        el.dispatchEvent(new Event('input', { bubbles: true }));
                        el.dispatchEvent(new Event('change', { bubbles: true }));
                        count++;
                    }
                }
                setInlineStatus(`✅ ${count} campo(s) preenchido(s)!`);
                setTimeout(() => { panel.style.display = 'none'; }, 1500);
            } catch (e) {
                setInlineStatus('Erro: ' + e.message);
            }
        });
    });

    function setInlineStatus(msg) {
        const s = panel.querySelector('#me-ai-status');
        s.textContent = msg;
    }

    async function callMistral(text, apiKey, model) {
        const prompt = `Você é um extrator de dados de endereços brasileiros. Analise o texto abaixo e retorne um JSON com os campos extraídos.

CAMPOS:
- "nome": Nome completo da pessoa destinatária. Identifique pelo contexto: é um nome próprio de pessoa, pode estar em qualquer posição no texto. NÃO é uma rua, bairro, cidade ou CEP.
- "logradouro": Apenas o nome da rua/avenida/contorno/etc, SEM o número.
- "numero": Número do imóvel.
- "complemento": Complemento. ABREVIE para no MÁXIMO 20 caracteres.
- "bairro": Nome do bairro, sem a palavra "Bairro".
- "cpf": CPF se houver, senão "".

REGRAS: Se um campo não existir, retorne "". Retorne APENAS o JSON puro.

Texto:
"""
${text}
"""`;

        const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], response_format: { type: 'json_object' } })
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error?.message || `HTTP ${res.status}`);
        }
        const r = await res.json();
        return JSON.parse(r.choices[0].message.content);
    }

    function generateCPF() {
        const rand = (n) => Math.floor(Math.random() * n);
        let n = Array.from({ length: 9 }, () => rand(9));
        let s = n.reduce((a, v, i) => a + v * (10 - i), 0);
        let d1 = 11 - (s % 11); if (d1 >= 10) d1 = 0;
        s = n.reduce((a, v, i) => a + v * (11 - i), 0) + d1 * 2;
        let d2 = 11 - (s % 11); if (d2 >= 10) d2 = 0;
        const c = [...n, d1, d2];
        return `${c.slice(0, 3).join('')}.${c.slice(3, 6).join('')}.${c.slice(6, 9).join('')}-${c[9]}${c[10]}`;
    }
})();
