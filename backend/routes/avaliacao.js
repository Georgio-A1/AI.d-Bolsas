const express = require('express');
const router = express.Router();
const Inscricao = require('../models/Inscricao');
const Usuario = require('../models/Usuario');
const Edital = require('../models/Edital');
const Documento = require('../models/Documento');
const { calcularNotaMaximaPossivel } = require('../utils/calculoPontuacao');
const { calcularPontuacaoInscricao } = require('../utils/calcularPontuacaoInscricao');
const { avaliarRespostasTextuais } = require('../utils/avaliarRespostasTextuais');

const TEXTUAL_TYPES = ['texto_curto', 'texto_longo'];

router.get('/pendentes', async (req, res) => {
    try {
        const inscricoes = await Inscricao.find({ status: 'pendente' })
            .populate({
                path: 'editalId',
                select: 'nome_bolsa perguntas formula_avaliacao'
            })
            .populate('usuarioId', 'nome_completo numero_matricula email')
            .exec();

        // Para cada inscrição, calcular a nota máxima
        const inscricoesComNotas = inscricoes.map((inscricao) => {
            const edital = inscricao.editalId;
            let notaMaxima = null;

            if (edital?.formula_avaliacao && edital?.perguntas) {
                try {
                    const resultado = calcularNotaMaximaPossivel(edital);
                    notaMaxima = resultado.nota_maxima;
                } catch (e) {
                    console.warn(`Erro ao calcular nota máxima da inscrição ${inscricao._id}:`, e.message);
                }
            }

            return {
                ...inscricao.toObject(),
                notaMaximaPossivel: notaMaxima
            };
        });

        res.json(inscricoesComNotas);
    } catch (error) {
        console.error('Erro ao buscar inscrições pendentes:', error);
        res.status(500).json({ error: 'Erro ao buscar inscrições pendentes' });
    }
});

// Rota para obter os detalhes de uma inscrição para avaliação
router.get('/:id', async (req, res) => {
    try {
        const inscricao = await Inscricao.findById(req.params.id)
            .populate('usuarioId', 'nome_completo email cpf endereco')
            .lean();

        if (!inscricao) return res.status(404).json({ error: 'Inscrição não encontrada' });

        const edital = await Edital.findById(inscricao.editalId).lean();
        if (!edital) return res.status(404).json({ error: 'Edital associado não encontrado' });

        // Calcular a nota máxima da fórmula
        try {
            const resultado = calcularNotaMaximaPossivel(edital);
            edital.nota_maxima = resultado.nota_maxima;
        } catch (e) {
            console.warn(`Erro ao calcular nota máxima para o edital ${edital._id}:`, e.message);
            edital.nota_maxima = null;
        }

        res.json({ inscricao, edital });
    } catch (err) {
        console.error('Erro ao buscar dados para avaliação:', err);
        res.status(500).json({ error: 'Erro ao buscar dados da inscrição' });
    }
});

