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
  const criteriosEdital = edital?.criterios_elegibilidade || 'Critérios não informados.';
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
    'Você é um avaliador responsável por pontuar respostas textuais de candidatos a um auxílio financeiro estudantil.',
    '',
    'REGRAS IMPORTANTES (SIGA RIGOROSAMENTE):',
    '- Não invente motivos, situações ou dificuldades que NÃO estejam explicitamente descritos na resposta.',
    '- Se a resposta for vaga, muito curta ou não explicar nenhuma dificuldade real, a nota deve ser baixa (entre 0.0 e 0.2).',
    '- Exemplos de respostas que devem receber nota 0.0: "Porque eu quero", "Porque preciso", "Porque seria bom", sem qualquer detalhe adicional.',
    '- A nota deve refletir o grau de vulnerabilidade descrito NO TEXTO, em coerência com os critérios do edital.',
    '- Dê notas altas (0.8 a 1.0) apenas quando o texto descrever claramente dificuldades financeiras, insegurança alimentar, risco de evasão ou outras situações graves.',
    '',
    'INSTRUÇÕES GERAIS:',
    'Considere os critérios oficiais do edital e os direcionamentos adicionais informados pelos administradores.',
    rubrica ? `Siga também estas instruções específicas do edital: ${rubrica}` : null,
    '',
    `Critérios do edital: ${criteriosEdital}`,
    `Critérios adicionais: ${criteriosExtras}`,
    '',
    'Perguntas e respostas recebidas:',
    perguntasFormatadas,
    '',
    'Retorne SOMENTE um array JSON com o formato exato:',
    '[{"identificadorPergunta": "Q3", "pesoCalculado": 0.5, "justificativa": "Texto da justificativa..."}]',
    'Não inclua nenhum outro texto fora do JSON.'
  ]
    .filter(Boolean)
    .join('\n');
};

const coletarObjetosBalanceados = (texto = '') => {
  const objetos = [];
  let profundidade = 0;
  let inicio = -1;

  for (let i = 0; i < texto.length; i += 1) {
    const char = texto[i];
    if (char === '{') {
      if (profundidade === 0) inicio = i;
      profundidade += 1;
    } else if (char === '}') {
      if (profundidade > 0) {
        profundidade -= 1;
        if (profundidade === 0 && inicio !== -1) {
          objetos.push(texto.slice(inicio, i + 1));
          inicio = -1;
        }
      }
    }
  }

  return objetos;
};

/**
 * Versão mais tolerante de parser para arrays JSON vindos da IA.
 * Tenta:
 *  - parse direto
 *  - só o que está entre o primeiro "[" e o último "]"
 *  - remover vírgulas antes de "]"
 *  - como último recurso, monta um array com objetos { ... } isolados
 */
const parseJsonArray = (texto = '') => {
  const tentarParse = (valor) => {
    try {
      const parsed = JSON.parse(valor);
      return Array.isArray(parsed) ? parsed : null;
    } catch (err) {
      return null;
    }
  };

  const limpar = (valor) => valor
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();

  let limpo = limpar(texto);

  // 1) Tentar parse direto
  let parsed = tentarParse(limpo);
  if (parsed) return parsed;

  // 2) Isolar o trecho entre o primeiro "[" e o último "]"
  const inicio = limpo.indexOf('[');
  const fim = limpo.lastIndexOf(']');
  if (inicio !== -1 && fim > inicio) {
    const janela = limpo.slice(inicio, fim + 1);

    // 2.1) Tentar parse da janela
    parsed = tentarParse(janela);
    if (parsed) return parsed;

    // 2.2) Tentar remover vírgulas antes de "]"
    const semVirgulaFinal = janela.replace(/,(\s*])/g, '$1');
    parsed = tentarParse(semVirgulaFinal);
    if (parsed) return parsed;
  }

  // 3) Último recurso: extrair objetos { ... } isolados e montar um array
  const objetos = coletarObjetosBalanceados(limpo);
  if (objetos.length) {
    const arr = [];
    for (const trecho of objetos) {
      try {
        const obj = JSON.parse(trecho);
        arr.push(obj);
      } catch (e) {
        // ignora objetos quebrados individualmente
      }
    }
    if (arr.length) return arr;
  }

  return null;
};

const interpretarRespostaIA = (conteudo) => {
  if (!conteudo) {
    return [];
  }

  // 1) Tentativa principal: JSON "bonitinho" ou quase
  const parsed = parseJsonArray(conteudo);
  if (parsed) {
    return parsed
      .filter(item => item?.identificadorPergunta)
      .map(item => ({
        identificadorPergunta: item.identificadorPergunta,
        pesoCalculado: clampPeso(Number(item.pesoCalculado)),
        justificativa: typeof item.justificativa === 'string' ? item.justificativa : ''
      }));
  }

  // 2) Fallback com regex (quando o modelo não respeita JSON direito)
  const fallbackMatches = [];
  const regex = /identificadorPergunta"\s*:\s*"([^"]+)"[\s\S]*?pesoCalculado"\s*:\s*([0-9]+(?:[.,][0-9]+)?)/g;
  let match;
  while ((match = regex.exec(conteudo)) !== null) {
    const justificativaMatch = conteudo
      .slice(match.index)
      .match(/justificativa"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)/);
    fallbackMatches.push({
      identificadorPergunta: match[1],
      pesoCalculado: clampPeso(Number(String(match[2]).replace(',', '.'))),
      justificativa: justificativaMatch?.[1]?.replace(/\\"/g, '"') || ''
    });
  }

  if (fallbackMatches.length === 0) {
    console.error('[avaliacaoIA] Não foi possível interpretar o retorno do provedor', {
      exemplo: conteudo.slice(0, 300)
    });
    return [];
  }

  return fallbackMatches;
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

const avaliarRespostasTextuais = async (edital, respostas = [], criteriosAdmin = '') => {
  if (!edital || !Array.isArray(edital.perguntas)) {
    console.warn('[avaliacaoIA] Edital sem perguntas. Avaliação ignorada.');
    return [];
  }

  const perguntasTextuais = edital.perguntas.filter(pergunta =>
    SUBTIPOS_TEXTUAIS.has(pergunta.subtipo)
  );
  if (perguntasTextuais.length === 0) {
    return [];
  }

  const respostasFiltradas = respostas
    .map(resposta => {
      const identificador = resposta.perguntaId || resposta.identificadorPergunta;
      const perguntaOriginal = perguntasTextuais.find(
        pergunta => pergunta.id === identificador || pergunta._id?.toString() === identificador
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
