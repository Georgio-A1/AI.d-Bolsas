const mongoose = require('mongoose');

const inscricaoSchema = new mongoose.Schema(
  {
    usuarioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true
    }, // Referência ao aluno

    editalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Edital',
      required: true
    }, // Edital ao qual a inscrição pertence

    dataInscricao: {
      type: Date,
      default: Date.now
    },

    dataDeferimento: { type: Date },

    dataValidade: { type: Date },

    status: {
      type: String,
      default: 'pendente',
      enum: ['pendente', 'avaliada', 'aprovado', 'rejeitado']
    },

    // Documentos enviados pelo aluno especificamente para esta inscrição
    documentosEnviados: {
      type: [
        {
          _id: false,
          tipo: { type: String, required: true },
          arquivoId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'uploads.files',
            required: true
          }
        }
      ],
      default: () => []
    },

    // Respostas às perguntas do edital
    respostas: {
      type: [
        {
          _id: false,
          identificadorPergunta: { type: String, required: true },
          tipoResposta: {
            type: String,
            required: true,
            enum: ['texto_curto', 'texto_longo', 'sim_nao', 'numero', 'unica_escolha', 'multipla_escolha', 'escala_likert']
          },
          resposta: {
            type: mongoose.Schema.Types.Mixed,
            required: true
          }, // Pode ser texto, número, booleano ou array
          pesoCalculado: {
            type: Number,
            default: 0
          }, // Campo para guardar o peso da resposta de cada pergunta
          avaliadoPorIA: {
            type: Boolean,
            default: false
          },
          modeloIA: {
            type: String,
            default: null
          },
          justificativaIA: {
            type: String,
            default: null
          },
          dataAvaliacaoIA: {
            type: Date,
            default: null
          }
        }
      ],
      default: () => []
    },

    pontuacaoFinal: {
      type: Number,
      default: 0
    }, // Resultado da avaliação automática (calculado pelo sistema)

    observacaoAvaliador: {
      type: String
    }, // Campo adicional para comentário manual do funcionário/admin

    avaliadorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      default: null
    }, // Funcionário responsável pela avaliação manual (quando houver)

    dataAvaliacao: {
      type: Date,
      default: null
    },

    necessitaRevisaoManual: {
      type: Boolean,
      default: false
    }

  },
  {
    collection: 'inscricoes',
    timestamps: true
  }
);

module.exports = mongoose.model('Inscricao', inscricaoSchema);
