// ══════════════════════════════════════════════════════════════
//  CPF Generator (formato válido para plataformas brasileiras)
// ══════════════════════════════════════════════════════════════
function generateValidCPF() {
  const rand = (n) => Math.floor(Math.random() * n);
  let n = Array.from({ length: 9 }, () => rand(9));

  // 1º dígito verificador
  let s = n.reduce((acc, v, i) => acc + v * (10 - i), 0);
  let d1 = 11 - (s % 11);
  if (d1 >= 10) d1 = 0;

  // 2º dígito verificador
  s = n.reduce((acc, v, i) => acc + v * (11 - i), 0) + d1 * 2;
  let d2 = 11 - (s % 11);
  if (d2 >= 10) d2 = 0;

  const cpf = [...n, d1, d2];
  return `${cpf.slice(0, 3).join('')}.${cpf.slice(3, 6).join('')}.${cpf.slice(6, 9).join('')}-${cpf[9]}${cpf[10]}`;
}

// ══════════════════════════════════════════════════════════════
//  State
// ══════════════════════════════════════════════════════════════
let structuredData = null;
const MAX_HISTORY = 5;

// ══════════════════════════════════════════════════════════════
//  DOM References
// ══════════════════════════════════════════════════════════════
const mainView = document.getElementById('tab-main');
const settingsView = document.getElementById('settings-view');
const btnSettings = document.getElementById('settings-toggle');
const btnBack = document.getElementById('btn-back');
const btnParse = document.getElementById('btn-parse');
const btnPaste = document.getElementById('btn-paste');
const btnFill = document.getElementById('btn-fill');
const btnSaveSettings = document.getElementById('btn-save-settings');
const btnClearHist = document.getElementById('btn-clear-history');
const rawInput = document.getElementById('raw-address');
const apiKeyInput = document.getElementById('api-key');
const modelSelect = document.getElementById('model-select');
const statusDiv = document.getElementById('status');
const previewBox = document.getElementById('preview');
const structuredDiv = document.getElementById('structured-data');
const historyList = document.getElementById('history-list');

// ══════════════════════════════════════════════════════════════
//  Load Saved State
// ══════════════════════════════════════════════════════════════
chrome.storage.local.get(
  ['mistralApiKey', 'savedRawAddress', 'savedStructuredData', 'selectedModel', 'addressHistory'],
  (res) => {
    if (res.mistralApiKey) apiKeyInput.value = res.mistralApiKey;
    if (res.savedRawAddress) rawInput.value = res.savedRawAddress;
    if (res.selectedModel) modelSelect.value = res.selectedModel;
    if (res.savedStructuredData) {
      structuredData = res.savedStructuredData;
      renderPreview(structuredData);
      previewBox.classList.remove('hidden');
    }
    renderHistory(res.addressHistory || []);
  }
);

// Persist textarea as user types
rawInput.addEventListener('input', () => {
  chrome.storage.local.set({ savedRawAddress: rawInput.value });
});

// Persist model selection
modelSelect.addEventListener('change', () => {
  chrome.storage.local.set({ selectedModel: modelSelect.value });
});

// ══════════════════════════════════════════════════════════════
//  Tabs
// ══════════════════════════════════════════════════════════════
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
  });
});

// ══════════════════════════════════════════════════════════════
//  Settings
// ══════════════════════════════════════════════════════════════
btnSettings.addEventListener('click', () => {
  document.querySelector('.tabs').classList.add('hidden');
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  settingsView.classList.remove('hidden');
});

btnBack.addEventListener('click', () => {
  settingsView.classList.add('hidden');
  document.querySelector('.tabs').classList.remove('hidden');
  document.getElementById('tab-main').classList.add('active');
  document.querySelector('.tab[data-tab="main"]').classList.add('active');
});

btnSaveSettings.addEventListener('click', () => {
  chrome.storage.local.set({ mistralApiKey: apiKeyInput.value.trim() }, () => {
    setStatus('Configurações salvas!');
    btnBack.click();
  });
});

