// TextUpdaterNode.jsx
import { useCallback } from 'react';
import { Handle, Position } from '@xyflow/react';

const nodeStyle = {
  padding: '15px',
  background: '#fff',
  borderRadius: '20px',
  width: '250px',
  boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
  fontFamily: 'sans-serif',
  fontSize: '14px',
  border: '1px solid #9370DB',
  color: 'black'
};

const inputStyle = {
  width: '100%',
  padding: '10px',
  border: '1px solid #9370DB',
  borderRadius: '9999px',
  backgroundColor: '#fff',
  fontSize: '14px',
  marginBottom: '10px',
  boxSizing: 'border-box',
  outline: 'none',
};

function TextUpdaterNode({ data, isConnectable }) {
  const onChange = useCallback((evt, field) => {
    data[field] = evt.target.value;
  }, [data]);

  return (
    <div style={nodeStyle}>
      <label>Mensagem 1:</label>
      <input
        type="text"
        defaultValue={data.msg1 || ""}
        onChange={(e) => onChange(e, "msg1")}
        style={inputStyle}
        className="nodrag"
      />
      <label>Mensagem 2:</label>
      <input
        type="text"
        defaultValue={data.msg2 || ""}
        onChange={(e) => onChange(e, "msg2")}
        style={inputStyle}
        className="nodrag"
      />
      
      <Handle type="target" position={Position.Top} isConnectable={isConnectable} />
      <Handle type="source" position={Position.Bottom} isConnectable={isConnectable} />
    </div>
  );
  
}

export default TextUpdaterNode;
