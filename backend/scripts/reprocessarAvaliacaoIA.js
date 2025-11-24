require('dotenv').config();
const { connectDB } = require('../config/db');
const Inscricao = require('../models/Inscricao');
const Edital = require('../models/Edital');
const { avaliarInscricaoComIA, STATUS_AVALIACAO_IA } = require('../services/avaliacaoIAService');

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const executar = async () => {
  await connectDB();

  const filtro = {
    status: 'pendente',
    $or: [
      { 'avaliacaoIA.status': { $exists: false } },
      { 'avaliacaoIA.status': STATUS_AVALIACAO_IA.NAO_INICIADA },
      { 'avaliacaoIA.status': STATUS_AVALIACAO_IA.ERRO }
    ]
  };

  const inscricoes = await Inscricao.find(filtro);
  console.log(`Encontradas ${inscricoes.length} inscrições pendentes para reprocessar.`);

  for (const [index, inscricao] of inscricoes.entries()) {
    try {
      const edital = await Edital.findById(inscricao.editalId);
      if (!edital) {
        console.warn(`Edital não encontrado para a inscrição ${inscricao._id}.`);
        continue;
      }

      console.log(`[${index + 1}/${inscricoes.length}] Reprocessando inscrição ${inscricao._id}...`);
      await avaliarInscricaoComIA(inscricao, edital);
      console.log(`Inscrição ${inscricao._id} reprocessada com sucesso.`);

      if (process.env.IA_REPROCESS_SLEEP_MS) {
        await sleep(Number(process.env.IA_REPROCESS_SLEEP_MS));
      }
    } catch (error) {
      console.error(`Erro ao reprocessar inscrição ${inscricao._id}:`, error.message);
    }
  }

  console.log('Reprocessamento concluído.');
  process.exit(0);
};

executar().catch((err) => {
  console.error('Erro crítico durante reprocessamento:', err);
  process.exit(1);
});
