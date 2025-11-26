const AvaliacaoIA = require('../models/AvaliacaoIA');
const { calcularPontuacaoInscricao } = require('../utils/calcularPontuacaoInscricao');

const TIPOS_ABERTOS = new Set(['texto_curto', 'texto_longo']);
const TIPOS_CONTEXTO = new Set(['sim_nao', 'numero', 'unica_escolha', 'multipla_escolha', 'escala_likert']);
const STATUS_AVALIACAO_IA = {
  NAO_INICIADA: 'nao_iniciada',
  PROCESSANDO: 'em_processamento',
  CONCLUIDA: 'concluida',
  ERRO: 'erro'
};

const sanitizeNumber = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error('IA retornou uma nota inválida.');
  }
  return parsed;
};

const obterPesoMaximoPergunta = (pergunta = {}) => {
  if (!pergunta) return 0;
  switch (pergunta.subtipo) {
    case 'sim_nao':
      return Math.max(pergunta.pesoSim || 0, pergunta.pesoNao || 0, 0);
    case 'unica_escolha':
      return (pergunta.opcoes || []).reduce((max, op) => Math.max(max, op.peso || 0), 0);
    case 'multipla_escolha':
      return (pergunta.opcoes || []).reduce((total, op) => total + (op.peso || 0), 0);
    case 'numero':
    case 'escala_likert':
      if (pergunta.faixasNota && pergunta.faixasNota.length > 0) {
        return pergunta.faixasNota.reduce((max, faixa) => Math.max(max, faixa.peso || 0), 0);
      }
      return pergunta.valorFinal || 1;
    default:
      return pergunta.valorFinal || pergunta.pesoMaximo || 1;
  }
};

const normalizarOpcao = (opcao) => {
  if (!opcao) return '';
  if (typeof opcao === 'string' || typeof opcao === 'number' || typeof opcao === 'boolean') {
    return opcao.toString();
  }
  if (opcao.texto) return opcao.texto;
  return JSON.stringify(opcao);
};

const formatarRespostaObjetiva = (pergunta, respostaBruta) => {
  if (!pergunta) return '';
  const resposta = Array.isArray(respostaBruta) ? respostaBruta : [respostaBruta];
  const opcoes = pergunta.opcoes || [];

  switch (pergunta.subtipo) {
    case 'sim_nao':
      return respostaBruta === 'sim' ? 'Sim' : respostaBruta === 'nao' ? 'Não' : normalizarOpcao(respostaBruta);
    case 'unica_escolha': {
      const encontrada = opcoes.find(op => op._id?.toString() === respostaBruta?.toString());
      return encontrada ? normalizarOpcao(encontrada) : normalizarOpcao(respostaBruta);
    }
    case 'multipla_escolha': {
      const valores = resposta
        .map(valor => {
          const encontrada = opcoes.find(op => op._id?.toString() === valor?.toString());
          return encontrada ? normalizarOpcao(encontrada) : normalizarOpcao(valor);
        })
        .filter(Boolean);
      return valores.length ? valores.join(', ') : '';
    }
    case 'escala_likert':
    case 'numero':
      return normalizarOpcao(respostaBruta);
    default:
      return normalizarOpcao(respostaBruta);
  }
};

const montarContextoInscricao = ({ perguntas = [], respostas = [], perguntaAtualId }) => {
  if (!respostas.length || !perguntas.length) return [];

  const perguntasPorId = new Map(perguntas.map(p => [p.id, p]));

  return respostas
    .filter(resposta => resposta.identificadorPergunta !== perguntaAtualId && TIPOS_CONTEXTO.has(resposta.tipoResposta))
    .map(resposta => {
      const pergunta = perguntasPorId.get(resposta.identificadorPergunta);
      if (!pergunta) return null;
      const valor = formatarRespostaObjetiva(pergunta, resposta.resposta);
      if (!valor) return null;
      return `- ${pergunta.texto}: ${valor}`;
    })
    .filter(Boolean);
};

const montarPrompt = ({ pergunta, resposta, edital, contextoInscricao = [] }) => {
  const contextoEdital = [
    edital?.nome_bolsa ? `Edital: ${edital.nome_bolsa}` : null,
    edital?.descricao ? `Descrição: ${edital.descricao}` : null,
    edital?.criterios_elegibilidade ? `Critérios do edital: ${edital.criterios_elegibilidade}` : null
  ]
    .filter(Boolean)
    .join('\n');

  const blocoContexto = contextoInscricao.length
    ? ['Contexto da inscrição (respostas objetivas):', ...contextoInscricao].join('\n')
    : null;

  return [
    'Avalie a resposta textual do candidato considerando coerência com o contexto da inscrição e as regras do edital.',
    'Retorne apenas JSON com os campos { "nota": number, "justificativa": string, "alertas": string[], "recomendacao": "aprovar"|"rejeitar"|"revisar" }.',
    'Destaque incoerências entre o texto, as respostas objetivas e os critérios do edital na justificativa ou em alertas.',
    contextoEdital,
    blocoContexto,
    `Pergunta: ${pergunta.texto}`,
    `Resposta do candidato: ${resposta.resposta}`
  ]
    .filter(Boolean)
    .join('\n\n');
};

