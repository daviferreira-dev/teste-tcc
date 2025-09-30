import { useCallback, useRef, useState, useEffect } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  useReactFlow,
  Handle,
  Position,
} from '@xyflow/react';

// -------------------------------------------------------------------
// 💡 DEFNIÇÃO DO COMPONENTE NÓ CUSTOMIZADO: TextUpdaterNode (CORRIGIDO)
// -------------------------------------------------------------------

// Estilos básicos do nó
const nodeStyle = {
    padding: '10px',
    borderRadius: '10px',
    border: '2px solid #9370DB',
    background: '#FFF',
    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
    width: '250px',
    minHeight: '150px',
    display: 'flex',
    flexDirection: 'column',
};

// Componente Nó Customizado (TextUpdaterNode)
function TextUpdaterNode({ id, data, selected }) {
    const { pergunta, opcoes = [], onUpdate } = data;
    
    // 1. Estado local para a pergunta para permitir a digitação fluida
    const [localPergunta, setLocalPergunta] = useState(pergunta);

    // Sincroniza o estado local quando a prop externa 'pergunta' muda
    useEffect(() => {
        setLocalPergunta(pergunta);
    }, [pergunta]);
    
    // Handler que atualiza o estado local a cada tecla
    const handleLocalPerguntaChange = useCallback((evt) => {
        setLocalPergunta(evt.target.value);
    }, []);

    // 2. Handler que sincroniza o estado global APENAS quando o campo perde o foco (onBlur)
    const handlePerguntaBlur = useCallback(() => {
        onUpdate({ pergunta: localPergunta });
    }, [onUpdate, localPergunta]);
    
    // Handler para atualizar a keyword da opção
    const handleKeywordChange = useCallback((index, evt) => {
        const newOpcoes = [...opcoes];
        newOpcoes[index].keyword = evt.target.value.toLowerCase().replace(/[^a-z0-9]/g, '');
        onUpdate({ opcoes: newOpcoes });
    }, [opcoes, onUpdate]);

    // Handler para atualizar o label da opção
    const handleLabelChange = useCallback((index, evt) => {
        const newOpcoes = [...opcoes];
        newOpcoes[index].label = evt.target.value;
        onUpdate({ opcoes: newOpcoes });
    }, [opcoes, onUpdate]);

    // Adiciona nova opção
    const addOption = useCallback(() => {
        const nextKeyword = (opcoes.length + 1).toString();
        onUpdate({ 
            opcoes: [...opcoes, { keyword: nextKeyword, label: `Opção ${nextKeyword}` }] 
        });
    }, [opcoes, onUpdate]);

    // Remove opção
    const removeOption = useCallback((index) => {
        const newOpcoes = opcoes.filter((_, i) => i !== index);
        onUpdate({ opcoes: newOpcoes });
    }, [opcoes, onUpdate]);


    return (
        <div style={nodeStyle} className={selected ? 'border-4 border-purple-700' : ''}>
            <Handle type="target" position={Position.Top} style={{ background: '#555', borderRadius: '50%' }} />
            
            <div style={{ marginBottom: '10px', borderBottom: '1px solid #ddd', paddingBottom: '5px' }}>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                    🤖 Pergunta do Bot:
                </label>
                <textarea
                    className="w-full p-1 border rounded text-sm resize-none"
                    value={localPergunta} // Usa estado local
                    onChange={handleLocalPerguntaChange} // Atualiza estado local (permite escrita)
                    onBlur={handlePerguntaBlur} // Atualiza estado global (sincroniza com o fluxo)
                    rows={3}
                    placeholder="Digite a mensagem do bot aqui..."
                />
            </div>

            <label className="block text-sm font-bold text-gray-700 mb-2">
                Opções de Resposta:
            </label>
            
            {opcoes.map((opcao, index) => (
                <div key={index} className="flex items-center space-x-2 mb-2 bg-gray-50 p-2 rounded">
                    {/* Keyword (Entrada do usuário) */}
                    <div className="flex-none">
                        <input
                            type="text"
                            className="w-12 p-1 border rounded text-sm text-center font-mono"
                            value={opcao.keyword}
                            onChange={(e) => handleKeywordChange(index, e)}
                            placeholder="Chave"
                            title="Keyword (o que o usuário deve digitar)"
                        />
                    </div>
                    {/* Label (Descrição da opção) */}
                    <div className="flex-grow">
                        <input
                            type="text"
                            className="w-full p-1 border rounded text-sm"
                            value={opcao.label}
                            onChange={(e) => handleLabelChange(index, e)}
                            placeholder="Descrição da opção"
                            title="Descrição da opção"
                        />
                    </div>
                    {/* Botão de Remover */}
                    <button 
                        onClick={() => removeOption(index)} 
                        className="flex-none text-red-500 hover:text-red-700 font-bold p-1 leading-none"
                        title="Remover opção"
                    >
                        &times;
                    </button>
                    
                    {/* Handle de Saída: Posição Right, ID baseado na keyword */}
                    <Handle
                        type="source"
                        position={Position.Right}
                        id={`option-${opcao.keyword}`} 
                        style={{ top: `${150 + index * 30}px`, background: '#9370DB' }}
                        isConnectable={true}
                    />
                </div>
            ))}
            
            <button 
                onClick={addOption} 
                className="mt-2 p-1 text-xs bg-gray-200 hover:bg-gray-300 rounded font-medium"
            >
                + Adicionar Opção
            </button>
        </div>
    );
}