// Rota para atualizar o status da inscrição após avaliação (atualiza pesos e comentários)
// Salvar avaliação de inscrição
router.post('/:id/avaliar', async (req, res) => {
    try {
        const inscricaoId = req.params.id;
        const { respostas, observacaoAvaliador } = req.body;

        // Buscar a inscrição
        const inscricao = await Inscricao.findById(inscricaoId);
        if (!inscricao) return res.status(404).json({ error: 'Inscrição não encontrada' });

        // Buscar o edital relacionado
        const edital = await Edital.findById(inscricao.editalId);
        if (!edital) return res.status(404).json({ error: 'Edital associado não encontrado' });

        // Atualiza apenas pesoCalculado de perguntas corrigidas manualmente
        respostas.forEach(respostaCorrigida => {
            const respostaOriginal = inscricao.respostas.find(
                r => r.identificadorPergunta === respostaCorrigida.identificadorPergunta
            );
            if (respostaOriginal) {
                respostaOriginal.pesoCalculado = respostaCorrigida.pesoCalculado;
                if (TEXTUAL_TYPES.includes(respostaOriginal.tipoResposta)) {
                    if ('avaliadoPorIA' in respostaCorrigida) {
                        respostaOriginal.avaliadoPorIA = respostaCorrigida.avaliadoPorIA;
                    } else {
                        respostaOriginal.avaliadoPorIA = false;
                    }

                    if ('modeloIA' in respostaCorrigida) {
                        respostaOriginal.modeloIA = respostaCorrigida.modeloIA;
                    } else if (!respostaOriginal.avaliadoPorIA) {
                        respostaOriginal.modeloIA = null;
                    }

                    if ('justificativaIA' in respostaCorrigida) {
                        respostaOriginal.justificativaIA = respostaCorrigida.justificativaIA;
                    } else if (!respostaOriginal.avaliadoPorIA) {
                        respostaOriginal.justificativaIA = null;
                    }
                }
            }
        });

        inscricao.markModified('respostas');

        // Recalcula a nota final com base na fórmula usando todas as respostas atualizadas da inscrição
        const resultado = calcularPontuacaoInscricao(
            inscricao.respostas, // respostas atualizadas
            edital.perguntas,
            edital.formula_avaliacao
        );

        inscricao.pontuacaoFinal = resultado.pontuacaoFinal;

        // Salva observação do avaliador, se enviada
        if (observacaoAvaliador !== undefined) {
            inscricao.observacaoAvaliador = observacaoAvaliador;
        }

        // Atualiza status para "avaliada"
        inscricao.status = 'avaliada';
        await inscricao.save();

        // Se o edital for de Avaliação Socioeconômica, atualiza o status do aluno
        if (edital.tipo?.toLowerCase().includes('socioeconomica')) {
            const usuario = await Usuario.findById(inscricao.usuarioId);

            if (usuario) {
                // 🔹 Garante que o campo exista
                if (!usuario.avaliacaoSocioeconomica) {
                    usuario.avaliacaoSocioeconomica = { status: 'nao_iniciado', indice: null };
                }

                usuario.avaliacaoSocioeconomica.status = 'avaliado';
                usuario.avaliacaoSocioeconomica.indice = inscricao.pontuacaoFinal || 0;

                await usuario.save();
                console.log(`✅ Avaliação socioeconômica atualizada para o usuário ${usuario.nome_completo}`);
            } else {
                console.warn(`⚠️ Usuário da inscrição ${inscricao._id} não encontrado`);
            }
        }

        return res.status(200).json({ message: 'Avaliação salva com sucesso', inscricao });

    } catch (error) {
        console.error('Erro ao salvar avaliação:', error);
        return res.status(500).json({ error: 'Erro ao salvar avaliação' });
    }
});

router.post('/:id/avaliar-automatico', async (req, res) => {
    try {
        const inscricaoId = req.params.id;
        const { modeloPreferencial } = req.body || {};

        const inscricao = await Inscricao.findById(inscricaoId);
        if (!inscricao) return res.status(404).json({ error: 'Inscrição não encontrada' });

        const edital = await Edital.findById(inscricao.editalId);
        if (!edital) return res.status(404).json({ error: 'Edital associado não encontrado' });

        const respostasTextuais = inscricao.respostas.filter(resposta =>
            TEXTUAL_TYPES.includes(resposta.tipoResposta)
        );

        if (respostasTextuais.length === 0) {
            return res.status(400).json({ error: 'Não há respostas textuais para avaliar automaticamente' });
        }

        const avaliacoesIA = await avaliarRespostasTextuais(
            respostasTextuais,
            edital.perguntas,
            { modeloPadrao: modeloPreferencial || 'heuristica-local' }
        );

        if (!avaliacoesIA.length) {
            return res.status(500).json({ error: 'Nenhuma resposta foi avaliada pela IA' });
        }

        const avaliacoesMap = new Map(
            avaliacoesIA.map(avaliacao => [avaliacao.identificadorPergunta, avaliacao])
        );

        let respostasAtualizadas = 0;
        inscricao.respostas.forEach(resposta => {
            const avaliacao = avaliacoesMap.get(resposta.identificadorPergunta);
            if (avaliacao) {
                resposta.pesoCalculado = avaliacao.pesoCalculado;
                resposta.avaliadoPorIA = true;
                resposta.modeloIA = avaliacao.modeloIA || modeloPreferencial || 'heuristica-local';
                resposta.justificativaIA = avaliacao.justificativaIA || null;
                respostasAtualizadas += 1;
            }
        });

        if (respostasAtualizadas === 0) {
            return res.status(500).json({ error: 'Nenhuma resposta foi atualizada pela IA' });
        }

        inscricao.markModified('respostas');

        const resultado = calcularPontuacaoInscricao(
            inscricao.respostas,
            edital.perguntas,
            edital.formula_avaliacao
        );

        inscricao.pontuacaoFinal = resultado.pontuacaoFinal;

        await inscricao.save();

        return res.status(200).json({
            message: 'Avaliação automática concluída',
            perguntasAtualizadas: respostasAtualizadas,
            inscricao
        });
    } catch (error) {
        console.error('Erro na avaliação automática:', error);
        return res.status(500).json({ error: 'Erro ao executar avaliação automática' });
    }
});

module.exports = router;
