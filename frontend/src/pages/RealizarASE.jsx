import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { jwtDecode } from "jwt-decode";

const RealizarASE = () => {
  const { id } = useParams();
  const [edital, setEdital] = useState(null);
  const [loading, setLoading] = useState(true);
  const [respostas, setRespostas] = useState({});
  const [documentosStatus, setDocumentosStatus] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchASE = async () => {
      try {
        const response = await axios.get(`http://localhost:5000/api/inscricoes/${id}`);
        setEdital(response.data);
      } catch (error) {
        console.error("Erro ao carregar ASE:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchASE();
  }, [id]);

  const handleRespostaChange = (perguntaId, valor) => {
    setRespostas((prev) => ({ ...prev, [perguntaId]: valor }));
  };

  const handleImportDocumentos = async () => {
    try {
      const token = localStorage.getItem("token");
      const usuarioId = jwtDecode(token).id;

      const { data } = await axios.post(
        "http://localhost:5000/api/inscricoes/importar-documentos",
        {
          usuarioId,
          editalId: id,
          documentosObrigatorios: edital.documentos_exigidos.map((doc) => doc.tipo),
        }
      );

      setDocumentosStatus(
        edital.documentos_exigidos.map((doc) => {
          const importado = data.documentosImportados.find(
            (d) => d.tipo.toLowerCase().trim() === doc.tipo.toLowerCase().trim()
          );
          return {
            tipo: doc.tipo,
            status: importado ? "Importado" : "Faltando",
            id: importado?.id || null,
          };
        })
      );

    } catch (error) {
      alert("Erro ao importar documentos.");
    }
  };

  const handleSubmit = async () => {
    if (!window.confirm("Deseja enviar sua Avaliação Socioeconômica?")) return;

    try {
      setEnviando(true);
      const token = localStorage.getItem("token");
      const usuarioId = jwtDecode(token).id;

      const respostasFormatadas = Object.keys(respostas).map((pid) => {
        const pergunta = edital.perguntas.find(p => p._id.toString() === pid);
        return {
          perguntaId: pergunta?.id,
          resposta: respostas[pid],
        };
      });

      const payload = {
        usuarioId,
        editalId: id,
        respostas: respostasFormatadas,
        documentos: documentosStatus.map((doc) => ({
          tipo: doc.tipo,
          status: doc.status,
          arquivoId: doc.id || null,
        })),
      };

      await axios.post("http://localhost:5000/api/inscricoes/criar-inscricao", payload);
      alert("Avaliação Socioeconômica enviada com sucesso!");
      navigate("/avaliacao-socioeconomica");
    } catch (error) {
      console.error("Erro ao enviar ASE:", error);
      alert("Erro ao enviar a Avaliação Socioeconômica.");
    } finally {
      setEnviando(false);
    }
  };

  const Pergunta = ({ pergunta, index }) => {
    const [valorAtual, setValorAtual] = useState(respostas[pergunta._id] || "");

    useEffect(() => {
      setValorAtual(respostas[pergunta._id] || "");
    }, [respostas, pergunta._id]);

    const handleChange = (v) => setValorAtual(v);
    const handleBlur = () => handleRespostaChange(pergunta._id, valorAtual);
    const inputId = `pergunta-${pergunta._id}`;

    return (
      <div className="p-4 border border-gray-300 rounded-md shadow-sm bg-gray-50 space-y-3">
        <p className="block font-semibold text-gray-800">
          {index + 1}. {pergunta.texto}{" "}
          {pergunta.obrigatorio && (
            <span className="text-red-600 font-bold ml-1">*</span>
          )}
        </p>

        {/* Texto curto */}
        {pergunta.subtipo === "texto_curto" && (
          <input
            id={inputId}
            type="text"
            value={valorAtual}
            onChange={(e) => handleChange(e.target.value)}
            onBlur={handleBlur}
            className="w-full border border-gray-300 rounded px-3 py-2"
          />
        )}

        {/* Texto longo */}
        {pergunta.subtipo === "texto_longo" && (
          <textarea
            id={inputId}
            value={valorAtual}
            onChange={(e) => handleChange(e.target.value)}
            onBlur={handleBlur}
            className="w-full border border-gray-300 rounded px-3 py-2 h-24 resize-y"
          />
        )}

        {/* Número */}
        {pergunta.subtipo === "numero" && (
          <input
            id={inputId}
            type="number"
            value={valorAtual}
            onChange={(e) => handleChange(e.target.value)}
            onBlur={handleBlur}
            className="w-full border border-gray-300 rounded px-3 py-2"
          />
        )}

        {/* Sim/Não */}
        {pergunta.subtipo === "sim_nao" && (
          <div className="flex gap-6">
            {["sim", "nao"].map((v) => (
              <label key={v} className="inline-flex items-center space-x-2">
                <input
                  type="radio"
                  name={pergunta._id}
                  value={v}
                  checked={valorAtual === v}
                  onChange={() => {
                    handleChange(v);
                    handleRespostaChange(pergunta._id, v);
                  }}
                  className="form-radio"
                />
                <span className="capitalize">{v}</span>
              </label>
            ))}
          </div>
        )}

        {/* Múltipla escolha */}
        {pergunta.subtipo === "multipla_escolha" && (
          <div className="flex flex-col gap-2">
            {pergunta.opcoes?.map((op) => {
              const checked = valorAtual?.includes(op._id);
              return (
                <label key={op._id} className="inline-flex items-center space-x-2">
                  <input
                    type="checkbox"
                    value={op._id}
                    checked={checked}
                    onChange={() => {
                      const novas = [...(valorAtual || [])];
                      const idx = novas.indexOf(op._id);
                      idx === -1 ? novas.push(op._id) : novas.splice(idx, 1);
                      handleChange(novas);
                      handleRespostaChange(pergunta._id, novas);
                    }}
                    className="form-checkbox"
                  />
                  <span>{op.texto}</span>
                </label>
              );
            })}
          </div>
        )}

        {/* Única escolha */}
        {pergunta.subtipo === "unica_escolha" && (
          <div className="flex flex-col gap-2">
            {pergunta.opcoes?.map((op) => (
              <label key={op._id} className="inline-flex items-center space-x-2">
                <input
                  type="radio"
                  name={pergunta._id}
                  value={op._id}
                  checked={valorAtual === op._id}
                  onChange={() => {
                    handleChange(op._id);
                    handleRespostaChange(pergunta._id, op._id);
                  }}
                  className="form-radio"
                />
                <span>{op.texto}</span>
              </label>
            ))}
          </div>
        )}

        {/* Escala Likert */}
        {pergunta.subtipo === "escala_likert" && (
          <div className="flex gap-4 justify-between">
            {[1, 2, 3, 4, 5].map((v) => (
              <label key={v} className="inline-flex flex-col items-center space-y-1">
                <input
                  type="radio"
                  name={pergunta._id}
                  value={v}
                  checked={valorAtual === v}
                  onChange={() => {
                    handleChange(v);
                    handleRespostaChange(pergunta._id, v);
                  }}
                  className="form-radio"
                />
                <span>{v}</span>
              </label>
            ))}
          </div>
        )}
      </div>
    );
  };

  if (loading) return <p>Carregando...</p>;
  if (!edital) return <p>Erro ao carregar os dados.</p>;

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-md space-y-8">
      <h1 className="text-3xl font-bold text-gray-800">
        Avaliação Socioeconômica: {edital.nome_bolsa}
      </h1>
      <p className="text-gray-700">{edital.descricao}</p>

      {/* Documentos */}
      <section>
        <h2 className="text-2xl font-semibold text-gray-800 mb-2">Documentos Exigidos</h2>
        <ul className="list-disc list-inside space-y-1 text-gray-700">
          {edital.documentos_exigidos.map((doc) => (
            <li key={doc.tipo}>
              <strong>{doc.tipo}</strong> — {doc.obrigatorio ? "Obrigatório" : "Opcional"}
            </li>
          ))}
        </ul>

        <button
          onClick={handleImportDocumentos}
          className="mt-4 bg-blue-600 text-white px-5 py-2 rounded hover:bg-blue-700 transition"
        >
          Importar Documentos
        </button>

        <ul className="mt-4 space-y-1">
          {documentosStatus.map((doc) => (
            <li
              key={doc.tipo}
              className={doc.status === "Importado" ? "text-green-700" : "text-red-600"}
            >
              {doc.tipo}: {doc.status}
            </li>
          ))}
        </ul>
      </section>

      {/* Perguntas */}
      <section>
        <h2 className="text-2xl font-semibold text-gray-800 mb-4">Questionário</h2>
        {edital.perguntas.map((p, i) => (
          <Pergunta key={p._id} pergunta={p} index={i} />
        ))}
      </section>

      <button
        onClick={handleSubmit}
        disabled={enviando}
        className={`bg-green-600 text-white px-6 py-3 rounded hover:bg-green-700 transition ${enviando && "opacity-50 cursor-not-allowed"
          }`}
      >
        {enviando ? "Enviando..." : "Enviar Avaliação"}
      </button>
    </div>
  );
};

export default RealizarASE;
