import { useState, useEffect, useCallback } from 'react';
import './Dashboard.css';
import { ref, onValue, update, push } from 'firebase/database';
import { signOut } from 'firebase/auth';
import { db, auth } from '../../firebase';

// ═══════════════════════════════════════════════════
//  FIREBASE PATHS
//  ESP32 đọc: /device/command, /config, /schedule
//  ESP32 ghi: /device/status
//  Web  đọc: /device/status, /config, /schedule
//  Web  ghi: /device/command, /config, /schedule
// ═══════════════════════════════════════════════════
const FB = {
  STATUS: '/device/status',
  COMMAND: '/device/command',
  CONFIG: '/config',
  SCHEDULE: '/schedule',
  HISTORY: '/history',
};

// ═══════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════
const pad = n => String(+n || 0).padStart(2, '0');

const getSoilMeta = (pct) => {
  if (pct < 25) return { color: '#dc2626', name: 'Đất rất khô 🌵', msg: 'Cần tưới ngay!' };
  if (pct < 50) return { color: '#d97706', name: 'Đất hơi khô 🌱', msg: 'Sắp cần tưới' };
  if (pct < 75) return { color: '#1a8c4e', name: 'Độ ẩm tốt ✅', msg: 'Cây đang phát triển tốt' };
  return { color: '#2563eb', name: 'Đất rất ẩm 💧', msg: 'Dư nước — chú ý thoát nước' };
};

const fmtTs = (ts) => {
  if (!ts) return '--';
  return new Date(ts * 1000).toLocaleString('vi-VN', { hour12: false });
};

const toDateStr = (ts) => {
  if (!ts) return '';
  return new Date(ts * 1000).toISOString().slice(0, 10);
};

