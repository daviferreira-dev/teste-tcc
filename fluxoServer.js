// fluxoServer.js (Servidor Backend para o Fluxo)

import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = 3001;
// O fluxo será salvo neste arquivo JSON na pasta do projeto.
const FLUXO_FILE = path.join(process.cwd(), 'chatbot-fluxo.json');

// Configuração do Middleware
app.use(cors()); // Permite requisições do frontend React
app.use(bodyParser.json()); // Converte o corpo da requisição POST em JSON

// ------------------------------------------------------------------
// ROTA 1: POST para SALVAR o Fluxo (Usado pelo App.jsx - Editor)
// ------------------------------------------------------------------
app.post('/fluxo', (req, res) => {
    const fluxo = req.body;
    
    if (!fluxo || !fluxo.nos || !fluxo.arestas) {
        return res.status(400).send({ message: "Dados de fluxo inválidos." });
    }

    try {
        // Salva o objeto completo (nos e arestas) no arquivo
        fs.writeFileSync(FLUXO_FILE, JSON.stringify(fluxo, null, 2), 'utf-8');
        console.log(`✅ Fluxo salvo com sucesso em ${FLUXO_FILE}`);
        res.status(200).send({ message: "Fluxo salvo com sucesso." });
    } catch (error) {
        console.error("❌ Erro ao salvar o fluxo:", error);
        res.status(500).send({ message: "Erro interno ao salvar o fluxo." });
    }
});

// ------------------------------------------------------------------
// ROTA 2: GET para CARREGAR o Fluxo (Usado pelo botTeste.js - Motor)
// ------------------------------------------------------------------
app.get('/fluxo', (req, res) => {
    try {
        if (fs.existsSync(FLUXO_FILE)) {
            const data = fs.readFileSync(FLUXO_FILE, 'utf-8');
            const fluxo = JSON.parse(data);
            res.status(200).json(fluxo);
        } else {
            // Se o arquivo não existir, retorna um fluxo vazio
            res.status(200).json({ nos: [], arestas: [], message: "Fluxo não configurado." });
        }
    } catch (error) {
        console.error("❌ Erro ao carregar o fluxo:", error);
        res.status(500).send({ message: "Erro ao ler o arquivo de fluxo." });
    }
});

// Inicialização do Servidor
app.listen(PORT, () => {
    console.log(`⚙️ Servidor de Fluxo rodando em http://localhost:${PORT}`);
    console.log(`(Certifique-se de que 'botTeste.js' e o Editor estão rodando também!)`);
});