const chamarServicoIA = async (payload) => {
  const endpoint = process.env.IA_SERVICE_URL;
  if (!endpoint) {
    throw new Error('IA_SERVICE_URL não está configurada.');
  }

  const headers = { 'Content-Type': 'application/json' };
  if (process.env.IA_SERVICE_TOKEN) {
    headers.Authorization = `Bearer ${process.env.IA_SERVICE_TOKEN}`;
  }

  const resposta = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  const texto = await resposta.text();
  let corpo;
  try {
    corpo = texto ? JSON.parse(texto) : {};
  } catch (err) {
    throw new Error('Resposta do serviço de IA não é um JSON válido.');
  }

  if (!resposta.ok) {
    const detalhe = corpo?.error || resposta.statusText;
    throw new Error(`Falha ao consultar serviço de IA: ${detalhe}`);
  }

  return corpo;
};

const registrarHistorico = async ({
  inscricaoId,
  perguntaId,
  prompt,
  respostaIA,
  notaValidada,
  justificativa,
  modeloUtilizado,
  statusExecucao,
  erroReportado
}) => {
  await AvaliacaoIA.create({
    inscricaoId,
    perguntaId,
    prompt,
    respostaIA,
    notaValidada,
    justificativa,
    modeloUtilizado,
    statusExecucao,
    erroReportado
  });
};

const avaliarRespostaAberta = async ({ inscricao, pergunta, resposta, edital }) => {
  const contextoInscricao = montarContextoInscricao({
    perguntas: edital?.perguntas,
    respostas: inscricao?.respostas,
    perguntaAtualId: pergunta.id
  });

  const prompt = montarPrompt({ pergunta, resposta, edital, contextoInscricao });
  const pesoMaximo = obterPesoMaximoPergunta(pergunta);
  const payload = {
    prompt,
    perguntaId: pergunta.id,
    pesoMaximo,
    resposta: resposta.resposta
  };

  const rawResposta = await chamarServicoIA(payload);
  const notaBruta = rawResposta?.nota ?? rawResposta?.score;
  const alertas = Array.isArray(rawResposta?.alertas)
    ? rawResposta.alertas.filter(item => typeof item === 'string' && item.trim())
    : [];
  const recomendacao = typeof rawResposta?.recomendacao === 'string' ? rawResposta.recomendacao : '';
  const justificativaBase = rawResposta?.justificativa || rawResposta?.explicacao || '';
  const justificativa = [
    justificativaBase,
    alertas.length ? `Alertas: ${alertas.join(' | ')}` : '',
    recomendacao ? `Recomendação: ${recomendacao}` : ''
  ]
    .filter(Boolean)
    .join(' ')
    .trim();
  const notaSanitizada = sanitizeNumber(notaBruta);

  if (notaSanitizada < 0 || notaSanitizada > pesoMaximo) {
    throw new Error(`Nota fora do intervalo permitido (0 - ${pesoMaximo}).`);
  }

  const resultado = {
    nota: notaSanitizada,
    justificativa: justificativa?.toString().trim() || '',
    prompt,
    rawResposta,
    modelo: rawResposta?.modelo || rawResposta?.model || null
  };

  await registrarHistorico({
    inscricaoId: inscricao._id,
    perguntaId: pergunta.id,
    prompt,
    respostaIA: rawResposta,
    notaValidada: resultado.nota,
    justificativa: resultado.justificativa,
    modeloUtilizado: resultado.modelo,
    statusExecucao: 'sucesso'
  });

  return resultado;
};

const avaliarInscricaoComIA = async (inscricao, edital) => {
  if (!inscricao || !edital) {
    throw new Error('Inscrição e edital são obrigatórios para avaliação por IA.');
  }

  inscricao.avaliacaoIA = inscricao.avaliacaoIA || {};
  inscricao.avaliacaoIA.status = STATUS_AVALIACAO_IA.PROCESSANDO;
  inscricao.avaliacaoIA.ultimaExecucaoEm = new Date();
  inscricao.avaliacaoIA.erro = undefined;
  await inscricao.save();

  try {
    const perguntasPorId = new Map((edital.perguntas || []).map(p => [p.id, p]));
    const respostasAbertas = (inscricao.respostas || []).filter(resposta =>
      TIPOS_ABERTOS.has(resposta.tipoResposta)
    );

    for (const resposta of respostasAbertas) {
      const pergunta = perguntasPorId.get(resposta.identificadorPergunta);
      if (!pergunta) {
        continue;
      }

      const avaliacao = await avaliarRespostaAberta({ inscricao, pergunta, resposta, edital });
      resposta.pesoCalculado = avaliacao.nota;
      resposta.justificativaIA = avaliacao.justificativa;
    }

    const { pontuacaoFinal } = calcularPontuacaoInscricao(
      inscricao.respostas,
      edital.perguntas,
      edital.formula_avaliacao
    );
    inscricao.pontuacaoFinal = pontuacaoFinal;

    inscricao.avaliacaoIA.status = STATUS_AVALIACAO_IA.CONCLUIDA;
    inscricao.avaliacaoIA.erro = undefined;
    await inscricao.save();

    return {
      inscricao,
      perguntasAvaliadas: respostasAbertas.length
    };
  } catch (error) {
    inscricao.avaliacaoIA.status = STATUS_AVALIACAO_IA.ERRO;
    inscricao.avaliacaoIA.erro = error.message;
    await inscricao.save();
    throw error;
  }
};

module.exports = {
  avaliarInscricaoComIA,
  STATUS_AVALIACAO_IA
};
