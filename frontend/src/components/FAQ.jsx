import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const FAQSection = () => {
    const faqs = [
        {
            pergunta: "O sistema é compatível com qualquer universidade?",
            resposta:
                "Sim! O AI.d Bolsas foi desenvolvido para se adaptar a diferentes estruturas institucionais e fluxos de seleção. Pode ser integrado com sistemas como SIGAA, Moodle ou plataformas internas.",
        },
        {
            pergunta: "É preciso instalar algo ou é 100% online?",
            resposta:
                "É totalmente baseado na nuvem (SaaS). Basta um navegador e acesso à internet — nada precisa ser instalado nos computadores da instituição.",
        },
        {
            pergunta: "Como funciona a avaliação automatizada com IA?",
            resposta:
                "A plataforma utiliza técnicas de Processamento de Linguagem Natural (PLN) para realizar uma análise preliminar das respostas, atribuindo uma pontuação inicial que pode ser revisada pelos avaliadores.",
        },
        {
            pergunta: "O sistema é seguro? Os dados dos alunos ficam protegidos?",
            resposta:
                "Sim. Todos os dados são criptografados e armazenados em servidores seguros, respeitando a LGPD e boas práticas de segurança da informação.",
        },
        {
            pergunta: "Há suporte e treinamento para os avaliadores?",
            resposta:
                "Sim. Oferecemos tutoriais, vídeos explicativos e suporte técnico direto para garantir que toda a equipe utilize a plataforma com confiança.",
        },
        {
            pergunta: "Quanto tempo leva para implantar o sistema?",
            resposta:
                "A implantação inicial pode ser feita em poucos dias, dependendo do nível de personalização e da quantidade de usuários.",
        },
    ];

    const [ativo, setAtivo] = useState(null);

    const toggleFAQ = (index) => {
        setAtivo(ativo === index ? null : index);
    };

    return (
        <section className="py-0 bg-transparent text-gray-800">
            <div className="max-w-5xl mx-auto px-6">
                <h2 className="text-3xl font-bold text-center mb-12">
                    Perguntas Frequentes sobre o <span className="text-blue-600">AI.d Bolsas</span>
                </h2>

                <div className="space-y-4">
                    {faqs.map((faq, index) => (
                        <div
                            key={index}
                            className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden"
                        >
                            <button
                                onClick={() => toggleFAQ(index)}
                                className="w-full flex justify-between items-center p-5 text-left font-semibold text-gray-800 hover:bg-gray-100 transition"
                            >
                                {faq.pergunta}
                                <span className="text-blue-600 text-xl">
                                    {ativo === index ? "−" : "+"}
                                </span>
                            </button>

                            <AnimatePresence>
                                {ativo === index && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.3 }}
                                        className="px-5 pb-5 text-gray-600"
                                    >
                                        {faq.resposta}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    ))}
                </div>
            </div>
            <div className="text-center mt-12">
                <p className="text-lg text-gray-700 mb-4">
                    Sua dúvida não está aqui?
                </p>
                <button
                    onClick={() => navigate('/faq')}
                    className="bg-blue-600 text-white py-2 px-6 rounded-full hover:bg-blue-700 transition"
                >
                    Ver FAQ completo
                </button>
            </div>

        </section>


    );
};

export default FAQSection;
