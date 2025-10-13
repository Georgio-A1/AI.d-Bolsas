import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  FaGraduationCap,
  FaRobot,
  FaChartLine,
  FaLock,
  FaUserCheck,
  FaFileUpload,
  FaCheckCircle as FaCheck,
} from "react-icons/fa";
import { CheckCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { LogoShield, LogoStack, LogoLaurel, LogoRibbon, LogoAbstract, LogoEduTech } from "../assets/FakeLogos";
import FAQSection from "../components/FAQ";
import LogoPNG from "../assets/logo.png";


const logos = [
  { Comp: LogoShield, title: "Universidade Central do Brasil" },
  { Comp: LogoStack, title: "Instituto Federal do Saber" },
  { Comp: LogoLaurel, title: "Universidade Metropolitana de Ciências" },
  { Comp: LogoRibbon, title: "Escola Superior de Tecnologia e Gestão" },
  { Comp: LogoAbstract, title: "Plataforma BolsaJá" },
  { Comp: LogoEduTech, title: "EduConnect Brasil" },
];

const HomePage = () => {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="font-inter text-gray-800">
      {/* HEADER FIXO */}
      <header
        className={`fixed top-0 w-full z-50 transition-all ${scrolled
          ? "bg-white/90 shadow-md backdrop-blur-md"
          : "bg-transparent text-white"
          }`}
      >
        <div className="max-w-6xl mx-auto flex justify-between items-center py-4 px-6">
          <div
            className="text-2xl font-bold cursor-pointer text-blue-700"
            onClick={() => scrollToSection("hero")}
          >
            AI.d <span className="text-blue-500">Bolsas</span>
          </div>
          <nav className="hidden md:flex gap-6 text-sm font-medium">
            {["problema", "solução", "funcionamento", "depoimentos", "parceiros", "planos", "faq", "contato"].map((section) => (
              <button
                key={section}
                onClick={() => scrollToSection(section)}
                className="hover:text-blue-600"
              >
                {section.charAt(0).toUpperCase() + section.slice(1)}
              </button>
            ))}
          </nav>
          <button
            onClick={() => navigate("/login")}
            className={`py-2 px-5 rounded-full font-semibold transition ${scrolled
              ? "bg-blue-600 text-white hover:bg-blue-700"
              : "bg-white text-blue-700 hover:bg-blue-100"
              }`}
          >
            Acessar Plataforma
          </button>
        </div>
      </header>

      {/* HERO */}
      <section
        id="hero"
        className="bg-gradient-to-br from-blue-600 to-blue-800 text-white pt-32 pb-20"
      >
        <div className="flex justify-center mb-6">
          <img src={LogoPNG} alt="AI.d Bolsas" className="w-48 md:w-64 object-contain" />
        </div>

        <div className="max-w-6xl mx-auto px-6 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-6xl font-bold mb-6"
          >
            AI.d Bolsas
          </motion.h1>
          <p className="text-xl md:text-2xl mb-8 font-light">
            Inteligência Artificial a serviço da inclusão estudantil.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <button
              onClick={() => navigate("/login")}
              className="bg-white text-blue-700 font-semibold py-3 px-8 rounded-full shadow-lg hover:scale-105 transition"
            >
              Acessar Plataforma
            </button>
            <button
              onClick={() => scrollToSection("planos")}
              className="bg-blue-500 text-white font-semibold py-3 px-8 rounded-full border border-white/40 hover:bg-blue-400 transition"
            >
              Conhecer Planos
            </button>
          </div>
        </div>
      </section>

      {/* PROBLEMA */}
      <section id="problema" className="py-20 bg-gray-50">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold mb-6 text-blue-700">
            O problema que resolvemos
          </h2>
          <p className="text-lg text-gray-700 max-w-3xl mx-auto mb-10">
            Processos manuais, falta de transparência e sobrecarga de avaliadores tornam a concessão de bolsas lenta e ineficiente.
          </p>
          <div className="grid md:grid-cols-3 gap-8">
            {[FaGraduationCap, FaRobot, FaLock].map((Icon, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl shadow-md p-6 flex flex-col items-center"
              >
                <Icon className="text-blue-600 text-4xl mb-4" />
                <p className="font-medium">
                  {i === 0
                    ? "Processos manuais e demorados"
                    : i === 1
                      ? "Falta de automação e apoio inteligente"
                      : "Baixa transparência e risco de inconsistência"}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SOLUÇÃO */}
      <section id="solucao" className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-blue-700 mb-10">Nossa solução</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[FaChartLine, FaRobot, FaLock].map((Icon, i) => (
              <motion.div
                key={i}
                whileHover={{ scale: 1.03 }}
                className="p-8 bg-gray-50 rounded-2xl shadow-sm hover:shadow-lg transition"
              >
                <Icon className="text-blue-600 text-5xl mb-4" />
                <h3 className="text-xl font-semibold mb-2">
                  {i === 0
                    ? "Gestão Unificada"
                    : i === 1
                      ? "Avaliação com IA"
                      : "Segurança e Transparência"}
                </h3>
                <p className="text-gray-600">
                  {i === 0
                    ? "Inscrições, documentos e avaliações centralizados."
                    : i === 1
                      ? "Análise preliminar automatizada com PLN."
                      : "Criptografia e auditoria em todos os processos."}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section id="funcionamento" className="py-24 bg-blue-50">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-blue-700 mb-10">
            Como o AI.d Bolsas funciona
          </h2>
          <div className="grid md:grid-cols-3 gap-8 text-left">
            {[
              {
                title: "1. O aluno se inscreve",
                desc: "Preenche o formulário online e envia os documentos digitalizados.",
                icon: <FaUserCheck className="text-blue-600 text-4xl mb-3" />,
              },
              {
                title: "2. A IA avalia",
                desc: "O sistema realiza análise preliminar automática das respostas e documentos.",
                icon: <FaRobot className="text-blue-600 text-4xl mb-3" />,
              },
              {
                title: "3. A instituição decide",
                desc: "A equipe aprova candidatos com base em critérios claros e transparentes.",
                icon: <FaCheck className="text-blue-600 text-4xl mb-3" />,
              },
            ].map((step, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -5 }}
                className="bg-white p-8 rounded-2xl shadow-md"
              >
                {step.icon}
                <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
                <p className="text-gray-700">{step.desc}</p>
              </motion.div>
            ))}
          </div>

          {/* VÍDEO */}
          <div className="mt-16">
            <h3 className="text-2xl font-semibold text-blue-700 mb-6">
              Veja o sistema em ação
            </h3>
            <div className="aspect-video max-w-4xl mx-auto rounded-xl overflow-hidden shadow-lg border border-blue-100">
              <iframe
                src="https://www.youtube.com/embed/dQw4w9WgXcQ"
                title="Demonstração AI.d Bolsas"
                className="w-full h-full"
                allowFullScreen
              ></iframe>
            </div>
          </div>
        </div>
      </section>

      {/* DEPOIMENTOS */}
      <section id="depoimentos" className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-blue-700 mb-10">
            O que nossos usuários dizem
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                nome: "Ana Souza",
                cargo: "Estudante - Universidade Federal do Saber",
                depoimento:
                  "O AI.d Bolsas simplificou todo o processo de inscrição. Consegui enviar meus documentos e acompanhar tudo pelo celular!",
                foto: "https://randomuser.me/api/portraits/women/44.jpg",
              },
              {
                nome: "Carlos Mendes",
                cargo: "Assistente Administrativo - UCB",
                depoimento:
                  "Antes levávamos semanas para revisar inscrições. Agora, com a IA, o trabalho flui em poucos dias.",
                foto: "https://randomuser.me/api/portraits/men/32.jpg",
              },
              {
                nome: "Mariana Oliveira",
                cargo: "Coordenadora de Bolsas - Universidade Metropolitana de Ciências",
                depoimento:
                  "A plataforma trouxe transparência e confiança. As auditorias se tornaram muito mais simples de apresentar.",
                foto: "https://randomuser.me/api/portraits/women/65.jpg",
              },
            ].map((t, i) => (
              <motion.div
                key={i}
                whileHover={{ scale: 1.03 }}
                className="bg-gray-50 rounded-2xl p-8 shadow-md text-left flex flex-col items-start"
              >
                <p className="text-gray-700 italic mb-4">“{t.depoimento}”</p>
                <div className="flex items-center gap-3 mt-auto">
                  <img
                    src={t.foto}
                    alt={t.nome}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div>
                    <h4 className="font-semibold">{t.nome}</h4>
                    <p className="text-sm text-gray-500">{t.cargo}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* PARCEIROS */}
      <section id="parceiros" className="py-20 bg-blue-50">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-blue-700 mb-10">
            Universidades e parceiros que confiam
          </h2>
          <p className="text-gray-700 mb-12 max-w-3xl mx-auto">
            Instituições de todo o Brasil já estão simplificando seus processos de bolsas com o AI.d Bolsas.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 items-center">
            {logos.map(({ Comp, title }, i) => (
              <motion.div key={i} whileHover={{ scale: 1.03 }} className="flex justify-center">
                <Comp className="w-36 h-24" title={title} />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* PLANOS */}
      <section id="planos" className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-blue-700 mb-10">Planos e Preços</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                title: "Básico",
                price: "R$ 2.000/mês",
                features: [
                  "Até 500 alunos",
                  "Suporte padrão",
                  "Painel completo de inscrições",
                ],
              },
              {
                title: "Profissional",
                price: "R$ 8.000/mês",
                features: [
                  "Até 5.000 alunos",
                  "Relatórios avançados",
                  "Avaliação completa com IA integrada",
                ],
              },
              {
                title: "Enterprise",
                price: "Sob consulta",
                features: [
                  "+10.000 alunos",
                  "Integrações customizadas",
                  "Suporte dedicado",
                ],
              },
            ].map(({ title, price, features }, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -5 }}
                className="bg-white rounded-2xl shadow-lg p-8 flex flex-col border border-blue-100 hover:border-blue-300 transition"
              >
                <h3 className="text-2xl font-bold text-blue-700 mb-2">{title}</h3>
                <p className="text-3xl font-semibold mb-4">{price}</p>

                <ul className="text-left flex-1 mb-6">
                  {features.map((f, j) => (
                    <li key={j} className="flex items-center mb-2">
                      <CheckCircle className="text-blue-600 mr-2" size={18} />
                      {f}
                    </li>
                  ))}
                </ul>

                <div className="flex flex-col gap-3">
                  <button className="w-full bg-blue-100 hover:bg-blue-200 text-blue-700 py-2 rounded-full font-medium transition">
                    Ver detalhes
                  </button>
                  <button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-full font-semibold transition">
                    Solicitar proposta
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="py-20 bg-blue-50">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-blue-700 mb-10">Perguntas Frequentes</h2>
          <FAQSection />
        </div>
      </section>

      {/* CTA FINAL */}
      <section
        id="contato"
        className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-16 text-center"
      >
        <h2 className="text-3xl md:text-4xl font-bold mb-6">
          Pronto para transformar a gestão de bolsas da sua instituição?
        </h2>
        <p className="text-lg mb-8 text-white/90">
          Entre em contato e descubra como o AI.d Bolsas pode simplificar o seu processo.
        </p>
        <button
          onClick={() => navigate('/demo')}
          className="bg-white text-blue-700 font-semibold py-3 px-8 rounded-full shadow-lg hover:scale-105 transition"
        >
          Agendar Demonstração
        </button>
      </section>

      {/* FOOTER */}
      <footer className="bg-gray-900 text-gray-300 py-8 text-center text-sm">
        <div className="max-w-6xl mx-auto px-6 space-y-3">
          <p>© {new Date().getFullYear()} AI.d Bolsas — Tecnologia para inclusão estudantil.</p>
          <p>
            <a
              href="mailto:contato@aidbolsas.com"
              className="underline hover:text-blue-400"
            >
              contato@aidbolsas.com
            </a>
          </p>
          <div className="flex justify-center gap-4 text-gray-400 mt-2">
            <a
              href="#"
              className="hover:text-blue-400 underline underline-offset-2"
            >
              Termos de Uso
            </a>
            <span>•</span>
            <a
              href="#"
              className="hover:text-blue-400 underline underline-offset-2"
            >
              Política de Privacidade
            </a>
            <p>
              <a
                href="/faq"
                className="underline hover:text-blue-400"
              >
                Perguntas Frequentes (FAQ)
              </a>
            </p>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default HomePage;
