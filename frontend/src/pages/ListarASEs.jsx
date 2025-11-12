import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";

const ListarASEs = () => {
  const [editais, setEditais] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchASEs = async () => {
      try {
        const token = localStorage.getItem("token");
        const usuarioId = jwtDecode(token).id;
        const response = await axios.get("http://localhost:5000/api/inscricoes/disponiveis", {
          headers: {
            Authorization: `Bearer ${token}`,
            usuarioId,
          },
        });

        console.log("Resposta do servidor:", response.data);

        // 🔽 Corrigido para usar a estrutura correta
        const editaisASE = (response.data.editais || response.data || []).filter(
          (edital) => edital.tipo?.toLowerCase().includes("socioeconomica")
        );

        setEditais(editaisASE);
      } catch (error) {
        console.error("Erro ao carregar editais ASE:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchASEs();
  }, []);

  const handleInscricao = (id) => {
    navigate(`/avaliacao-socioeconomica/${id}`);
  };

  if (loading) return <p>Carregando...</p>;

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <h1 className="text-3xl font-bold text-blue-700 mb-6">
        Avaliação Socioeconômica
      </h1>

      {editais.length === 0 ? (
        <p className="text-gray-600">
          Nenhuma avaliação socioeconômica disponível no momento.
        </p>
      ) : (
        <ul className="space-y-6">
          {editais.map((edital) => (
            <li
              key={edital._id}
              className="border border-gray-300 rounded-lg p-5 shadow-sm hover:shadow-md transition"
            >
              <h2 className="text-2xl font-semibold text-blue-700">{edital.nome_bolsa}</h2>
              <p className="mt-2 text-gray-700">{edital.descricao}</p>

              {/* 🔽 Adicionado: Link para download do PDF */}
              {edital.pdfFileName && (
                <a
                  href={`http://localhost:5000/api/editais/pdf/${edital._id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline mt-2 inline-block"
                >
                  📄 Baixar edital ({edital.pdfFileName})
                </a>
              )}

              <p className="mt-3 text-gray-600">
                <strong>Período de Inscrição:</strong>{" "}
                {new Date(edital.data_inicio_inscricao).toLocaleDateString()} -{" "}
                {new Date(edital.data_fim_inscricao).toLocaleDateString()}
              </p>

              <button
                onClick={() => handleInscricao(edital._id)}
                className="mt-5 bg-blue-600 text-white px-5 py-2 rounded-md hover:bg-blue-700 transition"
              >
                Realizar Avaliação
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ListarASEs;
