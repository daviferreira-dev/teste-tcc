// botTeste.js (Motor de Conversação e Fluxo - Versão 3.0)

import qrcode from 'qrcode-terminal';
import { Client } from 'whatsapp-web.js';
import { GoogleGenerativeAI } from '@google/generative-ai';

// ⚠️ Use variáveis de ambiente (process.env.GEMINI_API_KEY) no seu projeto final!
const GEMINI_API_KEY = "AIzaSyBWPkHIwzfOYKUR8dj2e1rSSzX6P2sWGoo"; 

// -----------------------------------------------------
// 🔹 Inicializações
// -----------------------------------------------------
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
const client = new Client();

// 🔹 Estruturas de Dados do Fluxo
let fluxoGlobal = null;          
const estadoConversa = {};       
const historico = {};            

// -----------------------------------------------------
// 🔹 Funções de Conexão e QR Code (Inalteradas)
// -----------------------------------------------------
client.on('qr', (qr) => {
    qrcode.generate(qr, { small: true });
});

client.on('ready', async () => {
    console.log("✅ Bot conectado!");
    await carregarFluxo();
    
    const numeroTeste = "5512982550905@c.us"; 
    try {
        // MENSAGEM INICIAL GENÉRICA SEM FLUXO
        await client.sendMessage(numeroTeste, "Olá! Eu sou um assistente de IA. Como posso te ajudar hoje? (Se precisar de ajuda estruturada, digite 'menu')");
    } catch (err) {
        console.error("❌ Erro ao enviar mensagem inicial:", err);
    }
});

async function enviarComRetry(chatSession, mensagem, retries = 2) {
    for (let i = 0; i <= retries; i++) {
        try {
            const result = await chatSession.sendMessage(mensagem);
            const response = await result.response;
            const reply = response.candidates?.[0]?.content?.parts?.[0]?.text;
            if (reply && reply.trim() !== "") return reply;
        } catch (err) {
            console.warn(`⚠️ Tentativa ${i + 1} falhou no Gemini: ${err.message}`);
            if (i === retries) throw err;
        }
    }
    return "😅 Desculpe, não consegui gerar uma resposta.";
}

// -----------------------------------------------------
// 🔹 Funções de Gerenciamento de Fluxo (AJUSTADAS)
// -----------------------------------------------------

async function carregarFluxo() {
    try {
        const response = await fetch("http://localhost:3001/fluxo"); 
        const data = await response.json();
        
        if (data.nos && data.arestas) {
            fluxoGlobal = data;
            console.log(`✅ Fluxo carregado: ${data.nos.length} nós e ${data.arestas.length} arestas.`);
        } else {
            console.warn("⚠️ Fluxo carregado inválido. O bot só usará a IA.");
            fluxoGlobal = null;
        }
    } catch (err) {
        console.error("❌ Erro ao carregar fluxo do backend. IA será o padrão:", err.message);
        fluxoGlobal = null;
    }
}

/**
 * Processa a mensagem do usuário usando o fluxo visual.
 * SÓ É CHAMADA SE O USUÁRIO JÁ ESTIVER EM ALGUM NÓ.
 * @returns {boolean} True se a mensagem foi tratada pelo fluxo, False se deve ir para o Gemini.
 */
function processarFluxo(id, texto, message) {
    if (!fluxoGlobal || !fluxoGlobal.nos.length) return false; 

    // O estado atual DEVE existir, pois só chamamos esta função se estadoConversa[id] for definido
    const estadoAtualId = estadoConversa[id]; 
    const noAtual = fluxoGlobal.nos.find(n => n.id === estadoAtualId);

    if (!noAtual) {
        console.warn(`Nó atual (${estadoAtualId}) não encontrado. Resetando.`);
        delete estadoConversa[id];
        return false;
    }
    
    // 1. Tentar encontrar a opção correspondente na mensagem do usuário
    const respostaKeyword = texto.trim(); 
    const opcaoSelecionada = noAtual.data.opcoes.find(opt => 
        opt.keyword.toLowerCase() === respostaKeyword
    );

    if (opcaoSelecionada) {
        // 2. Encontrar a aresta (conexão) que leva ao próximo nó
        const aresta = fluxoGlobal.arestas.find(e => 
            e.source === noAtual.id && e.sourceHandle === `option-${opcaoSelecionada.keyword}`
        );
        
        if (aresta) {
            const proximoNoId = aresta.target;
            const proximoNo = fluxoGlobal.nos.find(n => n.id === proximoNoId);

            if (proximoNo) {
                // 3. Atualizar o estado e responder
                estadoConversa[id] = proximoNoId;
                message.reply(proximoNo.data.pergunta);
                return true; 
            }
        }
    }
    
    // 4. Resposta inválida, mas mantemos o usuário no nó atual
    const opcoesDisponiveis = noAtual.data.opcoes.map(o => o.keyword).join(', ');
    message.reply(`❌ Opção inválida. Por favor, digite uma das seguintes opções para continuar: ${opcoesDisponiveis}.`);
    return true; // Mensagem tratada (como erro de navegação)
}

// -----------------------------------------------------
// 🔹 Evento Principal: Receber Mensagem (AJUSTADO)
// -----------------------------------------------------

client.on("message", async (message) => {
    try {
        const id = message.from; 
        const texto = message.body.toLowerCase();
        const noInicial = fluxoGlobal?.nos[0];
        
        if (!historico[id]) historico[id] = [];

        // 1. GATILHO PARA ENTRAR NO FLUXO
        if ((texto === "menu" || texto === "iniciar") && noInicial) {
            delete estadoConversa[id]; // Garante que o estado seja resetado
            estadoConversa[id] = noInicial.id;
            message.reply(noInicial.data.pergunta);
            return; // Mensagem tratada: bot enviou o menu inicial
        }
        
        // 2. Tenta processar pelo FLUXO (PRIORIDADE)
        // SÓ ENTRA AQUI SE O USUÁRIO JÁ ESTIVER EM ALGUM NÓ (estadoConversa[id] definido)
        if (estadoConversa[id] && fluxoGlobal && processarFluxo(id, texto, message)) {
            return; 
        }

        // 3. Se não estiver no fluxo, usa o GEMINI (FALLBACK)
        
        // Adiciona mensagem do usuário ao histórico
        historico[id].push({ role: "user", parts: [{ text: message.body }] });

        // Cria e envia para Gemini
        const chatSession = model.startChat({ history: historico[id] });
        const reply = await enviarComRetry(chatSession, message.body);

        // Adiciona resposta da IA ao histórico e envia
        historico[id].push({ role: "model", parts: [{ text: reply }] });
        await message.reply(reply);

    } catch (error) {
        console.error("❌ Erro ao processar a mensagem:", error);
        await message.reply("😅 Desculpe, ocorreu um erro grave ao processar sua mensagem.");
    }
});

// Inicializar WhatsApp
client.initialize();