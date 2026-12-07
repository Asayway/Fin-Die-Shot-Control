import React, { useState } from 'react';
import {
  Network,
  Cpu,
  Radio,
  Server,
  Activity,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Terminal,
  Download,
  Plus,
  Trash2,
  Copy,
  Zap,
  ShieldCheck,
  RefreshCw,
  Sliders
} from 'lucide-react';
import { usePLCConnection } from '../hooks/usePLCConnection';
import { GatewayConnectionMode, PLCProtocol, PLCLineRegisterMap } from '../types';
import { useLanguage } from '../i18n';
import { DeleteConfirmationModal } from '../components/common/DeleteConfirmationModal';

export const PLCDataConnectionView: React.FC = () => {
  const { language } = useLanguage();
  const isTH = language === 'TH';
  const isKO = language === 'KO';
  const tr = (th: string, en: string, ko: string) => (isTH ? th : isKO ? ko : en);

  const {
    config: plcConfig,
    status: plcStatus,
    pingLatency,
    logs: diagnosticLogs,
    updateConfig,
    toggleAutoPolling,
    handleTestConnection,
    handleManualPulse,
    updateLineRegisterAddress,
    toggleLineRegisterActive,
    addLineRegisterMapping,
    deleteLineRegisterMapping,
    clearLogs
  } = usePLCConnection();

  const [activeSubTab, setActiveSubTab] = useState<'config' | 'registers' | 'terminal' | 'security'>('config');
  const [showAddLineForm, setShowAddLineForm] = useState(false);
  const [newLineId, setNewLineId] = useState('');
  const [newLineName, setNewLineName] = useState('');
  const [newLineAddress, setNewLineAddress] = useState('');
  const [notification, setNotification] = useState<string | null>(null);
  const [pendingDeleteLineId, setPendingDeleteLineId] = useState<string | null>(null);

  const triggerNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const lineRegistersList: PLCLineRegisterMap[] = Object.values(plcConfig?.lineRegisters || {});

  const handleCreateLine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLineId.trim()) return;
    const upperId = newLineId.toUpperCase();
    addLineRegisterMapping(upperId, newLineName, newLineAddress || '%MW100');
    setNewLineId('');
    setNewLineName('');
    setNewLineAddress('');
    setShowAddLineForm(false);
    triggerNotification(
      tr(
        `เพิ่มการแมป Register สำหรับไลน์ ${upperId} เรียบร้อยแล้ว`,
        `Added Register Mapping for Line ${upperId}`,
        `라인 ${upperId} 레지스터 매핑이 추가되었습니다`
      )
    );
  };

  const handleExportRegisterMapJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(plcConfig?.lineRegisters || {}, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `PLC_Register_Map_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    triggerNotification(
      tr(
        'ส่งออกไฟล์การตั้งค่า Register JSON เรียบร้อยแล้ว',
        'Exported Register Mapping JSON file',
        '레지스터 매핑 JSON 파일을 내보냈습니다'
      )
    );
  };

  const handleCopyTerminalLogs = () => {
    try {
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(diagnosticLogs.join('\n')).catch(() => {});
      }
    } catch (_) {}
    triggerNotification(
      tr(
        'คัดลอกบันทึก Diagnostic Terminal ไปยัง Clipboard แล้ว',
        'Diagnostic terminal logs copied to clipboard',
        '진단 터미널 로그가 클립보드에 복사되었습니다'
      )
    );
  };

  const isConnected = plcStatus === 'CONNECTED' || plcStatus === 'GATEWAY_ONLINE';
  const isSimulation = plcConfig?.connectionMode === 'SIMULATION' || plcStatus === 'TEST_SIMULATION_ACTIVE';
  const isAutoPolling = !!plcConfig?.isAutoPolling;

  return (
    <div className="space-y-5 animate-fadeIn font-sans text-white pb-8">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-slate-900 via-[#0B172E] to-slate-900 border border-cyan-500/30 rounded-3xl p-5 sm:p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-700">
                INDUSTRY 4.0 / OT-IT GATEWAY
              </span>
              {isSimulation ? (
                <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-950 text-amber-300 border border-amber-600">
                  <Radio className="w-2.5 h-2.5 animate-pulse text-amber-400" />
                  SIMULATION ACTIVE
                </span>
              ) : isConnected ? (
                <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-600">
                  <Radio className="w-2.5 h-2.5 animate-pulse text-emerald-400" />
                  PLC CONNECTED ({pingLatency || 8}ms)
                </span>
              ) : (
                <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-950 text-rose-300 border border-rose-600">
                  <AlertTriangle className="w-2.5 h-2.5 text-rose-400" />
                  {plcStatus}
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white font-mono tracking-tight flex items-center gap-2.5">
              <Network className="w-6 h-6 text-cyan-400" />
              <span>
                {tr(
                  'การเชื่อมต่อส่งข้อมูลอัตโนมัติจาก PLC (PLC & Data Gateway)',
                  'PLC Automated Data Gateway (PLC & Data Gateway)',
                  'PLC 자동 데이터 연결 게이트웨이 (PLC & Data Gateway)'
                )}
              </span>
            </h2>
            <p className="text-xs text-slate-300 font-thai max-w-3xl leading-relaxed">
              {tr(
                'กำหนดค่าการสื่อสารกับเครื่องปั๊มฟิน (Fin Press PLC) ผ่าน Modbus TCP/IP, OPC UA หรือ Mitsubishi MC Protocol เพื่ออ่านยอดสโตรก (Stroke Counter) แบบอัตโนมัติและแม่นยำ',
                'Configure industrial communication with Fin Press PLCs via Modbus TCP/IP, OPC UA, or Mitsubishi MC Protocol for accurate real-time stroke counting.',
                'Modbus TCP/IP, OPC UA 또는 Mitsubishi MC 프로토콜을 통해 핀 프레스 PLC와 통신을 설정하여 실시간 타수(Stroke Counter)를 정확하게 수집합니다.'
              )}
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleTestConnection}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer shadow active:scale-95"
            >
              <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
              <span>{tr('ทดสอบ PING', 'PING TEST', 'PING 테스트')}</span>
            </button>
            <button
              type="button"
              onClick={toggleAutoPolling}
              className={`px-4 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer shadow active:scale-95 ${
                isAutoPolling
                  ? 'bg-amber-600 hover:bg-amber-500 text-slate-950'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {isAutoPolling ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>{tr('หยุดอ่านค่า AUTO', 'PAUSE AUTO POLLING', '자동 수집 일시 중지')}</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>{tr('เริ่มอ่านค่า AUTO', 'START AUTO POLLING', '자동 수집 시작')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Notification Banner */}
      {notification && (
        <div className="p-3 bg-emerald-950/90 border border-emerald-500/60 rounded-xl text-emerald-200 text-xs font-mono flex items-center gap-2 shadow-lg animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Sub-Tabs Navigation Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-2 flex flex-wrap items-center gap-2 shadow-md font-mono text-xs">
        <button
          type="button"
          onClick={() => setActiveSubTab('config')}
          className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeSubTab === 'config'
              ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md'
              : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>
            {tr(
              '1. พารามิเตอร์การเชื่อมต่อ (CONNECTION CONFIG)',
              '1. CONNECTION CONFIG',
              '1. 연결 파라미터 설정 (CONNECTION CONFIG)'
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('registers')}
          className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeSubTab === 'registers'
              ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md'
              : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Cpu className="w-3.5 h-3.5 text-cyan-300" />
          <span>
            {tr(
              '2. การแมปตำแหน่งรีจิสเตอร์ (REGISTER MAPPING)',
              '2. REGISTER MAPPING',
              '2. 레지스터 주소 매핑 (REGISTER MAPPING)'
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('terminal')}
          className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeSubTab === 'terminal'
              ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md'
              : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Terminal className="w-3.5 h-3.5 text-emerald-400" />
          <span>
            {tr(
              '3. เทอร์มินัลวินิจฉัยสัญญาณ (PACKET TERMINAL)',
              '3. DIAGNOSTIC TERMINAL',
              '3. 신호 진단 터미널 (PACKET TERMINAL)'
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('security')}
          className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeSubTab === 'security'
              ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md'
              : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
          <span>
            {tr(
              '4. คู่มือความปลอดภัยเครือข่าย IT (IT & OT GUIDE)',
              '4. IT & OT SECURITY GUIDE',
              '4. IT 및 OT 네트워크 보안 가이드'
            )}
          </span>
        </button>
      </div>

      {/* SUB-TAB 1: CONNECTION CONFIG */}
      {activeSubTab === 'config' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Driver Settings Card */}
          <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 font-mono">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Server className="w-5 h-5 text-cyan-400" />
                <span>
                  {tr(
                    'การตั้งค่าโปรโตคอลและโหมดการทำงาน (Protocol & Port)',
                    'Protocol & Operation Mode Settings',
                    '프로토콜 및 동작 모드 설정 (Protocol & Port)'
                  )}
                </span>
              </h3>
              <span className="text-xs text-slate-400">
                {tr('โปรโตคอลอุตสาหกรรม Layer 4 / 7', 'Layer 4 / 7 Industrial Protocol', 'Layer 4 / 7 산업용 프로토콜')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
              {/* Connection Mode */}
              <div>
                <label className="block text-slate-400 mb-1.5 font-bold">
                  {tr('โหมดการทำงาน (OPERATION MODE)', 'OPERATION MODE', '동작 모드 (OPERATION MODE)')}
                </label>
                <select
                  value={plcConfig?.connectionMode || 'SIMULATION'}
                  onChange={e => updateConfig({ connectionMode: e.target.value as GatewayConnectionMode })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-slate-100 font-bold focus:border-cyan-400 focus:outline-none"
                >
                  <option value="SIMULATION">
                    {tr(
                      'SIMULATION (จำลองสโตรกผลิตภายในแอป)',
                      'SIMULATION (Internal Stroke Simulator)',
                      'SIMULATION (내부 시뮬레이터 모드)'
                    )}
                  </option>
                  <option value="MODBUS_TCP">
                    {tr(
                      'DIRECT MODBUS TCP/IP (เครื่องต่อตรงแลน)',
                      'DIRECT MODBUS TCP/IP (Direct LAN)',
                      'DIRECT MODBUS TCP/IP (직접 LAN 연결)'
                    )}
                  </option>
                  <option value="EDGE_MQTT">OPC UA / MQTT INDUSTRIAL GATEWAY</option>
                  <option value="WEBSOCKET_MQTT">WEBSOCKET EDGE STREAM</option>
                  <option value="REST_API_GATEWAY">REST API / WEBHOOK (IoT Edge Box)</option>
                  <option value="LOCAL_BRIDGE">LOCAL GATEWAY BRIDGE</option>
                </select>
              </div>

              {/* Protocol */}
              <div>
                <label className="block text-slate-400 mb-1.5 font-bold">
                  {tr(
                    'โปรโตคอลสื่อสาร (COMMUNICATION PROTOCOL)',
                    'COMMUNICATION PROTOCOL',
                    '통신 프로토콜 (COMMUNICATION PROTOCOL)'
                  )}
                </label>
                <select
                  value={plcConfig?.protocol || 'MODBUS_TCP'}
                  onChange={e => updateConfig({ protocol: e.target.value as PLCProtocol })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-slate-100 font-bold focus:border-cyan-400 focus:outline-none"
                >
                  <option value="MODBUS_TCP">MODBUS TCP / ETHERNET IP</option>
                  <option value="OPC_UA">OPC UA (BINARY / TCP)</option>
                  <option value="MITSUBISHI_MC">MITSUBISHI MC PROTOCOL (3E/4E FRAME)</option>
                  <option value="OMRON_FINS">OMRON FINS / UDP PROTOCOL</option>
                  <option value="SIEMENS_S7">SIEMENS S7 INDUSTRIAL PROTOCOL</option>
                  <option value="MQTT_SPARKPLUG">MQTT SPARKPLUG B</option>
                  <option value="REST_API_GATEWAY">HTTP REST / JSON WEBHOOK</option>
                </select>
              </div>

              {/* IP Address */}
              <div>
                <label className="block text-slate-400 mb-1.5 font-bold">
                  {tr('IP ADDRESS หรือ HOSTNAME', 'IP ADDRESS OR HOSTNAME', 'IP 주소 또는 호스트명')}
                </label>
                <input
                  type="text"
                  value={plcConfig?.ip || '192.168.10.50'}
                  onChange={e => updateConfig({ ip: e.target.value })}
                  placeholder={tr('เช่น 192.168.1.150', 'e.g. 192.168.1.150', '예: 192.168.1.150')}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-mono focus:border-cyan-400 focus:outline-none"
                />
              </div>

              {/* Port */}
              <div>
                <label className="block text-slate-400 mb-1.5 font-bold">
                  {tr('หมายเลขพอร์ต (PORT NUMBER)', 'PORT NUMBER', '포트 번호 (PORT NUMBER)')}
                </label>
                <input
                  type="number"
                  value={plcConfig?.port || 502}
                  onChange={e => updateConfig({ port: parseInt(e.target.value) || 502 })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-mono focus:border-cyan-400 focus:outline-none"
                />
              </div>

              {/* Slave Unit ID */}
              <div>
                <label className="block text-slate-400 mb-1.5 font-bold">
                  {tr('รหัสสถานี / SLAVE ID (UNIT ID)', 'SLAVE / STATION ID (UNIT ID)', '슬레이브 / 스테이션 ID (UNIT ID)')}
                </label>
                <input
                  type="number"
                  value={plcConfig?.slaveId || 1}
                  onChange={e => updateConfig({ slaveId: parseInt(e.target.value) || 1 })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-mono focus:border-cyan-400 focus:outline-none"
                />
              </div>

              {/* Polling Interval */}
              <div>
                <label className="block text-slate-400 mb-1.5 font-bold">
                  {tr('ความถี่ในการดึงข้อมูล (POLL INTERVAL)', 'POLLING INTERVAL', '데이터 수집 주기 (POLL INTERVAL)')}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={plcConfig?.pollingIntervalMs || 1000}
                    onChange={e => updateConfig({ pollingIntervalMs: parseInt(e.target.value) || 1000 })}
                    step={100}
                    min={100}
                    max={10000}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-mono focus:border-cyan-400 focus:outline-none"
                  />
                  <span className="text-slate-400 font-mono shrink-0">ms</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3 flex-wrap">
              <div className="text-[11px] text-slate-400 font-thai">
                {tr(
                  '💡 คำแนะนำ: ไดรเวอร์ทำงานในโหมด READ-ONLY เพื่อความปลอดภัยสูงสุดของเครื่องปั๊มฟิน',
                  'Tip: Gateway driver operates strictly in READ-ONLY mode to protect Fin Press PLCs.',
                  '팁: 설비 안전을 위해 드라이버는 항상 읽기 전용(READ-ONLY) 모드로 동작합니다.'
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  triggerNotification(
                    tr(
                      'บันทึกการตั้งค่าพารามิเตอร์เรียบร้อยแล้ว',
                      'Gateway parameters saved successfully',
                      '연결 파라미터 설정이 저장되었습니다'
                    )
                  )
                }
                className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold font-mono text-xs cursor-pointer shadow"
              >
                {tr('บันทึกการตั้งค่า', 'Save Configuration', '설정 저장')}
              </button>
            </div>
          </div>

          {/* Real-time Health Monitor Card */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 font-mono">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <span>{tr('สถานะการเชื่อมต่อสด (Live Link)', 'Live Link Status', '실시간 연결 상태 (Live Link)')}</span>
                </h4>
                <span className={`w-2.5 h-2.5 rounded-full ${isConnected || isSimulation ? 'bg-emerald-400 animate-ping' : 'bg-rose-500'}`}></span>
              </div>

              <div className="space-y-3 mt-4 text-xs font-mono">
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400">{tr('สถานะ DRIVER:', 'DRIVER STATUS:', '드라이버 상태:')}</span>
                  <span className={`font-bold ${isConnected ? 'text-emerald-400' : isSimulation ? 'text-amber-400' : 'text-slate-400'}`}>
                    {isConnected ? 'CONNECTED & POLLING' : isSimulation ? 'SIMULATOR ACTIVE' : 'STANDBY / DISCONNECTED'}
                  </span>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400">PING LATENCY:</span>
                  <span className="text-cyan-300 font-bold">{pingLatency || (isConnected ? 8 : '--')} ms</span>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400">STATUS CODE:</span>
                  <span className="text-emerald-400 font-bold">{plcStatus}</span>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400">{tr('อัปเดตล่าสุด:', 'LAST UPDATE:', '최근 업데이트:')}</span>
                  <span className="text-slate-300">{new Date().toLocaleTimeString()}</span>
                </div>
              </div>
            </div>

            {/* Manual Pulse Injection Button */}
            <div className="p-3.5 bg-cyan-950/40 border border-cyan-700/50 rounded-xl space-y-2">
              <div className="text-[11px] font-bold text-cyan-300 font-mono flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {tr(
                    'จำลองการส่งสัญญาณ Stroke Pulse (Test)',
                    'Manual Stroke Pulse Injection (Test)',
                    '수동 타수 펄스 테스트 (Stroke Pulse)'
                  )}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-thai">
                {tr(
                  'ยิงสัญญาณสโตรกจำลองเพื่อทดสอบการตอบสนองของระบบ Dashboard',
                  'Inject simulated stroke pulses to verify live Dashboard updates',
                  '시뮬레이션 타수 펄스를 전송하여 대시보드 실시간 반영을 테스트합니다'
                )}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    handleManualPulse('E1', 500);
                    triggerNotification(
                      tr(
                        'ยิงสัญญาณทดสอบ +500 Shots เข้า Line E1 สำเร็จ',
                        'Injected +500 test shots to Line E1',
                        'Line E1에 +500 테스트 타수가 전송되었습니다'
                      )
                    );
                  }}
                  className="py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold font-mono text-[11px] transition-colors cursor-pointer"
                >
                  +500 SHOTS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleManualPulse('E1', 2500);
                    triggerNotification(
                      tr(
                        'ยิงสัญญาณทดสอบ +2,500 Shots เข้า Line E1 สำเร็จ',
                        'Injected +2,500 test shots to Line E1',
                        'Line E1에 +2,500 테스트 타수가 전송되었습니다'
                      )
                    );
                  }}
                  className="py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold font-mono text-[11px] transition-colors cursor-pointer"
                >
                  +2,500 SHOTS
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: REGISTER MAPPING TABLE */}
      {activeSubTab === 'registers' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3 font-mono">
            <div>
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Cpu className="w-5 h-5 text-cyan-400" />
                <span>
                  {tr(
                    'ตารางการแมป Address รีจิสเตอร์ของแต่ละสายการผลิต (Line Register Address Mapping)',
                    'Line Register Address Mapping Table',
                    '생산 라인별 PLC 레지스터 주소 매핑 테이블'
                  )}
                </span>
              </h3>
              <p className="text-xs text-slate-400 font-thai mt-0.5">
                {tr(
                  'กำหนดตำแหน่งที่อยู่ (Address เช่น %MW100, D1000, DB100.DBD0) ที่ใช้สำหรับอ่านยอดนับสโตรกจาก PLC ประจำเครื่องแต่ละไลน์',
                  'Define PLC register addresses (e.g. %MW100, D1000, DB100.DBD0) used to read stroke counts for each line.',
                  '각 생산 라인 PLC에서 타수를 읽어올 레지스터 주소(예: %MW100, D1000, DB100.DBD0)를 설정합니다.'
                )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportRegisterMapJson}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>EXPORT MAP (JSON)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddLineForm(true)}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-mono font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow"
              >
                <Plus className="w-4 h-4" />
                <span>{tr('เพิ่มไลน์ใหม่', 'Add Line Mapping', '라인 매핑 추가')}</span>
              </button>
            </div>
          </div>

          {/* Add Line Mapping Inline Modal / Form */}
          {showAddLineForm && (
            <form onSubmit={handleCreateLine} className="bg-slate-950 border border-cyan-500/50 rounded-xl p-4 space-y-3 font-mono text-xs animate-fadeIn">
              <div className="font-bold text-cyan-300 flex items-center justify-between">
                <span>
                  {tr(
                    '+ เพิ่มการจับคู่รีจิสเตอร์ใหม่ (Add Register Mapping)',
                    '+ Add New Register Mapping',
                    '+ 새 레지스터 매핑 추가'
                  )}
                </span>
                <button type="button" onClick={() => setShowAddLineForm(false)} className="text-slate-400 hover:text-white cursor-pointer">✕</button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">LINE ID *</label>
                  <input
                    type="text"
                    value={newLineId}
                    onChange={e => setNewLineId(e.target.value)}
                    placeholder={tr('เช่น E6, E7', 'e.g. E6, E7', '예: E6, E7')}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-bold uppercase"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">MACHINE NAME</label>
                  <input
                    type="text"
                    value={newLineName}
                    onChange={e => setNewLineName(e.target.value)}
                    placeholder={tr('เช่น Fin Press Line #6', 'e.g. Fin Press Line #6', '예: Fin Press Line #6')}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">SHOT REGISTER ADDRESS *</label>
                  <input
                    type="text"
                    value={newLineAddress}
                    onChange={e => setNewLineAddress(e.target.value)}
                    placeholder={tr('เช่น %MW100 หรือ D1000', 'e.g. %MW100 or D1000', '예: %MW100 또는 D1000')}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-emerald-400 font-bold"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddLineForm(false)}
                  className="px-3 py-1.5 rounded bg-slate-800 text-slate-300 cursor-pointer"
                >
                  {tr('ยกเลิก', 'Cancel', '취소')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-cyan-500 text-slate-950 font-bold cursor-pointer"
                >
                  {tr('บันทึกการแมป', 'Save Mapping', '매핑 저장')}
                </button>
              </div>
            </form>
          )}

          {/* Register Mapping Table */}
          <div className="overflow-x-auto custom-scrollbar border border-slate-800 rounded-xl">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="bg-slate-950 text-cyan-300 uppercase tracking-wider border-b border-slate-800 text-[11px]">
                  <th className="p-3">LINE ID</th>
                  <th className="p-3">{tr('ชื่อสายการผลิต / เครื่องจักร', 'LINE / MACHINE NAME', '생산 라인 / 설비명')}</th>
                  <th className="p-3">{tr('REGISTER ADDRESS (สโตรก)', 'REGISTER ADDRESS', '레지스터 주소 (타수)')}</th>
                  <th className="p-3">{tr('ชนิดข้อมูล (DATA TYPE)', 'DATA TYPE', '데이터 유형 (DATA TYPE)')}</th>
                  <th className="p-3 text-center">{tr('ตัวคูณ (SCALE)', 'SCALE', '배율 (SCALE)')}</th>
                  <th className="p-3 text-right">{tr('ค่าที่อ่านได้ล่าสุด', 'LAST VALUE', '최근 수신 값')}</th>
                  <th className="p-3 text-center">{tr('สถานะอ่านค่า', 'POLL STATUS', '수집 상태')}</th>
                  <th className="p-3 text-center">{tr('จัดการ', 'ACTION', '관리')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 bg-slate-950/40 font-bold">
                {lineRegistersList.length > 0 ? (
                  lineRegistersList.map((map) => (
                    <tr key={map.lineId} className="hover:bg-slate-900/50 transition-colors">
                      <td className="p-3 whitespace-nowrap text-cyan-400 font-black">
                        LINE {map.lineId}
                      </td>
                      <td className="p-3 whitespace-nowrap text-slate-200">
                        {map.lineName || `Fin Press Line ${map.lineId}`}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <input
                          type="text"
                          value={map.address || ''}
                          onChange={e => updateLineRegisterAddress(map.lineId, e.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-emerald-400 font-bold text-xs focus:border-cyan-400 focus:outline-none w-28"
                        />
                      </td>
                      <td className="p-3 whitespace-nowrap text-slate-400">
                        DINT (32-bit UINT)
                      </td>
                      <td className="p-3 whitespace-nowrap text-center text-slate-300">
                        1.0
                      </td>
                      <td className="p-3 whitespace-nowrap text-right text-emerald-300 font-black">
                        {map.currentVal ? map.currentVal.toLocaleString() : '0'}
                      </td>
                      <td className="p-3 whitespace-nowrap text-center">
                        <button
                          type="button"
                          onClick={() => toggleLineRegisterActive(map.lineId)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                            map.active !== false
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {map.active !== false ? '● ACTIVE' : '○ DISABLED'}
                        </button>
                      </td>
                      <td className="p-3 whitespace-nowrap text-center">
                        <button
                          type="button"
                          onClick={() => setPendingDeleteLineId(map.lineId)}
                          className="p-1.5 rounded bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800 transition-colors cursor-pointer"
                          title={tr('ลบรายการนี้', 'Delete mapping', '매핑 삭제')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-slate-500">
                      {tr(
                        'ไม่พบการแมป Register สำหรับสายการผลิต',
                        'No register mappings configured',
                        '등록된 레지스터 매핑이 없습니다'
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: DIAGNOSTIC PACKET TERMINAL */}
      {activeSubTab === 'terminal' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3 font-mono">
            <div className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-emerald-400" />
              <h3 className="font-bold text-white text-base">
                {tr(
                  'เทอร์มินัลวินิจฉัยสัญญาณข้อมูลแบบเรียลไทม์ (Live Packet Sniffer)',
                  'Live Diagnostic Packet Terminal',
                  '실시간 데이터 패킷 진단 터미널 (Live Packet Sniffer)'
                )}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyTerminalLogs}
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-cyan-400" />
                <span>{tr('คัดลอก LOGS', 'COPY LOGS', '로그 복사')}</span>
              </button>
              <button
                type="button"
                onClick={clearLogs}
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                <span>{tr('ล้าง LOGS', 'CLEAR LOGS', '로그 지우기')}</span>
              </button>
            </div>
          </div>

          {/* Terminal Console Box */}
          <div className="bg-black/90 border border-slate-800 rounded-xl p-4 font-mono text-xs text-emerald-400 space-y-1.5 h-80 overflow-y-auto custom-scrollbar shadow-inner">
            <div className="text-slate-500">// Industrial Ethernet Gateway Sniffer Console - Ready</div>
            <div className="text-cyan-400">[INFO] Driver Protocol: {plcConfig?.protocol || 'MODBUS_TCP'} (Target: {plcConfig?.ip || '192.168.10.50'}:{plcConfig?.port || 502})</div>
            {diagnosticLogs.length > 0 ? (
              diagnosticLogs.map((log, index) => (
                <div key={index} className="leading-relaxed hover:bg-slate-900/50 px-1 rounded">
                  <span className="text-slate-500 select-none">&gt; </span>
                  {log}
                </div>
              ))
            ) : (
              <div className="text-slate-600 italic">
                {tr(
                  'กำลังรอแพ็กเกจสัญญาณจาก PLC...',
                  'Waiting for incoming PLC signal packets...',
                  'PLC 신호 패킷 수신 대기 중...'
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: IT & OT SECURITY CHECKLIST */}
      {activeSubTab === 'security' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6 shadow-xl font-mono text-xs">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="font-bold text-white text-base flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-purple-400" />
              <span>
                {tr(
                  'แนวทางปฏิบัติและความปลอดภัยในการเชื่อมต่อระดับโรงงาน (Factory Rollout & Security Guidelines)',
                  'Factory Network & OT/IT Security Guidelines',
                  '공장 네트워크 및 OT/IT 보안 연동 가이드라인'
                )}
              </span>
            </h3>
            <p className="text-xs text-slate-400 font-thai mt-1">
              {tr(
                'คำแนะนำสำหรับฝ่าย IT และ Automation ในการเตรียมโครงสร้างระบบเครือข่ายก่อนใช้งานจริง',
                'Architecture recommendations for IT and Automation teams before production deployment.',
                '실제 현장 적용 전 IT 및 자동화 담당자를 위한 네트워크 구성 권장 사항입니다.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-slate-300 font-thai">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
              <div className="text-cyan-300 font-bold font-mono text-sm flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                {tr(
                  '1. การแยก Network Segment (OT vs IT VLAN)',
                  '1. Network Segmentation (OT vs IT VLAN)',
                  '1. 네트워크 망 분리 (OT vs IT VLAN)'
                )}
              </div>
              <p className="text-slate-400 leading-relaxed text-[11.5px]">
                {tr(
                  'แนะนำให้วางเครื่อง PLC ของ Fin Press อยู่ใน VLAN ฝั่งสายการผลิต (OT Network) และใช้ Edge Gateway (เช่น Raspberry Pi Industrial หรือ Advantech Box) เป็นตัวกลางอ่านค่าส่งเข้ามายังเซิร์ฟเวอร์ระบบ',
                  'Keep Fin Press PLCs isolated inside the production OT VLAN and deploy an Edge Gateway as the intermediary bridge to forward telemetry to the application server.',
                  '핀 프레스 PLC는 생산 OT VLAN에 배치하고, 산업용 Edge Gateway를 통해 안전하게 서버로 데이터를 중계하는 것을 권장합니다.'
                )}
              </p>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
              <div className="text-emerald-300 font-bold font-mono text-sm flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                {tr(
                  '2. นโยบายอ่านอย่างเดียว (Read-Only Safety)',
                  '2. Strict Read-Only Safety Policy',
                  '2. 읽기 전용 안전 정책 (Read-Only Safety)'
                )}
              </div>
              <p className="text-slate-400 leading-relaxed text-[11.5px]">
                {tr(
                  'ไดรเวอร์ของระบบจะใช้คำสั่ง Function Code 03 (Read Holding Registers) หรือ Read Coils เท่านั้น จะไม่มีการส่งคำสั่ง Write (เขียนทับ) เข้าไปในหน่วยความจำของเครื่องปั๊ม เพื่อความปลอดภัยสูงสุดของเครื่องจักร',
                  'Drivers execute Function Code 03 (Read Holding Registers) or Read Coils strictly—never issuing Write commands to PLC memory registers.',
                  '드라이버는 Function Code 03(Read Holding Registers) 등 읽기 명령만 사용하며 설비 메모리에 쓰기(Write) 명령을 전송하지 않습니다.'
                )}
              </p>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
              <div className="text-amber-300 font-bold font-mono text-sm flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                {tr(
                  '3. การจัดการความต่อเนื่อง (Fault Tolerance & Buffer)',
                  '3. Continuity & Offline Buffering',
                  '3. 장애 대응 및 버퍼링 (Fault Tolerance)'
                )}
              </div>
              <p className="text-slate-400 leading-relaxed text-[11.5px]">
                {tr(
                  'ในกรณีที่สาย LAN หลุดหรือเครือข่ายขัดข้อง ตัวแอปจะเก็บค่าสโตรกล่าสุดไว้ใน Local Storage ทันทีที่เชื่อมต่อติดใหม่ ระบบจะทำการซิงค์สโตรกต่ออย่างราบรื่นโดยไม่มียอดหล่นหาย',
                  'If LAN or network connectivity drops, the latest stroke counts remain cached locally and resume synchronization cleanly once reconnected.',
                  'LAN 단선이나 네트워크 장애 시 최신 타수 값이 로컬에 보존되며, 재연결 즉시 누락 없이 동기화가 재개됩니다.'
                )}
              </p>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
              <div className="text-purple-300 font-bold font-mono text-sm flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-purple-400"></span>
                {tr(
                  '4. พอร์ตไฟร์วอลล์ที่ต้องเปิด (Firewall Rules)',
                  '4. Required Firewall Port Rules',
                  '4. 방화벽 허용 포트 규칙 (Firewall Rules)'
                )}
              </div>
              <p className="text-slate-400 leading-relaxed text-[11.5px]">
                • Port 502 (TCP) {tr('สำหรับ Modbus TCP', 'for Modbus TCP', '(Modbus TCP 통신)')}<br />
                • Port 4840 (TCP) {tr('สำหรับ OPC UA Gateway', 'for OPC UA Gateway', '(OPC UA 게이트웨이)')}<br />
                • Port 3000 {tr('สำหรับ Web Monitor Service', 'for Web Monitor Service', '(웹 모니터 서비스)')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Delete Register Mapping Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={pendingDeleteLineId !== null}
        title={tr('ลบการแมป Register', 'Delete Register Mapping', '레지스터 매핑 삭제')}
        message={
          pendingDeleteLineId
            ? tr(
                `ต้องการลบการแมป Register ของไลน์ ${pendingDeleteLineId} หรือไม่?`,
                `Remove register mapping for Line ${pendingDeleteLineId}?`,
                `라인 ${pendingDeleteLineId}의 레지스터 매핑을 삭제하시겠습니까?`
              )
            : ''
        }
        onCancel={() => setPendingDeleteLineId(null)}
        onConfirm={() => {
          if (pendingDeleteLineId) {
            deleteLineRegisterMapping(pendingDeleteLineId);
            triggerNotification(
              tr(
                `ลบการแมปไลน์ ${pendingDeleteLineId} แล้ว`,
                `Removed register mapping for Line ${pendingDeleteLineId}`,
                `라인 ${pendingDeleteLineId} 매핑이 삭제되었습니다`
              )
            );
          }
          setPendingDeleteLineId(null);
        }}
      />
    </div>
  );
};
