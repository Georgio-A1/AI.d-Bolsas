const mongoose = require('mongoose');

const avaliacaoIASchema = new mongoose.Schema(
  {
    inscricaoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Inscricao',
      required: true
    },
    perguntaId: { type: String, required: true },
    prompt: { type: String, required: true },
    respostaIA: { type: mongoose.Schema.Types.Mixed },
    notaValidada: { type: Number, default: null },
    justificativa: { type: String },
    modeloUtilizado: { type: String },
    statusExecucao: {
      type: String,
      enum: ['sucesso', 'erro'],
      default: 'sucesso'
    },
    erroReportado: { type: String }
  },
  {
    collection: 'avaliacoesIA',
    timestamps: true
  }
);

module.exports = mongoose.model('AvaliacaoIA', avaliacaoIASchema);