// ══════════════════════════════════════════════════════════════
//  One-Click Paste & Organize
// ══════════════════════════════════════════════════════════════
btnPaste.addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) { setStatus('Área de transferência vazia.'); return; }
    rawInput.value = text;
    chrome.storage.local.set({ savedRawAddress: text });
    await runParse(text);
  } catch {
    setStatus('Permissão de clipboard negada. Use Ctrl+V.');
  }
});

// ══════════════════════════════════════════════════════════════
//  Manual Parse
// ══════════════════════════════════════════════════════════════
btnParse.addEventListener('click', async () => {
  await runParse(rawInput.value.trim());
});

async function runParse(text) {
  const apiKey = apiKeyInput.value.trim();
  if (!text) { setStatus('Por favor, insira o endereço.'); return; }
  if (!apiKey) { setStatus('Configure a API Key nas configurações.'); return; }

  setStatus('Processando com IA...');
  btnParse.disabled = true;
  btnPaste.disabled = true;

  try {
    const data = await parseAddressWithAI(text, apiKey, modelSelect.value);
    if (!data.cpf || data.cpf.trim() === '') {
      data.cpf = generateValidCPF();
      data._cpfGerado = true;
    }
    structuredData = data;
    chrome.storage.local.set({ savedStructuredData: data });
    renderPreview(data);
    previewBox.classList.remove('hidden');
    setStatus('Endereço organizado!');
    saveToHistory(data, text);
  } catch (e) {
    setStatus('Erro: ' + e.message);
  } finally {
    btnParse.disabled = false;
    btnPaste.disabled = false;
  }
}

// ══════════════════════════════════════════════════════════════
//  Mistral API
// ══════════════════════════════════════════════════════════════
async function parseAddressWithAI(text, apiKey, model) {
  const prompt = `Você é um extrator de dados de endereços brasileiros. Analise o texto abaixo e retorne um JSON com os campos extraídos.

CAMPOS:
- "nome": Nome completo da pessoa destinatária. Identifique pelo contexto: é um nome próprio de pessoa, pode estar em qualquer posição no texto (primeira linha, após "destinatário:", após "para:", etc). NÃO é uma rua, bairro, cidade ou CEP. Pode estar antes ou depois de emojis como 📍.
- "logradouro": Apenas o nome da rua/avenida/contorno/etc, SEM o número.
- "numero": Número do imóvel (ex: 2195).
- "complemento": Complemento do endereço (sala, apto, bloco, terminal, etc). ABREVIE para no MÁXIMO 20 caracteres. Ex: "Sala do Sine - Terminal Rodoviário" → "Sl.Sine-Term.Rod." | "Apartamento 302 Bloco B" → "Apt 302 Bl.B"
- "bairro": Nome do bairro, sem a palavra "Bairro". Ex: "Bairro Cruzeiro" → "Cruzeiro".
- "cpf": CPF (somente números e pontuação), se houver. Senão "".

REGRAS:
- Se um campo não existir no texto, retorne "".
- Retorne APENAS o JSON puro. Nenhum markdown, nenhum texto adicional.

Texto:
"""
${text}
"""`;

  const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' }
    })
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || `HTTP ${res.status}`);
  }
  const result = await res.json();
  return JSON.parse(result.choices[0].message.content);
}

