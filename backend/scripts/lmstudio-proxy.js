const express = require('express');

const app = express();
app.use(express.json({ limit: '2mb' }));

const PORT = process.env.LMSTUDIO_PROXY_PORT || 4001;
const LMSTUDIO_URL = process.env.LMSTUDIO_URL || 'http://localhost:1234/v1/chat/completions';
const LMSTUDIO_MODEL = process.env.LMSTUDIO_MODEL || 'llama3.2:3b-instruct';

const SYSTEM_PROMPT = `Você é um avaliador que precisa responder apenas em JSON.
Retorne no formato { "nota": number, "justificativa": string, "alertas": string[], "recomendacao": "aprovar"|"rejeitar"|"revisar" }.
A nota deve estar entre 0 e o peso máximo informado.`;

const construirMensagens = (prompt, pesoMaximo) => [
  { role: 'system', content: SYSTEM_PROMPT },
  { role: 'system', content: `Peso máximo permitido: ${pesoMaximo}.` },
  { role: 'user', content: prompt }
];

app.post('/ia', async (req, res) => {
  const { prompt, pesoMaximo = 1 } = req.body || {};

  if (!prompt) {
    return res.status(400).json({ error: 'Campo prompt é obrigatório.' });
  }

  try {
    const resposta = await fetch(LMSTUDIO_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: LMSTUDIO_MODEL,
        messages: construirMensagens(prompt, pesoMaximo),
        temperature: 0,
        max_tokens: 256
      })
    });

    if (!resposta.ok) {
      const detalhe = await resposta.text();
      return res.status(502).json({ error: `LM Studio retornou erro: ${detalhe}` });
    }

    const dados = await resposta.json();
    const conteudo = dados?.choices?.[0]?.message?.content;

    if (!conteudo) {
      return res.status(502).json({ error: 'Resposta do LM Studio não contém mensagem.' });
    }

    let json;
    try {
      json = JSON.parse(conteudo);
    } catch (err) {
      return res.status(502).json({ error: 'Conteúdo do LM Studio não é JSON válido.', detalhe: conteudo });
    }

    return res.json(json);
  } catch (error) {
    return res.status(502).json({ error: 'Falha ao consultar LM Studio.', detalhe: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Proxy LM Studio ouvindo em http://localhost:${PORT}/ia (modelo: ${LMSTUDIO_MODEL})`);
});
