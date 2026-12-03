import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import {
  Thermometer, Droplets, Flame, Activity, Wind, Volume2, Sun, RefreshCw, Clock
} from 'lucide-react';

const API_URL = 'http://192.168.0.7:5000/leituras';

const SENSORES = [
  { key: 'temperatura', label: 'Temperatura', unit: '°C', decimals: 1, color: '#ef4444', bg: '#fef2f2', Icon: Thermometer },
  { key: 'umidade', label: 'Umidade', unit: '%', decimals: 1, color: '#0ea5e9', bg: '#f0f9ff', Icon: Droplets },
  { key: 'voc', label: 'VOC', unit: 'ppm', decimals: 2, color: '#f97316', bg: '#fff7ed', Icon: Flame },
  { key: 'co', label: 'Monóxido (CO)', unit: 'mg/m³', decimals: 2, color: '#10b981', bg: '#ecfdf5', Icon: Activity },
  { key: 'dust', label: 'Poeira (PM)', unit: 'µg/m³', decimals: 2, color: '#8b5cf6', bg: '#f5f3ff', Icon: Wind },
  { key: 'ruido', label: 'Ruído', unit: '%', decimals: 0, color: '#ec4899', bg: '#fdf2f8', Icon: Volume2 },
  { key: 'light', label: 'Luminosidade', unit: '%', decimals: 0, color: '#eab308', bg: '#fefce8', Icon: Sun },
];

function formatarNumero(valor, casas = 1) {
  if (valor === null || valor === undefined || Number.isNaN(Number(valor))) return '--';
  return Number(valor).toFixed(casas);
}