// ══════════════════════════════════════════════════════════════
//  Render Preview with missing field badges
// ══════════════════════════════════════════════════════════════
function renderPreview(data) {
  structuredDiv.innerHTML = '';
  const fields = [
    { key: 'nome', label: 'Nome', required: true },
    { key: 'logradouro', label: 'Rua', required: true },
    { key: 'numero', label: 'Nº', required: true },
    { key: 'complemento', label: 'Comp.', required: false },
    { key: 'bairro', label: 'Bairro', required: true },
    { key: 'cpf', label: 'CPF', required: true },
  ];

  for (const f of fields) {
    const val = data[f.key] || '';
    const missing = f.required && !val;
    const item = document.createElement('div');
    item.className = 'data-item' + (missing ? ' missing' : '');

    let valueHtml = `<span class="data-value">${val || 'Não encontrado ⚠️'}</span>`;
    if (f.key === 'cpf' && data._cpfGerado) {
      valueHtml = `<span class="data-value">${val} <span class="badge-warn">(gerado)</span></span>`;
    }

    item.innerHTML = `<span class="data-label">${f.label}:</span> ${valueHtml}`;
    structuredDiv.appendChild(item);
  }
}

// ══════════════════════════════════════════════════════════════
//  Fill Form - executeScript para evitar problema de SPA
// ══════════════════════════════════════════════════════════════
btnFill.addEventListener('click', async () => {
  if (!structuredData) return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: fillMelhorEnvioForm,
      args: [structuredData]
    });
    const result = results[0]?.result;
    if (result?.success) {
      setStatus(`✅ ${result.count} campo(s) preenchido(s)!`);
    } else {
      setStatus('⚠️ Campos não encontrados. Verifique a página.');
    }
  } catch (e) {
    setStatus('Erro: ' + e.message);
  }
});

function fillMelhorEnvioForm(data) {
  const map = {
    'recipient-name-input-1-0': data.nome,
    'recipient-street-input-1-0': data.logradouro,
    'recipient-district-input-1-0': data.bairro,
    'recipient-document-input-1-0': data.cpf,
    'recipient-number-input-1-0': data.numero,
    'recipient-complement-input-1-0': data.complemento
  };
  let count = 0;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  for (const [id, val] of Object.entries(map)) {
    const el = document.getElementById(id);
    if (el && val) {
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      count++;
    }
  }
  return { success: count > 0, count };
}

// ══════════════════════════════════════════════════════════════
//  History
// ══════════════════════════════════════════════════════════════
function saveToHistory(data, raw) {
  chrome.storage.local.get(['addressHistory'], (res) => {
    const history = res.addressHistory || [];
    history.unshift({ data, raw, timestamp: Date.now() });
    if (history.length > MAX_HISTORY) history.pop();
    chrome.storage.local.set({ addressHistory: history });
    renderHistory(history);
  });
}

function renderHistory(history) {
  historyList.innerHTML = '';
  if (!history.length) {
    historyList.innerHTML = '<p class="history-empty">Nenhum endereço processado ainda.</p>';
    return;
  }
  history.forEach((entry, i) => {
    const item = document.createElement('div');
    item.className = 'history-item';
    const date = new Date(entry.timestamp).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    item.innerHTML = `<div class="history-name">${entry.data.nome || '(sem nome)'}</div>
      <div class="history-meta">${entry.data.logradouro || ''}, ${entry.data.numero || ''} · ${date}</div>`;
    item.addEventListener('click', () => {
      structuredData = entry.data;
      rawInput.value = entry.raw || '';
      chrome.storage.local.set({ savedStructuredData: entry.data, savedRawAddress: entry.raw });
      renderPreview(entry.data);
      previewBox.classList.remove('hidden');
      // Switch to main tab
      document.querySelector('.tab[data-tab="main"]').click();
      setStatus('Endereço carregado do histórico!');
    });
    historyList.appendChild(item);
  });
}

btnClearHist.addEventListener('click', () => {
  chrome.storage.local.set({ addressHistory: [] });
  renderHistory([]);
});

// ══════════════════════════════════════════════════════════════
//  Helpers
// ══════════════════════════════════════════════════════════════
function setStatus(msg) {
  statusDiv.textContent = msg;
  if (!msg.startsWith('Erro') && !msg.startsWith('⚠️')) {
    setTimeout(() => { statusDiv.textContent = ''; }, 3000);
  }
}
