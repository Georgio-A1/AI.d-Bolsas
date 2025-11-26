const { getAIProviderConfig } = require('../config/aiProvider');

const SUBTIPOS_TEXTUAIS = new Set(['texto_curto', 'texto_longo']);

const executarFetch = (...args) => {
  if (typeof global.fetch !== 'function') {
    throw new Error('Fetch API não disponível no ambiente Node.js atual.');
  }
  return global.fetch(...args);
};

const clampPeso = (valor) => {
  if (typeof valor !== 'number' || Number.isNaN(valor)) {
    return 0;
  }
  if (valor < 0) return 0;
  if (valor > 1) return 1;
  return Number(valor);
};

const construirPrompt = (edital, respostasFiltradas, criteriosAdmin) => {
  const criteriosEdital =
    edital?.criterios_elegibilidade || 'Critérios não informados.';
  const criteriosExtras = criteriosAdmin || 'Sem critérios adicionais.';
  const rubrica = edital?.rubrica_avaliacao?.trim();

  const perguntasFormatadas = respostasFiltradas
    .map((item, index) => {
      return [
        `${index + 1}. ID: ${item.identificadorPergunta}`,
        `Pergunta: ${item.textoPergunta}`,
        `Resposta do candidato: ${item.resposta}`
      ].join('\n');
    })
    .join('\n\n');

  return [
    'Você é um avaliador responsável por pontuar respostas textuais de candidatos.',
    'Considere os critérios oficiais do edital e os direcionamentos adicionais informados pelos administradores.',
    rubrica
      ? `Siga também estas instruções específicas do edital: ${rubrica}`
      : null,
    'Atribua um peso entre 0 e 1 para cada resposta e produza uma justificativa curta.',
    '',
    `Critérios do edital: ${criteriosEdital}`,
    `Critérios adicionais: ${criteriosExtras}`,
    '',
    'Perguntas e respostas recebidas:',
    perguntasFormatadas,
    '',
    'Retorne **somente** um array JSON com o formato:',
    '[{"identificadorPergunta": "Q1", "pesoCalculado": 0.5, "justificativa": "..."}]',
    'Não inclua nenhum outro texto fora do JSON.'
  ]
    .filter(Boolean)
    .join('\n');
};

const interpretarRespostaIA = (conteudo) => {
  if (!conteudo) {
    return [];
  }

  try {
    const parsed = JSON.parse(conteudo);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((item) => item?.identificadorPergunta)
      .map((item) => ({
        identificadorPergunta: item.identificadorPergunta,
        pesoCalculado: clampPeso(Number(item.pesoCalculado)),
        justificativa:
          typeof item.justificativa === 'string' ? item.justificativa : ''
      }));
  } catch (error) {
    console.error(
      '[avaliacaoIA] Não foi possível interpretar o retorno do provedor',
      { mensagem: error.message }
    );
    return [];
  }
};

const chamarProvedor = async (prompt) => {
  const config = getAIProviderConfig();
  const url = `${config.baseURL.replace(/\/$/, '')}/v1/chat/completions`;

  const payload = {
    model: config.model,
    max_tokens: config.maxTokens,
    temperature: config.temperature,
    messages: [
      { role: 'system', content: 'Você é um avaliador justo e objetivo.' },
      { role: 'user', content: prompt }
    ]
  };

  const response = await executarFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {})
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const erroTexto = await response.text();
    throw new Error(`Erro do provedor IA (${response.status}): ${erroTexto}`);
  }

  const data = await response.json();
  const conteudo = data?.choices?.[0]?.message?.content?.trim();
  return interpretarRespostaIA(conteudo);
};

const avaliarRespostasTextuais = async (
  edital,
  respostas = [],
  criteriosAdmin = ''
) => {
  if (!edital || !Array.isArray(edital.perguntas)) {
    console.warn('[avaliacaoIA] Edital sem perguntas. Avaliação ignorada.');
    return [];
  }

  const perguntasTextuais = edital.perguntas.filter((pergunta) =>
    SUBTIPOS_TEXTUAIS.has(pergunta.subtipo)
  );
  if (perguntasTextuais.length === 0) {
    return [];
  }

  const respostasFiltradas = respostas
    .map((resposta) => {
      const identificador =
        resposta.perguntaId || resposta.identificadorPergunta;
      const perguntaOriginal = perguntasTextuais.find(
        (pergunta) =>
          pergunta.id === identificador ||
          pergunta._id?.toString() === identificador
      );
      if (!perguntaOriginal) {
        return null;
      }

      return {
        identificadorPergunta: perguntaOriginal.id,
        textoPergunta: perguntaOriginal.texto,
        resposta: resposta.resposta
      };
    })
    .filter(Boolean);

  if (respostasFiltradas.length === 0) {
    return [];
  }

  console.info('[avaliacaoIA] Enviando respostas textuais para avaliação', {
    editalId: edital._id?.toString(),
    totalPerguntas: respostasFiltradas.length
  });

  const prompt = construirPrompt(edital, respostasFiltradas, criteriosAdmin);
  const avaliacoes = await chamarProvedor(prompt);

  console.info('[avaliacaoIA] Avaliações retornadas pelo provedor', {
    totalAvaliado: avaliacoes.length
  });

  return avaliacoes;
};

module.exports = {
  avaliarRespostasTextuais
};