// -------------------------------------------------------------------
// 🔹 Componente Principal do Editor (FlowCanvas)
// -------------------------------------------------------------------

const rfStyle = {
  backgroundColor: '#EBECEC',
  backgroundImage: 'radial-gradient(#bbb 1px, transparent 1px)',
  backgroundSize: '20px 20px',
};

const initialNodes = [
  {
    id: 'node-1',
    type: 'textUpdater',
    position: { x: 250, y: 5 },
    data: { 
      pergunta: "Bem-vindo ao Editor! Digite 'menu' no WhatsApp para iniciar este fluxo.",
      opcoes: [{ keyword: '1', label: 'Ver Opção 1' }, { keyword: '2', label: 'Ver Opção 2' }] 
    },
  },
];

function FlowCanvas() {
  const [nodes, setNodes] = useState(initialNodes);
  const [edges, setEdges] = useState([]);
  const reactFlowWrapper = useRef(null);
  const { project } = useReactFlow();

  const onNodeDataUpdate = useCallback((id, newData) => {
    setNodes((nds) => nds.map((node) => 
      node.id === id ? { ...node, data: { ...node.data, ...newData } } : node
    ));
  }, []);

  const nodeTypes = { 
    textUpdater: (props) => (
      <TextUpdaterNode 
        {...props} 
        data={{ 
          ...props.data, 
          onUpdate: (newData) => onNodeDataUpdate(props.id, newData) 
        }}
      />
    )
  };

  const onNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [],
  );

  const onEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    [],
  );

  const onConnect = useCallback(
    (connection) => setEdges((eds) => addEdge(connection, eds)),
    [],
  );

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();

      const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
      const type = event.dataTransfer.getData('application/reactflow');

      if (typeof type === 'undefined' || !type) {
        return;
      }

      const position = project({
        x: event.clientX - reactFlowBounds.left,
        y: event.clientY - reactFlowBounds.top,
      });
      
      const newNodeId = `node-${+new Date()}`;

      const newNode = {
        id: newNodeId,
        type,
        position,
        data: { 
            pergunta: 'Novo bloco de conversa.',
            opcoes: [{ keyword: '1', label: 'Opção Padrão' }],
            onUpdate: (newData) => onNodeDataUpdate(newNodeId, newData) 
        },
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [project, onNodeDataUpdate],
  );

  const addNode = () => {
    const newNodeId = `node-${+new Date()}`;
    const newNode = {
      id: newNodeId,
      type: 'textUpdater',
      position: { x: Math.random() * 200, y: Math.random() * 200 },
      data: { 
          pergunta: 'Novo bloco de conversa.',
          opcoes: [{ keyword: '1', label: 'Opção Padrão' }],
          onUpdate: (newData) => onNodeDataUpdate(newNodeId, newData) 
      },
    };

    setNodes((nds) => [...nds, newNode]);
  };

  const exportarFluxo = () => {
    const nosData = nodes.map(n => ({
      id: n.id,
      type: n.type,
      data: { pergunta: n.data.pergunta, opcoes: n.data.opcoes },
      position: n.position,
    }));

    const arestasData = edges.map(e => ({
      id: e.id,
      source: e.source,
      sourceHandle: e.sourceHandle,
      target: e.target
    }));

    const fluxoCompleto = { nos: nosData, arestas: arestasData };
    
    console.log("Fluxo exportado:", fluxoCompleto);

    fetch("http://localhost:3001/fluxo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fluxoCompleto)
    }).then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        alert("Fluxo exportado com sucesso! 🎉");
    }).catch(err => {
      console.error("Erro ao exportar fluxo:", err);
      alert("Erro ao exportar fluxo! Verifique se o servidor Express está rodando na porta 3001.");
    });
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'Inter, sans-serif' }}>
      <aside
        style={{
          width: '205px',
          background: '#D9C6F8',
          color: 'black',
          padding: '1rem',
          opacity: '95%',
          boxShadow: '2px 0 5px rgba(0,0,0,0.1)'
        }}
      >
        <div style={{ marginBottom: '20px', fontWeight: 'bold' }}>
            Editor de Fluxo
        </div>
        <button
          onClick={addNode}
          className="hover:bg-purple-100"
          style={{
            padding: '0.5rem',
            background: '#FFF',
            borderRadius: '15px',
            cursor: 'pointer',
            color: 'black',
            fontWeight: 'bolder',
            width: '100%',
            border: '1px solid #9370DB',
            textAlign: 'center',
            marginBottom: '10px',
            transition: 'background 0.3s'
          }}
        >
          + Criar Bloco
        </button>

        <button
          onClick={exportarFluxo}
          className="hover:bg-purple-800"
          style={{
            padding: '0.5rem',
            background: '#9370DB',
            borderRadius: '15px',
            cursor: 'pointer',
            color: 'white',
            fontWeight: 'bolder',
            width: '100%',
            border: 'none',
            textAlign: 'center',
            transition: 'background 0.3s'
          }}
        >
          ⬆️ Exportar Fluxo
        </button>
        <p className="mt-4 text-xs text-gray-700">
            *Lembre-se de rodar 'node fluxoServer.js' antes de exportar.
        </p>
      </aside>

      <div ref={reactFlowWrapper} style={{ flexGrow: 1 }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onDrop={onDrop}
          onDragOver={onDragOver}
          nodeTypes={nodeTypes} 
          fitView
          style={rfStyle}
        />
      </div>
    </div>
  );
}

export default function Flow() {
  return (
    <ReactFlowProvider>
      <FlowCanvas />
    </ReactFlowProvider>
  );
}