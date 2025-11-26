/* const NORMALIZED_TEXTUAL_TYPES = ['texto_curto', 'texto_longo'];

const normalizarTexto = (texto) => {
  if (!texto || typeof texto !== 'string') return '';
  return texto.replace(/\s+/g, ' ').trim();
};

const avaliarRespostasTextuais = async (
  respostasTextuais = [],
  perguntas = [],
  { modeloPadrao = 'heuristica-local', palavrasPorPesoMaximo = 120 } = {}
) => {
  const perguntasPorId = new Map(
    perguntas.map((pergunta) => [pergunta.id || pergunta._id?.toString(), pergunta])
  );

  return respostasTextuais
    .filter((resposta) => NORMALIZED_TEXTUAL_TYPES.includes(resposta.tipoResposta))
    .map((resposta) => {
      const textoNormalizado = normalizarTexto(resposta.resposta);
      const totalPalavras = textoNormalizado ? textoNormalizado.split(/\s+/).length : 0;
      const fatorPalavras = Math.min(totalPalavras / palavrasPorPesoMaximo, 1);
      const pesoCalculado = Number(fatorPalavras.toFixed(2));

      const pergunta = perguntasPorId.get(resposta.identificadorPergunta);
      const descricaoPergunta = pergunta?.texto || resposta.identificadorPergunta;

      const justificativaIA = textoNormalizado
        ? `Resposta com ${totalPalavras} palavras para "${descricaoPergunta}" resultou em peso ${pesoCalculado}.`
        : `Resposta vazia ou inválida para "${descricaoPergunta}" resultou em peso 0.`;

      return {
        identificadorPergunta: resposta.identificadorPergunta,
        pesoCalculado,
        modeloIA: modeloPadrao,
        justificativaIA,
      };
    });
};

module.exports = { avaliarRespostasTextuais };
 */