// ═══════════════════════════════════════════════════
//  LOGOUT
// ═══════════════════════════════════════════════════
function LogoutButton({ onLogout, userName }) {
  const [showModal, setShowModal] = useState(false);
  return (
    <>
      <button className="sg-btn-logout" onClick={() => setShowModal(true)} title="Đăng xuất">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        Đăng xuất
      </button>
      {showModal && (
        <div className="sg-logout-overlay" onClick={() => setShowModal(false)}>
          <div className="sg-logout-modal" onClick={e => e.stopPropagation()}>
            <div className="sg-logout-modal-icon">🚪</div>
            <h3>Xác nhận đăng xuất</h3>
            <p>{userName ? `Bạn đang đăng xuất khỏi tài khoản "${userName}". ` : ''}
              Hệ thống sẽ tiếp tục chạy tự động. Bạn có chắc muốn thoát không?</p>
            <div className="sg-logout-modal-actions">
              <button className="sg-btn-cancel" onClick={() => setShowModal(false)}>Huỷ</button>
              <button className="sg-btn-confirm-logout"
                onClick={() => { setShowModal(false); onLogout?.(); }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                Đăng xuất
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ═══════════════════════════════════════════════════
//  HEADER
// ═══════════════════════════════════════════════════
function Header({ online, onLogout, userName }) {
  const [clock, setClock] = useState('--:--:--');
  useEffect(() => {
    const id = setInterval(() =>
      setClock(new Date().toLocaleTimeString('vi-VN', { hour12: false })), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <header className="sg-header">
      <div className="sg-logo">
        <div className="sg-logo-ico">🌿</div>
        <div>
          <span className="sg-logo-name">Smart Garden</span>
          <span className="sg-logo-sub">ESP32 · FIREBASE · FREERTOS</span>
        </div>
      </div>
      <div className="sg-hdr-right">
        <div className={`sg-conn-badge ${online ? 'online' : ''}`}>
          <div className="sg-dot-blink" />
          <span>{online ? 'Online' : 'Offline'}</span>
        </div>
        <div className="sg-clock">{clock}</div>
        <LogoutButton onLogout={onLogout} userName={userName} />
      </div>
    </header>
  );
}

// ═══════════════════════════════════════════════════
//  MODE SWITCHER
// ═══════════════════════════════════════════════════
function ModeBanner({ isAuto, onSetMode }) {
  return (
    <div className="sg-mode-banner">
      <button className={`sg-mode-btn ${isAuto ? 'active-auto' : ''}`}
        onClick={() => onSetMode(true)}>
        <div className="sg-mode-btn-icon">🤖</div>
        <div className="sg-mode-btn-body">
          <span className="sg-mode-btn-name">Tự động</span>
          <span className="sg-mode-btn-desc">Bơm theo cảm biến độ ẩm đất YL-69</span>
        </div>
      </button>
      <button className={`sg-mode-btn ${!isAuto ? 'active-manual' : ''}`}
        onClick={() => onSetMode(false)}>
        <div className="sg-mode-btn-icon">🕹️</div>
        <div className="sg-mode-btn-body">
          <span className="sg-mode-btn-name">Thủ công</span>
          <span className="sg-mode-btn-desc">Bật / tắt bơm và đèn trực tiếp</span>
        </div>
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════════════
//  STATUS CARDS ROW
// ═══════════════════════════════════════════════════
function StatCard({ icon, pill, name, value, sub, activeClass }) {
  return (
    <div className={`sg-stat-card ${activeClass || ''}`}>
      <div className="sg-stat-top">
        <div className="sg-stat-icon">{icon}</div>
        <span className="sg-stat-pill">{pill}</span>
      </div>
      <div className="sg-stat-name">{name}</div>
      <div className="sg-stat-val">{value}</div>
      <div className="sg-stat-sub">{sub}</div>
    </div>
  );
}

function StatusRow({ pumpOn, ledOn, soilPct, currentTime }) {
  const meta = getSoilMeta(soilPct);
  return (
    <div className="sg-status-row">
      <StatCard icon="💧" pill={pumpOn ? 'BẬT' : 'OFF'} name="Máy bơm"
        value={pumpOn ? 'Chạy' : 'Tắt'} sub=""
        activeClass={pumpOn ? 'active' : ''} />
      <StatCard icon="🌀" pill={pumpOn ? 'BẬT' : 'OFF'} name="Quạt"
        value={pumpOn ? 'Chạy' : 'Tắt'} sub=""
        activeClass={pumpOn ? 'active' : ''} />
      <StatCard icon="💡" pill={ledOn ? 'BẬT' : 'OFF'} name="Đèn"
        value={ledOn ? 'Chạy' : 'Tắt'} sub=""
        activeClass={ledOn ? 'active-a' : ''} />
      <StatCard icon="🌱" pill={soilPct != null ? `${soilPct}%` : '--%'}
        name="Độ ẩm đất"
        value={<span style={{ color: meta.color }}>{meta.name}</span>}
        sub={currentTime || '--:--:--'} activeClass="" />
    </div>
  );
}

// ═══════════════════════════════════════════════════
//  SOIL GAUGE
// ═══════════════════════════════════════════════════
function SoilGauge({ soilPct, soilRaw }) {
  const CIRC = 283;
  const meta = getSoilMeta(soilPct || 0);
  return (
    <div className="sg-card">
      <div className="sg-card-title">Cảm biến độ ẩm đất (YL-69)</div>
      <div className="sg-soil-flex">
        <div className="sg-gauge-box">
          <svg viewBox="0 0 100 100">
            <circle className="sg-g-bg" cx="50" cy="50" r="45" />
            <circle className="sg-g-arc" cx="50" cy="50" r="45"
              style={{ strokeDashoffset: CIRC - CIRC * (soilPct || 0) / 100, stroke: meta.color }} />
          </svg>
          <div className="sg-g-lbl">
            <div className="sg-g-num" style={{ color: meta.color }}>{soilPct ?? '--'}</div>
            <div className="sg-g-unit">%</div>
          </div>
        </div>
        <div className="sg-soil-info">
          <div className="sg-soil-status" style={{ color: meta.color }}>{meta.name}</div>
          <div className="sg-soil-msg">{meta.msg}</div>
          <div className="sg-soil-bar-bg">
            <div className="sg-soil-bar" style={{ width: `${soilPct || 0}%` }} />
          </div>
          <div className="sg-soil-adc">ADC Raw: {soilRaw ?? '----'}</div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
//  AUTO MODE PANEL
// ═══════════════════════════════════════════════════
function AutoPanel({ soilPct, dryThresh, wetThresh, onThresholdChange }) {
  let autoSt = '', autoClass = 'ok';
  if (soilPct < dryThresh) { autoSt = `Đất khô (${soilPct}%) → Đang bơm`; autoClass = 'dry'; }
  else if (soilPct > wetThresh) { autoSt = `Đất đủ ẩm (${soilPct}%) → Nghỉ`; autoClass = 'wet'; }
  else { autoSt = `Độ ẩm ổn định (${soilPct}%)`; autoClass = 'ok'; }
  return (
    <div className="sg-auto-panel">
      <div className="sg-threshold-row">
        <div className="sg-tr-label">⚙️ Ngưỡng điều khiển bơm</div>
        <div className="sg-tr-inputs">
          <div className="sg-tr-field">
            <label>KHÔ — BẬT bơm khi &lt; (%)</label>
            <input type="number" min="0" max="100" value={dryThresh}
              onChange={e => onThresholdChange('dry', +e.target.value)} />
          </div>
          <div className="sg-tr-field">
            <label>ĐỦ ẨM — TẮT bơm khi &gt; (%)</label>
            <input type="number" min="0" max="100" value={wetThresh}
              onChange={e => onThresholdChange('wet', +e.target.value)} />
          </div>
        </div>
      </div>
      <div className="sg-auto-status-box">
        <span className="sg-asb-label">Trạng thái hiện tại</span>
        <span className={`sg-asb-val ${autoClass}`}>{autoSt}</span>
      </div>
      <div className="sg-auto-info">
        💡 Bơm tự động bật khi độ ẩm &lt; <b>{dryThresh}%</b> và tắt khi &gt; <b>{wetThresh}%</b>.
        Chuyển sang <b>Thủ công</b> để điều khiển trực tiếp.
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
//  TOGGLE SWITCH
// ═══════════════════════════════════════════════════
let _swCounter = 0;
function ToggleSwitch({ checked, onChange, color }) {
  const [id] = useState(() => `sg-sw-${++_swCounter}`);
  return (
    <div className={`sg-lg-sw ${color} ${checked ? 'checked' : ''}`}>
      <input id={id} type="checkbox" checked={checked} onChange={onChange} />
      <label htmlFor={id} className="sg-lg-sw-track" onClick={e => e.stopPropagation()} />
    </div>
  );
}

// ═══════════════════════════════════════════════════
//  MANUAL MODE PANEL
// ═══════════════════════════════════════════════════
function ManualPanel({ pumpOn, ledOn, onSendCommand }) {
  return (
    <div className="sg-manual-panel">
      <div className={`sg-big-toggle ${pumpOn ? 'on-pump' : ''}`}
        onClick={() => onSendCommand('pump', !pumpOn)}>
        <div className="sg-bt-left">
          <div className="sg-bt-ico">{pumpOn ? '💧' : '🚿'}</div>
          <div>
            <div className="sg-bt-name">Máy bơm + Quạt</div>
            <div className="sg-bt-sub">GPIO 26 · Relay SRD-5V · {pumpOn ? 'Đang chạy' : 'Đang tắt'}</div>
          </div>
        </div>
        <ToggleSwitch checked={pumpOn}
          onChange={e => onSendCommand('pump', e.target.checked)} color="green" />
      </div>
      <div className={`sg-big-toggle ${ledOn ? 'on-light' : ''}`}
        onClick={() => onSendCommand('light', !ledOn)}>
        <div className="sg-bt-left">
          <div className="sg-bt-ico">{ledOn ? '💡' : '🔦'}</div>
          <div>
            <div className="sg-bt-name">Đèn LED</div>
            <div className="sg-bt-sub">GPIO 25 · 220Ω · {ledOn ? 'Đang sáng' : 'Đang tắt'}</div>
          </div>
        </div>
        <ToggleSwitch checked={ledOn}
          onChange={e => onSendCommand('light', e.target.checked)} color="amber" />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
//  MODE PANEL
// ═══════════════════════════════════════════════════
function ModePanel({ isAuto, soilPct, pumpOn, ledOn,
  dryThresh, wetThresh, onThresholdChange, onSendCommand }) {
  return (
    <div className="sg-card">
      <div className="sg-card-title">
        {isAuto ? '🤖 Chế độ Tự động' : '🕹️ Chế độ Thủ công'}
      </div>
      {isAuto
        ? <AutoPanel soilPct={soilPct} dryThresh={dryThresh} wetThresh={wetThresh}
          onThresholdChange={onThresholdChange} />
        : <ManualPanel pumpOn={pumpOn} ledOn={ledOn} onSendCommand={onSendCommand} />
      }
    </div>
  );
}

// ═══════════════════════════════════════════════════
//  TIMER — LIGHTING SECTION
// ═══════════════════════════════════════════════════
function LightingTimerSection({ data, enabled, onToggle, onSave }) {
  const [draft, setDraft] = useState(data);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (!dirty) setDraft(data); }, [data, dirty]);

  const set = (field, val) => { setDraft(p => ({ ...p, [field]: +val })); setDirty(true); };
  const handleSave = async () => {
    setSaving(true); await onSave('lighting', draft); setSaving(false); setDirty(false);
  };
  const handleCancel = () => { setDraft(data); setDirty(false); };

  const preview = `${pad(draft.onHour)}:${pad(draft.onMinute)} – ${pad(draft.offHour)}:${pad(draft.offMinute)}`;

  return (
    <div className="sg-tg-sec">
      <div className="sg-tg-head">
        <span className="sg-tg-title">💡 Đèn LED</span>
        <div className="sg-tg-head-right">
          <span className="sg-tg-preview amber">{preview}</span>
          <div className={`sg-schedule-sw amber ${enabled ? 'checked' : ''}`} onClick={onToggle}
            title={enabled ? 'Tắt hẹn giờ' : 'Bật hẹn giờ'}>
            <span className="sg-schedule-sw-knob" />
          </div>
        </div>
      </div>
      <div className="sg-time-row">
        <div className="sg-time-group">
          <div className="sg-tf amber">
            <label>GIỜ BẬT</label>
            <input type="number" min="0" max="23" value={draft.onHour} disabled={!enabled}
              onChange={e => set('onHour', e.target.value)} />
          </div>
          <div className="sg-tf amber">
            <label>PHÚT BẬT</label>
            <input type="number" min="0" max="59" value={draft.onMinute} disabled={!enabled}
              onChange={e => set('onMinute', e.target.value)} />
          </div>
        </div>
        <div className="sg-time-sep">→</div>
        <div className="sg-time-group">
          <div className="sg-tf amber">
            <label>GIỜ TẮT</label>
            <input type="number" min="0" max="23" value={draft.offHour} disabled={!enabled}
              onChange={e => set('offHour', e.target.value)} />
          </div>
          <div className="sg-tf amber">
            <label>PHÚT TẮT</label>
            <input type="number" min="0" max="59" value={draft.offMinute} disabled={!enabled}
              onChange={e => set('offMinute', e.target.value)} />
          </div>
        </div>
      </div>
      {dirty && (
        <div className="sg-timer-actions">
          <button className="sg-btn-timer-cancel" onClick={handleCancel}>✕ Huỷ</button>
          <button className="sg-btn-timer-save amber" onClick={handleSave} disabled={saving}>
            {saving ? '⏳ Đang lưu…' : '💾 Lưu'}
          </button>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════
//  TIMER — WATERING SECTION
// ═══════════════════════════════════════════════════
function WateringTimerSection({ data, enabled, onToggle, onSave }) {
  const [draft, setDraft] = useState(data);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (!dirty) setDraft(data); }, [data, dirty]);

  const set = (field, val) => { setDraft(p => ({ ...p, [field]: +val })); setDirty(true); };
  const handleSave = async () => {
    setSaving(true); await onSave('watering', draft); setSaving(false); setDirty(false);
  };
  const handleCancel = () => { setDraft(data); setDirty(false); };

  const preview = `${pad(draft.onHour)}:${pad(draft.onMinute)} – ${pad(draft.offHour)}:${pad(draft.offMinute)}`;

  return (
    <div className="sg-tg-sec">
      <div className="sg-tg-head">
        <span className="sg-tg-title">💧 Bơm</span>
        <div className="sg-tg-head-right">
          <span className="sg-tg-preview">{preview}</span>
          <div className={`sg-schedule-sw green ${enabled ? 'checked' : ''}`} onClick={onToggle}
            title={enabled ? 'Tắt hẹn giờ' : 'Bật hẹn giờ'}>
            <span className="sg-schedule-sw-knob" />
          </div>
        </div>
      </div>
      <div className="sg-time-row">
        <div className="sg-time-group">
          <div className="sg-tf green">
            <label>GIỜ BẬT</label>
            <input type="number" min="0" max="23" value={draft.onHour} disabled={!enabled}
              onChange={e => set('onHour', e.target.value)} />
          </div>
          <div className="sg-tf green">
            <label>PHÚT BẬT</label>
            <input type="number" min="0" max="59" value={draft.onMinute} disabled={!enabled}
              onChange={e => set('onMinute', e.target.value)} />
          </div>
        </div>
        <div className="sg-time-sep">→</div>
        <div className="sg-time-group">
          <div className="sg-tf green">
            <label>GIỜ TẮT</label>
            <input type="number" min="0" max="23" value={draft.offHour} disabled={!enabled}
              onChange={e => set('offHour', e.target.value)} />
          </div>
          <div className="sg-tf green">
            <label>PHÚT TẮT</label>
            <input type="number" min="0" max="59" value={draft.offMinute} disabled={!enabled}
              onChange={e => set('offMinute', e.target.value)} />
          </div>
        </div>
      </div>
      {dirty && (
        <div className="sg-timer-actions">
          <button className="sg-btn-timer-cancel" onClick={handleCancel}>✕ Huỷ</button>
          <button className="sg-btn-timer-save" onClick={handleSave} disabled={saving}>
            {saving ? '⏳ Đang lưu…' : '💾 Lưu'}
          </button>
        </div>
      )}
    </div>
  );
}

function TimerCard({ ledData, pumpData, ledEnabled, pumpEnabled, onToggle, onSave }) {
  return (
    <div className="sg-card">
      <div className="sg-card-title">Hẹn giờ tự động</div>
      <div className="sg-timer-grid">
        <LightingTimerSection data={ledData} enabled={ledEnabled}
          onToggle={() => onToggle('lighting')} onSave={onSave} />
        <WateringTimerSection data={pumpData} enabled={pumpEnabled}
          onToggle={() => onToggle('watering')} onSave={onSave} />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
//  EVENT LOG
// ═══════════════════════════════════════════════════
function EventLog({ history }) {
  const [filterType, setFilterType] = useState('all');
  const [filterDate, setFilterDate] = useState('');

  const allEvents = (() => {
    const events = [];
    (history.schedule || []).forEach(e => events.push({ ...e, _cat: 'schedule' }));
    (history.device || []).forEach(e => events.push({ ...e, _cat: 'device' }));
    (history.threshold || []).forEach(e => events.push({ ...e, _cat: 'threshold' }));
    return events.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  })();

  const filtered = allEvents.filter(e => {
    if (filterType !== 'all' && e._cat !== filterType) return false;
    if (filterDate && toDateStr(e.timestamp) !== filterDate) return false;
    return true;
  });

  const renderRow = (e, i) => {
    let colorCls = 'b', text = '';
    if (e._cat === 'schedule') {
      if (e.type === 'lighting') {
        colorCls = 'a';
        text = `[Hẹn giờ] 💡 Đèn — ${e.data?.enable ? 'BẬT' : 'TẮT'} | ${pad(e.data?.onHour)}:${pad(e.data?.onMinute)} – ${pad(e.data?.offHour)}:${pad(e.data?.offMinute)}`;
      } else {
        colorCls = 'g';
        text = `[Hẹn giờ] 💧 Bơm — ${e.data?.enable ? 'BẬT' : 'TẮT'} | ${pad(e.data?.onHour)}:${pad(e.data?.onMinute)} – ${pad(e.data?.offHour)}:${pad(e.data?.offMinute)}`;
      }
    } else if (e._cat === 'device') {
      colorCls = e.device === 'pump' ? 'g' : 'a';
      text = `[Thiết bị] ${e.device === 'pump' ? '💧 Bơm' : '💡 Đèn'} → ${e.action === 'on' ? 'BẬT' : 'TẮT'} | bởi ${e.by ?? '?'}`;
    } else if (e._cat === 'threshold') {
      colorCls = 'b';
      text = `[Ngưỡng] Khô: ${e.old?.soilDry}→${e.new?.soilDry}% | Ẩm: ${e.old?.soilWet}→${e.new?.soilWet}% | bởi ${e.by ?? '?'}`;
    }
    return (
      <div key={i} className="sg-le">
        <span className="sg-lt">[{fmtTs(e.timestamp)}]</span>
        <span className={`sg-lm ${colorCls}`}>{text}</span>
      </div>
    );
  };

  return (
    <div className="sg-card">
      <div className="sg-log-head">
        <div className="sg-card-title" style={{ marginBottom: 0 }}>Nhật ký sự kiện</div>
        <span className="sg-log-count">{filtered.length} / {allEvents.length} entries</span>
      </div>
      <div className="sg-log-filters">
        <div className="sg-log-filter-group">
          <label>Loại:</label>
          <div className="sg-log-filter-tabs">
            {[
              { v: 'all', label: 'Tất cả' },
              { v: 'schedule', label: '📅 Hẹn giờ' },
              { v: 'device', label: '🔌 Thiết bị' },
              { v: 'threshold', label: '⚙️ Ngưỡng' },
            ].map(opt => (
              <button key={opt.v}
                className={`sg-log-filter-tab ${filterType === opt.v ? 'active' : ''}`}
                onClick={() => setFilterType(opt.v)}>
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div className="sg-log-filter-group">
          <label>Ngày:</label>
          <input type="date" className="sg-log-date-input" value={filterDate}
            onChange={e => setFilterDate(e.target.value)} />
          {filterDate && (
            <button className="sg-log-date-clear" onClick={() => setFilterDate('')}>✕</button>
          )}
        </div>
      </div>
      <div className="sg-log-box">
        {filtered.length === 0
          ? <div className="sg-log-empty">Không có sự kiện nào phù hợp.</div>
          : filtered.map(renderRow)
        }
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
//  MAIN DASHBOARD
// ═══════════════════════════════════════════════════
export default function Dashboard() {
  const [online, setOnline] = useState(false);
  const [pumpOn, setPumpOn] = useState(false);
  const [ledOn, setLedOn] = useState(false);
  const [soilPct, setSoilPct] = useState(0);
  const [soilRaw, setSoilRaw] = useState(0);
  const [isAuto, setIsAuto] = useState(true);
  const [curTime, setCurTime] = useState('');
  const [dryThresh, setDryThresh] = useState(40);
  const [wetThresh, setWetThresh] = useState(60);

  const [ledData, setLedData] = useState({ onHour: 18, onMinute: 35, offHour: 23, offMinute: 30 });
  const [ledEnabled, setLedEnabled] = useState(false);
  const [pumpData, setPumpData] = useState({ onHour: 6, onMinute: 0, offHour: 6, offMinute: 10 });
  const [pumpEnabled, setPumpEnabled] = useState(false);
  const [history, setHistory] = useState({ schedule: [], device: [], threshold: [] });

  const userName = auth.currentUser?.email ?? '';

  useEffect(() => {
    const id = setInterval(() =>
      setCurTime(new Date().toLocaleTimeString('vi-VN', { hour12: false })), 1000);
    return () => clearInterval(id);
  }, []);

  // ── Firebase listeners ───────────────────────────
  useEffect(() => {
    // Đọc trạng thái thực tế từ /device/status (ESP32 ghi)
    let prevStatus = { autoMode: undefined, pump: undefined, light: undefined };
    const unsubStatus = onValue(ref(db, FB.STATUS), snap => {
      const d = snap.val(); if (!d) return;
      setOnline(!!d.online);
      setSoilPct(d.soilMoisture ?? 0);
      setSoilRaw(d.soilRaw ?? 0);


      // Chỉ update command nếu status thay đổi so với lần trước
      const statusVals = {
        autoMode: !!d.autoMode,
        pump: !!d.pump,
        light: !!d.light,
      };
      if (
        prevStatus.autoMode !== statusVals.autoMode ||
        prevStatus.pump !== statusVals.pump ||
        prevStatus.light !== statusVals.light
      ) {
        setPumpOn(!!d.pump);
        setLedOn(!!d.light);
        setIsAuto(!!d.autoMode);
        update(ref(db, FB.COMMAND), statusVals);
      }
      prevStatus = statusVals;
    });

    const unsubConfig = onValue(ref(db, FB.CONFIG), snap => {
      const c = snap.val(); if (!c) return;
      setDryThresh(c.soilDry ?? 40);
      setWetThresh(c.soilWet ?? 60);
    });

    const unsubSchedule = onValue(ref(db, FB.SCHEDULE), snap => {
      const s = snap.val(); if (!s) return;
      if (s.lighting) {
        setLedEnabled(!!s.lighting.enable);
        setLedData({
          onHour: s.lighting.onHour ?? 18,
          onMinute: s.lighting.onMinute ?? 35,
          offHour: s.lighting.offHour ?? 23,
          offMinute: s.lighting.offMinute ?? 30,
        });
      }
      if (s.watering) {
        setPumpEnabled(!!s.watering.enable);
        setPumpData({
          onHour: s.watering.onHour ?? 6,
          onMinute: s.watering.onMinute ?? 0,
          offHour: s.watering.offHour ?? 6,
          offMinute: s.watering.offMinute ?? 10,
        });
      }
    });

    const unsubHistory = onValue(ref(db, FB.HISTORY), snap => {
      const h = snap.val(); if (!h) return;
      const toArr = obj => obj
        ? Object.values(obj).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
        : [];
      setHistory({ schedule: toArr(h.schedule), device: toArr(h.device), threshold: toArr(h.threshold) });
    });

    const unsubConn = onValue(ref(db, '.info/connected'), snap => setOnline(!!snap.val()));

    return () => { unsubStatus(); unsubConfig(); unsubSchedule(); unsubHistory(); unsubConn(); };
  }, []);

  // ── Set mode ─────────────────────────────────────
  const handleSetMode = useCallback((auto) => {
    update(ref(db, FB.COMMAND), { autoMode: auto });
    setIsAuto(auto);
  }, []);

  // ── Send command ──────────────────────────────────
  const handleSendCommand = useCallback((key, val) => {
    if (key === 'pump') setPumpOn(val); else setLedOn(val);
    update(ref(db, FB.COMMAND), { [key]: val });
    push(ref(db, '/history/device'), {
      timestamp: Math.floor(Date.now() / 1000),
      device: key, action: val ? 'on' : 'off', by: userName || 'user',
    });
  }, [userName]);

  // ── Save schedule ─────────────────────────────────
  const handleSaveTimer = useCallback(async (device, draft) => {
    const fbKey = device === 'lighting' ? 'lighting' : 'watering';
    const enable = device === 'lighting' ? ledEnabled : pumpEnabled;
    let payload = { enable, ...draft };
    // Đảm bảo chỉ gửi đúng các trường cho từng loại
    if (device === 'lighting') {
      payload = {
        enable,
        onHour: draft.onHour,
        onMinute: draft.onMinute,
        offHour: draft.offHour,
        offMinute: draft.offMinute,
      };
    } else {
      payload = {
        enable,
        onHour: draft.onHour,
        onMinute: draft.onMinute,
        offHour: draft.offHour,
        offMinute: draft.offMinute,
      };
    }
    await update(ref(db, `${FB.SCHEDULE}/${fbKey}`), payload);
    await push(ref(db, '/history/schedule'), {
      timestamp: Math.floor(Date.now() / 1000),
      type: device, action: 'update', data: payload,
    });
  }, [ledEnabled, pumpEnabled]);

  // ── Toggle schedule ───────────────────────────────
  const handleToggleSchedule = useCallback(async (device) => {
    const fbKey = device === 'lighting' ? 'lighting' : 'watering';
    const curEnable = device === 'lighting' ? ledEnabled : pumpEnabled;
    const nextEnable = !curEnable;
    if (device === 'lighting') setLedEnabled(nextEnable); else setPumpEnabled(nextEnable);
    let data = device === 'lighting' ? ledData : pumpData;
    await update(ref(db, `${FB.SCHEDULE}/${fbKey}`), { enable: nextEnable, ...data });
    await push(ref(db, '/history/schedule'), {
      timestamp: Math.floor(Date.now() / 1000),
      type: device, action: 'update',
      data: { enable: nextEnable, ...data },
    });
  }, [ledEnabled, pumpEnabled, ledData, pumpData]);

  // ── Threshold change ──────────────────────────────
  const handleThresholdChange = useCallback((which, val) => {
    const oldDry = dryThresh, oldWet = wetThresh;
    const nextDry = which === 'dry' ? val : dryThresh;
    const nextWet = which === 'wet' ? val : wetThresh;
    if (which === 'dry') setDryThresh(val); else setWetThresh(val);
    update(ref(db, FB.CONFIG), { soilDry: nextDry, soilWet: nextWet });
    push(ref(db, '/history/threshold'), {
      timestamp: Math.floor(Date.now() / 1000),
      old: { soilDry: oldDry, soilWet: oldWet },
      new: { soilDry: nextDry, soilWet: nextWet },
      by: userName || 'user',
    });
  }, [dryThresh, wetThresh, userName]);

  // ── Logout ────────────────────────────────────────
  const handleLogout = useCallback(() => { signOut(auth).catch(() => { }); }, []);

  return (
    <>
      <Header online={online} onLogout={handleLogout} userName={userName} />
      <main className="sg-main">
        <ModeBanner isAuto={isAuto} onSetMode={handleSetMode} />
        <StatusRow pumpOn={pumpOn} ledOn={ledOn} soilPct={soilPct} currentTime={curTime} />
        <div className="sg-content-row">
          <SoilGauge soilPct={soilPct} soilRaw={soilRaw} />
          <ModePanel
            isAuto={isAuto} soilPct={soilPct} pumpOn={pumpOn} ledOn={ledOn}
            dryThresh={dryThresh} wetThresh={wetThresh}
            onThresholdChange={handleThresholdChange}
            onSendCommand={handleSendCommand}
          />
        </div>
        <TimerCard
          ledData={ledData} pumpData={pumpData}
          ledEnabled={ledEnabled} pumpEnabled={pumpEnabled}
          onToggle={handleToggleSchedule} onSave={handleSaveTimer}
        />
        <EventLog history={history} />
      </main>
    </>
  );
}