function App() {
  const [leituras, setLeituras] = useState([]);
  const [leituraAtual, setLeituraAtual] = useState(null);
  const [sensorSelecionado, setSensorSelecionado] = useState('temperatura');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);

  const fetchLeituras = useCallback(async () => {
    setCarregando(true);
    try {
      const response = await axios.get(API_URL);
      if (Array.isArray(response.data) && response.data.length > 0) {
        setLeituraAtual(response.data[0]);

        const dadosOrdenados = [...response.data].reverse().map((item) => {
          const dt = new Date(item.data_hora);
          const diaMes = dt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
          const horaMin = dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
          return {
            ...item,
            eixo_x: `${diaMes} ${horaMin}`,
            data_completa: dt.toLocaleString('pt-BR'),
          };
        });

        setLeituras(dadosOrdenados);
        setErro(null);
      }
    } catch (error) {
      console.error('Erro ao buscar dados da API:', error);
      setErro('Sem conexão com a API (porta 5000). Exibindo últimos dados disponíveis.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    fetchLeituras();
    const intervalo = setInterval(fetchLeituras, 300000); // Atualiza a cada 5 minutos
    return () => clearInterval(intervalo);
  }, [fetchLeituras]);

  const sensorAtivo = SENSORES.find((s) => s.key === sensorSelecionado) || SENSORES[0];
  const ultimaAtualizacao = leituraAtual?.data_hora
    ? new Date(leituraAtual.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : 'Aguardando leitura...';

  return (
    <div className="dashboard-wrapper">
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; background-color: #f1f5f9; color: #0f172a; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
        .dashboard-wrapper { max-width: 1360px; margin: 0 auto; padding: 24px 20px 40px; }
        
        /* Cabeçalho centralizado */
        .topbar { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 14px; margin-bottom: 26px; }
        .brand h1 { margin: 0; font-size: 1.65rem; font-weight: 700; letter-spacing: -0.02em; color: #0f172a; }
        .brand p { margin: 4px 0 0; font-size: 0.9rem; color: #64748b; }
        .topbar-actions { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 12px; }
        .status-pill { display: inline-flex; align-items: center; gap: 8px; background: #ffffff; border: 1px solid #e2e8f0; padding: 8px 14px; border-radius: 999px; font-size: 0.82rem; color: #475569; font-weight: 500; }
        .status-dot { width: 8px; height: 8px; border-radius: 50%; background: #10b981; }
        .btn-refresh { display: inline-flex; align-items: center; gap: 6px; background: #0f172a; color: #ffffff; border: none; padding: 8px 14px; border-radius: 8px; font-size: 0.82rem; font-weight: 500; cursor: pointer; transition: background 0.15s; }
        .btn-refresh:hover { background: #1e293b; }
        .btn-refresh:disabled { opacity: 0.6; cursor: not-allowed; }
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        .alert-banner { background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; padding: 10px 16px; border-radius: 8px; font-size: 0.85rem; margin-bottom: 20px; text-align: center; }

        /* Grade de KPIs com títulos e valores centralizados */
        .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-bottom: 24px; }
        .kpi-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; min-height: 126px; cursor: pointer; transition: transform 0.15s, box-shadow 0.15s, border-color 0.15s; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03); }
        .kpi-card:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(15, 23, 42, 0.06); }
        .kpi-card.active { border-width: 2px; padding: 17px 19px; }
        .kpi-top { display: flex; justify-content: center; align-items: center; gap: 8px; margin-bottom: 12px; width: 100%; }
        .kpi-label { font-size: 0.9rem; font-weight: 600; color: #475569; }
        .kpi-icon { width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .kpi-bottom { display: flex; justify-content: center; align-items: baseline; gap: 6px; width: 100%; }
        .kpi-value { font-size: 2rem; font-weight: 700; color: #0f172a; line-height: 1.1; font-variant-numeric: tabular-nums; }
        .kpi-unit { font-size: 0.9rem; font-weight: 500; color: #64748b; white-space: nowrap; }

        /* Painéis principais (Gráfico e Tabela) com cabeçalhos centralizados */
        .panel { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px 24px; margin-bottom: 24px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03); }
        .panel-header { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 14px; margin-bottom: 20px; }
        .panel-title { margin: 0; font-size: 1.1rem; font-weight: 600; color: #0f172a; }
        .panel-subtitle { margin: 4px 0 0; font-size: 0.84rem; color: #64748b; }

        .sensor-tabs { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
        .tab-btn { border: 1px solid #e2e8f0; background: #f8fafc; color: #475569; padding: 6px 12px; border-radius: 8px; font-size: 0.8rem; font-weight: 500; cursor: pointer; transition: all 0.15s; }
        .tab-btn:hover { background: #f1f5f9; }
        .tab-btn.active { color: #ffffff; border-color: transparent; }

        /* Tabela com títulos e células centralizados */
        .table-container { overflow-x: auto; max-height: 380px; border: 1px solid #e2e8f0; border-radius: 8px; }
        table { width: 100%; border-collapse: collapse; font-size: 0.875rem; font-variant-numeric: tabular-nums; }
        thead th { position: sticky; top: 0; background: #f8fafc; color: #475569; font-weight: 600; text-align: center; padding: 12px 16px; border-bottom: 1px solid #e2e8f0; white-space: nowrap; }
        tbody td { padding: 11px 16px; border-bottom: 1px solid #f1f5f9; text-align: center; color: #1e293b; white-space: nowrap; }
        tbody td:first-child { color: #475569; font-weight: 500; }
        tbody tr:hover { background: #f8fafc; }
      `}</style>

      {/* Cabeçalho */}
      <header className="topbar">
        <div className="brand">
          <h1>SENSORMA</h1>
          <p>Monitoramento Ambiental e Qualidade do Ar Interno</p>
        </div>

        <div className="topbar-actions">
          <div className="status-pill">
            <span className="status-dot" />
            <Clock size={14} />
            <span>Atualizado: {ultimaAtualizacao}</span>
          </div>
          <button className="btn-refresh" onClick={fetchLeituras} disabled={carregando}>
            <RefreshCw size={14} className={carregando ? 'spin' : ''} />
            <span>Atualizar</span>
          </button>
        </div>
      </header>

      {erro && <div className="alert-banner">{erro}</div>}

      {/* Grade uniforme com todos os 7 sensores */}
      <section className="kpi-grid">
        {SENSORES.map(({ key, label, unit, decimals, color, bg, Icon }) => {
          const isSelected = sensorSelecionado === key;
          return (
            <div
              key={key}
              className={`kpi-card ${isSelected ? 'active' : ''}`}
              style={isSelected ? { borderColor: color } : undefined}
              onClick={() => setSensorSelecionado(key)}
              title="Clique para visualizar no gráfico"
            >
              <div className="kpi-top">
                <span className="kpi-label">{label}</span>
                <div className="kpi-icon" style={{ backgroundColor: bg, color }}>
                  <Icon size={18} />
                </div>
              </div>
              <div className="kpi-bottom">
                <span className="kpi-value">
                  {formatarNumero(leituraAtual?.[key], decimals)}
                </span>
                <span className="kpi-unit">{unit}</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Gráfico interativo com seletor de variável */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Evolução Temporal — {sensorAtivo.label}</h2>
            <p className="panel-subtitle">Clique nos cartões acima ou selecione uma variável ao lado</p>
          </div>
          <div className="sensor-tabs">
            {SENSORES.map((s) => (
              <button
                key={s.key}
                className={`tab-btn ${sensorSelecionado === s.key ? 'active' : ''}`}
                style={sensorSelecionado === s.key ? { backgroundColor: s.color } : undefined}
                onClick={() => setSensorSelecionado(s.key)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ height: '310px', width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={leituras} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <defs>
                <linearGradient id="colorSensor" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={sensorAtivo.color} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={sensorAtivo.color} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="eixo_x"
                tick={{ fontSize: 12, fill: '#64748b' }}
                tickLine={false}
                axisLine={{ stroke: '#cbd5e1' }}
                minTickGap={35}
              />
              <YAxis
                tick={{ fontSize: 12, fill: '#64748b' }}
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
                unit={` ${sensorAtivo.unit}`}
                width={72}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
                formatter={(value) => [
                  `${formatarNumero(value, sensorAtivo.decimals)} ${sensorAtivo.unit}`,
                  sensorAtivo.label,
                ]}
              />
              <Area
                type="monotone"
                dataKey={sensorAtivo.key}
                stroke={sensorAtivo.color}
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#colorSensor)"
                dot={false}
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Tabela histórica alinhada */}
      <section className="panel" style={{ marginBottom: 0 }}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Histórico Consolidado</h2>
            <p className="panel-subtitle">Registros armazenados no PostgreSQL ({leituras.length} leituras)</p>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Data e Hora</th>
                <th>Temp. (°C)</th>
                <th>Umidade (%)</th>
                <th>VOC (ppm)</th>
                <th>CO (mg/m³)</th>
                <th>Poeira (µg/m³)</th>
                <th>Ruído (%)</th>
                <th>Luz (%)</th>
              </tr>
            </thead>
            <tbody>
              {[...leituras].reverse().map((item, index) => (
                <tr key={item.id || index}>
                  <td>{item.data_completa}</td>
                  <td>{formatarNumero(item.temperatura, 1)}</td>
                  <td>{formatarNumero(item.umidade, 1)}</td>
                  <td>{formatarNumero(item.voc, 2)}</td>
                  <td>{formatarNumero(item.co, 2)}</td>
                  <td>{formatarNumero(item.dust, 2)}</td>
                  <td>{formatarNumero(item.ruido, 0)}</td>
                  <td>{formatarNumero(item.light, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default App;